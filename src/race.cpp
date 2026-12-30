#include "starline/core.hpp"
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
    for (auto &g : gates) {
      if (!g.seeded)
        continue;
      double max_sq = t.squeeze(
          g.s, (2.95 - floor((g.s / t.length - t.offset) * t.bands + .5) * tau / 3) / t.frequency);
      double safe = max(0., t.radius - max_sq - v2_gate_radius - .35);
      double r0 = min(g.r_min, safe), r1 = min(g.r_max, safe);
      double rad = r0 + (r1 - r0) * rand01(rng);
      double ang = rand01(rng) * tau;
      g.x = cos(ang) * rad;
      g.y = sin(ang) * rad;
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
    if (t.id == "chord") {
      group(.133,0); group(.60,2.82); group(.82,-1.25);
    } else for (int k = 0; k < 6; ++k) group(.105+k/6.,.32+k*2.4);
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
      bool want_burst = style != 1 && p.burst == 0 && p.fuel >= v2_cell && !p.prev_boost &&
                        tr.wrap(g.s - p.s) > 45 &&
                        (p.fuel >= v2_cell * 2 || sin(now * (.77 + skill * .045) + a) > 1.02 - .13 * skill);
      result[p.i] = {((x - p.x) * 3.7 - p.vx * 2.1 + n.kx * p.v * p.v * assist) / 48,
                     ((y - p.y) * 3.7 - p.vy * 2.1 + n.ky * p.v * p.v * assist) / 48, want_burst, false,
                     false};
      if (!inventory.empty() && style != 1) itemBot(p, result[p.i]);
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
    auto kickSpeed = [&](double cap, double kick) {
      if (!inventory.empty() && (warping || p.v>cap)) return min(warping?warpTop:max(p.v,cap),p.v+kick);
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
    if (ignite && !(p.burst_mask & 1) && p.fuel >= v2_cell) {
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

    bool active = p.burst > 0;
    if (active)
      p.burst_ticks_total++;
    double base_cruise = v2_cruise + 13 * p.catchup + (p.draft_target >= 0 && p.draft_ticks > 0 ? v2_draft_pull : 0.);
    double cruise_top = p.rail_attached ? max(v2_rail_speed, base_cruise) : base_cruise;
    double top = active ? (p.burst_mask == 3 ? v2_stack_top : v2_burst_top) : cruise_top;
    double accel = active ? v2_burst_accel : p.rail_attached ? 64. : 27.;
    if(warping){top=warpTop;accel=205.;}
    double decel=!inventory.empty() && p.v>v2_stack_top ? 92. : v2_burst_decel;
    p.v += clamp(top - p.v, -dt * decel, dt * accel);
    auto &n = tr.at(p.s);
    double bend = max(.48, 1 - p.x * n.kx - p.y * n.ky);
    double lateral = p.v * p.v / bend * (1 - clamp(1 - p.v / 83, .15, .82));
    // Preserve steering authority at jump speed and blend back during coast.
    if (!inventory.empty() && (warping || p.v>v2_stack_top))
      lateral=min(lateral, (warping ? 5200. : 5200.+(warpTop-p.v)*205.) / bend);
    double old_x = p.x, old_y = p.y;
    double room = tr.radius - 1.24 - (combat ? tr.squeeze(p.s + p.v * dt / bend, time()) : 0);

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
      p.vx += (a.x * 48 - drag * p.vx - n.kx * lateral) * dt;
      p.vy += (a.y * 48 - drag * p.vy - n.ky * lateral) * dt;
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
        if(warping) {
          inventory[p.i].warp=0;
          p.v=min(p.v,v2_stack_top);
          emit("warp_wall",p);
        }
        double x = p.x / r, y = p.y / r, vn = max(0., x * p.vx + y * p.vy);
        p.x = x * room;
        p.y = y * room;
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
      bool hit_gate = d < v2_gate_radius;
      bool chain_earned = false;
      if (hit_gate) {
        int reward = int(std::llround(v2_cell * (v2_gate_base + v2_gate_bonus * (1. - d / v2_gate_radius))));
        add_fuel(reward);
        p.rings++;
        bool bullseye = d <= v2_bullseye_ratio * v2_gate_radius;
        if (bullseye) {
          p.perfects++;
          chain_earned = true;
        }
        grant_free_burst();
        emit("gate", p, bullseye ? 1 : 0, d / v2_gate_radius);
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
      if (chain_earned)
        add_chain();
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
      rooms[p.i] = tr.radius - 1.24 - tr.squeeze(p.s, time());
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
              p.v = min(inventory.empty()?v2_burst_top:inventory[p.i].warp?warpTop:max(v2_burst_top,p.v), p.v + v2_draft_surge);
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
