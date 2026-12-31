#define NOMINMAX
#include <windows.h>

#include "starline/drivers.hpp"
#include <chrono>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <psapi.h>
#include <sstream>

using namespace star;
using Clock = std::chrono::steady_clock;
double ms(Clock::time_point t) {
  return std::chrono::duration<double, std::milli>(Clock::now() - t).count();
}
int main(int argc, char **argv) try {
  Config c;
  c.contest = true;
  string track, save, verify, bake, inspect, observe;
  int pilot=0;
  vector<string> paths;
  vector<int> seeds;
  int runs = 1, timeout = 25;
  bool rotate = false, quiet = false;
  for (int i = 1; i < argc; i++) {
    string a = argv[i];
    auto val = [&]() -> string {
      if (++i >= argc)
        throw std::runtime_error("missing " + a);
      return argv[i];
    };
    if (a=="--observe") observe=val();
    else if (a=="--pilot") pilot=stoi(val());
    else if (a == "--inspect")
      inspect = val();
    else if (a == "--track")
      track = val();
    else if (a == "--mode")
      c.mode = val();
    else if (a == "--laps")
      c.laps = stoi(val());
    else if (a == "--rules")
      c.rules = stoi(val());
    else if (a == "--seeds") {
      std::istringstream s(val());
      string k;
      while (getline(s, k, ','))
        seeds.push_back(stoi(k));
    } else if (a == "--runs")
      runs = stoi(val());
    else if (a == "--rotate")
      rotate = true;
    else if (a == "--casual")
      c.contest = false;
    else if (a == "--quiet")
      quiet = true;
    else if (a == "--interval")
      c.interval = stoi(val());
    else if (a == "--budget")
      timeout = clamp(stoi(val()), 1, 1000);
    else if (a == "--save")
      save = val();
    else if (a == "--verify")
      verify = val();
    else if (a == "--bake")
      bake = val();
    else if (a == "--bot")
      paths.push_back(val());
    else if (a == "--style")
      c.strategy.fill(clamp(stoi(val()), 0, 3));
    else
      throw std::runtime_error("unknown " + a);
  }
  if(runs<1)throw std::runtime_error("runs must be positive");
  if(!observe.empty()){
    Tape tape(observe);
    Track tr(tape.track);
    tape.verify(tr);
    Race r(tr,tape.cfg);
    auto &p=r.players.at(pilot);
    for(auto &cmd:tape.inputs){
      if(p.done)break;
      if(r.tick%r.cfg.interval==0)std::cout<<observation(r,pilot);
      r.step(cmd);
    }
    return 0;
  }
  if (!inspect.empty()) {
    Tape t(inspect);
    J j = {{"track", t.track},   {"config", t.cfg},    {"roster", t.roster}, {"faults", t.faults},
           {"events", t.events}, {"result", t.result}, {"keys", t.keys}};
    std::cout << j.dump() << "\n";
    return 0;
  }
  if (!verify.empty()) {
    Tape t(verify);
    Track tr(t.track);
    Race r(tr, t.cfg);
    for (int i = 0; i < runs; i++)
      t.verify(tr);
    for (int i = 1; i <= 20; i++) {
      int k = (i * 7919) % t.size();
      t.seek(r, k);
      Race ref(tr, t.cfg);
      while (ref.tick < k)
        ref.step(t.inputs[ref.tick]);
      if (J(State(r)) != J(State(ref)))
        throw std::runtime_error("seek mismatch");
    }
    std::cout << "Verified " << runs << "x, 20 seeks, " << t.size() << " ticks, " << t.events.size()
              << " events\n";
    return 0;
  }
  if (track.empty()) track = c.rules >= 2 ? "horizon-aurora" : "arc";
  Track t(track, !bake.empty());
  if (!bake.empty()) {
    std::ofstream out(bake);
    out << t.geometry;
    if (!out)
      throw std::runtime_error("write");
    std::cout << t.digest << " " << t.length << " m\n";
    return 0;
  }
  if (seeds.empty())
    seeds.push_back(0);
  vector<double> timings;
  double io = 0, sim = 0;
  int count = 0;
  auto start = Clock::now();
  for (int seed : seeds)
    for (int j = 0; j < runs; j++)
      for (int k = 0; k < (rotate ? 8 : 1); k++) {
        c.seed = seed;
        c.rotation = k;
        Race r(t, c);
        Tape tape(r);
        Drivers drivers(tape, paths, timeout);
        while (!r.finished() && r.tick < 120000) {
          auto cmd = drivers.decide(r, tape);
          auto a = Clock::now();
          if (save.empty())
            r.step(cmd);
          else
            tape.advance(r, cmd);
          double d = ms(a);
          sim += d;
          timings.push_back(d);
        }
        if (!r.finished())
          throw std::runtime_error("DNF");
        if (!save.empty()) {
          auto a = Clock::now();
          tape.save(count ? save + "." + std::to_string(count) + ".slr" : save);
          io += ms(a);
        }
        if (!quiet) {
          auto j = snapshot(r);
          j["config"] = r.cfg;
          j["faults"] = tape.faults;
          j["roster"] = tape.roster;
          j["track"] = track;
          std::cout << j.dump() << '\n';
        }
        count++;
      }
  double elapsed = ms(start);
  if (!count)
    return 1;
  std::sort(timings.begin(), timings.end());
  PROCESS_MEMORY_COUNTERS pm{};
  GetProcessMemoryInfo(GetCurrentProcess(), &pm, sizeof(pm));
  std::cerr << "races=" << count << " wall_ms=" << elapsed << " races/s=" << 1000 * count / elapsed
            << " step_ms/race=" << sim / count << " step_p99_ms=" << timings[timings.size() * 99 / 100]
            << " save_ms=" << io << " peak_MiB=" << pm.PeakWorkingSetSize / 1048576. << "\n";
} catch (std::exception &e) {
  std::cerr << e.what() << "\n";
  return 1;
}

