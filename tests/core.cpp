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
  std::cout << "108 races OK\n";
  return 0;
} catch (std::exception &e) {
  std::cerr << e.what();
  return 1;
}
