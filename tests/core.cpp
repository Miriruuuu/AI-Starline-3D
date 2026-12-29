#include "starline/core.hpp"
#include <fstream>
#include <iostream>
#include <memory>
using namespace star;
void require(bool ok, string msg) {
  if (!ok)
    throw std::runtime_error(msg);
}
int main() try {
  Track arc("arc"), wave("wave"), baked("arc", true);
  std::cout << "length " << arc.length << " " << wave.length << " bake diff " << baked.length - arc.length
            << std::endl;
  std::ifstream f("tests/reference.txt");
  int i, prev = -1, hits, rings, bumps, received, rows = 0;
  double s, x, y, v, e;
  Commands c{};
  auto &a = c[0];
  std::unique_ptr<Race> race;
  bool diverged = false;
  double peak = 0;
  while (f >> i >> a.x >> a.y >> a.boost >> a.brake >> a.fire >> s >> x >> y >> v >> e >> hits >> rings >>
         bumps >> received) {
    rows++;
    if (prev != i) {
      Config cfg;
      cfg.mode = i == 5 ? "battle" : "solo";
      race = std::make_unique<Race>(arc, cfg);
      prev = i;
      diverged = false;
    }
    auto &r = *race;
    auto cmd = r.bots();
    cmd[0] = a;
    r.step(cmd);
    auto &p = r.players[0];
    double err = max(hypot(x - p.x, y - p.y), std::abs(s - p.s));
    if (!diverged && (err > .05 || std::abs(v - p.v) > .1 || std::abs(e - p.energy) > .001 ||
                      hits != p.hits || rings != p.rings || bumps != p.bumps || received != p.received)) {
      std::cout << "first diff " << i << " " << r.tick << " " << err << std::endl;
      diverged = true;
      require(i == 5 && r.tick > 300, "reference");
    }
    if (!diverged)
      peak = max(peak, err);
  }
  require(rows == 21600, "samples");
  std::cout << "max matched error " << peak << std::endl;
  for (auto t : {&arc, &wave})
    for (string mode : {"solo", "classic", "battle"})
      for (int k = 0; k < 18; k++) {
        Config cfg;
        cfg.mode = mode;
        cfg.seed = k;
        cfg.rotation = k % 8;
        Race r(*t, cfg);
        while (!r.finished() && r.tick < 36000) {
          r.step(r.bots());
          for (auto &p : r.players)
            require(std::isfinite(p.s + p.v + p.x + p.y) && hypot(p.x, p.y) <= t->radius - 1.24 + 1e-6 &&
                        p.laps.size() <= 3,
                    "bounds");
        }
        require(r.finished(), "stuck");
      }
  Race r(arc);
  r.players.resize(2);
  r.players[1].s = arc.length - .1;
  r.players[1].x = 0;
  r.step({});
  require(r.players[0].bumps == 1, "seam");
  r.players[1].x = 6;
  r.shots.push_back({0, 0, 6, 0, 0, 0, .5});
  r.step({});
  require(r.players[1].received == 1, "shot");
  r.shots.push_back({0, 0, 6, 0, 0, 0, .5});
  r.step({});
  require(r.players[1].received == 1, "shield");
  require(!PilotAction{1, 1, true, true}.valid().boost && PilotAction{NAN, 1}.valid().y == 0, "input");
  // --- Gameplay v2 M1 boundary tests ---
  {
    auto v2act = PilotAction{1, 0, true, true, false}.valid(2);
    require(v2act.boost && !v2act.brake, "v2 brake ignored");

    // 1. Short tap: exact 96-tick burst, +15 kick, 8400 spent + 10 regen
    Config c2;
    c2.mode = "solo";
    c2.rules = 2;
    Race r1(arc, c2);
    r1.players[0].v = 60.;
    Commands cmd{};
    cmd[0].boost = true;
    r1.step(cmd);
    require(r1.players[0].manual_bursts == 1 && r1.players[0].burst == v2_burst_ticks &&
                r1.players[0].fuel == v2_max_fuel - v2_cell + v2_regen && r1.players[0].v > 75.,
            "v2 short tap");
    cmd[0].boost = false;
    for (int k = 1; k < v2_burst_ticks; k++) {
      r1.step(cmd);
      require(r1.players[0].burst == v2_burst_ticks - k && r1.players[0].boost, "v2 burst ticks");
    }
    r1.step(cmd);
    require(r1.players[0].burst == 0 && !r1.players[0].boost, "v2 burst end");

    // 2. Hold boost for 200 ticks: must NOT re-trigger after burst ends
    Race r2(arc, c2);
    r2.players[0].v = 60.;
    cmd[0].boost = true;
    for (int k = 0; k < 200; k++)
      r2.step(cmd);
    require(r2.players[0].manual_bursts == 1 && r2.players[0].burst == 0, "v2 hold no repeat");
    // Release 1 tick, press again -> 2nd ignition
    cmd[0].boost = false;
    r2.step(cmd);
    cmd[0].boost = true;
    r2.step(cmd);
    require(r2.players[0].manual_bursts == 2 && r2.players[0].burst == v2_burst_ticks, "v2 re-press");

    // 3. Empty slot + hold across recharge boundary: no pre-queue
    Race r3(arc, c2);
    r3.players[0].v = 60.;
    r3.players[0].fuel = v2_cell - v2_regen;
    cmd[0].boost = true;
    r3.step(cmd);
    require(r3.players[0].manual_bursts == 0 && r3.players[0].fuel == v2_cell, "v2 empty slot no ignite");
    r3.step(cmd); // still holding even though fuel >= v2_cell now
    require(r3.players[0].manual_bursts == 0, "v2 empty slot no prequeue");
    cmd[0].boost = false;
    r3.step(cmd);
    cmd[0].boost = true;
    r3.step(cmd);
    require(r3.players[0].manual_bursts == 1, "v2 ignite after release");

    // 4. Three separate ignitions + no overlap during active burst
    Race r4(arc, c2);
    r4.players[0].v = 60.;
    for (int n = 0; n < 3; n++) {
      cmd[0].boost = true;
      r4.step(cmd);
      cmd[0].boost = false;
      // Try pressing mid-burst (tick 10): must not consume fuel or refresh burst
      for (int k = 1; k < 10; k++)
        r4.step(cmd);
      int fuelBefore = r4.players[0].fuel;
      int burstBefore = r4.players[0].burst;
      cmd[0].boost = true;
      r4.step(cmd);
      require(r4.players[0].fuel == fuelBefore + v2_regen && r4.players[0].burst == burstBefore - 1,
              "v2 overlap denied");
      cmd[0].boost = false;
      while (r4.players[0].burst > 0)
        r4.step(cmd);
    }
    require(r4.players[0].manual_bursts == 3, "v2 three separate ignitions");

    // 5. Gate boundary, bullseye, and full-slot bullseye
    auto g0 = arc.gates[0];
    auto testGate = [&](double offset, bool expectHit, bool expectPerfect, int startFuel) {
      Race rg(arc, c2);
      rg.players[0].s = g0.s - .2;
      rg.players[0].x = g0.x + offset;
      rg.players[0].y = g0.y;
      rg.players[0].v = 60.;
      rg.players[0].fuel = startFuel;
      rg.step({});
      require(rg.players[0].rings == (expectHit ? 1 : 0), "v2 gate hit boundary");
      require(rg.players[0].perfects == (expectPerfect ? 1 : 0), "v2 gate perfect boundary");
      return rg.players[0];
    };
    testGate(v2_gate_radius + .05, false, false, v2_cell);
    auto edgeP = testGate(v2_gate_radius - .05, true, false, v2_cell);
    require(edgeP.fuel > v2_cell + 980 && edgeP.fuel < v2_cell + 1120, "v2 gate edge reward");
    auto bullP = testGate(v2_bullseye_ratio * v2_gate_radius - .05, true, true, v2_max_fuel);
    require(bullP.fuel == v2_max_fuel && bullP.fuel_overflow > 0 && bullP.burst == v2_burst_ticks &&
                bullP.v <= v2_burst_top,
            "v2 full-slot bullseye");

    // 6. Manual + Gate impulse stacking (both same-tick and gate->manual, capped at v2_stack_top)
    Race rSame(arc, c2);
    rSame.players[0].s = g0.s - .2;
    rSame.players[0].x = g0.x;
    rSame.players[0].y = g0.y;
    rSame.players[0].v = 60.;
    rSame.players[0].fuel = v2_cell * 2;
    cmd[0].boost = true;
    rSame.step(cmd);
    require(rSame.players[0].manual_bursts == 1 && rSame.players[0].rings == 1 &&
                rSame.players[0].perfects == 1 && rSame.players[0].burst_mask == 3 &&
                rSame.players[0].v > 90. && rSame.players[0].v <= v2_stack_top &&
                rSame.players[0].burst == v2_burst_ticks,
            "v2 manual+gate impulse stack");

    // Gate burst followed by manual ignition stacks to burst_mask == 3
    Race rG2M(arc, c2);
    rG2M.players[0].s = g0.s - .2;
    rG2M.players[0].x = g0.x;
    rG2M.players[0].y = g0.y;
    rG2M.players[0].v = 60.;
    rG2M.step({});
    require(rG2M.players[0].burst_mask == 2 && rG2M.players[0].v < 80., "v2 gate burst first");
    cmd[0].boost = true;
    rG2M.step(cmd);
    require(rG2M.players[0].burst_mask == 3 && rG2M.players[0].v > 90. &&
                rG2M.players[0].manual_bursts == 1,
            "v2 gate->manual stack");
    // Second manual press while already stacked must NOT consume fuel
    cmd[0].boost = false;
    rG2M.step(cmd);
    int fuelAfterStack = rG2M.players[0].fuel;
    cmd[0].boost = true;
    rG2M.step(cmd);
    require(rG2M.players[0].fuel == fuelAfterStack + v2_regen && rG2M.players[0].manual_bursts == 1,
            "v2 no double manual stack");

    // 7. Cross-lap full races in v2 solo/classic/battle (no shots in battle!)
    for (string mode : {"solo", "classic", "battle"}) {
      Config cm;
      cm.mode = mode;
      cm.rules = 2;
      cm.seed = 7;
      Race rm(arc, cm);
      while (!rm.finished() && rm.tick < 36000) {
        rm.step(rm.bots());
        require(rm.shots.empty(), "v2 no barrage shots");
        for (auto &p : rm.players)
          require(std::isfinite(p.s + p.v + p.x + p.y) && p.fuel >= 0 && p.fuel <= v2_max_fuel &&
                      p.burst >= 0 && p.burst <= v2_burst_ticks,
                  "v2 bounds");
      }
      require(rm.finished(), "v2 finish");
    }
    std::cout << "v2 M1 tests OK\n";
  }
  std::cout << "108 races OK\n";
  return 0;
} catch (std::exception &e) {
  std::cerr << e.what();
  return 1;
}
