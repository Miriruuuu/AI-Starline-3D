#define NOMINMAX
#define WIN32_LEAN_AND_MEAN
#include "starline/drivers.hpp"
#include <filesystem>
#include <mutex>
#include <sstream>
#include <windows.h>
namespace star {
struct Handle {
  HANDLE h = nullptr;
  void close() {
    if (h && h != INVALID_HANDLE_VALUE)
      CloseHandle(h);
    h = nullptr;
  }
  ~Handle() { close(); }
};
struct Child {
  Handle process, in, out;
  string buffer;
  ULONGLONG due = 0;
  explicit Child(string path) {
    static std::mutex spawn;
    std::lock_guard lock(spawn);
    Handle read, write;
    SECURITY_ATTRIBUTES sa{sizeof(sa), nullptr, TRUE};
    if (!CreatePipe(&read.h, &in.h, &sa, 32768) || !CreatePipe(&out.h, &write.h, &sa, 32768))
      throw std::runtime_error("pipe");
    SetHandleInformation(in.h, HANDLE_FLAG_INHERIT, 0);
    SetHandleInformation(out.h, HANDLE_FLAG_INHERIT, 0);
    STARTUPINFOW si{};
    si.cb = sizeof(si);
    si.dwFlags = STARTF_USESTDHANDLES;
    si.hStdInput = read.h;
    si.hStdOutput = write.h;
    si.hStdError = GetStdHandle(STD_ERROR_HANDLE);
    PROCESS_INFORMATION pi{};
    auto exe = std::filesystem::absolute(path).wstring();
    if (!CreateProcessW(exe.c_str(), nullptr, nullptr, nullptr, TRUE, CREATE_NO_WINDOW, nullptr, nullptr,
                        &si, &pi))
      throw std::runtime_error("cannot launch " + path);
    CloseHandle(pi.hThread);
    process.h = pi.hProcess;
    read.close();
    write.close();
  }
  ~Child() {
    in.close();
    if (WaitForSingleObject(process.h, 0) == WAIT_TIMEOUT)
      TerminateProcess(process.h, 1);
  }
  bool send(const string &msg, int budget) {
    DWORD n = 0;
    due = GetTickCount64() + budget;
    return WriteFile(in.h, msg.data(), msg.size(), &n, nullptr) && n == msg.size();
  }
  string poll(int tick, PilotAction &a) {
    DWORD n = 0;
    if (!PeekNamedPipe(out.h, nullptr, 0, nullptr, &n, nullptr))
      return "exit";
    if (n + buffer.size() > 512)
      return "overflow";
    if (n) {
      char tmp[512];
      if (!ReadFile(out.h, tmp, n, &n, nullptr))
        return "exit";
      buffer.append(tmp, n);
    }
    if (buffer.find('\n') == string::npos)
      return GetTickCount64() >= due ? "timeout" : "wait";
    std::istringstream line(buffer);
    buffer.clear();
    int t;
    string extra;
    if (!(line >> t >> a.x >> a.y >> a.boost >> a.brake >> a.fire) || line >> extra ||
        !std::isfinite(a.x) || !std::isfinite(a.y))
      return "invalid";
    return t == tick ? "ok" : "stale";
  }
};
string observation(const Race &r, int i) {
  auto &p = r.players[i];
  auto &t = r.tr;
  auto g = r.nextGate(p.s);
  auto &n = t.at(p.s + p.v * .29);
  auto radius = [&](double d) { return t.radius - (r.combat ? t.squeeze(p.s + d, r.time()) : 0); };
  std::ostringstream o;
  o.precision(12);
  int proto = r.inventory.empty() ? r.cfg.rules : 5;
  o << proto << " " << r.tick << " " << i << " " << r.cfg.interval << " " << r.combat << " " << r.cfg.assist
    << " " << r.cfg.laps << " " << r.cfg.seed << " " << t.length << " " << t.wrap(g.s - p.s) << " " << g.x
    << " " << g.y << " " << n.kx << " " << n.ky << " " << radius(0) << " " << radius(30) << " "
    << r.players.size() << " " << r.shots.size() << " " << r.cfg.rules << " 120 " << t.id << " " << t.version
    << " " << t.digest;
  for (auto &q : r.players)
    if (r.cfg.rules >= 2)
      o << " " << q.s << " " << q.x << " " << q.y << " " << q.v << " " << q.vx << " " << q.vy << " "
        << double(q.fuel) / v2_cell << " " << q.burst << " " << q.shield << " " << q.done;
    else
      o << " " << q.s << " " << q.x << " " << q.y << " " << q.v << " " << q.vx << " " << q.vy << " "
        << q.energy << " " << q.cd << " " << q.shield << " " << q.done;
  for (auto &b : r.shots)
    o << " " << b.owner << " " << b.s << " " << b.x << " " << b.y << " " << b.vx << " " << b.vy << " "
      << b.life;
  if (proto == 5) {
    for (auto &q : r.players) {
      auto &slot = r.inventory[q.i];
      o << " " << slot.item << " " << slot.collected << " " << r.targetFor(q) << " " << slot.warp << " " << r.canDrop(q);
    }
    o << " " << r.capsules.size();
    for (auto &c : r.capsules) o << " " << c.s << " " << c.x << " " << c.y << " " << c.item;
    o << " " << r.seekers.size();
    for (auto &m : r.seekers)
      o << " " << m.id << " " << m.owner << " " << m.target << " " << m.born << " " << m.freeze
        << " " << m.s << " " << m.x << " " << m.y << " " << m.ax << " " << m.ay;
    o << " " << r.mines.size();
    for(auto &m:r.mines) o<<" "<<m.id<<" "<<m.owner<<" "<<m.born<<" "<<m.index<<" "<<m.s<<" "<<m.x<<" "<<m.y;
  }
  return o.str() + "\n";
}
Drivers::Drivers(Tape &t, vector<string> paths, int ms) : timeout(ms) {
  if (paths.size() > t.roster.size())
    throw std::runtime_error("too many pilots");
  for (size_t i = 0; i < paths.size(); i++)
    if (!paths[i].empty()) {
      t.roster[i]["pilot"] = std::filesystem::path(paths[i]).filename().string();
      bots[i] = std::make_unique<Child>(paths[i]);
    }
}
Drivers::~Drivers() = default;
Commands Drivers::decide(const Race &r, Tape &t) {
  bool boundary = r.tick % r.cfg.interval == 0;
  if (r.cfg.contest && !boundary) {
    if (r.cfg.rules >= 2) {
      Commands out = held;
      for (auto &a : out) {
        a.boost = false;
        a.fire = false;
      }
      return out;
    }
    return held;
  }
  auto cmd = r.bots();
  if (boundary) {
    auto fail = [&](int i, string why) {
      bots[i].reset();
      t.faults.push_back({{"tick", r.tick}, {"i", i}, {"reason", why}});
    };
    unsigned pending = 0;
    for (auto &p : r.players)
      if (auto &b = bots[p.i]; b && !p.done) {
        if (!b->send(observation(r, p.i), r.tick ? timeout : max(timeout, 250)))
          fail(p.i, "exit");
        else
          pending |= 1u << p.i;
      }
    while (pending) {
      for (int i = 0; i < 8; i++)
        if (pending & (1u << i)) {
          PilotAction a;
          string status = bots[i]->poll(r.tick, a);
          if (status == "wait")
            continue;
          pending &= ~(1u << i);
          if (status == "ok") {
            if (!r.inventory.empty()) {
              bool pressed = a.fire;
              a.fire = pressed && !itemHeld[i];
              itemHeld[i] = pressed;
            }
            held[i] = a;
          }
          else
            fail(i, status);
        }
      if (pending)
        SwitchToThread();
    }
  }
  for (int i = 0; i < 8; i++)
    if (bots[i]) {
      cmd[i] = held[i];
      if (!boundary && r.cfg.rules >= 2) {
        cmd[i].boost = false;
        cmd[i].fire = false;
      }
    }
  return held = cmd;
}
} // namespace star
