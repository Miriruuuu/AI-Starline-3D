#include "starline/replay.hpp"
#include "starline/gravity.hpp"
#include <cstring>
#include <filesystem>
#include <fstream>
namespace star {
static const string engine_v1 = "starline-1.0-" __clang_version__;
static const string engine_v2 = "starline-2.0-zones1-" __clang_version__;
static string engineFor(const Config &cfg) {
  if (cfg.rules == 2 && cfg.mode == "battle" && cfg.legacyZones) return "starline-2.0-arsenal-zones1-" __clang_version__;
  if (cfg.rules == 2 && cfg.mode == "battle") return "starline-2.0-arsenal-zones2-" __clang_version__;
  return cfg.rules >= 2 ? engine_v2 : engine_v1;
}
static void ensure(bool b, string why) {
  if (!b)
    throw std::runtime_error("Replay: " + why);
}
J snapshot(const Race &r) {
  J j = {{"tick", r.tick},    {"time", r.time()},   {"players", r.players},   {"shots", r.shots},
         {"order", r.rank()}, {"combat", r.combat}, {"assist", r.cfg.assist}, {"rules", r.cfg.rules}};
  if ((r.tr.id == "horizon-rift" || r.tr.id == "horizon-aurora") && r.cfg.rules >= 2 && !r.cfg.legacyRift)
    j["rift"] = r.rift;
  if ((r.tr.id == "horizon-rift" || r.tr.id == "horizon-aurora") && r.cfg.rules >= 2 && !r.cfg.legacyCores)
    j["stars"] = r.stars;
  if (r.tr.id == "frostheim-waltz" && r.cfg.rules >= 2) {
    j["drift"] = r.drift;
    j["driftChain"] = r.driftChain;
  }
  if (r.tr.id == "frostheim-drift" && r.cfg.rules >= 2) j["drift"] = r.drift;
  if ((r.tr.id == "celestial-stairway" || r.tr.id == "celestial-dragon") && r.cfg.rules >= 2) {
    j["skyPull"] = r.skyPull;
    if (r.tr.id == "celestial-dragon") j["dragon"] = r.dragon;
    if (!r.cfg.legacyGlide) j["clouds"] = r.clouds;
  }
  const bool temple = r.tr.id == "atlantis-poseidon";
  if (temple && r.cfg.rules >= 2)
    for (auto &p : r.players)
      j["poseidon"].push_back({{"power", r.resonance[p.i]}, {"jet", r.jet[p.i]}});
  if ((temple || r.tr.id == "atlantis-abyss") && r.cfg.rules >= 2)
    for (auto &p : r.players) {
      const auto &a = r.abyss[p.i];
      j["abyss"].push_back(a);
    }
  if ((r.tr.id == "atlantis-tide" || temple || r.tr.id == "atlantis-abyss") && r.cfg.rules >= 2) {
    for (auto &p : r.players)
      j["tide"].push_back({{"run", r.swimRun[p.i]}, {"bubble", r.bubbleTicks[p.i]}});
  }
  if (r.tr.id == "horizon-aurora" && r.cfg.rules >= 2) {
    for (auto &p : r.players) {
      int energy = r.starEnergy[p.i];
      j["aurora"].push_back({{"energy", energy},
                             {"tier", gravity::tier(energy)},
                             {"duration", gravity::duration(energy)},
                             {"top", gravity::ceiling(energy)}});
    }
  }
  if (!r.inventory.empty()) {
    j["totalLaps"] = r.cfg.laps;
    j["inventory"] = r.inventory;
    j["mines"] = r.mines;
    j["seekers"] = r.seekers;
    j["capsules"] = r.capsules;
    for (auto &p : r.players) {
      auto &slot = j["inventory"][p.i];
      slot["target"] = r.targetFor(p);
      slot["canDrop"] = r.canDrop(p);
    }
  }
  return j;
}
Tape::Tape(const Race &r) : cfg(r.cfg), track(r.tr.id), digest(r.tr.digest), keys{r} {
  for (auto &p : r.players)
    roster.push_back({{"i", p.i}, {"avatar", p.id}, {"slot", p.slot}, {"pilot", "builtin"}});
}
void Tape::advance(Race &r, const Commands &c) {
  inputs.push_back(c);
  r.step(c);
  events.insert(events.end(), r.events.begin(), r.events.end());
  if (r.tick % 240 == 0)
    keys.push_back(r);
  if (r.finished())
    result = snapshot(r);
}
void Tape::save(string path) const {
  vector<uint8_t> data;
  for (auto &cmd : inputs)
    for (auto &a : cmd) {
      for (double v : {a.x, a.y}) {
        auto p = reinterpret_cast<const uint8_t *>(&v);
        data.insert(data.end(), p, p + 8);
      }
      data.push_back(a.boost + 2 * a.brake + 4 * a.fire);
    }
  J j = {{"result", result},
         {"format", cfg.rules >= 2 ? 2 : 1},
         {"engine", engineFor(cfg)},
         {"rules", cfg.rules},
         {"track", track},
         {"digest", digest},
         {"cfg", cfg},
         {"keys", keys},
         {"events", events},
         {"inputs", J::binary(std::move(data))},
         {"roster", roster},
         {"faults", faults}};
  auto bytes = J::to_msgpack(j);
  string raw(bytes.begin(), bytes.end());
  std::ofstream out(path + ".tmp", std::ios::binary);
  out << checksum(raw) << "\n";
  out.write(raw.data(), raw.size());
  out.close();
  ensure(bool(out), "write failed");
  std::filesystem::rename(path + ".tmp", path);
}
Tape::Tape(string path) {
  ensure(std::filesystem::file_size(path) < 64000000, "size");
  std::ifstream f(path, std::ios::binary);
  string sum;
  getline(f, sum);
  string raw((std::istreambuf_iterator<char>(f)), {});
  ensure(sum == checksum(raw), "checksum");
  auto j = J::from_msgpack(raw);
  int r = j.at("rules").get<int>();
  j.at("cfg").get_to(cfg);
  if (j.at("track") == "clockwork-sanctum" && !j.at("cfg").contains("legacySanctum")) cfg.legacySanctum = true;
  if (j.at("track") == "horizon-rift" && !j.at("cfg").contains("legacyRift")) cfg.legacyRift = true;
  if (j.at("track") == "horizon-rift" && !j.at("cfg").contains("legacyCores")) cfg.legacyCores = true;
  if (j.at("track") == "celestial-stairway" && !j.at("cfg").contains("legacySky")) cfg.legacySky = true;
  if (j.at("track") == "celestial-stairway" && !j.at("cfg").contains("legacyGlide")) cfg.legacyGlide = true;
  if (j.at("track") == "frostheim-drift" && !j.at("cfg").contains("legacyDrift")) cfg.legacyDrift = true;
  cfg.legacyZones = j.at("engine") == "starline-2.0-arsenal-zones1-" __clang_version__;
  ensure((r == 1 || r == 2) && j.at("format") == (r >= 2 ? 2 : 1) && j.at("engine") == engineFor(cfg),
         "incompatible version (use the matching STARLINE build)");
  ensure(cfg.rules == r, "incompatible rules");
  j.at("track").get_to(track);
  j.at("digest").get_to(digest);
  j.at("keys").get_to(keys);
  j.at("events").get_to(events);
  result = j.value("result", J{});
  roster = j.at("roster");
  faults = j.at("faults");
  auto &buf = j.at("inputs").get_binary();
  ensure(buf.size() % 136 == 0 && keys.size() == buf.size() / 136 / 240 + 1, "size");
  inputs.resize(buf.size() / 136);
  auto p = buf.data();
  for (auto &cmd : inputs)
    for (auto &a : cmd) {
      memcpy(&a.x, p, 8);
      memcpy(&a.y, p + 8, 8);
      a.boost = p[16] & 1;
      a.brake = p[16] & 2;
      a.fire = p[16] & 4;
      p += 17;
    }
}
void Tape::seek(Race &r, int tick) const {
  ensure(digest == r.tr.digest && tick >= 0 && tick <= size(), "track or tick");
  static_cast<State &>(r) = keys.at(tick / 240);
  r.events.clear();
  while (r.tick < tick)
    r.step(inputs.at(r.tick));
}
void Tape::verify(const Track &t) const {
  ensure(t.digest == digest, "different track");
  Race r(t, cfg);
  size_t i = 0;
  for (;;) {
    if (r.tick % 240 == 0)
      ensure(J(static_cast<const State &>(r)) == J(keys.at(r.tick / 240)),
             "state " + std::to_string(r.tick));
    if (r.tick == size())
      break;
    r.step(inputs[r.tick]);
    for (auto &e : r.events)
      ensure(i < events.size() && e == events[i++], "event " + std::to_string(r.tick));
  }
  if (!result.is_null()) {
    auto snap = snapshot(r);
    if (cfg.rules == 1 && !result.contains("rules"))
      ensure(result.at("tick") == snap.at("tick") && result.at("order") == snap.at("order") &&
                 result.at("players").size() == snap.at("players").size(),
             "result");
    else
      ensure(result == snap, "result");
  }
  ensure(i == events.size() && r.finished(), "incomplete");
}
} // namespace star
