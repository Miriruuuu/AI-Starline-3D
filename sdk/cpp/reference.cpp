#include "pilot.hpp"
#include <algorithm>
#include <cmath>
int main() {
  return pilot::run([](const pilot::Observation &o) {
    auto &p = o.racers[o.me];
    double w = std::clamp(1 - o.gap / 84, 0., 1.);
    auto steer = [&](double x, double v, double k, double g) {
      return (4 * (w * g - x) - 2.1 * v + .7 * k * p.v * p.v) / 48;
    };
    double bend = std::hypot(o.kx, o.ky) * p.v * p.v;
    if (!o.inventory.empty()) {
      auto slot = o.inventory[o.me];
      if (!slot.item)
        for (auto &c : o.capsules) {
          double gap = c.s - std::fmod(p.s, o.length);
          if (gap > 0 && gap < 95) {
            w = 1;
            return pilot::Action{steer(p.x, p.vx, o.kx, c.x) * 2, steer(p.y, p.vy, o.ky, c.y) * 2};
          }
        }
      for (auto &m : o.seekers)
        if (m.target == o.me && m.freeze >= 0 && std::hypot(m.ax - p.x, m.ay - p.y) < 6)
          return pilot::Action{m.ax > p.x ? -1. : 1., 0};
    }
    if (o.rules >= 2)
      return pilot::Action{steer(p.x, p.vx, o.kx, o.gx), steer(p.y, p.vy, o.ky, o.gy),
                           p.cd <= 0 && p.energy >= 1.0 && bend < 55 && o.gap > 45, false,
                           !o.inventory.empty() &&
                               (o.inventory[o.me].target >= 0 ||
                                (o.inventory[o.me].item == 9 && !o.inventory[o.me].warp) ||
                                (o.inventory[o.me].item == 4 && o.inventory[o.me].canDrop)) &&
                               (o.tick / o.interval) % 2 == 0};
    return pilot::Action{steer(p.x, p.vx, o.kx, o.gx), steer(p.y, p.vy, o.ky, o.gy),
                         p.energy > 8 && bend < 55, bend > 87, bool(o.battle)};
  });
}
