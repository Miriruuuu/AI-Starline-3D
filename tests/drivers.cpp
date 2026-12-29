#include "starline/drivers.hpp"
#include <iostream>
using namespace star;
int main(int argc, char **argv) {
  if (argc != 3)
    return 1;
  Track tr("arc");
  Config c;
  c.contest = true;
  c.laps = 1;
  Race r(tr, c);
  Tape t(r);
  string f = argv[1], b = argv[2];
  Drivers d(t, {f, f, f, f, f, b, b, b});
  while (!r.finished() && r.tick < 18000) {
    auto cmd = d.decide(r, t);
    t.advance(r, cmd);
  }
  std::cout << t.faults.dump() << std::endl;
  if (!r.finished() || t.faults.size() != 5)
    return 1;
  vector<string> expected = {"timeout", "exit", "invalid", "stale", "overflow"};
  for (auto &j : t.faults)
    if (expected.at(j.at("i").get<int>()) != j.at("reason").get<string>())
      return 1;
  t.verify(tr);
  return 0;
}

