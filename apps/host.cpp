#define NOMINMAX
#include <windows.h>

#include "starline/drivers.hpp"
#include <atomic>
#include <civetweb.h>
#include <deque>
#include <filesystem>
#include <iostream>
#include <map>
#include <mmsystem.h>
#include <mutex>
#include <shellapi.h>
#include <thread>

using namespace star;
namespace fs = std::filesystem;
using Clock = std::chrono::steady_clock;
std::map<string, Track> tracks;
J published = J::array(), archived = J::array();
string address = "127.0.0.1:5210", botPath;
std::atomic<int> serial{};
J library() {
  J list = J::array();
  vector<string> names;
  for (auto &f : fs::directory_iterator("replays"))
    if (f.is_regular_file() && f.path().extension() == ".slr")
      names.push_back(f.path().filename().string());
  std::sort(names.rbegin(), names.rend());
  for (auto &n : names)
    if (n.find_first_not_of("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_.") ==
        string::npos)
      list.push_back(n);
  return list;
}
int api(mg_connection *c, void *) {
  string uri = mg_get_request_info(c)->local_uri;
  string body;
  if (uri == "/api/list") {
    J j = {{"files", library()}, {"tracks", published}, {"archived", archived}, {"bot", fs::exists(botPath)}};
    body = j.dump();
  } else if (uri.starts_with("/api/track/") && tracks.contains(uri.substr(11)))
    body = tracks.at(uri.substr(11)).geometry;
  else
    return 0;
  mg_printf(c,
            "HTTP/1.1 200 OK\r\nContent-Type: application/json; charset=utf-8\r\nCache-Control: "
            "no-store\r\nContent-Length: %zu\r\n\r\n",
            body.size());
  mg_write(c, body.data(), body.size());
  return 200;
}
struct Session {
  mg_connection *conn;
  std::mutex mutex;
  std::deque<J> queue;
  std::unique_ptr<Race> race;
  std::unique_ptr<Tape> tape;
  std::unique_ptr<Drivers> drivers;
  vector<Event> events;
  PilotAction input{};
  bool edge = false, boostEdge = false, paused = true, replay = false, done = false;
  int session = 0, ack = 0;
  double rate = 1;
  string file;
  struct Ghost {
    double s, x, y;
  };
  vector<Ghost> ghost[2];
  Clock::time_point next;
  std::jthread thread;
  explicit Session(mg_connection *c) : conn(c), thread([this](std::stop_token stop) { run(stop); }) {}
  void send(J j) {
    j["session"] = session;
    auto msg = j.dump();
    if (mg_websocket_write(conn, 1, msg.data(), msg.size()) <= 0)
      paused = true;
  }
  void show() {
    auto &r = *race;
    auto j = snapshot(r);
    j["ack"] = ack;
    j["events"] = events;
    events.clear();
    j["paused"] = paused;
    if (replay) {
      j["total"] = tape->size();
      j["rate"] = rate;
    }
    if (done) {
      j["file"] = file;
      j["faults"] = tape->faults;
    }
    if (!replay && !done && r.cfg.mode == "solo") {
      auto &p = r.players[0];
      auto &path = ghost[!p.laps.empty()];
      size_t i = std::lround((r.time() - p.last) * 120);
      if (i < path.size()) {
        auto q = path[i];
        j["ghost"] = {q.s, q.x, q.y};
      }
    }
    send(std::move(j));
  }
  std::unique_ptr<Tape> load(string name) {
    auto list = library();
    if (std::find(list.begin(), list.end(), name) == list.end())
      throw std::runtime_error("unknown replay");
    auto t = std::make_unique<Tape>("replays/" + name);
    t->verify(tracks.at(t->track));
    return t;
  }
  void ghostLaps(string name) {
    auto t = load(name);
    if (t->track != race->tr.id || t->cfg.mode != "solo" || t->cfg.rules != race->cfg.rules)
      throw std::runtime_error("请选择同赛道、同规则版本的单人计时录像");
    Race g(race->tr, t->cfg);
    vector<Ghost> lap;
    for (auto &cmd : t->inputs) {
      auto &p = g.players[0];
      int l = p.laps.size();
      lap.push_back({g.tr.wrap(p.s), p.x, p.y});
      g.step(cmd);
      if (int(p.laps.size()) != l) {
        auto &best = ghost[l != 0];
        if (best.empty() || best.size() > lap.size())
          best = lap;
        lap.clear();
      }
    }
  }
  void command(const J &j) {
    string op = j.at("op");
    int id = j.at("session");
    if (op == "start" || op == "open") {
      if (id <= session)
        return;
      session = id;
      paused = true;
      done = false;
      edge = false;
      boostEdge = false;
      input = {};
      ack = 0;
      rate = 1;
      events.clear();
      drivers.reset();
      race.reset();
      file.clear();
      for (auto &g : ghost)
        g.clear();
      replay = op == "open";
      if (replay) {
        tape = load(j.at("file"));
        race = std::make_unique<Race>(tracks.at(tape->track), tape->cfg);
      } else {
        Config cfg;
        cfg.mode = j.at("mode");
        cfg.hero = j.at("hero");
        cfg.laps = j.value("laps", 3);
        cfg.assist = j.value("assist", true);
        cfg.rules = j.value("rules", 1);
        if (j.contains("seed"))
          cfg.seed = j.at("seed").get<int>();
        else if (cfg.rules >= 2 && cfg.mode != "solo")
          cfg.seed = int(std::chrono::steady_clock::now().time_since_epoch().count() & 0x7fffffff);
        race = std::make_unique<Race>(tracks.at(j.at("track").get<string>()), cfg);
        tape = std::make_unique<Tape>(*race);
        tape->roster[0]["pilot"] = "human";
        vector<string> paths;
        if (j.value("bot", false) && cfg.mode != "solo")
          paths = {"", botPath};
        drivers = std::make_unique<Drivers>(*tape, paths);
        if (cfg.mode == "solo" && j.value("ghost", string{}) != "")
          ghostLaps(j.at("ghost"));
      }
      send({{"ready", true},
            {"track", tape->track},
            {"config", tape->cfg},
            {"gates", race->gates},
            {"rails", race->rails},
            {"zones", race->tr.zones},
            {"roster", tape->roster},
            {"faults", tape->faults}});
      show();
      return;
    }
    if (!race || id != session || done)
      return;
    if (op == "stop") {
      paused = true;
      drivers.reset();
      race.reset();
      return;
    }
    if (op == "input" && !replay && !paused) {
      int seq = j.at("seq");
      if (seq <= ack)
        return;
      ack = seq;
      input = {j.at("x"), j.at("y"), j.at("boost"), j.at("brake"), j.at("fire")};
      edge |= input.fire;
      boostEdge |= input.boost;
      return;
    }
    if (op == "pause" || op == "go") {
      paused = op == "pause";
      input = {};
      edge = false;
      boostEdge = false;
      next = Clock::now();
      if (paused || replay)
        show();
    }
    if (replay && op == "speed")
      rate = clamp(j.at("rate").get<double>(), .25, 4.);
    if (replay && (op == "seek" || op == "step")) {
      int k = op == "step" ? race->tick + 1 : j.at("tick").get<int>();
      paused = true;
      tape->seek(*race, clamp(k, 0, tape->size()));
      events.clear();
      for (auto &e : tape->events)
        if (e.tick <= race->tick && e.tick > race->tick - 144)
          events.push_back(e);
      show();
    }
  }
  void step() {
    auto &r = *race;
    if (replay) {
      r.events.clear();
      if (r.tick < tape->size())
        r.step(tape->inputs[r.tick]);
      if (r.tick == tape->size())
        paused = true;
    } else {
      auto c = drivers->decide(r, *tape);
      c[0] = input;
      c[0].fire |= edge;
      c[0].boost |= boostEdge;
      edge = false;
      boostEdge = false;
      tape->advance(r, c);
    }
    events.insert(events.end(), r.events.begin(), r.events.end());
    if (!replay && r.players[0].done) {
      paused = done = true;
      // Finish remaining racers off-clock. The displayed result freezes at human finish.
      Race tail = r;
      while (!tail.finished() && tail.tick < 120000) {
        auto cmd = drivers->decide(tail, *tape);
        tape->advance(tail, cmd);
      }
      drivers.reset();
      file = std::to_string(std::chrono::duration_cast<std::chrono::milliseconds>(
                                std::chrono::system_clock::now().time_since_epoch())
                                .count()) +
             "-" + std::to_string(++serial) + "-" + tape->track + "-" + r.cfg.mode +
             (r.cfg.rules >= 2 ? "-v2" : "") + ".slr";
      tape->save("replays/" + file);
    }
    if (paused || r.tick % 2 == 0)
      show();
  }
  void run(std::stop_token stop) {
    while (!stop.stop_requested())
      try {
        std::deque<J> batch;
        {
          std::lock_guard lock(mutex);
          batch.swap(queue);
        }
        for (auto &j : batch)
          command(j);
        auto now = Clock::now();
        if (!paused && race && now >= next) {
          if (now - next > std::chrono::milliseconds(200))
            next = now;
          next += std::chrono::nanoseconds(static_cast<long long>(dt * 1e9 / rate));
          step();
        } else
          Sleep(1);
      } catch (std::exception &e) {
        paused = true;
        race.reset();
        drivers.reset();
        send({{"error", e.what()}});
      }
  }
};
int connectWS(const mg_connection *c, void *) {
  auto origin = mg_get_header(c, "Origin"), host = mg_get_header(c, "Host");
  return !(origin && host && address == host && "http://" + address == origin);
}
void ready(mg_connection *c, void *) { mg_set_user_connection_data(c, new Session(c)); }
int receive(mg_connection *c, int bits, char *data, size_t n, void *) {
  if ((bits & 15) != 1)
    return 1;
  if (n > 2048)
    return 0;
  auto *s = static_cast<Session *>(mg_get_user_connection_data(c));
  auto msg = J::parse(data, data + n, nullptr, false);
  if (!msg.is_object())
    return 0;
  std::lock_guard lock(s->mutex);
  if (s->queue.size() > 512)
    return 0;
  s->queue.push_back(std::move(msg));
  return 1;
}
void closed(const mg_connection *c, void *) {
  delete static_cast<Session *>(mg_get_user_connection_data(c));
}
int main(int argc, char **argv) try {
  timeBeginPeriod(1);
  fs::create_directories("replays");
  // Keep original geometry available to the replay reader, outside the race picker.
  auto load = [](const fs::path &dir, J &list) {
    for (const auto &f : fs::directory_iterator(dir)) {
      if (!f.is_regular_file() || f.path().extension() != ".json") continue;
      string id = f.path().stem().string();
      auto [it, inserted] = tracks.try_emplace(id, id);
      if (!inserted) throw std::runtime_error("duplicate track id: " + id);
      const auto &t = it->second;
      list.push_back({{"id", id}, {"name", t.name}, {"world", t.world}, {"tag", t.tag},
                      {"length", t.length}, {"modes", t.modes}});
    }
  };
  load("assets/tracks", published);
  if (fs::exists("assets/tracks/archive")) load("assets/tracks/archive", archived);
  const vector<string> worlds = {"event-horizon","clockwork","atlantis","celestial","frostheim","evergreen"};
  auto order = [&](const J &t) { return std::find(worlds.begin(), worlds.end(), t.at("world").get<string>()); };
  std::sort(published.begin(), published.end(), [&](const J &a, const J &b) {
    return order(a) == order(b) ? a.at("id") < b.at("id") : order(a) < order(b);
  });
  botPath = (fs::absolute(argv[0]).parent_path() / "reference_bot.exe").string();
  if (argc > 1)
    address = "127.0.0.1:" + std::to_string(std::stoi(argv[1]));
  auto root = fs::exists("www/index.html") ? "www" : "web/dist";
  if (!fs::exists(fs::path(root) / "index.html"))
    throw std::runtime_error("Build web first");
  const char *options[] = {"listening_ports",
                           address.c_str(),
                           "document_root",
                           root,
                           "enable_directory_listing",
                           "no",
                           "num_threads",
                           "12",
                           "tcp_nodelay",
                           "1",
                           "websocket_timeout_ms",
                           "600000",
                           nullptr};
  mg_init_library(0);
  auto ctx = mg_start(nullptr, nullptr, options);
  if (!ctx)
    throw std::runtime_error("host unavailable");
  mg_set_request_handler(ctx, "/api/", api, nullptr);
  mg_set_websocket_handler(ctx, "/race", connectWS, ready, receive, closed, nullptr);
  std::cout << "STARLINE http://" << address << "  Ctrl+C to exit" << std::endl;
  if (argc > 2 && string(argv[2]) == "--open")
    ShellExecuteA(nullptr, "open", ("http://" + address + "/").c_str(), nullptr, nullptr, SW_SHOWNORMAL);
  for (;;)
    Sleep(1000);
} catch (std::exception &e) {
  std::cerr << e.what();
  return 1;
}

