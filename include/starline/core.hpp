#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <numbers>
#include <stdexcept>
#include <string>
#include <vector>
namespace star {
constexpr double tau = 2 * std::numbers::pi, dt = 1. / 120;
constexpr int v2_cell = 8400, v2_max_cells = 3, v2_max_fuel = v2_cell * v2_max_cells, v2_regen = 6,
              v2_burst_ticks = 96, v2_mini_burst_ticks = 42, v2_pad_cd = 40, v2_rail_detach_cd = 54,
              v2_chain_ticks = 240, v2_trail_life = 240, v2_draft_full_ticks = 72, v2_draft_cd = 180;
constexpr double v2_cruise = 60., v2_burst_kick = 15., v2_mini_kick = 8., v2_burst_top = 100., v2_stack_top = 115.,
                 v2_burst_accel = 76., v2_burst_decel = 25., v2_gate_radius = 3.85, v2_open_mini_radius = 4.8,
                 v2_bullseye_ratio = .25, v2_gate_base = .12, v2_gate_bonus = .18, v2_mini_gate_base = .05,
                 v2_mini_gate_bonus = .05, v2_rail_attach_dist = 2.6, v2_rail_speed = 96.,
                 v2_rail_detach_pull = .45, v2_pad_min_v = 45., v2_pad_min_vn = 2.5, v2_pad_min_out_vn = 18.,
                 v2_pad_gain = 1.45, v2_pad_max_vn = 30., v2_pad_kick = 22., v2_pad_top = 108.,
                 v2_rail_chain_q = .60, v2_draft_min_gap = 4., v2_draft_max_gap = 100., v2_draft_enter = 4.2,
                 v2_draft_pull = 6., v2_draft_surge = 14., v2_axle_taper = 28., v2_axle_gear_omega = .58,
                 v2_axle_hand_half = .14, v2_axle_win_half = .52;
constexpr int v2_axle_gears = 6, v2_axle_win_burst = 54;
using std::clamp;
using std::hypot;
using std::max;
using std::min;
using std::string;
using std::vector;
struct Vec {
  double x, y, z;
  Vec operator+(Vec b) const { return {x + b.x, y + b.y, z + b.z}; }
  Vec operator-(Vec b) const { return {x - b.x, y - b.y, z - b.z}; }
  Vec operator*(double a) const { return {x * a, y * a, z * a}; }
  double dot(Vec b) const { return x * b.x + y * b.y + z * b.z; }
  Vec cross(Vec b) const { return {y * b.z - z * b.y, z * b.x - x * b.z, x * b.y - y * b.x}; }
  double norm() const { return sqrt(dot(*this)); }
  Vec unit() const {
    double n = norm();
    if (!(n > 1e-10))
      throw std::runtime_error("degenerate curve");
    return *this * (1 / n);
  }
  Vec rotate(Vec axis, double a) const {
    return *this * cos(a) + axis.cross(*this) * sin(a) + axis * (dot(axis) * (1 - cos(a)));
  }
};
struct Node {
  Vec c, t, r, u;
  double s, kx, ky;
};
struct Gate {
  double s = 0, x = 0, y = 0, radius = v2_gate_radius, r_min = 2.2, r_max = 6.2, phase_deg = 0;
  bool seeded = false, mini = false, has_phase = false;
};
struct RailKey {
  double f, a;
};
struct Rail {
  string id, kind = "rail";
  double s0 = 0, s1 = 0, depth_min = 0, depth_max = v2_rail_attach_dist, half_angle = tau * .25;
  double w_min_deg = 90., w_max_deg = 180., twist_deg = 0.;
  int gate = -1;
  bool seeded_width = false, seeded_angle = false;
  vector<RailKey> keys;
  double angle(double f) const {
    f = clamp(f, 0., 1.);
    for (size_t i = 1; i < keys.size(); i++)
      if (f <= keys[i].f) {
        double span = max(1e-9, keys[i].f - keys[i - 1].f);
        return keys[i - 1].a + (keys[i].a - keys[i - 1].a) * ((f - keys[i - 1].f) / span);
      }
    return keys.back().a;
  }
};
struct Zone {
  string id, kind;
  double s0 = 0, s1 = 0, param = 0;
};
struct Track {
  string id, name, world, tag, digest, geometry;
  int version, bands;
  double length, radius, depth, pulse, frequency, offset;
  vector<Node> nodes;
  vector<Gate> gates;
  vector<Rail> rails;
  vector<Zone> zones;
  vector<double> capsule_marks;
  vector<std::array<double, 2>> grid;
  vector<double> planes;
  vector<string> modes;
  explicit Track(string id, bool bake = false);
  double wrap(double s) const { return fmod(fmod(s, length) + length, length); }
  double delta(double d) const {
    return d > length * .5 || d < -length * .5 ? std::remainder(d, length) : d;
  }
  const Node &at(double s) const { return nodes[size_t(wrap(s) * nodes.size() / length) % nodes.size()]; }
  const Zone *zoneAt(double s) const {
    double w = wrap(s);
    for (const auto &z : zones)
      if (w >= z.s0 && w <= z.s1)
        return &z;
    return nullptr;
  }
  Gate next(double s) const {
    double w = wrap(s);
    for (auto g : gates)
      if (g.s > w)
        return g;
    return gates.front();
  }
  double squeeze(double s, double time) const;
};
struct Config {
  string mode = "battle";
  int hero = 0, laps = 3, seed = 0, rotation = 0, interval = 6, rules = 1;
  bool assist = true, contest = false;
  std::array<int, 8> strategy{};
  bool legacySanctum = false;
  bool legacyRift = false;
  bool legacyCores = false;
  bool legacySky = false, legacyGlide = false, legacyDrift = false;
  bool legacyZones = false; // Set only by the replay reader for zones1 recordings.
};
struct PilotAction {
  double x = 0, y = 0;
  bool boost = false, brake = false, fire = false;
  PilotAction valid(int rules = 1) const {
    if (!std::isfinite(x) || !std::isfinite(y))
      return {};
    double d = max(1., hypot(x, y));
    if (rules >= 2)
      return {x / d, y / d, boost, false, fire};
    return {x / d, y / d, boost && !brake, brake, fire};
  }
};
using Commands = std::array<PilotAction, 8>;
struct TrailPoint {
  int tick = 0, seq = 0;
  double s = 0, x = 0, y = 0;
};
struct Player {
  int i = 0, id = 0, slot = 0, plane = 0, hits = 0, rings = 0, tags = 0, received = 0, bumps = 0;
  int fuel = 0, burst = 0, burst_mask = 0, burst_seq = 0, perfects = 0, manual_bursts = 0, free_bursts = 0,
      fuel_overflow = 0, burst_ticks_total = 0;
  int ricochet_cd = 0, ricochets = 0, chain = 0, max_chain = 0, chain_timer = 0, on_rail = -1,
      rail_detach_cd = 0;
  int draft_target = -1, draft_seq = 0, draft_ticks = 0, draft_cd = 0, slingshots = 0;
  double s = 0, x = 0, y = 0, v = 0, vx = 0, vy = 0, energy = 100, charge = 0, hit = 0, last = 0, done = 0,
         cd = 0, shield = 0, flinch = 0, flash = 0, catchup = 0;
  bool boost = false, brake = false, lock = false, prev_boost = false, prev_fire = false, grazing = false,
       rail_attached = false;
  vector<double> laps, rail_cov;
  vector<int> rail_granted;
  vector<uint8_t> rail_done;
  std::array<int, 8> draft_used{};
  vector<TrailPoint> trail;
};
struct Shot {
  int owner;
  double s, x, y, vx, vy, life;
};
struct Event {
  int tick, seq;
  string kind;
  int i, other;
  double value, s, x, y;
  bool operator==(const Event &) const = default;
};
constexpr int seekerItem = 1, mineItem = 4, warpItem = 9;
constexpr int warpTicks = 180, mineArm = 54, mineLife = 600;
constexpr double warpTop = 145., mineTrigger = 2.45, mineBlast = 4.;
struct Capsule { double s, x, y; int item; };
struct Mine { int id, owner, born, index; double s, x, y; };
struct Inventory {
  int item = 0, warp = 0, collected = 0; // One bit per group per lap.
};
struct Seeker {
  int id, owner, target, born, freeze = -1;
  double s = 0, x = 0, y = 0, ax = 0, ay = 0;
  vector<TrailPoint> path;
};
struct RiftRun {
  int charge = 0, recoil = 0, flight = 0;
  bool spent = false;
};
struct StarRun {
  int streak = 0, flow = 0, dock = 0;
};
struct AbyssRun {
  int beat = 0, age = 0, rides = 0, assist = 0, eddy = 0, recovery = 0;
};
struct DriftRun {
  int ticks = 0, gap = 0, direction = 0, jet = 0, level = 0, link = 0;
  double yaw = 0;
};
struct DragonRun {
  int winds = 0, lift = 0;
  double trail = 0;
  bool flow = false;
};
struct CloudRun {
  bool riding = false, airborne = false;
  int splash = 0;
};
struct State {
  std::array<DriftRun,8> drift{};
  std::array<int,8> driftNeutral{}, driftChain{};
  std::array<DragonRun,8> dragon{};
  std::array<CloudRun,8> clouds{};
  std::array<AbyssRun,8> abyss{};
  std::array<int,8> resonance{}, jet{}, skyPull{};
  std::array<int,8> starEnergy{};
  std::array<int,8> swimRun{}, bubbleTicks{};
  std::array<StarRun,8> stars{};
  std::array<RiftRun,8> rift{};
  std::array<int,8> windowRun{}, bestWindowRun{};
  vector<Inventory> inventory;
  vector<Seeker> seekers;
  vector<Mine> mines;
  int tick = 0, seq = 0;
  vector<Player> players;
  vector<Shot> shots;
  std::array<int, 64> contacts{};
};
struct Race : State {
  const Track &tr;
  Config cfg;
  bool combat;
  vector<Gate> gates;
  vector<Rail> rails;
  vector<Event> events;
  vector<Capsule> capsules;
  bool canDrop(const Player &) const;
  int targetFor(const Player &) const;
  void items(const Commands &, const std::array<Vec,8> &);
  void itemBot(const Player &, PilotAction &) const;
  Race(const Track &, Config = {});
  const Gate &nextGate(double s) const {
    double w = tr.wrap(s);
    for (const auto &g : gates)
      if (g.s > w)
        return g;
    return gates.front();
  }
  double time() const { return tick * dt; }
  bool finished() const {
    return std::all_of(players.begin(), players.end(), [](auto &p) { return p.done; });
  }
  void emit(string k, const Player &p, int other = -1, double v = 0) {
    events.push_back({tick, ++seq, k, p.i, other, v, p.s, p.x, p.y});
  }
  vector<int> rank() const;
  Commands bots() const;
  void step(const Commands &);
  void fly(Player &, PilotAction, double);
  void battle(const Commands &);
  void resolve(Player &, Player &, int);
};
string checksum(const string &);
} // namespace star
