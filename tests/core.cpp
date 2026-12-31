#include "starline/core.hpp"
#include "starline/sanctum.hpp"
#include "starline/gravity.hpp"
#include "starline/abyss.hpp"
#include "starline/stairway.hpp"
#include "starline/ascension.hpp"
#include <fstream>
#include <iostream>
#include <memory>
using namespace star;
void require(bool ok, string msg) {
  if (!ok)
    throw std::runtime_error(msg);
}
int main() try {
  {
    Track track("frostheim-waltz");
    Config cfg;
    cfg.mode="solo";
    cfg.rules=2;
    require(track.length>3900 && track.squeeze(2850,1.)==0., "expanded frozen canyon");
    for (int level=1;level<=3;++level) {
      Race r(track,cfg);
      auto &p=r.players[0];
      auto &d=r.drift[0];
      p.s=985.;
      p.v=90.;
      d.ticks=level==1 ? 66 : level==2 ? 150 : 220;
      d.direction=1;
      const int carry=d.ticks*2/3;
      Commands cmd{};
      cmd[0].x=-1.;
      r.step(cmd);
      require(d.jet==36+20*level && d.level==level && d.ticks>=carry && r.driftChain[0]==1,
              "all tiers fire and carry at a real reversal");
      for(int i=0;i<48;++i) {
        cmd[0].x=-cmd[0].x;
        r.step(cmd);
      }
      require(r.driftChain[0]==1 && d.jet==36+20*level-48,"no farming with steering jitter");
      for(int i=0;i<100;++i) r.step({});
      require(!r.driftChain[0],"broken drift clears streak");
    }
  }
  {
    Track ice("frostheim-drift");
    Config cfg;
    cfg.mode = "solo";
    cfg.rules = 2;
    Race r(ice,cfg);
    auto &p = r.players[0];
    p.s=751.;
    p.v=79.;
    Commands input{};
    for(int i=0;i<210;++i){
      input[0].x=.27;
      r.step(input);
    }
    require(r.drift[0].ticks>=204 && ice.squeeze(785., 1.)==0., "ice sustained drift");
    for(int i=0;i<72;++i) r.step({});
    require(r.drift[0].jet && r.drift[0].level==3 && p.v>110., "ice rainbow release");
    Race rescue(ice,cfg);
    auto &q = rescue.players[0];
    q.s=765.;
    q.v=79.;
    input[0].x=1.;
    for(int i=0;i<108;++i) rescue.step(input);
    auto &slide=rescue.drift[0];
    int earned=slide.ticks;
    require(earned>=54 && q.x<11., "full steering still charges on ice");
    input[0].x=-1.;
    for(int i=0;i<36;++i) rescue.step(input);
    require(slide.ticks>=54 && slide.ticks<earned && !slide.jet, "correction preserves tier");
    for(int i=0;i<8;++i) rescue.step({});
    require(!slide.jet && slide.ticks>=54, "crossing neutral does not release");
    input[0].x=.5;
    for(int i=0;i<10;++i) rescue.step(input);
    require(!slide.gap && !slide.jet && slide.ticks>=earned, "drift resumes after rescue");
    for(int i=0;i<20;++i) rescue.step({});
    require(slide.jet && !slide.ticks, "intentional neutral releases drift");
    Race idle(ice,cfg);
    idle.players[0].s=550.;
    for(int i=0;i<3000 && idle.players[0].s<2300.;++i){
      idle.step({});
      require(!idle.drift[0].ticks && !idle.drift[0].jet, "no automatic drift bonus");
    }
  }
  {
    Track track("celestial-dragon");
    require(track.at(2200.).c.y - track.at(1500.).c.y > 230., "celestial ascent");
    require(track.squeeze(1800., 1.) == 0., "wind wells stay open");
    Config cfg;
    cfg.mode = "solo";
    cfg.rules = 2;
    for (bool follow : {false,true}) {
      Race r(track,cfg);
      auto &p=r.players[0];
      p.s=1501.;
      p.y=-5.;
      p.v=149.;
      for (int i=0;i<1500 && p.s<2200.;++i) {
        Commands cmd{};
        if(follow){
          auto q=heaven::target(p.s+(p.s>1850.?46.:0.));
          cmd[0].x=clamp((q.x-p.x)*.16-p.vx*.05,-.45,.45);
          cmd[0].y=clamp((q.y-p.y)*.16-p.vy*.05,-.45,.45);
        }
        r.step(cmd);
      }
      auto &d=r.dragon[0];
      require(d.winds==3 && p.s>=2200. && p.v>=165., "wind chain to sun");
      require(d.trail>(follow?270.:130.) && d.trail<=300.001,"dragon wake distance");
      require(p.v==heaven::power(d),"sun impulse");
    }
    Race miss(track,cfg);
    auto &p=miss.players[0];
    p.s=1549.9;
    p.v=105.;
    p.x=9.;
    miss.step({});
    require(!miss.dragon[0].winds && p.v>100.,"miss wind safely");
    p.s=2199.9;
    miss.step({});
    require(p.v==138.,"base sun launch");
  }
  {
    Track track("celestial-stairway");
    require(track.at(650.).c.y - track.at(1050.).c.y > 240., "real sky drop");
    require(track.squeeze(1050., 1.) == 0., "clear cloud deck");
    Config cfg;
    cfg.rules = 2;
    cfg.mode = "solo";
    for (double stick : {0., -1.}) {
      for (double line : {-5.,4.5}) {
        Race r(track,cfg);
        auto &p=r.players[0];
        p.s=650.;
        p.v=60.;
        int jumps=0, lands=0;
        for(int i=0;i<1600 && p.s<1490.;i++) {
          Commands cmd{};
          cmd[0].y=stick;
          if(p.s>=1150.)cmd[0].x=clamp((line-p.x)*.2-p.vx*.08,-.75,.75);
          bool air=r.clouds[0].airborne;
          r.step(cmd);
          require(r.skyPull[0]==0,"automatic catch without perfect pull or sink");
          jumps+=!air && r.clouds[0].airborne;
          lands+=air && !r.clouds[0].airborne;
        }
        require(p.s>=1490. && r.clouds[0].riding && jumps==(line<0?1:2) && lands==jumps,"surf line and landing");
      }
    }
    {
      Race r(track, cfg);
      auto &p = r.players[0];
      p.s = 940.;
      p.v = 140.;
      p.y = -8.;
      Commands cmd{};
      cmd[0].y = .6;
      r.step(cmd);
      require(r.skyPull[0] > 0 && r.clouds[0].riding, "perfect pull still rewarded");
      for (int i=0; i<125; ++i) r.step(cmd);
      require(!r.clouds[0].riding && p.y > 0., "deliberate climb");
      for (int i=0; i<170; ++i) r.step({});
      require(r.clouds[0].riding && p.y < -2., "neutral recapture");
    }
    cfg.legacyGlide = true;
    // A held dive must not bounce repeatedly after a missed or successful pull.
    for (bool lift : {false, true}) {
      for (int phase = 0; phase < 12; ++phase) {
        Race r(track, cfg);
        r.tick = phase * 75;
        auto &p = r.players[0];
        p.s = 650.;
        p.v = 60.;
        int falls = 0;
        for (int i = 0; i < 1600 && p.s < 1490.; ++i) {
          Commands cmd{};
          cmd[0].y = lift && p.s >= 950. && p.s < 995. ? .6 : -1.;
          bool clear = r.skyPull[0] >= 0;
          r.step(cmd);
          falls += clear && r.skyPull[0] < 0;
        }
        require(p.s >= 1490. && falls == (lift ? 0 : 1), "stable held dive");
      }
    }
    for (int mode = 0; mode < 3; ++mode) {
      Race r(track, cfg);
      auto &p = r.players[0];
      p.s = 650.;
      p.v = 60.;
      bool sank = false, lifted = false;
      for (int i = 0; i < 1500 && p.s < 1440.; ++i) {
        Commands cmd{};
        if (mode && !sank && !lifted)
          cmd[0].y = mode == 1 && p.s >= 960. ? .5 : -1.;
        r.step(cmd);
        sank |= r.skyPull[0] < 0;
        lifted |= r.skyPull[0] > 0;
      }
      require(p.s >= 1440. && p.y > sky::deck(p.s,p.x,r.time()), "neutral ground effect");
      require(lifted == (mode == 1) && sank == (mode == 2), "neutral, pull and recovery");
    }
  }
  {
    Track track("atlantis-poseidon");
    Config cfg;
    cfg.rules = 2;
    cfg.mode = "solo";
    Race r(track, cfg);
    auto &p = r.players[0];
    p.s = 2649.95;
    p.v = 100.;
    p.x = 6.;
    p.vy = -10.;
    r.abyss[0].eddy = 89;
    r.step({});
    require(r.resonance[0] == 2 && !r.jet[0], "carry spiral power into temple");
    r.resonance[0] = 29;
    for (int i = 16; i < 22; ++i) {
      auto gate = r.gates[i];
      p.s = gate.s - .1;
      p.x = gate.x;
      p.y = gate.y;
      p.vx = p.vy = 0.;
      r.step({});
    }
    require(r.resonance[0] == 30 && p.rings == 6, "six rising pulses with power cap");
    p.s = 2899.9;
    r.step({});
    require(p.v == 154. && r.jet[0] == 132, "full tidal jet");
    p.s = track.length - .1;
    r.step({});
    require(!r.jet[0] && !r.resonance[0], "new lap resets temple");
    p.s = track.length + 2899.9;
    p.v = 39.;
    r.step({});
    require(p.v == 124. && r.jet[0] == 72, "missed rings do not lock exit");
  }
  {
    Track track("atlantis-abyss");
    Config cfg;
    cfg.rules = 2;
    cfg.mode = "solo";
    Race r(track, cfg);
    auto &p = r.players[0];
    auto &a = r.abyss[0];
    for (int i = 0; i < 3; ++i) {
      p.s = sea::front(i, 0) - .1;
      p.x = i == 1 ? -10. : sea::x[i];
      p.y = sea::y[i];
      p.vx = p.vy = 0.;
      p.v = 80.;
      r.step({});
      require(a.beat == i + 1 && a.rides == (i == 1 ? 0 : 1), "moving crest hit and miss");
      require(i == 1 ? p.v < 100. : p.v == 136., "wave reward");
    }
    p.s = 2310.;
    p.x = p.y = p.vx = p.vy = 0.;
    r.step({});
    require(a.recovery && p.vx > 0., "vortex ejects at origin");
    p.x = 6.;
    p.vy = -10.;
    double fast = sea::speed(p);
    p.vy = 10.;
    require(fast > 120. && sea::speed(p) < 80., "clockwise current");
    p.vy = -10.;
    p.vx = 0.;
    a.eddy = 89;
    r.step({});
    require(a.eddy == 90, "spiral credit");
    p.s = 2649.95;
    r.step({});
    require(!a.beat && !a.eddy && !a.recovery, "surfacing clears wake");
  }
  {
    Track track("atlantis-tide");
    Config cfg;
    cfg.rules = 2;
    cfg.mode = "solo";
    Race r(track, cfg);
    auto &p = r.players[0];
    p.s = 1100.;
    p.v = 80.;
    for (int i = 0; i < 60; ++i) r.step({});
    require(p.v == 39. && track.squeeze(1250., 0.) == 0., "submerged cruise");
    auto cross = [&](int gate, double error) {
      auto g = r.gates[gate];
      p.s = g.s - .1;
      p.x = g.x + error;
      p.y = g.y;
      p.vx = p.vy = 0.;
      p.v = 39.;
      r.step({});
    };
    cross(4, 0.);
    require(p.v == 124. && r.swimRun[0] == 1, "water impulse");
    for (int i = 0; i < 65; ++i) r.step({});
    require(p.v > 39. && p.v < 95., "water coast");
    cross(5, 0.);
    cross(6, 0.);
    require(r.swimRun[0] == 3 && r.bubbleTicks[0] == 90, "cavitation");
    cross(7, 8.);
    require(r.swimRun[0] == 0 && p.v == 39., "miss keeps cruise");
    cross(8, 5.8);
    require(p.v == 106., "edge recovery");
    cross(15, 0.);
    p.s = 1899.9;
    r.step({});
    require(!r.swimRun[0] && !r.bubbleTicks[0] && p.v > 100., "surface retains momentum");
  }
  {
    Track track("horizon-rift");
    Config cfg;
    cfg.rules = 2;
    cfg.mode = "solo";
    Race r(track, cfg);
    auto &p = r.players[0];
    auto &run = r.rift[0];
    auto set = [&](double d, double speed = 0.) {
      p.s = 1500.;
      auto f = gravity::sample(400., p);
      p.x = d * f.x;
      p.y = d * f.y;
      p.vx = speed * f.x;
      p.vy = speed * f.y;
    };
    p.v = 66;
    set(19);
    r.step({});
    require(run.charge == 2 && p.v > 66 && p.vx < 0, "gravity pull and charge");
    set(23);
    r.step({});
    require(run.charge == 6, "deep current");
    set(9, -10);
    r.step({});
    require(!run.flight && !run.charge, "early exit");
    run.charge = 240;
    set(10.01, -10);
    r.step({});
    require(run.spent && run.flight == 144 && p.v >= 124 && p.chain == 1, "gravity release");
    set(19);
    r.step({});
    require(!run.charge && p.v > 124, "no double cash out");
    set(27, 8);
    r.step({});
    require(!run.flight && !p.chain && p.v <= 38 && run.recoil == 108 && p.vx > 25, "overload");
    set(28);
    r.step({});
    require(run.recoil == 107, "overload immunity");
    Commands held{};
    held[0].x = -1;
    for (int i = 0; i < 106; ++i)
      r.step(held);
    require(gravity::sample(p.s - 1100, p).depth < 15 && !run.charge, "safety pull defeats held input");
    p.s = track.length - .01;
    p.plane = 3;
    r.step({});
    require(!run.spent && !run.recoil, "new lap resets gravity");
  }
  {
    Track t("horizon-rift");
    Config c;
    c.rules = 2;
    c.mode = "solo";
    Race r(t, c);
    auto &p = r.players.front();
    auto &stars = r.stars[0];
    for (int i = 0; i < 7; i++) {
      auto g = r.gates[4 + i];
      p.s = g.s - .1;
      p.x = g.x + (i == 6 ? 7. : 0.);
      p.y = g.y;
      p.v = 80;
      p.vx = p.vy = 0;
      r.step({});
      require(stars.streak == (i == 6 ? 0 : i + 1), "consecutive stars");
      require((stars.flow > 0) == (i >= 5), "sixth star flow");
    }
    for (int i = 0; i < 3; ++i) {
      Race dock(t, c);
      auto &q = dock.players[0];
      q.s = 2099.9;
      q.v = 80;
      q.x = i == 1 ? 6 : 0;
      q.vx = i == 2 ? 20 : 0;
      dock.step({});
      require((dock.stars[0].dock > 0) == (i == 0), "capture position and heading");
      require((q.v > 90) == (i == 0), "capture kick");
      dock.step({});
      require(dock.stars[0].dock == (i == 0 ? 95 : 0), "single plane reward");
    }
  }
  {
    Track t("horizon-aurora");
    Config c;
    c.rules = 2;
    c.mode = "solo";
    Race r(t, c);
    auto &p = r.players.front();
    auto &bank = r.starEnergy[0];
    for (int i = 0; i < 12; i++) {
      auto g = r.gates[i + 4];
      p.s = g.s - .1;
      p.x = g.x + (i == 2 ? 9. : 0.);
      p.y = g.y;
      p.vx = p.vy = 0;
      p.v = 96;
      r.step({});
      require(bank == min(9, i + 1 - (i >= 2)), "persistent star bank");
    }
    p.s = 1549.8;
    r.step({});
    require(!r.stars[0].streak && !r.stars[0].flow && bank == 9, "separate river");
    for (int k = 0; k < 4; ++k) {
      Race lap(t, c);
      auto &q = lap.players[0];
      lap.starEnergy[0] = 3 * k;
      lap.rift[0].charge = 240;
      q.s = 2000;
      q.v = 90;
      auto f = gravity::sample(gravity::phase(900.), q);
      q.x = 10.01 * f.x;
      q.y = 10.01 * f.y;
      q.vx = -10 * f.x;
      q.vy = -10 * f.y;
      lap.step({});
      require(lap.rift[0].flight == std::array{144, 180, 216, 264}[k] &&
                  q.v == std::array{124., 124., 130., 135.}[k],
              "energy tiers");
    }
    p.s = 2213.95;
    p.x = p.y = p.vx = p.vy = 0;
    p.v = 140;
    bank = 3;
    r.rift[0].flight = 12;
    r.step({});
    require(bank == 3 && r.stars[0].streak == 1 && p.v > 130, "aurora preserves sling");
    p.plane = 3;
    p.s = t.length - .1;
    r.step({});
    require(bank == 0, "bank clears on lap");
    Race bridge(t, c);
    auto &q = bridge.players[0];
    q.s = 2434.8;
    q.v = 105;
    bridge.stars[0].streak = 5;
    bridge.step({});
    require(bridge.stars[0].flow == 300 && q.chain_timer == 300, "last golden core");
    for (int i = 0; i < 300 && q.s < 2650; i++)
      bridge.step({});
    require(q.s >= 2650 && !bridge.stars[0].flow && bridge.stars[0].dock && q.chain == 2,
            "connected perfect dock");
  }
  {
    Track cathedral("clockwork-sanctum");
    const auto &z = cathedral.zones.front();
    require(z.s1 - z.s0 == 1350 && cathedral.squeeze(.55 * cathedral.length, 0.) == 0., "gallery clearance");
    Config cfg;
    cfg.rules = 2;
    cfg.mode = "solo";
    auto cross = [&](int k, int tick, double r, double angle, int best = 0) {
      Race race(cathedral, cfg);
      auto &p = race.players[0];
      race.tick = tick;
      race.bestWindowRun[0] = best;
      p.s = z.s0 + sanctum::marks[k] - .2;
      p.v = 60;
      p.x = r * cos(angle);
      p.y = r * sin(angle);
      p.fuel = 0;
      race.step({});
      return p;
    };
    for (int j = 0; j < 3; j++) {
      auto f = sanctum::face(5, 0.);
      auto p = cross(5, 0, 7., f.hand[j]);
      require(p.hits == 1 && std::abs(p.v - (j == 0 ? 36. : j == 1 ? 48. : 54.)) < .01, "hand penalty");
      require(f.contact(17 * sanctum::reach[j] + .05, f.hand[j], 17.) < 0, "clear tip");
    }
    require(sanctum::face(0, 0).hands == 1 && sanctum::face(2, 0).hands == 2, "hand progression");
    auto f = sanctum::face(0, 0.);
    require(cross(0, 0, 8., f.window).burst == 54, "steam window");
    require(cross(9, 720, 6.9, 0.).burst == 180 && cross(9, 360, 0., 0.).burst == 72, "midnight cycle");
    require(cross(0, 0, 8., f.window + .76).burst == 54 && cross(0, 0, 8., f.window + .82).burst == 0,
            "90 degree window");
    require(cross(9, 240, 3.9, tau / 4).hits == 0 && cross(9, 240, 0., 0.).burst == 72, "permanent gold");
    require(cross(9, 720, 2., 0., 6).burst == 216 && cross(9, 420, 2., 0., 6).burst == 108, "streak reward");
    require(cross(9, 239, 6., 0.).burst == 180 && cross(9, 240, 6., 0.).burst != 180, "midnight close");
    require(cross(9, 0, 8., tau / 4).hits == 1, "stacked hands only hit once");
  }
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

    // --- Gameplay v2 M2 boundary tests (Magnetic Star-Rail, Ricochet Pad, Starline Chain) ---
    Track chord("horizon-leap");
    require(chord.rails.size() == 4 && chord.length > 2600 && chord.length < 3200, "horizon-leap track");

    // 1. Seeded track layout determinism + 90..180 deg hard clamp + different seeds vary layout
    {
      Config cs0 = c2, cs42 = c2;
      cs0.seed = 0;
      cs42.seed = 42;
      Race ra(chord, cs0), rb(chord, cs42), rc(chord, cs42);
      require(rb.gates[0].x == rc.gates[0].x && rb.gates[0].y == rc.gates[0].y &&
                  rb.rails[0].half_angle == rc.rails[0].half_angle &&
                  rb.rails[0].keys[0].a == rc.rails[0].keys[0].a,
              "v2 seeded layout deterministic");
      require(ra.gates[0].x != rb.gates[0].x || ra.gates[0].y != rb.gates[0].y, "v2 seeded gate varies");
      for (const auto &rl : rb.rails)
        require(rl.half_angle >= tau * .125 - 1e-6 && rl.half_angle <= tau * .25 + 1e-6,
                "v2 rail width hard clamp 90..180 deg");
    }

    // 2. Magnetic Star-Rail attach (no bounce, speeds up to 96 m/s, no extra fuel regen),
    //    intentional inward detach + re-attach immunity window!
    Race rRail(chord, c2);
    const auto &rail0 = rRail.rails[0];
    double roomR = chord.radius - 1.24;
    double a0 = rail0.angle(0.);
    rRail.players[0].s = rail0.s0 + 1.;
    rRail.players[0].x = cos(a0) * (roomR - 1.5);
    rRail.players[0].y = sin(a0) * (roomR - 1.5);
    rRail.players[0].v = 60.;
    rRail.players[0].fuel = v2_cell;
    rRail.step({});
    require(rRail.players[0].rail_attached && rRail.players[0].on_rail == 0 && rRail.players[0].hits == 0,
            "v2 rail magnetic attach");
    // Ride for 60 ticks: speed rises well above 60 m/s, fuel only gets natural v2_regen
    int fuelStart = rRail.players[0].fuel;
    for (int k = 0; k < 60; k++)
      rRail.step({});
    require(rRail.players[0].v > 75. && rRail.players[0].fuel == fuelStart + 60 * v2_regen,
            "v2 rail speed boost only");
    // Pull UP on screen (a.y >= 0.45) to intentionally detach -> triggers rail_detach_cd immunity!
    Commands detCmd{};
    detCmd[0].y = 1.;
    rRail.step(detCmd);
    require(!rRail.players[0].rail_attached && rRail.players[0].rail_detach_cd == v2_rail_detach_cd,
            "v2 rail intentional detach");
    // Next tick right near the wall MUST NOT re-attach during immunity window!
    rRail.step({});
    require(!rRail.players[0].rail_attached && rRail.players[0].rail_detach_cd == v2_rail_detach_cd - 1,
            "v2 rail detach immunity");

    // 3. Ricochet Pad: fast impact -> inward reflection + free burst + chain; slow impact -> normal wall hit
    const auto &pad = rRail.rails[1];
    double ap = pad.angle(0.5);
    auto testPad = [&](double fwdV, double outVn) {
      Race rp(chord, c2);
      rp.players[0].s = .5 * (pad.s0 + pad.s1);
      rp.players[0].x = cos(ap) * (roomR - .02);
      rp.players[0].y = sin(ap) * (roomR - .02);
      rp.players[0].vx = cos(ap) * outVn;
      rp.players[0].vy = sin(ap) * outVn;
      rp.players[0].v = fwdV;
      rp.step({});
      return rp.players[0];
    };
    auto fastPad = testPad(65., 8.);
    require(fastPad.ricochets == 1 && fastPad.hits == 0 && fastPad.burst == v2_burst_ticks &&
                fastPad.v >= 79. && fastPad.chain == 1,
            "v2 ricochet pad fast");
    auto slowPad = testPad(30., 8.);
    require(slowPad.ricochets == 0 && slowPad.hits == 1 && slowPad.burst == 0, "v2 ricochet pad slow ignored");

    // 3. Chain timeout after 240 ticks
    Race rCh(chord, c2);
    rCh.players[0].s = .5 * (pad.s0 + pad.s1);
    rCh.players[0].x = cos(ap) * (roomR - .02);
    rCh.players[0].y = sin(ap) * (roomR - .02);
    rCh.players[0].vx = cos(ap) * 8.;
    rCh.players[0].vy = sin(ap) * 8.;
    rCh.players[0].v = 65.;
    rCh.step({});
    require(rCh.players[0].chain == 1, "v2 chain start");
    for (int k = 0; k < v2_chain_ticks; k++) {
      rCh.players[0].x = 0.;
      rCh.players[0].y = 0.;
      rCh.players[0].vx = 0.;
      rCh.players[0].vy = 0.;
      rCh.step({});
    }
    require(rCh.players[0].chain == 0, "v2 chain timeout");

    // 4. Complete 3-lap v2 race on horizon-leap
    Race rChord(chord, c2);
    while (!rChord.finished() && rChord.tick < 25000)
      rChord.step(rChord.bots());
    require(rChord.finished(), "v2 horizon-leap finish");
    std::cout << "v2 M2 tests OK\n";

    // --- Gameplay v2 M3a tests (Burst Trails, Slipstream Drafting, Slingshot, Anti-Farm) ---
    Config cClass;
    cClass.mode = "classic";
    cClass.rules = 2;
    Race rDraft(arc, cClass);
    rDraft.players.resize(2);
    // Leader starts at s=40 and bursts while chaser follows inside wide 4.2m trail -> auto-surge at 72 ticks!
    rDraft.players[0].s = 40.;
    rDraft.players[0].x = 0.;
    rDraft.players[0].y = 0.;
    rDraft.players[0].v = 60.;
    rDraft.players[1].s = 35.;
    rDraft.players[1].x = 2.0; // within 4.2m wide capture!
    rDraft.players[1].y = 0.;
    rDraft.players[1].v = 60.;
    Commands dcmd{};
    dcmd[0].boost = true;
    rDraft.step(dcmd);
    dcmd[0].boost = false;
    bool sawPull = false;
    for (int k = 0; k < 85 && rDraft.players[1].slingshots == 0; k++) {
      rDraft.players[0].x = 0.;
      rDraft.players[0].y = 0.;
      rDraft.players[0].vx = 0.;
      rDraft.players[0].vy = 0.;
      rDraft.players[1].x = 2.0;
      rDraft.players[1].y = 0.;
      rDraft.players[1].vx = 0.;
      rDraft.players[1].vy = 0.;
      rDraft.step(dcmd);
      if (rDraft.players[1].draft_ticks > 15 && rDraft.players[1].v > 62.)
        sawPull = true;
    }
    require(sawPull && rDraft.players[1].slingshots == 1 && rDraft.players[1].v > 75. &&
                rDraft.players[1].draft_cd == v2_draft_cd && rDraft.players[1].chain == 1 &&
                rDraft.players[1].trail.empty(),
            "v2 draft pull and auto-surge");
    // Anti-farm: even after cooldown expires, same (leader, burst_seq) cannot be cashed out again!
    rDraft.players[1].draft_cd = 0;
    rDraft.players[1].x = 0.;
    rDraft.players[1].y = 0.;
    rDraft.step(dcmd);
    require(rDraft.players[1].draft_target == -1, "v2 draft anti-farm same burst_seq");

    // Rival finishes mid-draft -> clears without bonus
    Race rFin(arc, cClass);
    rFin.players.resize(2);
    rFin.players[0].s = 40.;
    rFin.players[0].v = 60.;
    rFin.players[1].s = 35.;
    rFin.players[1].v = 60.;
    Commands fcmd{};
    fcmd[0].boost = true;
    rFin.step(fcmd);
    fcmd[0].boost = false;
    for (int k = 0; k < 40; k++) {
      rFin.players[0].x = 0.;
      rFin.players[0].y = 0.;
      rFin.players[0].vx = 0.;
      rFin.players[0].vy = 0.;
      rFin.players[1].x = 0.;
      rFin.players[1].y = 0.;
      rFin.players[1].vx = 0.;
      rFin.players[1].vy = 0.;
      rFin.step(fcmd);
    }
    require(rFin.players[1].draft_ticks > 20, "v2 draft before finish");
    rFin.players[0].done = 10.0;
    rFin.step(fcmd);
    require(rFin.players[1].draft_ticks == 0 && rFin.players[1].slingshots == 0,
            "v2 draft clear on rival finish");

    // Lapped rival (gap > 100 m) is never drafted
    Race rLap(arc, cClass);
    rLap.players.resize(2);
    rLap.players[0].s = arc.length + 20.;
    rLap.players[0].v = 60.;
    rLap.players[1].s = 15.;
    rLap.players[1].v = 60.;
    Commands lcmd{};
    lcmd[0].boost = true;
    rLap.step(lcmd);
    lcmd[0].boost = false;
    for (int k = 0; k < 20; k++)
      rLap.step(lcmd);
    require(rLap.players[1].draft_target == -1, "v2 draft ignore lapped rival");
    std::cout << "v2 M3a tests OK\n";
  }
  std::cout << "108 races OK\n";
  return 0;
} catch (std::exception &e) {
  std::cerr << e.what();
  return 1;
}
