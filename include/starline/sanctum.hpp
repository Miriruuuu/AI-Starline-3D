#pragma once
#include "core.hpp"

namespace star::sanctum {
// Relative metres. The 500..750 interval is the non-contact escapement gallery.
constexpr double marks[] = {68, 168, 258, 358, 458, 800, 900, 1000, 1100, 1315};
constexpr double reach[] = {.55, .8, .96}, half[] = {.15, .093, .047}, period[] = {36, 12, 4};
constexpr int count = 10;
inline double mark(int k, bool legacy) { return legacy && k == 9 ? 1260. : marks[k]; }
constexpr double omega = tau * 22 / 360;
inline double aperture(int k, double t) { return tau * .25 + omega * t + (marks[k] - marks[0]) * .0014; }
inline double delta(double a) { return std::remainder(a, tau); }
struct Face {
  double hand[3]{}, window;
  int hands;
  bool open;
  double goldRadius;
  int contact(double r, double a, double radius) const {
    if (r < (goldRadius > 0 ? goldRadius : 1.4))
      return -1;
    for (int j = 0; j < hands; ++j)
      if (r <= reach[j] * radius && std::abs(delta(a - hand[j])) <= half[j])
        return j;
    return -1;
  }
};
inline Face face(int k, double t, bool legacy = false) {
  double dir = k % 2 ? -1. : 1.;
  Face f{};
  f.hands = k < 2 ? 1 : k < 5 ? 2 : 3;
  f.open = k == 9 && (legacy ? fmod(t, 8.) < 3. : fmod(t, 6.) < 2.);
  f.goldRadius = k != 9 ? 0. : legacy ? (f.open ? 5. : 0.) : (f.open ? 7. : 4.);
  f.window = !legacy ? aperture(k, t) : k * 1.04719755 + dir * (v2_axle_gear_omega * t + tau * .25);
  for (int j = 0; j < f.hands; j++) {
    double rate = tau / period[j];
    if (k == 9) {
      double duration = legacy ? 5. : 4.;
      double u = max(0., fmod(t, legacy ? 8. : 6.) - (legacy ? 3. : 2.)),
             ramp = max(0., (u - duration + 2.) * .5);
      f.hand[j] = tau * .25 - rate * u - ((j + 1) * tau - rate * duration) * ramp * ramp;
    } else {
      double speed = k < 5 ? 1. : .85 + .1 * (k - 5);
      f.hand[j] = k * 1.79 + j * 2.094395102 + dir * rate * speed * t;
    }
  }
  return f;
}
// Bounded tangential guidance. The pilot retains full radial freedom and can steer out.
inline void guide(Player &p, double offset, double time, double bend) {
  for (int k = 0; k < 9; k++) {
    double gap = marks[k] - offset;
    if (gap <= 0)
      continue;
    if (gap > 70)
      return;
    double r = hypot(p.x, p.y);
    if (r < 1.6)
      return;
    double eta = gap * bend / max(30., p.v);
    double a = atan2(p.y, p.x), error = delta(aperture(k, time + eta) - a);
    double weight = clamp((1.25 - std::abs(error)) / .48, 0., 1.) * clamp((70. - gap) / 25., 0., 1.);
    double impulse = dt * weight * clamp(2.6 * r * error, -12., 12.);
    p.vx -= sin(a) * impulse;
    p.vy += cos(a) * impulse;
    return;
  }
}
inline void aim(const Zone &z, const Player &p, double s, double now, double radius, double &x, double &y) {
  for (int k = 0; k < count; k++) {
    double d = z.s0 + marks[k] - s;
    if (d < 0)
      continue;
    if (d > 110.)
      break;
    auto f = face(k, now + d / max(45., p.v));
    if (k == 9) {
      x = y = 0;
      return;
    }
    // Prefer the nearest clear portion of the moving window with clearance for tracking error.
    double best = 1e9;
    for (double r : {7., 11., 14.})
      for (double offset : {0., -.29, .29}) {
        double a = f.window + offset, cost = hypot(p.x - r * cos(a), p.y - r * sin(a)) + 8 * std::abs(offset);
        for (int j = 0; j < f.hands; j++)
          if (r < radius * reach[j] + .65 && std::abs(delta(a - f.hand[j])) < half[j] + .13)
            cost += 32;
        if (cost < best) {
          best = cost;
          x = r * cos(a);
          y = r * sin(a);
        }
      }
    return;
  }
  x *= .35;
  y *= .35;
}
} // namespace star::sanctum