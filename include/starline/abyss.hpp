#pragma once
#include "starline/core.hpp"
namespace star::sea {
constexpr double start = 1900., eye = 2250., exit = 2650.;
constexpr double x[] = {4., 0., -4.}, y[] = {-1., 4., 0.};
inline double launch(int i) { return start + i * 110.; }
// The crest runs ahead of the rider. Each pilot has their own wake clock.
inline double front(int i, int ticks) { return launch(i) + 43. + ticks * dt * 24.; }
inline void aim(double s, const auto &p, double &tx, double &ty) {
  if (s < eye - 36.) {
    int i = clamp(int((s-start+36.)/110.),0,2);
    tx=x[i]; ty=y[i];
  } else {
    double r=hypot(p.x,p.y);
    double nx=r>.2?p.x/r:1., ny=r>.2?p.y/r:0.;
    tx=nx*6.+ny*2.4; ty=ny*6.-nx*2.4;
  }
}
inline void current(auto &p, AbyssRun &a, double s) {
  double r=hypot(p.x,p.y), nx=r>.01?p.x/r:1., ny=r>.01?p.y/r:0.;
  double spin=ny*p.vx-nx*p.vy, radial=nx*p.vx+ny*p.vy;
  double k=clamp((s-eye)/30.,0.,1.)*clamp((exit-s)/35.,0.,1.);
  double target=std::min(14.,r*1.92);
  double turn=clamp((target-spin)*3.8,-42.,42.);
  double pull=clamp((6.4-r)*4.-radial*1.8-std::min(35.,spin*spin/std::max(2.,r)),-46.,34.);
  if(a.recovery) --a.recovery;
  if(r<2.2 && !a.recovery && k>.3) {
    a.recovery=74;
    p.v=std::max(39.,p.v-14.);
    p.vx+=nx*10.; p.vy+=ny*10.;
  }
  p.vx+=k*(nx*pull+ny*turn)*dt;
  p.vy+=k*(ny*pull-nx*turn)*dt;
}
inline double speed(const auto &p) {
  double r=hypot(p.x,p.y);
  double spin=(p.y*p.vx-p.x*p.vy)/std::max(1.,r);
  double band=clamp(std::min((r-2.3)/2.,(11.6-r)/5.),0.,1.);
  return 65.+band*(25.+39.*clamp(spin/9.,0.,1.))+clamp(spin*2.,-20.,0.);
}
} // namespace star::sea
