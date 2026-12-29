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
    if (o.rules >= 2)
      return pilot::Action{steer(p.x, p.vx, o.kx, o.gx), steer(p.y, p.vy, o.ky, o.gy),
                           p.cd <= 0 && p.energy >= 1.0 && bend < 55 && o.gap > 45, false, false};
    return pilot::Action{steer(p.x, p.vx, o.kx, o.gx), steer(p.y, p.vy, o.ky, o.gy),
                         p.energy > 8 && bend < 55, bend > 87, bool(o.battle)};
  });
}
