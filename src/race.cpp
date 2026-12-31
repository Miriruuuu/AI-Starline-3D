#include "starline/core.hpp"
#include "starline/sanctum.hpp"
#include "starline/gravity.hpp"
#include "starline/abyss.hpp"
#include "starline/stairway.hpp"
#include "starline/frost.hpp"
#include "starline/ascension.hpp"
namespace star {
static uint64_t splitmix(uint64_t &state) {
  uint64_t z = (state += 0x9e3779b97f4a7c15ull);
  z = (z ^ (z >> 30)) * 0xbf58476d1ce4e5b9ull;
  z = (z ^ (z >> 27)) * 0x94d049bb133111ebull;
  return z ^ (z >> 31);
}
static double rand01(uint64_t &state) { return (splitmix(state) >> 11) * (1. / 9007199254740992.); }

Race::Race(const Track &t, Config c) : tr(t), cfg(c), combat(c.mode == "battle"), gates(t.gates), rails(t.rails) {
  if (std::find(t.modes.begin(), t.modes.end(), c.mode) == t.modes.end() || c.hero < 0 || c.hero > 7 ||
      c.rotation < 0 || c.rotation > 7 || c.laps < 1 || c.laps > 3 || c.interval < 1 || c.interval > 120 ||
      (c.rules != 1 && c.rules != 2))
    throw std::runtime_error("invalid rules");
  if (c.contest || !combat)
    cfg.assist = false;
  if (c.rules >= 2) {
    uint64_t rng = 0x517cc1b727220a95ull ^ uint64_t(c.seed) * 0x9e3779b97f4a7c15ull;
    for (unsigned char ch : t.digest)
      rng = (rng ^ ch) * 1099511628211ull;
    double helix_base = rand01(rng) * tau;
    double helix_dir = rand01(rng) < .5 ? 1. : -1.;
    for (auto &g : gates) {
      if (!g.seeded)
        continue;
      const Zone *gz = t.zoneAt(g.s);
      bool open_sky = gz && gz->kind == "open-sky";
      bool no_squeeze = gz && (gz->kind == "open-sky" || gz->kind == "center-axle");
      double g_rad = g.radius > 0 ? g.radius : v2_gate_radius;
      double eff_r = open_sky ? t.radius + (gz->param > 0 ? gz->param : 20.) : t.radius;
      double max_sq = no_squeeze
                          ? 0.
                          : t.squeeze(g.s, (2.95 - floor((g.s / t.length - t.offset) * t.bands + .5) * tau / 3) /
                                               t.frequency);
      double safe = max(0., eff_r - max_sq - g_rad - .35);
      double r0 = min(g.r_min, safe), r1 = min(g.r_max, safe);
      double rad = r0 + (r1 - r0) * rand01(rng);
      double ang = g.has_phase ? (helix_base + helix_dir * g.phase_deg * tau / 360.) : (rand01(rng) * tau);
      if (gz && gz->id == "tide-v1") ang = g.phase_deg * tau / 360.;
      g.x = cos(ang) * rad;
      g.y = sin(ang) * rad;
      if (open_sky && gz->id == "rift-v1" && g.mini && !c.legacyCores) {
        // Bring the last three pickups onto the docking axis without changing the seed stream.
        double taper = gravity::ease(88., 230., gz->s1 - g.s);
        g.x *= taper;
        g.y *= taper;
      }
    }
    for (size_t k = 0; k < rails.size(); k++) {
      auto &r = rails[k];
      if (r.seeded_width) {
        double lo = clamp(r.w_min_deg, 90., 180.);
        double hi = clamp(r.w_max_deg, lo, 180.);
        double w_deg = lo + (hi - lo) * rand01(rng);
        r.half_angle = (w_deg * .5) * tau / 360.;
      }
      if (r.seeded_angle) {
        double a0 = rand01(rng) * tau;
        for (size_t prev = 0; prev < k; prev++) {
          if (max(r.s0, rails[prev].s0) < min(r.s1, rails[prev].s1)) {
            a0 = rails[prev].angle(.5) + tau * .5;
            break;
          }
        }
        double dir = rand01(rng) < .5 ? 1. : -1.;
        double twist = (r.kind == "pad" ? 0. : dir * std::abs(r.twist_deg)) * tau / 360.;
        r.keys = {{0., a0}, {1., a0 + twist}};
      }
    }
  }
  if (combat && cfg.rules == 2) {
    inventory.resize(8);
    // Positions between gates and outside the 39 m shoulders of the squeeze bands.
    auto group = [&](double fraction, double a) {
      // Shift the equilateral formation so one pickup includes the centreline.
      constexpr int choices[] = {warpItem,mineItem,seekerItem};
      int groupId=int(capsules.size()/3);
      for(int j=0;j<3;++j) {
        double b=a+j*tau/3;
        capsules.push_back({fraction*t.length,4.4*cos(b)-1.8*cos(a),4.4*sin(b)-1.8*sin(a),choices[(groupId+j)%3]});
      }
    };
    if (!t.capsule_marks.empty()) {
      for (size_t k = 0; k < t.capsule_marks.size(); ++k)
        group(t.capsule_marks[k] / t.length, .32 + k * 2.4);
    } else
      for (int k = 0; k < 6; ++k)
        group(.105 + k / 6., .32 + k * 2.4);
  }
  for (int i = 0; i < (c.mode == "solo" ? 1 : 8); i++) {
    Player p;
    p.i = i;
    p.id = (c.hero + i) % 8;
    p.slot = (i + c.rotation) % 8;
    p.x = t.grid[p.slot][0];
    p.y = t.grid[p.slot][1];
    p.cd = .42 + i * .087;
    if (c.rules >= 2) {
      p.fuel = v2_max_fuel;
      p.energy = 100.;
      p.rail_cov.assign(rails.size(), 0.);
      p.rail_granted.assign(rails.size(), 0);
      p.rail_done.assign(rails.size(), 0);
    }
    players.push_back(p);
  }
}
vector<int> Race::rank() const {
  vector<int> order;
  for (auto &p : players)
    order.push_back(p.i);
  std::stable_sort(order.begin(), order.end(), [&](int i, int j) {
    const auto &a = players[i], &b = players[j];
    return a.s == b.s ? a.done < b.done : a.s > b.s;
  });
  return order;
}
Commands Race::bots() const {
  Commands result{};
  for (auto &p : players) {
    if (p.done)
      continue;
    auto &n = tr.at(p.s + p.v * .29);
    auto g = nextGate(p.s);
    int style = cfg.strategy[p.i];
    double skill = style == 1 ? 2 : style == 2 ? 7 : style == 3 ? 6 : p.i;
    double now = time() + dt, a = skill * 2.4 + now * .54 + (cfg.seed % 10007) * .017;
    double b = clamp(1 - tr.wrap(g.s - p.s) / 82, 0., 1.) * (.4 + skill * .08);
    double x = cos(a) * 5 * (1 - b) + g.x * b, y = sin(a) * 5 * (1 - b) + g.y * b;
    if (style == 1)
      x = y = 0;
    if (style == 3) {
      double closest = 44;
      for (auto &q : players) {
        double d = tr.delta(q.s - p.s);
        if (!q.done && d > 2 && d < closest) {
          closest = d;
          x = q.x + q.vx * .12;
          y = q.y + q.vy * .12;
        }
      }
    }
    double assist = .44 + skill * .042;
    if (cfg.rules >= 2) {
      // M3a: teach built-in bots (classic/battle) to seek nearby valid rival burst trails
      if (cfg.mode != "solo" && style != 1 && p.draft_cd == 0 && !p.rail_attached) {
        double best_d = 9.5, best_x = x, best_y = y;
        bool found_draft = false;
        double probe_s = p.s + p.v * .10;
        for (const auto &q : players) {
          if (q.i == p.i || q.done || q.trail.size() < 2)
            continue;
          double gap = q.s - p.s;
          if (gap < v2_draft_min_gap || gap > v2_draft_max_gap)
            continue;
          for (size_t j = 1; j < q.trail.size(); j++) {
            const auto &ta = q.trail[j - 1], &tb = q.trail[j];
            if (ta.seq != tb.seq || ta.seq == p.draft_used[q.i] || probe_s < ta.s || probe_s > tb.s)
              continue;
            double f = clamp((probe_s - ta.s) / max(1e-9, tb.s - ta.s), 0., 1.);
            double tx = ta.x + (tb.x - ta.x) * f, ty = ta.y + (tb.y - ta.y) * f;
            double d = hypot(tx - p.x, ty - p.y);
            if (p.draft_target == q.i || d < best_d) {
              best_d = p.draft_target == q.i ? -1. : d;
              best_x = tx;
              best_y = ty;
              found_draft = true;
            }
            break;
          }
        }
        if (found_draft && b < .65) {
          double w = p.draft_target >= 0 ? .88 : .72;
          x = x * (1 - w) + best_x * w;
          y = y * (1 - w) + best_y * w;
        }
      }
      // Aim bots into upcoming rotating clockwork steam-boost windows
      const Zone *az = tr.zoneAt(p.s + 32.);
      if (!az) az = tr.zoneAt(p.s);
      if (az && az->id == "sanctum-v1") {
        sanctum::aim(*az, p, tr.wrap(p.s), now, tr.radius, x, y);
      } else if (az && az->kind == "center-axle") {
        double safe_r = min(tr.radius * .52, 8.8);
        double ang = hypot(x, y) > .5 ? atan2(y, x) : (hypot(p.x, p.y) > .5 ? atan2(p.y, p.x) : a);
        double pw = tr.wrap(p.s);
        for (int gk = 0; gk < v2_axle_gears; gk++) {
          double gs = az->s0 + (az->s1 - az->s0) * (gk + 1.) / (v2_axle_gears + 1.);
          double ahead = gs - pw;
          if (ahead > -2. && ahead < 80.) {
            double dir = gk % 2 == 0 ? 1. : -1.;
            double t_arr = now + max(0., ahead) / max(60., p.v);
            double rot = gk * 1.04719755 + dir * v2_axle_gear_omega * t_arr;
            ang = rot + dir * tau * .25;
            break;
          }
        }
        x = cos(ang) * safe_r;
        y = sin(ang) * safe_r;
      }
      if (!cfg.legacyRift && az && az->id == "rift-v1") {
        if (tr.id == "horizon-aurora") {
          gravity::aimAurora(rift[p.i], tr.wrap(p.s) - az->s0, p, g, style, x, y);
        } else {
          gravity::aim(rift[p.i], tr.wrap(p.s) - az->s0, p, style, x, y);
          double remaining = az->s1 - tr.wrap(p.s);
          if (!cfg.legacyCores &&
              (remaining < 105 || (style == 0 && (p.i % 3 == 1 || p.i == 0 || rift[p.i].spent)))) {
            x = remaining >= 105 && g.mini ? g.x : 0.;
            y = remaining >= 105 && g.mini ? g.y : 0.;
          }
        }
        assist *= .26;
      }
      if (az && az->id == "tide-v1" && g.s < az->s1) {
        x = g.x;
        y = g.y;
        assist *= .12;
      }
      if ((tr.id == "atlantis-abyss" || tr.id == "atlantis-poseidon") && tr.wrap(p.s)>=1893. && tr.wrap(p.s)<sea::exit) {
        sea::aim(tr.wrap(p.s),p,x,y);
        assist=.05;
      }
      if (tr.id == "atlantis-poseidon" && tr.wrap(p.s) >= 2650.) {
        x = g.s > 2650. ? g.x : 0.;
        y = g.s > 2650. ? g.y : 0.;
        assist = .1;
      }
      bool want_burst = style != 1 && p.burst == 0 && p.fuel >= v2_cell && !p.prev_boost &&
                        tr.wrap(g.s - p.s) > 45 &&
                        (p.fuel >= v2_cell * 2 || sin(now * (.77 + skill * .045) + a) > 1.02 - .13 * skill);
      result[p.i] = {((x - p.x) * 3.7 - p.vx * 2.1 + n.kx * p.v * p.v * assist) / 48,
                     ((y - p.y) * 3.7 - p.vy * 2.1 + n.ky * p.v * p.v * assist) / 48, want_burst, false,
                     false};
      if ((tr.id == "frostheim-drift" || tr.id=="frostheim-waltz") && tr.zoneAt(p.s)) {
        auto &cmd=result[p.i];
        double line=(p.i%5-2)*1.6;
        double push=frost::pull(tr.at(p.s+5.+p.i).kx,p.v);
        cmd.x=clamp((push+(line-p.x)*3.1-p.vx*2.4)/49.,-.78,.78);
        cmd.y=clamp(((p.i%3-1)*3.-p.y)*.1-p.vy*.055,-.5,.5);
      }
      if (tr.id == "celestial-stairway" || tr.id == "celestial-dragon") {
        double s = tr.wrap(p.s);
        if (s >= sky::crest && s < sky::end) {
          double h = p.y - sky::deck(s,p.x,now);
          auto &cmd = result[p.i];
          cmd.x = clamp(((p.i % 5 - 2)*2.1 - p.x)*.14 - p.vx*.1,-.5,.5);
          cmd.y = s < sky::skim && !skyPull[p.i] ? (s > 935. && h < 3.4 ? .48 : -.85) : -.09;
          if (!cfg.legacyGlide && (clouds[p.i].riding || clouds[p.i].airborne || s >= 1020.)) {
            double line = s<1150. ? 0. : 4.5;
            cmd.x=clamp((line+(p.i%5-2)*1.35-p.x)*.2-p.vx*.075,-.7,.7);
            cmd.y=-.65;
          }
          cmd.boost = false;
        }
      }
      if (!inventory.empty() && style != 1) itemBot(p, result[p.i]);
      if (tr.id=="celestial-dragon") {
        double s=tr.wrap(p.s);
        if(s>=heaven::start && s<heaven::exit){
          auto q=heaven::target(s<heaven::chase?s:s+32.);
          auto &cmd=result[p.i];
          cmd.x=clamp((q.x-p.x)*.25-p.vx*.075,-.8,.8);
          cmd.y=clamp((q.y-p.y)*.24-p.vy*.07,-.8,.8);
          cmd.boost=false;
        }
      }
    } else {
      result[p.i] = {((x - p.x) * 3.7 - p.vx * 2.1 + n.kx * p.v * p.v * assist) / 48,
                     ((y - p.y) * 3.7 - p.vy * 2.1 + n.ky * p.v * p.v * assist) / 48,
                     style != 1 && p.energy > 12 && sin(now * (.77 + skill * .045) + a) > 1.02 - .13 * skill,
                     hypot(n.kx, n.ky) * p.v * p.v > 66 && skill > 4, combat && style != 1};
    }
  }
  return result;
}
void Race::fly(Player &p, PilotAction a, double leader) {
  if (cfg.rules >= 2) {
    if (p.burst > 0 && --p.burst == 0)
      p.burst_mask = 0;
    if (p.ricochet_cd > 0)
      p.ricochet_cd--;
    if (p.rail_detach_cd > 0)
      p.rail_detach_cd--;
    if (p.chain_timer > 0 && --p.chain_timer == 0) {
      if (p.chain > 0)
        emit("chain_break", p, 0, p.chain);
      p.chain = 0;
    }
    bool ignite = a.boost && !p.prev_boost;
    p.prev_boost = a.boost;
    p.brake = false;
    p.lock = false;
    p.grazing = false;
    auto add_fuel = [&](int delta) {
      int next = p.fuel + delta;
      if (next > v2_max_fuel) {
        p.fuel_overflow += next - v2_max_fuel;
        p.fuel = v2_max_fuel;
      } else {
        p.fuel = next;
      }
    };
    auto add_chain = [&]() {
      p.chain++;
      p.max_chain = max(p.max_chain, p.chain);
      p.chain_timer = v2_chain_ticks;
      emit("chain", p, p.chain, 0);
    };
    auto break_chain = [&]() {
      if (p.chain > 0) {
        emit("chain_break", p, 1, p.chain);
        p.chain = 0;
      }
      p.chain_timer = 0;
    };
    auto find_arc = [&](double s_w, double ang, const char *kind, double pad_ang = 0.) -> int {
      for (size_t k = 0; k < rails.size(); k++) {
        const auto &rail = rails[k];
        if (rail.kind != kind || s_w < rail.s0 || s_w > rail.s1)
          continue;
        double f = clamp((s_w - rail.s0) / (rail.s1 - rail.s0), 0., 1.);
        double err = std::abs(std::remainder(ang - rail.angle(f), tau));
        if (err <= rail.half_angle + pad_ang)
          return int(k);
      }
      return -1;
    };
    const bool warping = !inventory.empty() && inventory[p.i].warp>0;
    auto &run = rift[p.i];
    auto &star = stars[p.i];
    auto &energy = starEnergy[p.i];
    const bool aurora = tr.id == "horizon-aurora";
    if (star.flow)
      --star.flow;
    if (star.dock)
      --star.dock;
    auto kickSpeed = [&](double cap, double kick) {
      if (star.flow)
        cap = max(cap, 105.);
      if (star.dock)
        cap = max(cap, 116.);
      if (run.flight)
        cap = max(cap, gravity::ceiling(energy));
      if (run.recoil && !warping)
        return p.v;
      if (!inventory.empty() && (warping || p.v > cap))
        return min(warping ? warpTop : max(p.v, cap), p.v + kick);
      return min(cap,p.v+kick);
    };
    auto grant_free_burst = [&](double kick = v2_burst_kick, double single_top = v2_burst_top) {
      if (p.burst == 0)
        p.burst_seq++;
      if (!(p.burst_mask & 2)) {
        bool stacked = (p.burst_mask & 1) != 0;
        p.burst_mask |= 2;
        p.v = kickSpeed(stacked ? max(v2_stack_top, single_top + 10.) : single_top, kick);
        p.burst = v2_burst_ticks;
        emit("burst", p, stacked ? 2 : 1, kick);
      } else {
        p.burst = v2_burst_ticks;
      }
      p.free_bursts++;
    };
    if (ignite && !run.recoil && !(p.burst_mask & 1) && p.fuel >= v2_cell) {
      if (p.burst == 0)
        p.burst_seq++;
      p.fuel -= v2_cell;
      bool stacked = (p.burst_mask & 2) != 0;
      p.burst_mask |= 1;
      p.burst = v2_burst_ticks;
      p.v = kickSpeed(stacked ? v2_stack_top : v2_burst_top, v2_burst_kick);
      p.manual_bursts++;
      emit("burst", p, stacked ? 2 : 0, v2_burst_kick);
    }
    add_fuel(v2_regen);
    p.hit = max(0., p.hit - dt);
    p.catchup = cfg.assist ? clamp((leader - p.s - 22) / 83, 0., 1.) : 0;

    // Check active magnetic rail attachment / perpendicular pop-off detach on ANY exit
    double cur_w = tr.wrap(p.s);
    auto detach_rail = [&](double nx, double ny, int rk, bool intentional) {
      p.rail_attached = false;
      p.on_rail = -1;
      p.rail_detach_cd = v2_rail_detach_cd;
      p.x -= nx * .35;
      p.y -= ny * .35;
      p.vx -= nx * 9.5;
      p.vy -= ny * 9.5;
      emit("rail_detach", p, rk, intentional ? 1 : 0);
    };
    if (p.rail_attached) {
      double r0 = hypot(p.x, p.y);
      double nx = r0 > 1e-4 ? p.x / r0 : 1., ny = r0 > 1e-4 ? p.y / r0 : 0.;
      double ang = atan2(ny, nx);
      int rk = find_arc(cur_w, ang, "rail", .04);
      if (a.y >= v2_rail_detach_pull) {
        detach_rail(nx, ny, rk, true);
      } else if (rk < 0) {
        detach_rail(nx, ny, p.on_rail, false);
      } else {
        p.on_rail = rk;
      }
    } else {
      p.on_rail = -1;
    }

    const Zone *zone = tr.zoneAt(cur_w);
    const bool waltz = tr.id=="frostheim-waltz";
    const bool frozen = zone && (zone->id=="frost-v1" || zone->id=="frost-v2");
    auto &slide=drift[p.i];
    if (waltz || tr.id=="frostheim-drift")
      frost::update(slide, p, a.x, tr.at(p.s).kx, frozen, cfg.legacyDrift, tick, driftNeutral[p.i],
                    waltz ? &driftChain[p.i] : nullptr,
                    [&](const char* kind,int value){emit(kind,p,-1,value);});
    bool ascent = zone && zone->id=="dragon-v1";
    auto &flight=dragon[p.i];
    if (flight.lift) --flight.lift;
    if (ascent) {
      auto q=heaven::path(cur_w);
      flight.flow=cur_w>=heaven::chase && cur_w<heaven::sun && hypot(q.x-p.x,q.y-p.y)<=4.8;
    }
    const bool skyway = zone && zone->id == "stairway-v1";
    const bool surfZone = skyway && !cfg.legacyGlide;
    auto &cloud = clouds[p.i];
    if (cloud.splash) --cloud.splash;
    auto &pull = skyPull[p.i];
    const double height = skyway ? p.y - sky::deck(cur_w,p.x,time()) : 0.;
    // Keep the cushion engaged until the rising bank has levelled out.
    bool landing = !cfg.legacySky && pull == -1 && cur_w < sky::skim;
    if (pull && !landing) pull += pull < 0 ? 1 : -1;
    if (skyway && cur_w >= 910. && !pull && !warping) {
      if (!surfZone && height < (cur_w < sky::skim ? -.8 : -.25)) {
        pull = -70;
        emit("cloud_sink",p,-1,height);
      } else if (cur_w < (surfZone ? 1020. : 1080.) && height <= 6.7 && a.y >= .18 && p.v >= 108.) {
        pull = 132;
        p.v = max(p.v,151.);
        add_chain();
        emit("sky_pull",p,-1,height);
      }
    }
    if (surfZone && cur_w >= 910. && !cloud.riding && !cloud.airborne &&
        (pull > 90 || (a.y <= .36 && (height <= 3.2 || cur_w >= 1000.)))) {
      cloud.riding = true;
      if (cur_w <= 1010. && !pull) {
        cloud.splash = 32;
        emit("cloud_catch",p,-1,p.v);
      }
    }
    const bool tide = zone && zone->id == "tide-v1";
    const bool submerged = tide && cur_w >= zone->s0 + zone->param;
    auto &deep = abyss[p.i];
    const bool temple = tr.id == "atlantis-poseidon";
    auto &power = resonance[p.i];
    auto &launch = jet[p.i];
    auto chargeTide = [&](int gain) {
      if (temple) power = min(30, power + gain);
    };
    bool extended = tide && (tr.id == "atlantis-abyss" || (temple && cur_w < sea::exit));
    bool whirl = extended && cur_w >= sea::eye;
    if (deep.assist) --deep.assist;
    auto &swims = swimRun[p.i];
    auto &bubble = bubbleTicks[p.i];
    if (bubble > 0) --bubble;
    bool in_open_sky = zone && zone->kind == "open-sky";
    bool in_center_axle = zone && zone->kind == "center-axle";
    double open_extra = 0.;
    double open_remain = 1e9;
    if (in_open_sky) {
      double pad = zone->param > 0 ? zone->param : 20.;
      open_remain = zone->s1 - cur_w;
      double t_out = open_remain < 55. ? clamp(open_remain / 55., 0., 1.) : 1.;
      double f_out = t_out * t_out * (3. - 2. * t_out);
      open_extra = pad * f_out;
    }

    bool riftZone = in_open_sky && zone->id == "rift-v1" && !cfg.legacyRift;
    bool cores = riftZone && !cfg.legacyCores;
    double offset = riftZone ? cur_w - zone->s0 : 0.;
    double phase = aurora ? gravity::phase(offset) : offset;
    auto field = riftZone ? gravity::sample(phase, p) : gravity::Field{};
    if (run.flight)
      --run.flight;
    if (run.recoil)
      --run.recoil;
    if (phase >= gravity::end)
      run.charge = 0;
    bool active = p.burst > 0;
    if (active)
      p.burst_ticks_total++;
    double base_cruise = v2_cruise + 13 * p.catchup +
                         (p.draft_target >= 0 && p.draft_ticks > 0 ? v2_draft_pull : 0.) +
                         (in_open_sky ? 6. : 0.);
    double cruise_top = p.rail_attached ? max(v2_rail_speed, base_cruise) : base_cruise;
    double top = active ? (p.burst_mask == 3 ? v2_stack_top : v2_burst_top) : cruise_top;
    double accel = active ? v2_burst_accel : p.rail_attached ? 64. : 27.;
    if (field.flow > 0 && !run.recoil && !run.spent) {
      top = max(top, 84. + 34. * field.flow);
      accel = max(accel, 42.);
    }
    if (star.flow)
      top = max(top, 105.);
    if (star.dock)
      top = max(top, 116.);
    if (run.flight) {
      top = gravity::ceiling(energy);
      accel = 76.;
    }
    if (run.recoil)
      top = min(top, 46.);
    if(warping){top=warpTop;accel=205.;}
    double decel=!inventory.empty() && p.v>v2_stack_top ? 92. : v2_burst_decel;
    if ((frozen || slide.jet) && !warping) {
      top=max(top,slide.jet ? 97.+14.*slide.level : 79.);
      accel=max(accel,slide.jet ? 90. : 36.);
      decel=33.;
    }
    if (ascent && !warping) heaven::pace(flight,cur_w,active,top,accel,decel);
    if (skyway && !warping) sky::pace(cur_w,height,a.y,pull,active,top,accel,decel);
    if (surfZone && !warping && !pull) {
      if (cloud.airborne) {
        top = max(128.,p.v);
      } else if (cloud.riding && a.y <= .36) {
        top = 125. + 24.*clamp(-a.y*1.5,0.,1.) + (active ? 8. : 0.);
        accel = 51.;
        decel = 16.;
      } else if (cur_w>=sky::skim) {
        top = active ? 109. : 87.;
        decel = 30.;
      }
    }
    if (landing && !warping) top = 90.;
    // Drag acts on excess velocity. Manual boost helps recover from a missed stroke.
    if (submerged && !warping) {
      top = 39. + (active ? 16. : 0.) + 5. * p.catchup;
      double excess = max(0., p.v - top);
      decel = (19. + .88 * excess) * (bubble ? .79 : 1.);
      if (cur_w < zone->s0 + zone->param + 32.) decel = max(decel, 105.);
    }
    if (extended && cur_w >= sea::start && !warping) {
      if (whirl) {
        top=sea::speed(p)+(active?8.:0.);
        accel=56.;
        decel=45.;
      } else {
        top=deep.assist?105.:active?76.:61.;
        accel=48.;
        decel=42.;
      }
    }
    if (launch && !warping) {
      top = 124. + power;
      accel = 74.;
    }
    p.v += clamp(top - p.v, -dt * decel, dt * accel);
    auto &n = tr.at(p.s);
    double bend = max(.48, 1 - p.x * n.kx - p.y * n.ky);
    double lateral = p.v * p.v / bend * (1 - clamp(1 - p.v / 83, .15, .82));
    // Preserve steering authority at jump speed and blend back during coast.
    if (!inventory.empty() && (warping || p.v > v2_stack_top))
      lateral = min(lateral, (warping ? 5200. : 5200. + (warpTop - p.v) * 205.) / bend);
    // Offset centrifugal drift within the current so a full steering input
    // can escape even at maximum speed.
    if (riftZone)
      lateral *= 1. - .84 * gravity::ease(20, 150, offset) *
                          (1. - gravity::ease(850, 990, aurora ? offset - 550 : offset));
    if (cores && open_remain < 155.)
      lateral *= .24;
    if (launch) {
      lateral *= .12;
      --launch;
    }
    if (skyway) lateral = clamp(lateral, 0., 7200.) * (cur_w < sky::crest ? .27 : .035);
    if (tr.id=="celestial-dragon" && cur_w>=heaven::exit && cur_w<2510.)
      lateral *= gravity::ease(heaven::exit,2510.,cur_w);
    if (submerged) lateral *= .12;
    if ((waltz || tr.id=="frostheim-drift") && !frozen) {
      double exit=tr.zones.front().s1;
      // Let a rainbow exit settle before the first ordinary constriction.
      if(cur_w>=exit && cur_w<exit+190.) {
        double recovery=1.-gravity::ease(exit,exit+190.,cur_w);
        lateral*=1.-.98*recovery;
        p.vx-=(p.x*3.8+p.vx*1.2)*dt*recovery;
        p.vy-=(p.y*3.8+p.vy*1.2)*dt*recovery;
      }
      if(cur_w<550.) lateral*=.48;
    }
    if (temple && cur_w >= 2650. && cur_w < 3030.) {
      // Gradually release the vortex's tangential velocity on the ascent.
      double strength = cur_w < 2708. ? 1. : .42;
      p.vx -= (p.x * 3.9 + p.vx * 1.8) * strength * dt;
      p.vy -= (p.y * 3.9 + p.vy * 1.8) * strength * dt;
    }
    double old_x = p.x, old_y = p.y;
    double sq_now = (in_open_sky || in_center_axle) ? 0. : tr.squeeze(p.s + p.v * dt / bend, time());
    double room = tr.radius - 1.24 - sq_now + open_extra;

    if (p.rail_attached) {
      // 1D perpendicular wall-riding: camera-local left/right (a.x) steers along rail circumference
      double r0 = hypot(p.x, p.y);
      double nx = r0 > 1e-4 ? p.x / r0 : 1., ny = r0 > 1e-4 ? p.y / r0 : 0.;
      double tx = -ny, ty = nx;
      double v_t = p.vx * tx + p.vy * ty;
      double drag = 3.2 - .6 * std::abs(a.x);
      v_t += (a.x * 42 - drag * v_t) * dt;
      double rail_da = 0.;
      if (p.on_rail >= 0) {
        const auto &rail = rails[p.on_rail];
        double len = max(1e-6, rail.s1 - rail.s0);
        double f0 = clamp((cur_w - rail.s0) / len, 0., 1.);
        double f1 = clamp((cur_w + p.v * dt / bend - rail.s0) / len, 0., 1.);
        rail_da = rail.angle(f1) - rail.angle(f0);
      }
      double ang = atan2(ny, nx) + rail_da + (v_t / max(1., room)) * dt;
      p.x = cos(ang) * room;
      p.y = sin(ang) * room;
      p.vx = -sin(ang) * v_t;
      p.vy = cos(ang) * v_t;
      // Auto-detach if slid out of rail angular span (pop perpendicularly inward + cooldown)
      if (find_arc(cur_w, ang, "rail", .04) < 0) {
        detach_rail(cos(ang), sin(ang), p.on_rail, false);
      }
    } else {
      double drag = 2.36 - .64 * hypot(a.x, a.y);
      if (submerged) {
        drag *= .82;
        const auto &target = nextGate(p.s);
        double distance = target.s - cur_w;
        if (distance > 0 && distance < 54 && target.s < zone->s1) {
          double dx = target.x - p.x, dy = target.y - p.y;
          double k = 3.4 * (1. - gravity::ease(6., 10., hypot(dx, dy)));
          p.vx += dx * k * dt;
          p.vy += dy * k * dt;
        }
      }
      if (whirl) {
        drag *= .34;
        int prev=deep.recovery;
        sea::current(p,deep,cur_w);
        if (deep.recovery>prev) emit("undertow",p,-1,0);
      }
      if (frozen) {
        frost::skate(p,a.x,n.kx,cfg.legacyDrift);
        lateral*=.14;
      }
      else if (ascent) heaven::steer(p,flight,cur_w,a);
      else p.vx += (a.x * 48 - drag * p.vx - n.kx * lateral) * dt;
      if (skyway && cur_w >= sky::crest) {
        if (surfZone) {
          if (cur_w >= 850.) {
            double edge = max(0.,std::abs(p.x)-8.);
            p.vx -= (copysign(edge*14.,p.x) + p.vx*.65)*dt;
            if (cur_w < 1100. && std::abs(a.x)<.10) p.vx -= p.x*2.8*dt;
          }
          if (cloud.riding || cloud.airborne || pull>0 || cur_w>=sky::skim)
            sky::surf(p,cloud,cur_w,p.v*dt/bend,time(),a.y,pull);
          else sky::glide(p,cur_w,height,a.y,pull);
        } else if (cfg.legacySky) sky::steer(p,cur_w,height,a.y,pull);
        else sky::glide(p,cur_w,height,a.y,pull);
      } else if (!ascent)
        p.vy += (a.y * 48 - drag * p.vy - n.ky * lateral) * dt;
      if (in_center_axle && zone->id == "sanctum-v1" && !cfg.legacySanctum)
        sanctum::guide(p, cur_w - zone->s0, time(), bend);
      // During recovery cancel only inward steering. Keep tangential control
      // and let the pilot pull out faster than the safety impulse.
      if (riftZone && run.recoil && field.depth > gravity::entry) {
        double vn = p.vx * field.x + p.vy * field.y;
        double excess = max(0., vn + 16.);
        p.vx -= excess * field.x;
        p.vy -= excess * field.y;
      }
      if (field.strength > 0 && !run.recoil && !run.flight) {
        double pull = field.strength * (3. + 20. * gravity::ease(6, 26, field.depth));
        p.vx += field.x * pull * dt;
        p.vy += field.y * pull * dt;
      }
      if (in_open_sky) {
        if (cores && !run.recoil) {
          // Small attraction only near a reachable crystal. The sling route stays free.
          const auto &target = nextGate(p.s);
          double ahead = target.s - cur_w;
          if (target.mini && ahead > 0 && ahead < 45 && (field.depth < 10 || (aurora && !field.strength))) {
            double dx = target.x - p.x, dy = target.y - p.y;
            double gain = 2.2 * (1. - gravity::ease(6, 10, hypot(dx, dy)));
            p.vx += dx * gain * dt;
            p.vy += dy * gain * dt;
          }
          if (open_remain < 145.) {
            double k = gravity::ease(145, 55, open_remain);
            p.vx -= clamp(p.x * 4. + p.vx * 1.7, -38., 38.) * k * dt;
            p.vy -= clamp(p.y * 4. + p.vy * 1.7, -38., 38.) * k * dt;
          }
        }
        double r0 = hypot(p.x, p.y);
        double soft_edge = room - 4.0;
        if (r0 > soft_edge && r0 > 1e-4) {
          double pull = 4.5 * (r0 - soft_edge);
          p.vx -= (p.x / r0) * pull * dt;
          p.vy -= (p.y / r0) * pull * dt;
        }
        // Smooth magnetic funnel guidance during final 55 m before tube re-entry
        double tube_r = tr.radius - 1.24;
        if (open_remain < 55. && r0 > tube_r && r0 > 1e-4) {
          double urgency = 1. - clamp(open_remain / 55., 0., 1.);
          double funnel_pull = (6. + 18. * urgency) * (r0 - tube_r);
          p.vx -= (p.x / r0) * funnel_pull * dt;
          p.vy -= (p.y / r0) * funnel_pull * dt;
        }
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      double r = hypot(p.x, p.y);
      double ang = r > 1e-4 ? atan2(p.y, p.x) : 0.;
      // Magnetic capture onto Star-Rail when within attach_dist or colliding (and not in detach immunity)
      int rk = p.rail_detach_cd == 0 ? find_arc(cur_w, ang, "rail") : -1;
      if (rk >= 0 && room - r <= rails[rk].depth_max) {
        double nx = r > 1e-4 ? p.x / r : cos(ang), ny = r > 1e-4 ? p.y / r : sin(ang);
        double tx = -ny, ty = nx;
        double v_t = p.vx * tx + p.vy * ty;
        p.x = nx * room;
        p.y = ny * room;
        p.vx = tx * v_t;
        p.vy = ty * v_t;
        p.rail_attached = true;
        p.on_rail = rk;
        emit("rail_attach", p, rk, 0);
      } else if (r > room) {
        double x = p.x / r, y = p.y / r, vn = max(0., x * p.vx + y * p.vy);
        p.x = x * room;
        p.y = y * room;
        if (in_open_sky) {
          // Pure tangential glide at outer magnetic limit / re-entry funnel (zero bounce, zero wall-hit)
          p.vx -= x * vn;
          p.vy -= y * vn;
        } else {
          if (warping) {
            inventory[p.i].warp = 0;
            p.v = min(p.v, v2_stack_top);
            emit("warp_wall", p);
          }
          int pk = find_arc(cur_w, ang, "pad");
          if (pk >= 0 && p.ricochet_cd == 0 && p.v >= v2_pad_min_v && vn >= v2_pad_min_vn) {
            double out_vn = clamp(vn * v2_pad_gain, v2_pad_min_out_vn, v2_pad_max_vn);
            p.vx -= (vn + out_vn) * x;
            p.vy -= (vn + out_vn) * y;
            p.ricochet_cd = v2_pad_cd;
            p.ricochets++;
            grant_free_burst(v2_pad_kick, v2_pad_top);
            emit("ricochet", p, pk, out_vn);
            add_chain();
          } else {
            p.vx -= 1.63 * x * vn;
            p.vy -= 1.63 * y * vn;
            if (vn > 2.2 && !p.hit) {
              double before = p.v;
              p.hit = .24;
              p.hits++;
              p.v = max(16., p.v - min(30., vn * .83));
              emit("hit", p, -1, before - p.v);
              break_chain();
            }
          }
        }
      }
      if (in_center_axle && zone->id != "sanctum-v1") {
        // 6 hollow rotating mechanical clockwork dials (pillar-free open corridor):
        // rotating 60-deg steam-boost window (+11 m/s & chain) + slender golden clock hand (sweeps player aside)
        double next_w = tr.wrap(p.s + p.v * dt / bend);
        for (int gk = 0; gk < v2_axle_gears; gk++) {
          double gs = zone->s0 + (zone->s1 - zone->s0) * (gk + 1.) / (v2_axle_gears + 1.);
          bool crossed = (cur_w < gs && next_w >= gs);
          if (crossed || std::abs(cur_w - gs) <= 1.8) {
            double dir = gk % 2 == 0 ? 1. : -1.;
            double rot = gk * 1.04719755 + dir * v2_axle_gear_omega * time();
            double pr = hypot(p.x, p.y);
            double pang = pr > 1e-4 ? atan2(p.y, p.x) : 0.;
            double win_ang = rot + dir * tau * .25;
            double d_win = std::abs(atan2(sin(pang - win_ang), cos(pang - win_ang)));
            double d_hand = atan2(sin(pang - rot), cos(pang - rot));
            if (crossed && pr >= 1.6 && d_win < v2_axle_win_half) {
              int reward = int(std::llround(v2_cell * .12));
              add_fuel(reward);
              p.burst = max(p.burst, v2_axle_win_burst);
              p.burst_mask |= 2;
              p.burst_seq++;
              p.free_bursts++;
              double cap = p.burst_mask == 3 ? v2_stack_top : v2_burst_top;
              p.v = min(cap, max(p.v, v2_cruise) + 11.);
              add_chain();
              emit("gate", p, 1, .12);
            } else if (!warping && !p.hit && pr >= 1.4 && std::abs(d_hand) < v2_axle_hand_half) {
              double sweep_dir = d_hand >= 0 ? 1. : -1.;
              double safe_ang = rot + sweep_dir * (v2_axle_hand_half + .08);
              p.x = cos(safe_ang) * pr;
              p.y = sin(safe_ang) * pr;
              double tx = -sin(safe_ang) * sweep_dir, ty = cos(safe_ang) * sweep_dir;
              p.vx += tx * 22.;
              p.vy += ty * 22.;
              double before = p.v;
              p.hit = .28;
              p.hits++;
              p.v = max(20., p.v - min(20., max(8., p.v * .18)));
              emit("hit", p, -1, before - p.v);
              break_chain();
            }
            break;
          }
        }
      }
    }

    if (phase >= 140 && phase < gravity::end && !run.recoil) {
      double d = p.x * field.x + p.y * field.y;
      double vn = p.vx * field.x + p.vy * field.y;
      if (d >= gravity::limit) {
        run.charge = run.flight = 0;
        star = {};
        run.recoil = gravity::recovery;
        p.vx -= (vn + 32.) * field.x;
        p.vy -= (vn + 32.) * field.y;
        p.v = min(p.v, 38.);
        p.burst = p.burst_mask = 0;
        if (warping)
          inventory[p.i].warp = 0;
        break_chain();
        emit("rift_overload", p, -1, d);
      } else if (!run.spent) {
        if (d >= 14) {
          int prev = run.charge;
          run.charge = min(gravity::full, prev + (d >= gravity::danger ? 4 : d >= 18 ? 2 : 1));
          if (prev < gravity::full && run.charge == gravity::full)
            emit("rift_ready", p, -1, d);
        } else if (d <= gravity::entry) {
          if (run.charge == gravity::full && vn < 0) {
            run.spent = true;
            run.flight = gravity::duration(energy);
            p.v = max(p.v, gravity::ceiling(energy) - 10.);
            add_chain();
            emit("rift_launch", p, -1, p.v);
          }
          run.charge = 0;
        }
      }
    }
    double old = p.s;
    double old_w = tr.wrap(old);
    int gi = 0;
    for (int k = 0; k < int(gates.size()); k++)
      if (gates[k].s > old_w) {
        gi = k;
        break;
      }
    auto g = gates[gi];
    double ds = p.v * dt / bend;
    p.s += ds;
    if (ascent) {
      double next=cur_w+ds;
      auto cross=[&](double mark){return cur_w<mark && next>=mark;};
      for(auto w:heaven::winds) if(cross(w.s)){
        double f=(w.s-cur_w)/ds;
        double d=hypot(old_x+(p.x-old_x)*f-w.x,old_y+(p.y-old_y)*f-w.y);
        if(d<=6.2){
          flight.lift=84;
          ++flight.winds;
          p.vy=max(6.,p.vy);
          p.v=max(p.v,125.);
          add_chain();
          emit("wind_lift",p,-1,flight.winds);
        } else emit("wind_pass",p,-1,d);
      }
      if(cross(heaven::chase)) emit("dragon_call",p,-1,flight.winds);
      if(flight.flow) {
        flight.trail+=min(next,heaven::sun)-cur_w;
        if(p.chain>0)p.chain_timer=v2_chain_ticks;
      }
      if(cross(heaven::sun)){
        p.v=max(p.v,heaven::power(flight));
        emit("sun_gate",p,-1,p.v);
        if(flight.trail>=210.)add_chain();
      }
    }
    if (surfZone) {
      double next=cur_w+ds;
      double rise=sky::roller(next,p.x);
      double gap=p.y-sky::surface(next,p.x,time()+dt);
      for (double lip : sky::lips) {
        if (cloud.riding && cur_w < lip && next >= lip && rise >= 1.65 && gap < 2.15) {
          cloud.riding=false;
          cloud.airborne=true;
          p.vy=12.+rise*1.5+clamp((p.v-120.)*.065,-2.,3.);
          emit("cloud_jump",p,-1,rise);
        }
      }
      if (cloud.airborne && p.vy<0. && gap<=1.4) {
        cloud.airborne=false;
        cloud.riding=true;
        cloud.splash=40;
        p.vy=0.;
        p.y+=1.4-gap;
        if (!warping) p.v=max(p.v,min(160.,p.v+9.));
        emit("cloud_land",p,-1,p.v);
      }
      if (next>=sky::end) cloud={};
    }
    if (skyway && cur_w < sky::crest && cur_w+ds >= sky::crest) emit("sky_dive",p,-1,p.v);
    if (tide && !submerged && cur_w + ds >= zone->s0 + zone->param)
      emit("dive", p, -1, p.v);
    if (extended) {
      if (cur_w < sea::start && cur_w + ds >= sea::start) {
        deep={};
        emit("whale",p,-1,0);
      }
      if (cur_w >= sea::start && cur_w < sea::eye && deep.beat<3) {
        int i=deep.beat;
        if(cur_w >= sea::launch(i)) {
          double before=sea::front(i,deep.age)-cur_w;
          double after=sea::front(i,++deep.age)-cur_w-ds;
          if (after<=0.) {
            double t=clamp(before/(before-after),0.,1.);
            double d=hypot(old_x+(p.x-old_x)*t-sea::x[i],old_y+(p.y-old_y)*t-sea::y[i]);
            if (d<7.5) {
              ++deep.rides;
              chargeTide(2);
              deep.assist=60;
              p.v=max(p.v,(d<3.2?136.:116.)+3.*(deep.rides-1));
              add_chain();
              emit("surf",p,-1,d<3.2?2.:1.);
            } else {
              deep.rides=0;
              emit("wash",p,-1,0);
            }
            ++deep.beat;
            deep.age=0;
          }
        }
      }
      if (cur_w < sea::eye && cur_w+ds >= sea::eye) emit("maelstrom",p,-1,0);
      if (whirl) {
        if (sea::speed(p)>112.) {
          if (++deep.eddy%90==0) {
            add_chain();
            add_fuel(v2_cell/8);
            chargeTide(2);
            emit("spiral",p,-1,deep.eddy/90);
          }
        }
      }
    }
    if (temple && cur_w < sea::exit && cur_w + ds >= sea::exit) {
      emit("awaken", p, -1, power);
      swims = bubble = 0;
    }
    if (submerged && cur_w + ds >= zone->s1) {
      if (temple) {
        deep = {};
        launch = 72 + 2 * power;
        p.v = max(p.v, 124. + power);
        add_chain();
        emit("tidal_jet", p, -1, power);
      }
      if (extended) deep={};
      bubble = swims = 0;
      emit("surface", p, -1, p.v);
    }
    if (aurora && cores && offset < gravity::river && offset + ds >= gravity::river) {
      star.streak = 0;
      star.flow = 0;
      emit("star_bank", p, -1, energy);
    }
    if (cores && open_remain > 0 && open_remain <= ds) {
      double u = open_remain / ds;
      double error = hypot(old_x + (p.x - old_x) * u, old_y + (p.y - old_y) * u);
      bool perfect = error <= 4.8 && hypot(p.vx, p.vy) <= 14 && !run.recoil;
      star.streak = 0;
      if (aurora)
        star.flow = 0;
      if (perfect) {
        star.dock = 96;
        p.v = max(p.v, min(116., max(66., p.v) + 18.));
        add_fuel(v2_cell / 5);
        add_chain();
      }
      emit(perfect ? "perfect_dock" : "dock", p, -1, error);
    }
    if (in_center_axle && zone->id == "sanctum-v1") {
      // Resolve exactly once at the swept plane. A speed penalty cannot undo the crossing.
      for (int k = 0; k < sanctum::count; ++k) {
        double gap = zone->s0 + sanctum::mark(k, cfg.legacySanctum) - old_w;
        if (gap <= 0 || gap > ds)
          continue;
        double u = gap / ds, x = old_x + (p.x - old_x) * u, y = old_y + (p.y - old_y) * u;
        auto f = sanctum::face(k, time() - (1. - u) * dt, cfg.legacySanctum);
        double r = hypot(x, y), a = atan2(y, x);
        int j = f.contact(r, a, tr.radius);
        bool midnight = r < f.goldRadius;
        bool window = r >= 1.6 && std::abs(sanctum::delta(a - f.window)) <
                                      (cfg.legacySanctum ? v2_axle_win_half : tau / 8);
        auto &run = windowRun[p.i], &best = bestWindowRun[p.i];
        if (!cfg.legacySanctum && k < 9) {
          if (k == 0)
            run = best = 0;
          run = window && (j < 0 || warping) ? run + 1 : 0;
          best = max(best, run);
        }
        if (j >= 0 && !warping) {
          if (p.hit > 0)
            break;
          double side = sanctum::delta(a - f.hand[j]) >= 0 ? 1. : -1.;
          double shove = side * (j == 0 ? 8. : j == 1 ? 24. : 10.);
          p.vx -= sin(a) * shove;
          p.vy += cos(a) * shove;
          p.hit = .28;
          ++p.hits;
          double before = p.v;
          p.v = min(before, max(20., before - (j == 0 ? 24. : j == 1 ? 12. : 6.)));
          emit("hit", p, -1, before - p.v);
          break_chain();
        } else if (midnight || window) {
          double gain = midnight ? (cfg.legacySanctum ? .5 : f.open ? 1. : .25) : .12;
          int duration = cfg.legacySanctum ? 120 : (f.open ? 180 : 72) + 6 * best;
          add_fuel(int(std::llround(v2_cell * gain)));
          p.burst = max(p.burst, midnight ? duration : v2_axle_win_burst);
          p.burst_mask |= 2;
          ++p.burst_seq;
          ++p.free_bursts;
          double cap = p.burst_mask == 3 ? v2_stack_top : v2_burst_top;
          p.v = max(p.v, min(cap, max(p.v, v2_cruise) + (midnight ? (f.open ? 40. : 20.) : 11.)));
          add_chain();
          emit("gate", p, 1, gain);
        }
        break;
      }
    }
    if (p.rail_attached && p.on_rail >= 0 && ds > 0) {
      const auto &rail = rails[p.on_rail];
      double len = rail.s1 - rail.s0;
      p.rail_cov[p.on_rail] = min(len, p.rail_cov[p.on_rail] + ds);
    }
    p.grazing = (!p.rail_attached && room - hypot(p.x, p.y) <= 1.5 && p.v > 52.);
    double to_gate = tr.wrap(g.s - old);
    if (to_gate > 0 && to_gate <= ds) {
      double frac = ds > 1e-12 ? clamp(to_gate / ds, 0., 1.) : 1.;
      double gx = old_x + (p.x - old_x) * frac;
      double gy = old_y + (p.y - old_y) * frac;
      double d = hypot(gx - g.x, gy - g.y);
      double g_rad = g.radius > 0 ? g.radius : v2_gate_radius;
      bool hit_gate = d < g_rad;
      if (submerged && !hit_gate) swims = 0;
      if (cores && g.mini) {
        if (!hit_gate)
          star.streak = 0;
        else {
          if (aurora && offset < gravity::river)
            energy = min(9, energy + 1);
          ++star.streak;
          if (star.streak >= 6)
            star.flow = 84;
          emit("star_core", p, -1, star.streak);
        }
      }
      bool chain_earned = false;
      if (hit_gate) {
        double base_r = g.mini ? v2_mini_gate_base : v2_gate_base;
        double bonus_r = g.mini ? v2_mini_gate_bonus : v2_gate_bonus;
        int reward = int(std::llround(v2_cell * (base_r + bonus_r * (1. - d / g_rad))));
        add_fuel(reward);
        p.rings++;
        bool bullseye = d <= v2_bullseye_ratio * g_rad;
        if (bullseye) {
          p.perfects++;
          chain_earned = true;
        }
        if (submerged) {
          chargeTide(1);
          swims = bullseye ? swims + 1 : 0;
          bubble = swims >= 3 ? 90 : bullseye ? 36 : 0;
          double impulse = bullseye ? 124. : d < .78 * g_rad ? 119. : 106.;
          double carry = .55 * max(0., p.v - 73.);
          p.v = max(p.v, min(146., impulse + carry));
          chain_earned = true;
          emit("stroke", p, -1, p.v);
        } else if (g.mini) {
          p.burst = max(p.burst, v2_mini_burst_ticks);
          p.burst_mask |= 2;
          p.burst_seq++;
          p.free_bursts++;
          double cap = p.burst_mask == 3 ? v2_stack_top : v2_burst_top;
          if (!run.flight && !run.recoil) {
            double kick = cores ? (star.streak >= 6 ? 12. : star.streak >= 2 ? 10. : 8.) : v2_mini_kick;
            if (star.flow)
              cap = max(cap, 105.);
            double next = min(cap, max(p.v, v2_cruise) + kick);
            p.v = cores ? max(p.v, next) : next;
          }
          // Continuous chain slip-lock impulse: gently guides lateral velocity toward the next mini-gate
          // center
          int gi_next = (gi + 1) % int(gates.size());
          const auto &gn = gates[gi_next];
          double ds_next = tr.wrap(gn.s - g.s);
          if (gn.mini && ds_next > 1. && ds_next <= 55.) {
            double t_next = max(.06, ds_next / max(60., p.v));
            double vx_ideal = (gn.x - p.x) / t_next;
            double vy_ideal = (gn.y - p.y) / t_next;
            double dvx = (vx_ideal - p.vx) * .52;
            double dvy = (vy_ideal - p.vy) * .52;
            double dmag = hypot(dvx, dvy);
            if (dmag > 26.) {
              dvx *= 26. / dmag;
              dvy *= 26. / dmag;
            }
            p.vx += dvx;
            p.vy += dvy;
          }
          chain_earned = true;
        } else {
          grant_free_burst();
        }
        emit("gate", p, bullseye ? 1 : 0, d / g_rad);
      }
      for (size_t k = 0; k < rails.size(); k++) {
        if (rails[k].kind == "rail" && rails[k].gate == gi && !p.rail_done[k]) {
          p.rail_done[k] = 1;
          if (hit_gate) {
            double q = clamp(p.rail_cov[k] / (rails[k].s1 - rails[k].s0), 0., 1.);
            if (q >= v2_rail_chain_q) {
              emit("rail_gate", p, int(k), q);
              chain_earned = true;
            }
          }
        }
      }
      if (chain_earned) {
        add_chain();
        // The last golden pickup is 215 m from the capture plane. Bridge
        // that gap for an unbroken six-core run, but keep the timeout finite.
        if (aurora && cores && g.mini && star.streak >= 6 && !gates[(gi + 1) % gates.size()].mini) {
          star.flow = 300;
          p.chain_timer = 300;
        }
      }
    }
    p.energy = 100. * p.fuel / v2_max_fuel;
    p.charge = p.burst * dt;
    p.boost = p.burst > 0;
    while (p.s >= (p.laps.size() + tr.planes[p.plane]) * tr.length) {
      if (++p.plane < int(tr.planes.size()))
        continue;
      p.plane = 0;
      double finish = (p.laps.size() + 1) * tr.length;
      double at = time() - (p.s - finish) / (p.s - old) * dt;
      p.laps.push_back(at - p.last);
      p.last = at;
      run = {};
      star = {};
      energy = 0;
      power = launch = pull = 0;
      cloud = {};
      flight = {};
      std::fill(p.rail_cov.begin(), p.rail_cov.end(), 0.);
      std::fill(p.rail_granted.begin(), p.rail_granted.end(), 0);
      std::fill(p.rail_done.begin(), p.rail_done.end(), 0);
      if (int(p.laps.size()) == cfg.laps) {
        p.done = at;
        p.s = finish;
      }
      emit("lap", p);
      if (p.done)
        emit("finish", p);
      break;
    }
    return;
  }
  if (p.energy <= 0)
    p.lock = true;
  if (p.energy >= 26)
    p.lock = false;
  p.boost = a.boost && !p.lock && p.energy > 0;
  p.brake = a.brake;
  p.energy = clamp(p.energy + (p.boost ? -21 : 8) * dt, 0., 100.);
  p.charge = max(0., p.charge - dt);
  p.hit = max(0., p.hit - dt);
  p.catchup = cfg.assist ? clamp((leader - p.s - 22) / 83, 0., 1.) : 0;
  double top = p.brake ? 24 : p.charge ? 91 : p.boost ? 80 + 5 * p.catchup : 51 + 13 * p.catchup;
  p.v += clamp(top - p.v, -dt * (p.brake ? 58 : 14), dt * (p.charge ? 76 : p.boost ? 42 : 27));
  auto &n = tr.at(p.s);
  double bend = max(.48, 1 - p.x * n.kx - p.y * n.ky);
  double lateral = p.v * p.v / bend * (1 - clamp(1 - p.v / 83, .15, .82)),
         drag = p.brake ? 5.4 : 2.36 - .64 * hypot(a.x, a.y);
  p.vx += (a.x * 48 - drag * p.vx - n.kx * lateral) * dt;
  p.vy += (a.y * 48 - drag * p.vy - n.ky * lateral) * dt;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  double r = hypot(p.x, p.y),
         room = tr.radius - 1.24 - (combat ? tr.squeeze(p.s + p.v * dt / bend, time()) : 0);
  if (r > room) {
    double x = p.x / r, y = p.y / r, v = max(0., x * p.vx + y * p.vy);
    p.x = x * room;
    p.y = y * room;
    p.vx -= 1.63 * x * v;
    p.vy -= 1.63 * y * v;
    if (v > 2.2 && !p.hit) {
      double before = p.v;
      p.hit = .24;
      p.hits++;
      p.v = max(16., p.v - min(30., v * .83));
      emit("hit", p, -1, before - p.v);
    }
  }
  double old = p.s;
  auto g = tr.next(old);
  p.s += p.v * dt / bend;
  if (tr.wrap(g.s - old) <= p.s - old && hypot(p.x - g.x, p.y - g.y) < 3.85) {
    double before = p.energy;
    p.energy = min(100., p.energy + 24);
    p.charge = .84;
    p.rings++;
    emit("gate", p, -1, p.energy - before);
  }
  while (p.s >= (p.laps.size() + tr.planes[p.plane]) * tr.length) {
    if (++p.plane < int(tr.planes.size()))
      continue;
    p.plane = 0;
    double finish = (p.laps.size() + 1) * tr.length;
    double at = time() - (p.s - finish) / (p.s - old) * dt;
    p.laps.push_back(at - p.last);
    p.last = at;
    if (int(p.laps.size()) == cfg.laps) {
      p.done = at;
      p.s = finish;
    }
    emit("lap", p);
    if (p.done)
      emit("finish", p);
    break;
  }
}
void Race::resolve(Player &a, Player &b, int pass) {
  if (!inventory.empty() && (inventory[a.i].warp || inventory[b.i].warp)) {
    contacts[a.i*8+b.i] = tick + 2;
    return;
  }
  double gap = tr.delta(b.s - a.s);
  if (std::abs(gap) >= 3.25)
    return;
  double x = b.x - a.x, y = b.y - a.y, d = hypot(x, y), w = 2.95 * sqrt(1 - (gap / 3.25) * (gap / 3.25));
  if (d >= w)
    return;
  double nx = d ? x / d : 1, ny = d ? y / d : 0, push = (w - d) * .5;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
  auto &next = contacts[a.i * 8 + b.i];
  if (pass || tick < next)
    return;
  next = tick + 46;
  double force = clamp(((a.vx - b.vx) * nx + (a.vy - b.vy) * ny) * .78 + 4, 3., 15.);
  a.vx -= nx * force;
  a.vy -= ny * force;
  b.vx += nx * force;
  b.vy += ny * force;
  auto &rear = gap > 0 ? a : b;
  auto &front = gap > 0 ? b : a;
  double loss = min(7., max(0., rear.v - front.v) * .32);
  rear.v -= loss;
  front.v += loss * .35;
  a.bumps++;
  b.bumps++;
  emit("contact", a, b.i);
}
void Race::battle(const Commands &cmd) {
  double rooms[8]{};
  for (auto &p : players)
    if (!p.done) {
      for (auto q : {&p.cd, &p.shield, &p.flinch, &p.flash})
        *q = max(0., *q - dt);
      if (cfg.rules == 1 && !p.cd && cmd[p.i].fire) {
        double angle = time() * 1.6 + p.i;
        for (int j = -2; j <= 2; j++) {
          double x = cos(angle) * j, y = sin(angle) * j;
          shots.push_back(
              {p.i, p.s + .9, p.x + x * .5, p.y + y * .5, x * 4 + p.vx * .13, y * 4 + p.vy * .13, .88});
        }
        p.cd = .91;
        p.flash = .115;
        emit("fire", p);
      }
      const Zone *bz = tr.zoneAt(p.s);
      if (bz && bz->kind == "open-sky") {
        double pad = bz->param > 0 ? bz->param : 20.;
        double w = tr.wrap(p.s);
        double t_out = bz->s1 - w < 55. ? clamp((bz->s1 - w) / 55., 0., 1.) : 1.;
        double f_out = t_out * t_out * (3. - 2. * t_out);
        rooms[p.i] = tr.radius - 1.24 + pad * f_out;
      } else if (bz && bz->kind == "center-axle") {
        rooms[p.i] = tr.radius - 1.24;
      } else {
        rooms[p.i] = tr.radius - 1.24 - tr.squeeze(p.s, time());
      }
    }
  for (int pass = 0; pass < 5; pass++) {
    for (auto &a : players)
      if (!a.done)
        for (auto &b : players)
          if (!b.done && b.i > a.i)
            resolve(a, b, pass);
    for (auto &p : players)
      if (!p.done) {
        double r = hypot(p.x, p.y);
        if (r > rooms[p.i]) {
          p.x *= rooms[p.i] / r;
          p.y *= rooms[p.i] / r;
        }
      }
  }
  for (int i = int(shots.size()) - 1; i >= 0; i--) {
    auto &b = shots[i];
    b.life -= dt;
    b.s += 147 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.life <= 0 || hypot(b.x, b.y) > tr.radius - tr.squeeze(b.s, time())) {
      shots.erase(shots.begin() + i);
      continue;
    }
    for (auto &p : players) {
      if (p.done || p.i == b.owner || std::abs(tr.delta(b.s - p.s)) > 1.65)
        continue;
      double x = p.x - b.x, y = p.y - b.y;
      if (hypot(x, y) > 1.56)
        continue;
      if (!p.shield) {
        double a = hypot(x, y) > .01 ? atan2(y, x) : time() * 4;
        p.vx += cos(a) * 10;
        p.vy += sin(a) * 10;
        p.v = max(19., p.v - 11);
        p.shield = 1.05;
        p.flinch = .32;
        players[b.owner].tags++;
        p.received++;
        emit("strike", p, b.owner);
      }
      shots.erase(shots.begin() + i);
      break;
    }
  }
}
void Race::step(const Commands &inputs) {
  ++tick;
  events.clear();
  double leader = 0;
  for (auto &p : players)
    leader = max(leader, p.s);
  Commands cmd{};
  std::array<Vec,8> before{};
  for (auto &p : players)
    if (!p.done) {
      before[p.i] = {p.s, p.x, p.y};
      cmd[p.i] = inputs[p.i].valid(cfg.rules);
      if (!inventory.empty()) {
        auto &slot=inventory[p.i];
        if(slot.warp && --slot.warp==0) emit("warp_out",p);
        if(slot.item==warpItem && !p.prev_fire && cmd[p.i].fire) {
          if(slot.warp) emit("warp_busy",p);
          else {
            slot.item=0;
            slot.warp=warpTicks;
            p.v=min(warpTop,p.v+36.);
            emit("warp_in",p);
          }
        }
      }
      fly(p, cmd[p.i], leader);
      if(p.done && !inventory.empty()) inventory[p.i].warp=0;
    }
  if (combat)
    battle(cmd);
  if (!inventory.empty()) items(cmd, before);
  if (cfg.rules >= 2 && cfg.mode != "solo") {
    // 1. Update burst trails (expire > 240 ticks, sample active burst polylines)
    for (auto &q : players) {
      while (!q.trail.empty() && tick - q.trail.front().tick > v2_trail_life)
        q.trail.erase(q.trail.begin());
      if (!q.done && q.burst > 0) {
        if (q.trail.empty() || q.trail.back().seq != q.burst_seq || tick - q.trail.back().tick >= 2 ||
            q.s - q.trail.back().s >= 2.5)
          q.trail.push_back({tick, q.burst_seq, q.s, q.x, q.y});
      }
    }
    // 2. Slipstream drafting & outward-cut slingshot cash-out
    auto sample_trail = [&](const Player &q, double s_q, int &out_seq, double &tx, double &ty) -> bool {
      for (size_t j = 1; j < q.trail.size(); j++) {
        const auto &a = q.trail[j - 1], &b = q.trail[j];
        if (a.seq != b.seq || s_q < a.s || s_q > b.s)
          continue;
        double span = max(1e-9, b.s - a.s);
        double f = clamp((s_q - a.s) / span, 0., 1.);
        tx = a.x + (b.x - a.x) * f;
        ty = a.y + (b.y - a.y) * f;
        out_seq = a.seq;
        return true;
      }
      return false;
    };
    for (auto &p : players) {
      if (p.done) {
        p.draft_target = -1;
        p.draft_seq = 0;
        p.draft_ticks = 0;
        continue;
      }
      if (p.draft_cd > 0) {
        p.draft_cd--;
        p.draft_target = -1;
        p.draft_seq = 0;
        p.draft_ticks = 0;
        continue;
      }
      bool handled = false;
      if (p.draft_target >= 0 && p.draft_target < int(players.size())) {
        const auto &q = players[p.draft_target];
        double gap = q.s - p.s, tx = 0, ty = 0;
        int seq = 0;
        if (!q.done && gap >= v2_draft_min_gap && gap <= v2_draft_max_gap &&
            sample_trail(q, p.s, seq, tx, ty) && seq != p.draft_used[q.i]) {
          double d = hypot(p.x - tx, p.y - ty);
          if (d <= v2_draft_enter) {
            p.draft_seq = seq;
            p.draft_ticks++;
            if (p.draft_ticks >= v2_draft_full_ticks) {
              double before = p.v;
              p.v = min(inventory.empty()?(rift[p.i].flight?gravity::ceiling(starEnergy[p.i]):v2_burst_top):inventory[p.i].warp?warpTop:max(v2_burst_top,p.v), p.v + v2_draft_surge);
              p.draft_used[q.i] = seq;
              p.draft_cd = v2_draft_cd;
              p.slingshots++;
              p.draft_target = -1;
              p.draft_seq = 0;
              p.draft_ticks = 0;
              emit("slingshot", p, q.i, p.v - before);
              p.chain++;
              p.max_chain = max(p.max_chain, p.chain);
              p.chain_timer = v2_chain_ticks;
              emit("chain", p, p.chain, 0);
            }
            handled = true;
          } else {
            // Brief wobble outside 4.2m: decay gently instead of instant wipe
            p.draft_ticks = max(0, p.draft_ticks - 2);
            if (p.draft_ticks == 0) {
              p.draft_target = -1;
              p.draft_seq = 0;
            } else {
              handled = true;
            }
          }
        } else {
          p.draft_target = -1;
          p.draft_seq = 0;
          p.draft_ticks = 0;
        }
      }
      if (!handled && p.draft_target < 0) {
        int best = -1, best_seq = 0;
        double best_d = 1e9;
        for (const auto &q : players) {
          if (q.i == p.i || q.done)
            continue;
          double gap = q.s - p.s, tx = 0, ty = 0;
          int seq = 0;
          if (gap < v2_draft_min_gap || gap > v2_draft_max_gap)
            continue;
          if (!sample_trail(q, p.s, seq, tx, ty) || seq == p.draft_used[q.i])
            continue;
          double d = hypot(p.x - tx, p.y - ty);
          if (d <= v2_draft_enter && (best < 0 || d < best_d - 1e-9 || (std::abs(d - best_d) <= 1e-9 && q.i < best))) {
            best = q.i;
            best_d = d;
            best_seq = seq;
          }
        }
        if (best >= 0) {
          p.draft_target = best;
          p.draft_seq = best_seq;
          p.draft_ticks = 1;
        }
      }
    }
  }
}
} // namespace star
