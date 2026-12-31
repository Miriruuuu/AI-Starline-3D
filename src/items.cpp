#include "starline/core.hpp"
#include <tuple>
namespace star {
namespace {
constexpr int warning = 78, terminal = 48, life = 540;
constexpr double speed = 185., dash = 230., steering = 36.;
void aim(Seeker &m, const Player &p) {
  // Predict lateral coasting under drag, without reading the target's input.
  m.ax = p.x + .14 * p.vx;
  m.ay = p.y + .14 * p.vy;
}
} // namespace
// Keep the full triangle inside the narrowest possible tube at this station.
// Even at minimum clearance, the opposite side leaves a route outside blast range.
static double mineRoom(const Track &tr, double s, bool legacy) {
  if (auto *z = tr.zoneAt(s); !legacy && z && z->kind == "open-sky") {
    double f = clamp((z->s1 - tr.wrap(s)) / 55., 0., 1.);
    return tr.radius - 1.24 + (z->param > 0 ? z->param : 20.) * f * f * (3 - 2 * f);
  }
  if (auto *z = tr.zoneAt(s); z && z->id == "sanctum-v1") return tr.radius - 1.24;
  double spacing = tr.length / tr.bands;
  double d = std::abs(std::remainder(s - tr.offset * tr.length, spacing));
  double f = clamp((39 - d) / 25, 0., 1.);
  return tr.radius - 1.24 - f * f * (3 - 2 * f) * (tr.depth + tr.pulse);
}
bool Race::canDrop(const Player &p) const {
  double s = p.s - 3.;
  if (p.done || inventory.empty() || mineRoom(tr, s,cfg.legacyZones) < 7.)
    return false;
  for (auto &m : mines)
    if (tick - m.born < mineLife && std::abs(tr.delta(m.s - s)) < 72.)
      return false;
  return true;
}
int Race::targetFor(const Player &p) const {
  if (p.done || inventory.empty() || inventory[p.i].item != seekerItem)
    return -1;
  int best = -1;
  std::tuple<double, double, int> score;
  for (auto &q : players) {
    double gap = q.s - p.s;
    if (q.done || gap < 8 || gap > 220 ||
        std::any_of(seekers.begin(), seekers.end(), [&](auto &m) { return m.target == q.i; }))
      continue;
    auto key = std::make_tuple(gap, hypot(q.x - p.x, q.y - p.y), q.id);
    if (best == -1 || key < score) {
      best = q.i;
      score = key;
    }
  }
  return best;
}

void Race::items(const Commands &cmd, const std::array<Vec, 8> &before) {
  // Resolve all requests against the same post-flight snapshot.
  std::array<int, 8> winner;
  winner.fill(-1);
  for (auto &p : players) {
    bool use = cmd[p.i].fire && !p.prev_fire;
    p.prev_fire = cmd[p.i].fire;
    if (!use || p.done || !inventory[p.i].item)
      continue;
    if (inventory[p.i].item == warpItem)
      continue;
    if (inventory[p.i].item == mineItem) {
      if (!canDrop(p)) {
        emit("mine_blocked", p);
        continue;
      }
      inventory[p.i].item = 0;
      double s = p.s - 3., a = atan2(p.y, p.x), radius = 2.2;
      double offset = clamp(hypot(p.x, p.y) - radius, 0., mineRoom(tr, s,cfg.legacyZones) - radius);
      emit("mine_drop", p);
      for (int j = 0; j < 3; j++) {
        double b = a + j * tau / 3;
        double x = offset * cos(a) + radius * cos(b), y = offset * sin(a) + radius * sin(b);
        mines.push_back({++seq, p.i, tick, j, s, x, y});
      }
      continue;
    }
    int target = targetFor(p);
    if (target < 0) {
      emit("no_lock", p);
      continue;
    }
    int &i = winner[target];
    if (i < 0 || players[i].s < p.s || (players[i].s == p.s && p.id < players[i].id)) {
      if (i >= 0)
        emit("no_lock", players[i]);
      i = p.i;
    } else
      emit("no_lock", p);
  }
  for (auto &q : players) {
    int i = winner[q.i];
    if (i < 0)
      continue;
    auto &p = players[i];
    inventory[i].item = 0;
    emit("launch", p, q.i);
    Seeker m{seq, i, q.i, tick, -1, p.s, p.x, p.y, 0, 0, {}};
    // Launch from the inboard side so a wall-hugging pilot has room.
    m.x += p.x > 0 ? -1.15 : 1.15;
    aim(m, q);
    m.path.push_back({tick, 0, m.s, m.x, m.y});
    seekers.push_back(std::move(m));
  }

  // Resolve a whole step's blasts together. Only the strongest hit on each racer counts.
  struct Hit {
    double loss = 0, dx = 0, dy = 0;
    int owner = -1, id = -1;
    bool mine = false;
  };
  std::array<Hit, 8> hits{};
  std::erase_if(mines, [&](const Mine &m) {
    int age = tick - m.born;
    if (age >= mineLife)
      return true;
    if (age < mineArm)
      return false;
    // Continuous first entry into an armed sphere, including across the lap seam.
    double u = 2;
    int trigger = -1;
    for (auto &q : players) {
      if (q.done || q.i == m.owner)
        continue;
      auto &a = before[q.i];
      Vec d{tr.delta(a.x - m.s), a.y - m.x, a.z - m.y};
      Vec v{q.s - a.x, q.x - a.y, q.y - a.z};
      double A = v.dot(v), B = d.dot(v), C = d.dot(d) - mineTrigger * mineTrigger;
      if (C > 0 && (B >= 0 || B * B < A * C))
        continue;
      double t = C <= 0 ? 0. : (-B - sqrt(max(0., B * B - A * C))) / A;
      if (t <= 1 && t < u) {
        u = t;
        trigger = q.i;
      }
    }
    if (trigger < 0)
      return false;
    events.push_back({tick, ++seq, "mine_blast", m.owner, trigger, double(m.id), m.s, m.x, m.y});
    for (auto &q : players) {
      if (q.done || q.i == m.owner || q.shield > 0)
        continue;
      auto &a = before[q.i];
      double dz = tr.delta(a.x + (q.s - a.x) * u - m.s);
      double x = a.y + (q.x - a.y) * u - m.x, y = a.z + (q.y - a.z) * u - m.y;
      double d = hypot(dz, hypot(x, y));
      if (d >= mineBlast)
        continue;
      double loss = 20 * min(1., (mineBlast - d) / (mineBlast - mineTrigger));
      auto &h = hits[q.i];
      if (h.loss > loss || (h.loss == loss && h.id < m.id))
        continue;
      double angle = hypot(x, y) > .001 ? atan2(y, x) : tau * q.id / 8.;
      h = {loss, .65 * loss * cos(angle), .65 * loss * sin(angle), m.owner, m.id, true};
    }
    return true;
  });
  std::erase_if(seekers, [&](Seeker &m) {
    auto &p = players[m.target];
    auto event = [&](const char *kind) {
      events.push_back({tick, ++seq, kind, m.owner, m.target, double(m.id), m.s, m.x, m.y});
      return true;
    };
    int age = tick - m.born;
    if (p.done)
      return event("lost");
    if (!age)
      return false;
    auto old = before[p.i];
    double gap = old.x - m.s, advance = p.s - old.x;
    if (m.freeze < 0) {
      aim(m, p);
      // Leave a full 48 subsequent simulation steps even if the racer slows down.
      if (age >= warning - terminal && gap <= (terminal + 1) * (dash * dt - advance)) {
        m.freeze = tick;
        double reach = steering * terminal * dt;
        double k = min(1., reach / max(1e-9, hypot(m.ax - m.x, m.ay - m.y)));
        m.ax = m.x + (m.ax - m.x) * k;
        m.ay = m.y + (m.ay - m.y) * k;
        event("commit");
      }
    }
    int remaining = max(warning - age, m.freeze < 0 ? terminal : m.freeze + terminal - tick);
    double ds = (m.freeze < 0 ? speed : dash) * dt;
    if (remaining > 0)
      ds = min(ds, advance + gap / (remaining + 1));
    double dx = m.ax - m.x, dy = m.ay - m.y;
    double f = min(1., steering * dt / max(1e-9, hypot(dx, dy)));
    dx *= f;
    dy *= f;
    // Swept crossing of the moving target plane, clipped at first wall contact.
    double u = ds >= gap + advance - 1e-10 ? clamp(gap / max(1e-12, ds - advance), 0., 1.) : 1.;
    auto outside = [&](double t) {
      double s = m.s + t * ds;
      const auto *zone = tr.zoneAt(s);
      if (!cfg.legacyZones && zone && zone->kind == "open-sky")
        return false;
      return hypot(m.x + t * dx, m.y + t * dy) >= tr.radius - tr.squeeze(s, time() - (1 - t) * dt);
    };
    bool wall = outside(u);
    if (wall) {
      double lo = 0;
      for (int j = 0; j < 12; ++j) {
        double mid = (lo + u) * .5;
        if (outside(mid))
          u = mid;
        else
          lo = mid;
      }
    }
    m.s += ds * u;
    m.x += dx * u;
    m.y += dy * u;
    if (wall || (remaining <= 0 && ds >= gap + advance - 1e-10) || age >= life) {
      event(wall ? "seeker_wall" : "blast");
      for (const auto &q : players) {
        if (q.done || q.i == m.owner || q.shield > 0)
          continue;
        const auto &a = before[q.i];
        double dz = tr.delta(a.x + (q.s - a.x) * u - m.s);
        double x = a.y + (q.x - a.y) * u - m.x, y = a.z + (q.y - a.z) * u - m.y;
        double d = hypot(dz, hypot(x, y));
        if (d >= 6.)
          continue;
        double loss = d <= 2 ? 25 : d <= 4 ? 25 - 6.5 * (d - 2) : 6 * (6 - d);
        auto &h = hits[q.i];
        if (h.loss > loss || (h.loss == loss && h.id < m.id))
          continue;
        double angle = hypot(x, y) > .001 ? atan2(y, x) : tau * q.id / 8.;
        double kick = loss * .56;
        h = {loss, kick * cos(angle), kick * sin(angle), m.owner, m.id};
      }
      return true;
    }
    if (age % 2 == 0) {
      if (m.path.size() >= 13)
        m.path.erase(m.path.begin());
      m.path.push_back({tick, 0, m.s, m.x, m.y});
    }
    return false;
  });

  for (auto &p : players) {
    auto h = hits[p.i];
    if (h.id < 0)
      continue;
    p.v = max(0., p.v - h.loss);
    p.vx += h.dx;
    p.vy += h.dy;
    double k = min(1., 32. / max(.001, hypot(p.vx, p.vy)));
    p.vx *= k;
    p.vy *= k;
    p.flinch = .09 + .15 * h.loss / 25;
    p.shield = .75;
    ++p.received;
    ++players[h.owner].tags;
    events.push_back({tick, ++seq,
                      h.mine         ? "mine_hit"
                      : h.loss == 25 ? "direct"
                                     : "impact",
                      h.owner, p.i, double(h.id), p.s, p.x, p.y});
  }

  for (auto &p : players) {
    auto &slot = inventory[p.i];
    if (p.done || slot.item)
      continue;
    auto a = before[p.i];
    for (int k = 0; k < int(capsules.size()); k += 3) {
      auto c = capsules[k];
      int lap = int(a.x / tr.length);
      double s = lap * tr.length + c.s;
      int bit = 1 << (lap * int(capsules.size() / 3) + k / 3);
      if (a.x >= s || p.s < s || (slot.collected & bit))
        continue;
      double u = (s - a.x) / (p.s - a.x);
      int picked = -1;
      double best = 3.5;
      for (int j = k; j < k + 3; ++j) {
        const auto &pod = capsules[j];
        double d = hypot(a.y + (p.x - a.y) * u - pod.x, a.z + (p.y - a.z) * u - pod.y);
        if (d <= best && (picked < 0 || d < best)) {
          picked = j;
          best = d;
        }
      }
      if (picked < 0)
        continue;
      slot.item = capsules[picked].item;
      slot.collected |= bit;
      emit("pickup", p, -1, picked);
      break;
    }
  }
}

void Race::itemBot(const Player &p, PilotAction &a) const {
  const auto &slot = inventory[p.i];
  a.fire = !p.prev_fire && (targetFor(p) >= 0 || (slot.item == warpItem && !slot.warp) ||
                            (slot.item == mineItem && canDrop(p)));
  if (!slot.item) {
    double best = 1e9;
    for (int k = 0; k < int(capsules.size()); ++k) {
      auto c = capsules[k];
      double gap = tr.wrap(c.s - p.s);
      if (gap > 88 || (p.i + k / 3 * 3 + int(p.s / tr.length)) % 8 >= 2)
        continue;
      double d = hypot(c.x - p.x, c.y - p.y);
      if (d >= best)
        continue;
      best = d;
      auto &n = tr.at(p.s + p.v * .18);
      a.x = (9 * (c.x - p.x) - 3.6 * p.vx + n.kx * p.v * p.v * .78) / 48;
      a.y = (9 * (c.y - p.y) - 3.6 * p.vy + n.ky * p.v * p.v * .78) / 48;
    }
  }
  if (slot.warp) {
    auto &n = tr.at(p.s + p.v * .16);
    a.x = (-p.x * 6 - p.vx * 3 + n.kx * 5200.) / 48;
    a.y = (-p.y * 6 - p.vy * 3 + n.ky * 5200.) / 48;
  }
  for (auto &m : mines) {
    double gap = tr.wrap(m.s - p.s);
    if (m.owner == p.i || gap > 70 || tick - m.born + gap * 120 / max(1., p.v) < mineArm)
      continue;
    double x = p.x + .22 * p.vx - m.x, y = p.y + .22 * p.vy - m.y;
    if (hypot(x, y) < 3.3) {
      a.x = x >= 0 ? .78 : -.78;
      a.y = y >= 0 ? .62 : -.62;
      break;
    }
  }
  for (auto &m : seekers) {
    if (m.target != p.i || m.freeze < 0 || tick - m.freeze < 5 + (p.i % 4) * 3)
      continue;
    double dx = p.x + .16 * p.vx - m.ax, dy = p.y + .16 * p.vy - m.ay;
    if (hypot(dx, dy) > 6.2)
      continue;
    if (hypot(dx, dy) < .25) {
      dx = p.i % 2 ? 1 : -1;
      dy = 0;
    }
    double d = hypot(dx, dy);
    a.x = dx / d;
    a.y = dy / d;
  }
}
} // namespace star
