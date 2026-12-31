#pragma once
#include "starline/core.hpp"
namespace star::heaven {
constexpr double start = 1500., chase = 1900., sun = 2200., exit = 2350.;
struct Point {
  double s, x, y;
};
constexpr Point winds[] = {{1550., 0., -4.}, {1670., -4., 1.}, {1800., 4., 3.5}};
inline Point path(double s) {
  double t = clamp((s - chase) / 300., 0., 1.);
  return {s, 6.2 * sin(t * tau), 3.6 * sin(t * tau * 1.5)};
}
inline Point target(double s) {
  if (s < chase) {
    for (auto w : winds)
      if (s < w.s + 18.)
        return w;
    return {chase, 0., 0.};
  }
  return path(s);
}
inline double power(const DragonRun &d) { return 138. + 6. * d.winds + 20. * clamp(d.trail / 270., 0., 1.); }
inline void pace(const DragonRun &d, double s, bool active, double &top, double &accel, double &decel) {
  if (s < chase)
    top = d.lift ? 139. : 94.;
  else if (s < sun)
    top = d.flow ? 142. : 101.;
  else
    top = power(d);
  if (active && s < sun)
    top += 8.;
  accel = 65.;
  decel = 32.;
}
inline void steer(Player &p, const DragonRun &d, double s, PilotAction a) {
  auto q = target(s >= chase ? s + 32. : s);
  double dx = q.x - p.x, dy = q.y - p.y;
  bool wind = s < chase;
  double gain = wind ? 3.3 : s < sun ? 5.4 : 3.6;
  if (s > 1818. && wind)
    gain = 8.;
  if (!wind && s < sun && !d.flow)
    gain = 3.6;
  double kick = wind && d.lift > 38 && s < 1822. ? 40. : 0.;
  double drag = wind ? 3.6 : 4.;
  p.vx += (a.x * 43. + dx * gain - p.vx * drag) * dt;
  p.vy += (a.y * 38. + dy * gain - p.vy * drag + kick) * dt;
}
} // namespace star::heaven
