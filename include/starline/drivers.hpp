#pragma once
#include "replay.hpp"
#include <memory>
namespace star {
string observation(const Race&, int i);
struct Child;
struct Drivers {
  std::array<std::unique_ptr<Child>, 8> bots;
  Commands held{};
  std::array<bool,8> itemHeld{};
  int timeout;
  Drivers(Tape &, vector<string> paths, int timeout = 25);
  ~Drivers();
  Commands decide(const Race &, Tape &);
};
} // namespace star
