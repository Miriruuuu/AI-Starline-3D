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
struct Observation {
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
         o.length >> o.gap >> o.gx >> o.gy >> o.kx >> o.ky >> o.radius >> o.ahead >> n >> m >> o.rules >> o.hz >> o.track >> o.trackVersion >> o.digest) {
    if ((version != 1 && version != 2) || (o.rules != 1 && o.rules != 2) || version != o.rules || o.hz != 120 ||
        n < 1 || n > 8 || m < 0 || m > 64)
      return 1;
    o.racers.resize(n);
    o.shots.resize(m);
    for (auto &p : o.racers)
      std::cin >> p.s >> p.x >> p.y >> p.v >> p.vx >> p.vy >> p.energy >> p.cd >> p.shield >> p.done;
    for (auto &b : o.shots)
      std::cin >> b.owner >> b.s >> b.x >> b.y >> b.vx >> b.vy >> b.life;
    if (!std::cin)
      return 1;
    Action a = decide(o);
    std::cout << o.tick << ' ' << a.x << ' ' << a.y << ' ' << a.boost << ' ' << a.brake << ' ' << a.fire
              << std::endl;
  }
  return 0;
}
} // namespace pilot
