// Read-only timing probe for docs/TRACKS.md. Uses the arena's built-in drivers.
#include "starline/drivers.hpp"
#include <iomanip>
#include <iostream>

using namespace star;

int main(int argc, char **argv) try {
  if (argc < 2)
    throw std::runtime_error("usage: track-timing <track-id> [...]");
  std::cout << "track,mode,finish_s,lap_s,stage_m,stage_s,stage_distance_pct,stage_time_pct\n"
            << std::fixed << std::setprecision(2);
  for (int i = 1; i < argc; ++i) {
    Track tr(argv[i]);
    // Merge touching or overlapping zones to count each metre only once.
    auto zones = tr.zones;
    std::sort(zones.begin(), zones.end(), [](const Zone &a, const Zone &b) { return a.s0 < b.s0; });
    vector<Zone> spans;
    for (const auto &z : zones) {
      if (spans.empty() || spans.back().s1 < z.s0)
        spans.push_back(z);
      else
        spans.back().s1 = max(spans.back().s1, z.s1);
    }
    double metres = 0;
    for (const auto &z : spans)
      metres += z.s1 - z.s0;
    for (string mode : {"classic", "battle"}) {
      Config c;
      c.rules = 2;
      c.contest = true;
      c.assist = false;
      c.mode = mode;
      double total = 0, stage = 0;
      int finishers = 0;
      for (c.seed = 0; c.seed < 4; ++c.seed) {
        for (c.rotation = 0; c.rotation < 8; ++c.rotation) {
          Race race(tr, c);
          Tape tape(race);
          Drivers drivers(tape, {});
          while (!race.finished() && race.tick < 120000) {
            for (const auto &p : race.players)
              if (!p.done && tr.zoneAt(p.s))
                stage += dt;
            race.step(drivers.decide(race, tape));
          }
          if (!race.finished())
            throw std::runtime_error(tr.id + " DNF");
          for (const auto &p : race.players) {
            total += p.done;
            ++finishers;
          }
        }
      }
      std::cout << tr.id << ',' << mode << ',' << total / finishers << ',' << total / finishers / c.laps
                << ',' << metres << ',' << stage / finishers / c.laps << ',' << 100 * metres / tr.length
                << ',' << 100 * stage / total << '\n';
    }
  }
} catch (const std::exception &e) {
  std::cerr << e.what() << '\n';
  return 1;
}
