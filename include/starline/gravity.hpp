#pragma once
#include "core.hpp"

namespace star::gravity {
// Offset in metres from the breach. The lens crosses the forward axis just
// after launch. Ease onto its stable side instead of reversing the controls.
constexpr double entry = 10, danger = 22, limit = 27, end = 840;
constexpr int full = 240, launchTicks = 144, recovery = 108;
inline double ease(double a, double b, double x) {
  double u = clamp((x - a) / (b - a), 0., 1.);
  return u * u * (3. - 2. * u);
}
// Aurora borrows the lens sweep, compressing its 700 m field into 650 m.
constexpr double river = 450, corridor = 1100, capture = 1350;
inline double phase(double offset) { return 140. + (offset - river) * 700. / (corridor - river); }
inline int tier(int energy) { return min(3, energy / 3); }
inline int duration(int energy) { return std::array{launchTicks, 180, 216, 264}[tier(energy)]; }
inline double ceiling(int energy) { return std::array{134., 134., 140., 145.}[tier(energy)]; }
struct Field {
  double x, y, strength, depth, flow;
};
inline Field sample(double s, const Player &p) {
  double a = (156 + 39 * ease(140, 480, s) - 22 * ease(630, end, s)) * tau / 360;
  double x = cos(a), y = sin(a), d = p.x * x + p.y * y;
  double strength = ease(140, 225, s) * (1 - ease(775, end, s));
  return {x, y, strength, d, strength * clamp((d - entry) / (danger - entry), 0., 1.)};
}
inline void aimAurora(const RiftRun &run, double s, const Player &p, const Gate &gate, int style, double &x,
                      double &y) {
  x = y = 0;
  if (style == 1 || run.recoil)
    return;
  if (s < river || s >= corridor - 34 || run.spent) {
    if (gate.mini && (s >= river || s < river - 40)) {
      x = gate.x;
      y = gate.y;
    }
    return;
  }
  auto f = sample(phase(s + 22), p);
  // Leave some pilots room to bank early, others surf until the final bend.
  double release = 765. + (p.i % 4) * 34.;
  double depth = run.charge == full && s >= release ? -8. : (p.i % 2 ? 17. : 19.5);
  double side = (p.i % 4 - 1.5) * 3.;
  x = f.x * depth - f.y * side;
  y = f.y * depth + f.x * side;
}
inline void aim(const RiftRun &run, double s, const Player &p, int style, double &x, double &y) {
  if (s < 100 || s > end + 40)
    return;
  auto f = sample(s + 25, p);
  if (s > 740 || run.recoil || run.spent) {
    x = y = 0;
    return;
  }
  if (style == 1 || (style != 2 && p.i % 3 == 1))
    return;
  double offset = (p.i % 4 - 1.5) * 4.;
  double target = run.charge == full ? -6. : (p.i % 2 ? 17. : 20.);
  x = f.x * target - f.y * offset;
  y = f.y * target + f.x * offset;
}
} // namespace star::gravity
