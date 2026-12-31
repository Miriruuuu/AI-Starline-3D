#include "starline/replay.hpp"
#include <fstream>
namespace star {
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE(Vec, x, y, z)
NLOHMANN_DEFINE_TYPE_NON_INTRUSIVE(Node, c, t, r, u, s, kx, ky)
string checksum(const string &data) {
  uint64_t h = 14695981039346656037ull;
  for (unsigned char c : data)
    h = (h ^ c) * 1099511628211ull;
  return std::to_string(h);
}
static void check(bool ok, string msg) {
  if (!ok)
    throw std::runtime_error("track: " + msg);
}
// Closed centripetal Catmull-Rom. Resample by arc length, then transport
// the starting right vector and distribute residual seam roll over the lap.
static void generate(Track &tr, vector<Vec> pts, int n) {
  int m = pts.size();
  check(m >= 6 && m <= 4096, "points");
  auto curve = [&](double u) {
    double t = u * m;
    int i = int(t);
    t -= i;
    Vec a = pts[(i + m - 1) % m], b = pts[i % m], c = pts[(i + 1) % m], d = pts[(i + 2) % m];
    double l = sqrt((b - a).norm()), k = sqrt((c - b).norm()), r = sqrt((d - c).norm());
    check(min(l, min(k, r)) > .01, "repeated points");
    auto tangent = [](Vec a, Vec b, Vec c, double x, double y) {
      return (b - a) * (1 / x) - (c - a) * (1 / (x + y)) + (c - b) * (1 / y);
    };
    Vec v = tangent(a, b, c, l, k) * k, w = tangent(b, c, d, k, r) * k;
    return b + v * t + ((c - b) * 3 - v * 2 - w) * (t * t) + ((b - c) * 2 + v + w) * (t * t * t);
  };
  constexpr int div = 6400;
  vector<double> arc{0};
  Vec old = curve(0);
  for (int i = 1; i <= div; i++) {
    auto p = curve(i / double(div));
    arc.push_back(arc.back() + (p - old).norm());
    old = p;
  }
  tr.length = arc.back();
  auto &ns = tr.nodes;
  for (int i = 0; i <= n; i++) {
    double s = tr.length * i / n;
    int j = clamp(int(std::lower_bound(arc.begin(), arc.end(), s) - arc.begin()), 1, div);
    double u = (j - 1 + (s - arc[j - 1]) / (arc[j] - arc[j - 1])) / div;
    auto t = (curve(min(1., u + .0001)) - curve(max(0., u - .0001))).unit();
    Vec right;
    if (!i)
      right = t.cross({0, 1, 0}).unit();
    else {
      auto last = ns.back();
      auto axis = last.t.cross(t);
      right = last.r;
      if (axis.norm() > 1e-10)
        right = right.rotate(axis.unit(), acos(clamp(last.t.dot(t), -1., 1.)));
    }
    ns.push_back({curve(u), t, right, {}, s, 0, 0});
  }
  auto start = ns.front(), end = ns.back();
  ns.pop_back();
  double twist = atan2(end.r.cross(start.r).dot(start.t), end.r.dot(start.r));
  for (int i = 0; i < n; i++) {
    auto &p = ns[i];
    p.r = p.r.rotate(p.t, twist * i / n);
    if (tr.id == "celestial-stairway" || tr.id == "frostheim-waltz" || tr.id == "frostheim-drift" || tr.id == "celestial-dragon") p.r = p.t.cross({0,1,0}).unit();
    p.u = p.r.cross(p.t);
    auto k = (ns[(i + 1) % n].t - ns[(i + n - 1) % n].t) * (n / (2 * tr.length));
    p.kx = k.dot(p.r);
    p.ky = k.dot(p.u);
  }
}
double Track::squeeze(double s, double time) const {
  if (auto *z = zoneAt(s); z && (z->id == "sanctum-v1" || z->id == "tide-v1" || z->id == "stairway-v1" || z->id == "frost-v2" || z->id == "frost-v1" || z->id == "dragon-v1")) return 0.;
  double spacing = length / bands, d = s - offset * length, band = floor(d / spacing + .5);
  double f = clamp((39 - std::abs(d - band * spacing)) / 25, 0., 1.);
  return f * f * (3 - 2 * f) * (depth + pulse * cos(time * frequency + band * tau / 3 - 2.95));
}
static bool supportedWorld(const string &w) {
  static constexpr const char *worlds[] = {"event-horizon", "clockwork", "atlantis",
                                           "celestial",     "frostheim", "evergreen"};
  return std::find(std::begin(worlds), std::end(worlds), w) != std::end(worlds);
}
static bool supportedZone(const string &k) {
  static constexpr const char *kinds[] = {"open-sky",     "center-axle", "current-vortex",
                                          "plunge-drop",  "ice-barrier", "split-fork"};
  return std::find(std::begin(kinds), std::end(kinds), k) != std::end(kinds);
}
Track::Track(string key, bool bake) {
  check(!key.empty() && key.find_first_not_of("abcdefghijklmnopqrstuvwxyz0123456789_-") == string::npos,
        "id");
  string base = "assets/tracks/" + key;
  std::ifstream source(base + ".json");
  if (!source) {
    base = "assets/tracks/archive/" + key;
    source.open(base + ".json");
  }
  check(bool(source), "missing " + key);
  J j = J::parse(source);
  id = j.at("id");
  name = j.at("name");
  world = j.at("world");
  tag = j.value("tag", string{});
  version = j.at("version");
  radius = j.at("radius");
  bands = j.at("bands");
  depth = j.at("depth");
  pulse = j.at("pulse");
  frequency = j.at("frequency");
  offset = j.at("offset");
  int n = j.at("samples");
  grid = j.at("grid");
  j.at("planes").get_to(planes);
  modes = j.at("modes");
  check(!modes.empty() &&
            std::all_of(modes.begin(), modes.end(),
                        [](auto &m) { return m == "battle" || m == "classic" || m == "solo"; }) &&
            frequency > 0,
        "modes or frequency");
  check(id == key && supportedWorld(world) && n >= 300 && n <= 6000 && bands > 0 &&
            bands % 3 == 0 && depth >= pulse && pulse >= 0 && radius - depth - pulse > 3 && radius <= 24,
        "settings");
  if (id == "arc" && !bake) {
    J a = J::parse(std::ifstream(base + ".frames"));
    length = a.at("length");
    nodes = a.at("nodes");
  } else {
    vector<Vec> pts;
    for (auto &p : j.at("points"))
      pts.push_back({p.at(0), p.at(1), p.at(2)});
    generate(*this, pts, n);
  }
  check(int(nodes.size()) == n && length > bands * 80 && length < 5000, "length");
  for (int i = 0; i < n; i++) {
    auto &p = nodes[i];
    auto &q = nodes[(i + 1) % n];
    check(std::abs(p.s - length * i / n) < 1e-6 && (p.c - q.c).norm() < length / n * 1.1 &&
              p.r.dot(q.r) > .93 && p.t.dot(q.t) > .93,
          "seam");
    check(std::abs(p.r.norm() - 1) + std::abs(p.t.norm() - 1) + (p.r.cross(p.t) - p.u).norm() +
                  std::abs(p.r.dot(p.t)) <
              1e-5,
          "frame");
    check(p.c.norm() + radius < 327 && p.c.norm() > radius + 60, "world bounds");
  }
  double last = 0;
  for (double f : planes) {
    check(f > last && f <= 1, "planes");
    last = f;
  }
  check(last == 1, "finish");
  auto toMeters = [&](double v) { return v < 1. ? v * length : v; };
  if (j.contains("zones")) {
    for (auto &zk : j.at("zones")) {
      Zone z;
      z.id = zk.at("id");
      z.kind = zk.at("kind");
      z.s0 = toMeters(zk.at("s0").get<double>());
      z.s1 = toMeters(zk.at("s1").get<double>());
      z.param = zk.value("param", 0.);
      check(!z.id.empty() && supportedZone(z.kind) && z.s0 > 0 && z.s1 > z.s0 + 10 && z.s1 < length, "zone");
      zones.push_back(std::move(z));
    }
    j["zones"] = zones;
  }
  if (j.contains("capsules")) {
    for (auto &cv : j.at("capsules")) {
      double cs = toMeters(cv.get<double>());
      check(cs > 0 && cs < length, "capsule");
      capsule_marks.push_back(cs);
    }
  }
  for (auto &p : j.at("gates")) {
    Gate g;
    if (p.is_object()) {
      g.s = toMeters(p.at("s").get<double>());
      g.seeded = true;
      g.mini = p.value("mini", false);
      if (p.contains("phase_deg")) {
        g.phase_deg = p.at("phase_deg").get<double>();
        g.has_phase = true;
      }
      if (p.contains("radial")) {
        g.r_min = p.at("radial").at(0).get<double>();
        g.r_max = p.at("radial").at(1).get<double>();
      }
      check(g.r_min >= 0 && g.r_max >= g.r_min, "gate radial");
    } else {
      g.s = toMeters(p.at(0).get<double>());
      g.x = p.at(1).get<double>();
      g.y = p.at(2).get<double>();
    }
    const Zone *gz = zoneAt(g.s);
    bool open_sky = gz && gz->kind == "open-sky";
    bool no_squeeze = gz && (gz->kind == "open-sky" || gz->kind == "center-axle");
    if (p.is_object() && p.contains("radius"))
      g.radius = p.at("radius").get<double>();
    else
      g.radius = (open_sky && g.mini) ? v2_open_mini_radius : v2_gate_radius;
    double g_rad = g.radius;
    double eff_r = open_sky ? radius + (gz->param > 0 ? gz->param : 20.) : radius;
    double max_sq = no_squeeze ? 0.
                               : squeeze(g.s, (2.95 - floor((g.s / length - offset) * bands + .5) * tau / 3) /
                                                  frequency);
    check(g.s > 0 && g.s < length && g_rad >= 1.5 && g_rad <= 7.5 &&
              (gates.empty() || g.s > gates.back().s + 4) &&
              (g.seeded ? (eff_r - max_sq >= g_rad + .5) : (hypot(g.x, g.y) + g_rad <= eff_r - max_sq)),
          "gate");
    gates.push_back(g);
  }
  check(!gates.empty() && grid.size() == 8 && frequency > 0, "layout");
  if (j.contains("rails")) {
    for (auto &rk : j.at("rails")) {
      Rail r;
      r.id = rk.at("id");
      r.kind = rk.value("kind", string("rail"));
      r.s0 = toMeters(rk.at("s0").get<double>());
      r.s1 = toMeters(rk.at("s1").get<double>());
      r.depth_min = rk.value("depth_min", 0.);
      r.depth_max = rk.value("depth_max", v2_rail_attach_dist);
      r.gate = rk.value("gate", -1);
      if (rk.contains("width_deg")) {
        r.w_min_deg = clamp(rk.at("width_deg").at(0).get<double>(), 90., 180.);
        r.w_max_deg = clamp(rk.at("width_deg").at(1).get<double>(), r.w_min_deg, 180.);
        r.seeded_width = true;
        r.half_angle = (.5 * (r.w_min_deg + r.w_max_deg) * .5) * tau / 360.;
      } else {
        r.half_angle = rk.value("half_angle", tau * .25);
      }
      r.twist_deg = rk.value("twist_deg", r.kind == "rail" ? 90. : 0.);
      if (rk.contains("keys")) {
        for (auto &kv : rk.at("keys"))
          r.keys.push_back({kv.at(0).get<double>(), kv.at(1).get<double>()});
      } else {
        r.seeded_angle = true;
        r.keys.push_back({0., 0.});
        r.keys.push_back({1., r.twist_deg * tau / 360.});
      }
      check(!r.id.empty() && (r.kind == "rail" || r.kind == "pad") && r.s0 > 0 && r.s1 > r.s0 + 5 &&
                r.s1 < length && r.depth_min >= 0 && r.depth_max > r.depth_min && r.half_angle > .05 &&
                r.half_angle <= 2. && r.gate >= -1 && r.gate < int(gates.size()) && r.keys.size() >= 2 &&
                std::abs(r.keys.front().f) < 1e-6 && std::abs(r.keys.back().f - 1.) < 1e-6,
            "rail");
      for (size_t k = 1; k < r.keys.size(); k++)
        check(r.keys[k].f > r.keys[k - 1].f, "rail keys");
      rails.push_back(std::move(r));
    }
    j["rails"] = rails;
  }
  for (int i = 0; i < 8; i++) {
    auto [x, y] = grid[i];
    check(hypot(x, y) + 1.24 <= radius - squeeze(0, 0), "spawn");
    for (int k = 0; k < i; k++)
      check(hypot(x - grid[k][0], y - grid[k][1]) > 3, "spawn overlap");
  }
  j["length"] = length;
  j["nodes"] = nodes;
  j["gates"] = gates;
  geometry = j.dump();
  digest = checksum(geometry);
}
} // namespace star
