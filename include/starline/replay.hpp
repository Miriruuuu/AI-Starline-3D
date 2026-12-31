#pragma once
#include "core.hpp"
#include <json.hpp>
namespace star {
using J = nlohmann::json;
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE_WITH_DEFAULT(Gate, s, x, y, radius, mini)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE(RailKey, f, a)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE(Rail, id, kind, s0, s1, depth_min, depth_max, half_angle, gate, keys)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE_WITH_DEFAULT(Zone, id, kind, s0, s1, param)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE_WITH_DEFAULT(Config, mode, hero, laps, seed, rotation, interval, rules,
                                                assist, contest, strategy, legacySanctum, legacyRift, legacyCores, legacySky, legacyGlide, legacyDrift)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE_WITH_DEFAULT(TrailPoint, tick, seq, s, x, y)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE_WITH_DEFAULT(Player, i, id, slot, plane, hits, rings, tags, received, bumps,
                                                fuel, burst, burst_mask, burst_seq, perfects, manual_bursts,
                                                free_bursts, fuel_overflow, burst_ticks_total, ricochet_cd,
                                                ricochets, chain, max_chain, chain_timer, on_rail,
                                                rail_detach_cd, draft_target, draft_seq, draft_ticks,
                                                draft_cd, slingshots, s, x, y, v, vx, vy, energy, charge, hit,
                                                last, done, cd, shield, flinch, flash, catchup, boost, brake,
                                                lock, prev_boost, prev_fire, grazing, rail_attached, laps,
                                                rail_cov, rail_granted, rail_done, draft_used, trail)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE(Shot, owner, s, x, y, vx, vy, life)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE(Event, tick, seq, kind, i, other, value, s, x, y)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE(Capsule, s, x, y, item)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE(Mine, id, owner, born, index, s, x, y)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE(Inventory, item, warp, collected)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE(Seeker, id, owner, target, born, freeze, s, x, y, ax, ay, path)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE_WITH_DEFAULT(RiftRun, charge, recoil, flight, spent)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE_WITH_DEFAULT(StarRun, streak, flow, dock)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE_WITH_DEFAULT(AbyssRun, beat, age, rides, assist, eddy, recovery)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE_WITH_DEFAULT(DriftRun, ticks, gap, direction, jet, level, link, yaw)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE_WITH_DEFAULT(DragonRun, winds, lift, trail, flow)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE_WITH_DEFAULT(CloudRun, riding, airborne, splash)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE_WITH_DEFAULT(State, tick, seq, players, shots, contacts, inventory, seekers, mines, windowRun, bestWindowRun, rift, stars, starEnergy, swimRun, bubbleTicks, abyss, resonance, jet, skyPull, clouds, dragon, drift, driftNeutral, driftChain)
J snapshot(const Race &);
struct Tape {
  Config cfg;
  string track, digest;
  vector<Commands> inputs;
  vector<State> keys;
  vector<Event> events;
  J result;
  J faults = J::array(), roster = J::array();
  explicit Tape(const Race &);
  explicit Tape(string path);
  void save(string path) const;
  void advance(Race &, const Commands &);
  void seek(Race &, int tick) const;
  void verify(const Track &) const;
  int size() const { return int(inputs.size()); }
};
} // namespace star
