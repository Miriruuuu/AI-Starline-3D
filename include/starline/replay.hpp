#pragma once
#include "core.hpp"
#include <json.hpp>
namespace star {
using J = nlohmann::json;
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE_WITH_DEFAULT(Config, mode, hero, laps, seed, rotation, interval, rules,
                                                assist, contest, strategy)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE_WITH_DEFAULT(Player, i, id, slot, plane, hits, rings, tags, received, bumps,
                                                fuel, burst, burst_mask, perfects, manual_bursts, free_bursts,
                                                fuel_overflow, burst_ticks_total, ricochet_cd, ricochets,
                                                chain, max_chain, chain_timer, on_rail, rail_detach_cd, s, x,
                                                y, v, vx, vy, energy, charge, hit, last, done, cd, shield,
                                                flinch, flash, catchup, boost, brake, lock, prev_boost,
                                                prev_fire, grazing, rail_attached, laps, rail_cov,
                                                rail_granted, rail_done)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE(Shot, owner, s, x, y, vx, vy, life)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE(Event, tick, seq, kind, i, other, value, s, x, y)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE(State, tick, seq, players, shots, contacts)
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
