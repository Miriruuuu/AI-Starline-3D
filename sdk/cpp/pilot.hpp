#pragma once
#include <iostream>
#include <string>
#include <vector>
namespace pilot {
struct Action {
  double x = 0, y = 0;
  bool boost = false, brake = false, fire = false;
};
struct Racer {
  double s, x, y, v, vx, vy, energy, cd, shield, done;
};
struct Bullet {
  int owner;
  double s, x, y, vx, vy, life;
};
struct Seeker {
  int id, owner, target, born, freeze;
  double s, x, y, ax, ay;
};
struct Mine {
  int id, owner, born, index;
  double s, x, y;
};
struct Capsule {
  int item;
  double s, x, y;
};
struct Slot {
  int item, collected, target, warp, canDrop;
};
struct Observation {
  std::vector<Mine> mines;
  std::vector<Seeker> seekers;
  std::vector<Capsule> capsules;
  std::vector<Slot> inventory;
  int tick, me, interval, battle, assist, laps, seed, rules, hz, trackVersion;
  std::string track, digest;
  double length, gap, gx, gy, kx, ky, radius, ahead;
  std::vector<Racer> racers;
  std::vector<Bullet> shots;
};
template <class F> int run(F decide) {
  std::ios::sync_with_stdio(false);
  std::cin.tie(nullptr);
  Observation o;
  int version, n, m;
  while (std::cin >> version >> o.tick >> o.me >> o.interval >> o.battle >> o.assist >> o.laps >> o.seed >>
         o.length >> o.gap >> o.gx >> o.gy >> o.kx >> o.ky >> o.radius >> o.ahead >> n >> m >> o.rules >>
         o.hz >> o.track >> o.trackVersion >> o.digest) {
    if ((o.rules != 1 && o.rules != 2) || version != (o.rules == 2 && o.battle ? 5 : o.rules) ||
        o.hz != 120 || n < 1 || n > 8 || m < 0 || m > 64)
      return 1;
    o.racers.resize(n);
    o.shots.resize(m);
    for (auto &p : o.racers)
      std::cin >> p.s >> p.x >> p.y >> p.v >> p.vx >> p.vy >> p.energy >> p.cd >> p.shield >> p.done;
    for (auto &b : o.shots)
      std::cin >> b.owner >> b.s >> b.x >> b.y >> b.vx >> b.vy >> b.life;
    if (version == 5) {
      o.inventory.resize(n);
      for (auto &v : o.inventory)
        std::cin >> v.item >> v.collected >> v.target >> v.warp >> v.canDrop;
      int count;
      if (!(std::cin >> count) || count < 0 || count > 30 || count % 3)
        return 1;
      o.capsules.resize(count);
      for (auto &c : o.capsules)
        std::cin >> c.s >> c.x >> c.y >> c.item;
      if (!(std::cin >> count) || count < 0 || count > 8)
        return 1;
      o.seekers.resize(count);
      for (auto &s : o.seekers)
        std::cin >> s.id >> s.owner >> s.target >> s.born >> s.freeze >> s.s >> s.x >> s.y >> s.ax >> s.ay;
      if (!(std::cin >> count) || count < 0 || count > 96)
        return 1;
      o.mines.resize(count);
      for (auto &a : o.mines)
        std::cin >> a.id >> a.owner >> a.born >> a.index >> a.s >> a.x >> a.y;
    }
    if (!std::cin)
      return 1;
    Action a = decide(o);
    std::cout << o.tick << ' ' << a.x << ' ' << a.y << ' ' << a.boost << ' ' << a.brake << ' ' << a.fire
              << std::endl;
  }
  return 0;
}
} // namespace pilot
