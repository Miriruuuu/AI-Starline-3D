#pragma once
#include "starline/core.hpp"
namespace star::frost {
inline int tier(int ticks) { return (ticks >= 54) + (ticks >= 120) + (ticks >= 204); }
inline double pull(double kx, double speed) { return clamp(kx * speed * speed * .31, -17., 17.); }
// The wall cushion applies only near the rim. Neutral input still carries
// momentum across the middle, while countersteering gets extra authority.
inline void skate(Player &p, double x, double kx, bool legacy) {
  double push = pull(kx, p.v), edge = clamp((std::abs(p.x) - 6.) / 4., 0., 1.);
  // Compress the outer range for every pilot, including full keyboard input.
  if (!legacy)
    x = x / (1. + 1.5 * std::abs(x));
  double drive = x * (x * p.vx < 0. ? 56. : 42.);
  double spring = p.x * (.36 + edge * 3.9);
  double damping = .58 + edge * 3. + (std::abs(x) < .055 ? .32 : 0.);
  if (!legacy) {
    spring += p.x * .74;
    damping += .42;
  }
  p.vx += (drive - push - spring - damping * p.vx) * dt;
}
template <class Notify>
inline void update(DriftRun &d, const Player &p, double x, double kx, bool frozen, bool legacy, int tick,
                   int &neutral, int *chain, Notify note) {
  if (d.jet)
    --d.jet;
  if (d.link)
    --d.link;
  if (chain && (!frozen || (!d.ticks && !d.link)))
    *chain = 0;
  double push = pull(kx, p.v);
  int side = push > 0 ? 1 : -1;
  // Count real corner load, including a balanced countersteer with near-zero
  // net translation. No credit for steering into the wall or shaking on straights.
  bool loaded = frozen && std::abs(kx) > .0019 && std::abs(push) > 3. && x * side > .075 &&
                p.vx * side < 4.5 && std::abs(p.x) < 10.8 && p.v > 49.;
  if (!legacy)
    loaded = frozen && std::abs(kx) > .0019 && std::abs(push) > 3. && x * side > .075 &&
             std::abs(p.x) < 11.8 && p.v > 49.;
  double pose = loaded   ? side * (.32 + .22 * std::abs(x))
                : frozen ? clamp(.3 * x - p.vx * .015, -.38, .38)
                         : 0.;
  d.yaw += (pose - d.yaw) * .085;
  neutral = !legacy && frozen && d.ticks && std::abs(x) <= .075 ? neutral + 1 : 0;
  if (loaded) {
    if (d.direction && side != d.direction && tier(d.ticks)) {
      if (chain) {
        // Cash out once at the change in curvature. Carry part of the
        // charge into the new arc, but never stack two speed boosts.
        const int rank = tier(d.ticks);
        d.level = rank;
        d.jet = 36 + 20 * rank;
        note("drift_jet", rank);
        ++*chain;
      } else if (tier(d.ticks) == 3) {
        d.level = 3;
        d.jet = 96;
        note("drift_jet", 3);
      }
      note("drift_link", tier(d.ticks));
      d.ticks = d.ticks * 2 / 3;
    } else if (d.direction != side) {
      d.ticks = 0;
      if (d.link && d.direction == -side) {
        if (chain)
          ++*chain;
        d.ticks = d.level * 20;
        note("drift_link", d.level);
      }
    }
    if (chain && d.link && d.direction == side)
      *chain = 0;
    d.link = 0;
    d.direction = side;
    d.gap = 0;
    // Keep integer energy for snapshots. Balanced lines earn a bonus;
    // crossing the lane at speed slows charging without cancelling a slide.
    int before = tier(d.ticks), gain = 1;
    if (!legacy) {
      double speed = std::abs(p.vx);
      if (speed < 5. && std::abs(p.x) < 7.)
        gain += tick % 4 == 0;
      else if (speed > 10. || std::abs(p.x) > 9.5)
        gain = tick % 2 == 0;
      else if (speed > 7.)
        gain = tick % 4 != 0;
    }
    d.ticks = std::min(240, d.ticks + gain);
    if (tier(d.ticks) > before)
      note("drift_tier", tier(d.ticks));
  } else if (d.ticks) {
    ++d.gap;
    // A deliberate return to centre releases quickly. A correction can cross
    // the dead zone without losing the tier already earned.
    int hold = legacy ? 26 : 64;
    if (frozen && d.gap < hold && neutral < 20) {
      if (!legacy && d.gap > 30 && d.gap % 2 == 0 && tier(d.ticks) == tier(d.ticks - 1))
        --d.ticks;
      return;
    }
    int rank = tier(d.ticks);
    if (rank) {
      d.level = rank;
      d.jet = 42 + rank * 26;
      d.link = 62;
      note("drift_jet", rank);
    }
    neutral = d.ticks = d.gap = 0;
  }
}
} // namespace star::frost
