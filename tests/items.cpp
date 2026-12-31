#include "starline/replay.hpp"
#include <iostream>
using namespace star;
static void check(bool ok, const char *message) {
  if (!ok)
    throw std::runtime_error(message);
}
int main() {
  Track tr("arc");
  Config cfg;
  cfg.rules = 2;
  cfg.assist = false;
  auto duel = [&](double gap) {
    Race r(tr, cfg);
    for (auto &p : r.players) {
      p.done = p.i >= 2;
      p.s = 145 + p.i * gap;
      p.x = p.y = 0;
      p.v = 60;
      p.fuel = 0;
    }
    r.inventory[0].item = 1;
    return r;
  };
  Commands fire{};
  fire[0].fire = true;
  {
    auto r = duel(5);
    r.step(fire);
    check(r.inventory[0].item && r.seekers.empty(), "no target");
    r.players[1].s += 10;
    r.step(fire);
    check(r.seekers.empty(), "held fire");
    r.step({});
    r.step(fire);
    check(r.seekers.size() == 1 && !r.inventory[0].item, "repress");
    r.players[1].done = 1;
    r.step({});
    check(r.seekers.empty(), "finish");
  }
  {
    auto r = duel(45);
    auto &p = r.players[2];
    p.done = 0;
    p.s = 151;
    p.x = 3;
    p.v = 60;
    r.inventory[2].item = 1;
    auto commands = fire;
    commands[2].fire = true;
    r.step(commands);
    check(r.seekers.size() == 1 && r.seekers[0].owner == 2 && r.inventory[0].item, "closest wins");
  }
  {
    auto r = duel(65);
    auto &p = r.players[0];
    auto c = r.capsules.front();
    p.s = c.s - .2;
    p.x = c.x;
    p.y = c.y;
    r.step(fire);
    check(r.inventory[0].item && r.inventory[0].collected == 1 && r.seekers.size() == 1, "use then collect");
    p.s = c.s - .2;
    r.inventory[0].item = 0;
    r.step({});
    check(!r.inventory[0].item, "no repeat");
    p.s += tr.length - .5;
    r.step({});
    check(r.inventory[0].item, "new lap");
  }
  for (int dist : {9, 50, 99, 215})
    for (bool dodge : {false, true}) {
      auto r = duel(dist);
      r.step(fire);
      int freeze = -1;
      double ax = 0, ay = 0;
      for (int k = 0; k < 540 && !r.seekers.empty(); ++k) {
        auto &m = r.seekers[0];
        if (m.freeze >= 0) {
          if (freeze < 0) {
            freeze = r.tick;
            ax = m.ax;
            ay = m.ay;
          }
          check(ax == m.ax && ay == m.ay, "no retarget");
        }
        Commands steer{};
        for (int i : {0, 1}) {
          auto &p = r.players[i];
          auto &n = tr.at(p.s);
          double bend = max(.48, 1 - p.x * n.kx - p.y * n.ky);
          double lat = p.v * p.v / bend * (1 - clamp(1 - p.v / 83, .15, .82));
          steer[i] = {n.kx * lat / 48, n.ky * lat / 48};
        }
        if (dodge && freeze >= 0)
          steer[1] = {0, 1};
        r.step(steer);
      }
      check(freeze >= 0 && r.tick - freeze >= 48 && r.tick >= 79, "warning window");
      std::cerr << dist << " dodge=" << dodge << " hit=" << r.players[1].received << " tick=" << r.tick
                << "\n";
      check(dodge ? r.players[1].v > 36. : r.players[1].received && r.players[1].v <= 35.01,
            "direct or reduced blast");
    }
  {
    auto r = duel(40);
    for (auto &p : r.players)
      p.s += tr.length - 160;
    r.step(fire);
    check(r.seekers.size() == 1, "lap seam");
    auto &m = r.seekers.front();
    m.s = tr.offset * tr.length;
    m.x = 13.9;
    r.step({});
    check(r.seekers.empty() && r.events.back().kind == "seeker_wall", "moving wall");
  }
  {
    // Begin a lateral cut during tracking, then carry it through the frozen window.
    int clear = 0;
    for (int direction = 0; direction < 16; direction++) {
      auto r = duel(80);
      double a = tau * direction / 16;
      auto &p = r.players[1];
      p.x = -5 * cos(a);
      p.y = -5 * sin(a);
      p.vx = 9 * cos(a);
      p.vy = 9 * sin(a);
      Commands move = fire;
      move[1] = {cos(a), sin(a)};
      do {
        r.step(move);
      } while (!r.seekers.empty() && r.tick < 540);
      for (auto &e : r.events)
        if (e.kind == "blast" && !p.received)
          ++clear;
    }
    std::cerr << "Early cuts clear: " << clear << "/16\n";
    check(clear > 0, "pre-steer avoids splash");
  }
  for (int i = -1; i < 3; ++i) {
    auto r = duel(80);
    check(r.capsules.size() == 18, "triple groups");
    auto &p = r.players[0];
    auto c = r.capsules[max(i, 0)];
    p.s = c.s - .1;
    p.x = i < 0 ? 0 : c.x;
    p.y = i < 0 ? 0 : c.y;
    r.inventory[0].item = 0;
    r.step({});
    check(r.inventory[0].item && r.inventory[0].collected == 1, "all three and centerline");
  }
  for (double miss : {0., 7.}) {
    auto r = duel(10);
    r.tick = 123;
    // Inject a terminal crossing without contact resolution to isolate blast distance.
    std::array<Vec, 8> a{};
    for (auto &p : r.players) {
      p.done = 0;
      p.s = 152;
      p.x = 0;
      p.y = 0;
      if (p.i == 1)
        p.x = miss;
      if (p.i == 2)
        p.x = 4;
      if (p.i == 3)
        p.s += 5;
      if (p.i == 4)
        p.x = 6;
      if (p.i == 5)
        p.shield = .2;
      if (p.i == 6)
        p.s += 6.1;
      if (p.i == 7)
        p.x = 3;
      a[p.i] = {p.s, p.x, p.y};
    }
    r.seekers = {{10, 0, 1, 1, 50, 151, 0, 0, 0, 0, {}}};
    r.items({}, a);
    check(r.seekers.empty() && r.events.front().kind == "blast", "detonate even on miss");
    auto &p = r.players;
    check(p[0].v == 60 && p[1].v == (miss ? 60 : 35) && p[2].v == 48 && p[3].v == 54 && p[7].v == 41.5,
          "falloff");
    check(!p[4].received && !p[5].received && !p[6].received && p[2].vx > 0, "sphere, protection, impulse");
    check(p[0].tags == (miss ? 3 : 4), "multi credit");
    for (auto &q : p)
      q.shield = 0;
    r.seekers = {{11, 0, 1, 1, 50, 151, 0, 0, 0, 0, {}}, {12, 1, 2, 1, 50, 151, 4, 0, 4, 0, {}}};
    r.items({}, a);
    check(p[2].v == 23 && p[2].received == 2 && p[1].tags > 0, "strongest only");
  }
  {
    auto r = duel(0);
    r.inventory[0].item = warpItem;
    r.step(fire);
    check(r.inventory[0].warp == 180 && r.players[0].bumps == 0 && !r.inventory[0].item,
          "phase through pilot");
    auto &p = r.players[0];
    r.players[1].done = 1;
    for (int i = 1; i < 180; ++i) {
      p.x = p.y = p.vx = p.vy = 0;
      r.step({});
      check(p.v <= 145. && r.inventory[0].warp == 180 - i, "warp timer and cap");
    }
    check(p.v == 145., "top speed");
    r.step({});
    check(!r.inventory[0].warp && p.v < 145. && p.v > 140., "smooth release");
  }
  {
    auto r = duel(25);
    auto &p = r.players[0];
    p.x = 12.75;
    p.vx = 20;
    r.inventory[0].item = warpItem;
    r.step(fire);
    check(!r.inventory[0].warp && !r.inventory[0].item, "wall ends warp");
  }
  {
    auto r = duel(50);
    auto &p = r.players[0];
    r.inventory[0].item = mineItem;
    p.s = tr.offset * tr.length + 3;
    r.step(fire);
    check(r.mines.empty() && r.inventory[0].item, "narrow throat retains mine");
    p.s = 145;
    r.step({});
    r.step(fire);
    check(r.mines.size() == 3 && !r.inventory[0].item && !r.canDrop(p), "deploy and reserve space");
    std::array<Vec, 8> a{};
    auto m = r.mines[0];
    auto &q = r.players[1];
    for (auto *x : {&p, &q}) {
      x->s = m.s;
      x->x = m.x;
      x->y = m.y;
      a[x->i] = {x->s, x->x, x->y};
    }
    r.tick = m.born + mineArm - 1;
    r.items({}, a);
    check(r.mines.size() == 3 && q.received == 0, "arming grace");
    r.tick++;
    r.inventory[1].warp = 120;
    r.items({}, a);
    check(r.mines.size() == 2 && !p.received && q.received == 1 && p.tags == 1 && q.v < 41,
          "armed, independent, warp vulnerable, owner immune");
    r.tick = m.born + mineLife;
    r.items({}, a);
    check(r.mines.empty(), "expire");
  }
  {
    Track leap("horizon-leap");
    Race r(leap, cfg);
    auto &p = r.players[0];
    p.s = leap.length * .50;
    p.x = 22.;
    p.y = 0;
    check(r.canDrop(p), "open sky room");
    r.inventory[0].item = mineItem;
    r.step(fire);
    check(r.mines.size() == 3 && r.mines[0].x > 20, "mine stays on open sky flight line");
  }
  for (auto id : {"arc", "wave", "horizon-leap"}) {
    Track t(id);
    Race r(t, cfg);
    Tape rec(r);
    int launches = 0, strikes = 0;
    while (!r.finished() && r.tick < 20000) {
      rec.advance(r, r.bots());
      for (auto &e : r.events) {
        launches += e.kind == "launch";
        strikes += e.kind == "impact" || e.kind == "direct";
      }
    }
    std::cout << id << " launches=" << launches << " hits=" << strikes << "\n";
    check(launches > 0, "bot pickup and fire");
    rec.verify(t);
  }
}
