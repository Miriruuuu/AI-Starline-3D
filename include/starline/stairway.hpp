#pragma once
#include "starline/core.hpp"
namespace star::sky {
constexpr double crest = 650., skim = 1050., end = 1500.;
// Signed clearance is measured in the local track frame, shared with the shader.
inline double deck(double s, double x, double t) {
  double f = clamp((s - 870.) / 180., 0., 1.);
  return -16. + 10. * f * f * (3. - 2. * f) + .68 * sin(s * .034 + t * .9 + x * .12) +
         .32 * sin(s * .081 - t * 1.25 - x * .24);
}
// Cloud rollers. Mirror these profiles in stairway.js. Broad shoulders allow
// a shallow carve without taking the jump. The far side falls away rapidly.
constexpr double lips[] = {1140., 1340.};
inline double smooth(double x) {
  x = clamp(x, 0., 1.);
  return x * x * (3. - 2. * x);
}
inline double roller(double s, double x) {
  int i = s < 1240. ? 0 : 1;
  double d = s - lips[i];
  double side = 1. - smooth((std::abs(x - (i ? 4.5 : 0.)) - (i ? 2. : 4.5)) / 5.);
  return side * (i ? 4.2 : 3.4) * smooth((d + 56.) / 56.) * (1. - smooth(d / 22.));
}
inline double surface(double s, double x, double t) {
  double bank = -16. + 10. * smooth((s - 870.) / 180.);
  return bank + .16 * (deck(s, x, t) - bank) + roller(s, x);
}
inline void surf(Player &p, CloudRun &run, double s, double ds, double time, double input, int pull) {
  // Release with a deliberate upward input, not the short perfect-pull gesture.
  if (input > .36 && pull <= 90) {
    run.riding = false;
    run.airborne = false;
    double lift = clamp((input-.36)/.64,0.,1.);
    double target = 1. + 7.5*lift;
    p.vy += ((target-p.y)*12. - 6.5*p.vy)*dt;
    return;
  }
  if (run.airborne) {
    p.vy -= (72. + 10. * max(0., -input)) * dt;
    return;
  }
  const double ahead = s + ds, x = p.x + p.vx * dt;
  double base = surface(ahead, x, time + dt);
  double gap = 1.55 - .55 * clamp(-input * 1.6, 0., 1.);
  double target = base + gap;
  // Follow the long slope directly, suppress the high-frequency chop.
  double slope = (base - surface(s, p.x, time)) / dt;
  double desired = clamp(slope, -6., 17.) + clamp((target - p.y) * 6., -14., 14.);
  p.vy += (desired - p.vy) * min(1., dt * 18.);
  p.vy = max(p.vy, min(22., (base + .82 - p.y) / dt));
}
inline void pace(double s, double h, double input, int pull, bool boost, double &top, double &accel,
                 double &decel) {
  if (s < crest) {
    if (!boost)
      top = min(top, 60.);
    return;
  }
  accel = 42.;
  decel = 32.;
  if (pull < 0) {
    top = 54.;
    decel = 155.;
  } else if (pull > 0) {
    top = 166.;
    accel = 85.;
  } else if (s < skim) {
    top = clamp(90. - 63. * input, 72., 153.);
    if (input < -.3)
      accel = 55.;
  } else {
    top = h < 0. ? 55. : h < 1. ? 146. : h < 4. ? 134. - 6. * h : h < 8. ? 110. - 9. * (h - 4.) : 70.;
    if (boost)
      top += 8.;
    decel = h < 0. ? 115. : 49.;
  }
}
// A broad cushion follows the mean cloud bank. Short waves still brush the
// craft and affect its wake, without feeding every crest back into the camera.
inline void glide(Player &p, double s, double h, double input, int pull) {
  if (s < skim && !pull) {
    double target = clamp(-1. + 10. * input, -9., 9.);
    p.vy += ((target - p.y) * 12. - p.vy * 6.5) * dt;
    return;
  }
  double f = clamp((s - 870.) / 180., 0., 1.);
  double bank = -16. + 10. * f * f * (3. - 2. * f);
  double wave = p.y - h - bank;
  double stick = pull > 90 ? 0. : input;
  double lift = clamp((stick - .12) / .88, 0., 1.);
  double clearance = 1.65 - .67 * clamp(-stick * 1.8, 0., 1.) + 9. * lift * lift;
  if (pull < 0)
    clearance = 2.;
  double target = bank + clearance + .16 * wave;
  // Critically damp the transition from dive to skim.
  double rate = s < skim || pull < 0 ? 7. : 5.5;
  p.vy += ((target - p.y) * rate * rate - 2. * rate * p.vy) * dt;
}

inline void steer(Player &p, double s, double h, double input, int pull) {
  // Stay steerable at full dive. Near the surface, ground effect catches a neutral stick.
  if (s < crest)
    return;
  double target = clamp(-1. + 10. * input, -9., 9.);
  if (pull < 0)
    target = p.y + 3. - h;
  else if (pull > 90)
    target = p.y + 2. - h;
  else if (pull > 0 || s >= skim)
    target = p.y + clamp(2. + input * 9., -2., 11.) - h;
  double k = s < skim && !pull ? 12. : 24.;
  p.vy += ((target - p.y) * k - p.vy * (k == 12. ? 6.5 : 8.5)) * dt;
}
} // namespace star::sky
