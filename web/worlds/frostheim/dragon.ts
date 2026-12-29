import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { disposeTree } from '../core/world'

type Point = [number, number, number]
const tau = 2 * Math.PI,
  midnight = 0x123565,
  blue = 0x3978bf,
  ice = 0x99e6ff,
  glow = 0x65fff9,
  white = 0xe3fbff
const v = (p: Point) => new T.Vector3(...p)

class Sculpt {
  private parts: T.BufferGeometry[] = []
  surface(g: T.BufferGeometry) {
    this.parts.push(g)
  }
  add(g: T.BufferGeometry, c: number, light = 0) {
    const geo = g.index ? g.toNonIndexed() : g
    geo.deleteAttribute('uv')
    geo.computeVertexNormals()
    const color = new T.Color(c)
    const normal = geo.attributes.normal
    for (let i = 0; i < normal.count; i++)
      if (normal.getX(i) === 0 && normal.getY(i) === 0 && normal.getZ(i) === 0) normal.setXYZ(i, 0, 1, 0)
    const tint = []
    for (let i = 0; i < normal.count; i++) {
      const k =
        light ||
        0.28 +
          0.72 * Math.max(0, normal.getY(i) * 0.8 + Math.abs(normal.getZ(i)) * 0.39 + normal.getX(i) * 0.37)
      tint.push(color.r * k, color.g * k, color.b * k * 1.22)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
    this.parts.push(geo)
  }
  oval(c: number, p: Point, a: number, b: number, d: number, light = 0) {
    this.add(new T.IcosahedronGeometry(1, 1).scale(a, b, d).translate(...p), c, light)
  }
  taper(c: number, a: Point, b: Point, r: number, end = 0.018, light = 0) {
    const dir = v(b).sub(v(a))
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize())
    const g = new T.CylinderGeometry(end, r, dir.length(), 7).applyQuaternion(q)
    const m = v(a).lerp(v(b), 0.5)
    this.add(g.translate(m.x, m.y, m.z), c, light)
  }
  build(name: string) {
    const m = new T.Mesh(
      mergeGeometries(this.parts),
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    )
    m.name = name
    return m
  }
}

function body() {
  const p = new Sculpt()
  // x, spine height, vertical and lateral radii
  const sections = [
    [-8, 0, 0.85, 0.72],
    [-6, 0.1, 1.24, 1.24],
    [-3, 0.16, 1.63, 1.5],
    [0, 0.23, 2.21, 1.88],
    [2, 0.54, 2.08, 1.84],
    [4, 0.69, 1.42, 1.28],
    [6, 0.61, 1.1, 0.91],
    [8, 1.2, 0.84, 0.71],
    [10, 2.04, 0.82, 0.73],
    [11.7, 2.33, 0.89, 0.88],
  ]
  function point(i: number, j: number) {
    const [x, y, ry, rz] = sections[i],
      a = (tau * j) / 14
    return [x, y + ry * Math.cos(a), rz * Math.sin(a)]
  }
  for (let j = 0; j < 14; j++) {
    const coords = []
    for (let i = 0; i < sections.length - 1; i++) {
      const a = point(i, j),
        b = point(i, j + 1),
        c = point(i + 1, j),
        d = point(i + 1, j + 1)
      coords.push(...a, ...b, ...c, ...b, ...d, ...c)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    p.add(g, j >= 5 && j <= 8 ? white : j === 4 || j === 9 ? ice : blue)
  }
  for (let i = 0; i < sections.length - 1; i++) {
    const [x, y, ry, rz] = sections[i]
    p.taper(ice, [x, y + ry * 0.77, 0], [x - 1.14, y + ry + 1.24, 0], 0.44)
    for (const s of [-1, 1]) {
      p.taper(
        i % 2 ? ice : blue,
        [x + 0.48, y + ry * 0.53, s * rz * 0.74],
        [x - 1.17, y + ry * 0.91, s * (rz + 0.42)],
        0.42,
      )
      p.taper(glow, [x, y + 0.1, s * rz], [x - 0.77, y + 0.41, s * rz * 0.96], 0.11, 0.02, 1.61)
    }
  }
  p.oval(blue, [12, 2.57, 0], 1.81, 1.18, 1.28)
  p.oval(ice, [13.48, 2.43, 0], 1.64, 0.67, 0.89)
  p.oval(midnight, [13.37, 1.95, 0], 1.66, 0.24, 0.88)
  p.oval(ice, [13.22, 1.64, 0], 1.81, 0.28, 0.82)
  p.taper(white, [14.4, 2.7, 0], [14.71, 3.46, 0], 0.31)
  for (const s of [-1, 1]) {
    p.oval(midnight, [12.53, 2.85, s * 1.08], 0.67, 0.41, 0.24)
    p.oval(glow, [12.67, 2.85, s * 1.27], 0.37, 0.18, 0.13, 3.2)
    p.oval(midnight, [14.53, 2.66, 0.59 * s], 0.21, 0.15, 0.1)
    p.taper(white, [13.26, 3.04, s * 0.76], [10.68, 3.98, s * 1.87], 0.34)
    p.taper(ice, [11.64, 3.32, s * 0.62], [9.44, 4.34, s * 1.34], 0.54, 0.34)
    p.taper(white, [9.44, 4.34, s * 1.34], [8.02, 5.91, s * 1.81], 0.36)
    for (let j = 0; j < 3; j++) {
      p.taper(
        j % 2 ? white : ice,
        [11.41, 2.71 - j * 0.42, s * 0.82],
        [9.23, 3.27 - j * 0.71, s * 2.39],
        0.37,
      )
      p.taper(white, [13.28 + j * 0.51, 2.18, s * 0.69], [13.4 + j * 0.51, 1.63, s * 0.65], 0.12)
    }
    // Folded haunch, hock, forelimb and hooked talons
    for (const x of [-4, 2]) {
      const z = s * (x < 0 ? 1.1 : 1.28)
      p.oval(blue, [x, -0.56, z], 1.37, 1.14, 0.65)
      p.taper(midnight, [x + 0.53, -1, z], [x - 1.53, -2.02, z * 1.25], 0.67, 0.38)
      p.taper(ice, [x - 1.53, -2.02, z * 1.25], [x - 2.63, -1.94, z], 0.42, 0.27)
      for (let k = -1; k <= 1; k++)
        p.taper(white, [x - 2.5, -1.93, z + k * 0.17], [x - 3.23, -2.41, z + k * 0.39], 0.14)
    }
  }
  return p.build('Thorax')
}

function wing(s: number) {
  const p = new Sculpt()
  const wrist: Point = [4.4, 4, 9 * s]
  const elbow: Point = [-1, 1.74, 4.7 * s]
  const ends: Point[] = [
    [1, 4.5, 21 * s],
    [-4, 3.1, 18.2 * s],
    [-8.1, 2.5, 14 * s],
    [-9.2, 1.44, 9 * s],
    [-7.7, 0.47, 4.8 * s],
    [-5.91, -0.24, 0.47 * s],
    [-1, 0.14, 0],
    [0, 0, 0],
    elbow,
  ]
  const hub = v(wrist)
  for (let i = 0; i < ends.length - 1; i++) {
    const a = v(ends[i]),
      b = v(ends[i + 1])
    const points: number[] = []
    function patch(u: number, t: number) {
      const edge = a.clone().lerp(b, t)
      if (i < 5) edge.lerp(hub, 0.18 * Math.sin(t * Math.PI))
      const point = hub.clone().lerp(edge, u)
      point.y += Math.sin(u * Math.PI) * (0.57 + 0.44 * Math.sin(t * Math.PI))
      return point.toArray()
    }
    for (let j = 0; j < 9; j++)
      for (let k = 0; k < 6; k++) {
        const A = patch(j / 9, k / 6),
          B = patch(j / 9, (k + 1) / 6),
          C = patch((j + 1) / 9, k / 6),
          D = patch((j + 1) / 9, (k + 1) / 6)
        if (j > 0) points.push(...A, ...B, ...C)
        points.push(...B, ...D, ...C)
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    const tint: number[] = []
    for (let k = 0; k < points.length; k += 3) {
      const pos = new T.Vector3(points[k], points[k + 1], points[k + 2])
      const d = pos.distanceTo(hub)
      const edge = Math.min(pos.distanceTo(a), pos.distanceTo(b))
      const color = new T.Color(0x235db0).lerp(
        new T.Color(i % 2 ? 0x70ecff : 0x49b2fa),
        Math.min(1, d * 0.083),
      )
      if (edge < 1.52) color.lerp(new T.Color(0xd7fcff), 0.65)
      tint.push(color.r, color.g, color.b)
    }
    g.computeVertexNormals()
    g.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
    p.surface(g)
    if (i < 6) {
      for (let k = 0; k < 5; k++) {
        const rib = (t: number, offset: number): Point => {
          const q = hub.clone().lerp(a, t)
          return [q.x, q.y + 0.57 * Math.sin(t * Math.PI) + offset, q.z]
        }
        p.taper(midnight, rib(k / 5, 0), rib((k + 1) / 5, 0), 0.26 - k * 0.035, 0.225 - k * 0.035)
        p.taper(
          ice,
          rib(k / 5, 0.18 - k * 0.022),
          rib((k + 1) / 5, 0.158 - k * 0.022),
          0.13 - k * 0.017,
          0.113 - k * 0.017,
        )
      }
      const mid = hub.clone().lerp(a, 0.7)
      p.taper(glow, [mid.x, mid.y + 0.52, mid.z], ends[i], 0.11, 0.035, 1.5)
    }
  }
  p.taper(blue, [0, 0, 0], elbow, 0.95, 0.58)
  p.taper(ice, elbow, wrist, 0.62, 0.41)
  for (let k = 0; k < 3; k++)
    p.taper(
      white,
      [0.42 + k, 2.38 + k * 0.42, (5.87 + k * 0.8) * s],
      [1.1 + k, 3.22 + k * 0.53, (5.8 + k) * s],
      0.23,
    )
  p.taper(white, wrist, [5.88, 5.38, 10.2 * s], 0.5)
  p.oval(ice, wrist, 0.58, 0.53, 0.62)
  const m = p.build(s > 0 ? 'PortWing' : 'StarboardWing')
  // Bend the outer span independently of the shoulder stroke.
  const src = m.geometry.attributes.position
  m.geometry.morphAttributes.position = [-1, 1].map((sign) => {
    const dst = src.clone()
    for (let i = 0; i < src.count; i++) {
      const z = src.getZ(i),
        t = Math.max(0, Math.abs(z) - 7) / 14
      dst.setXYZ(i, src.getX(i) - 1.8 * t * t, src.getY(i) + sign * 6 * t * t, z * (1 - 0.067 * t))
    }
    return dst
  })
  m.updateMorphTargets()
  m.position.set(1.54, 1.19, 0.96 * s)
  return m
}

export function createIceDragon() {
  const root = new T.Group(),
    torso = body(),
    wings = [wing(1), wing(-1)]
  root.name = 'Rime'
  root.add(torso)
  torso.add(...wings)
  let parent = torso
  const tail = Array.from({ length: 12 }, (_, i) => {
    const p = new Sculpt(),
      r = 0.88 - i * 0.065
    p.taper(blue, [0, 0, 0], [-1.65, 0, 0], r, r - 0.06)
    p.oval(ice, [0, 0, 0], r * 0.57, r, r)
    p.taper(white, [0, r * 0.62, 0], [-1, r * 1.98, 0], r * 0.52)
    if (i === 11) for (const s of [-1, 1]) p.taper(ice, [0, 0, 0], [-3.01, 1.22 * s, 0], 0.42)
    const joint = p.build('Tail' + i)
    joint.position.x = i ? -1.61 : -7.86
    parent.add(joint)
    parent = joint
    return joint
  })
  function update(t: number) {
    const u = (t * tau) / 12,
      flap = u * 7
    const power = T.MathUtils.smoothstep(Math.cos(u), -0.54, 0.54)
    torso.rotation.x = 0.13 * Math.sin(u)
    torso.rotation.z = 0.05 * Math.sin(2 * u) + 0.032 * Math.cos(flap) * power
    torso.position.y = 0.76 * Math.sin(2 * u) - 0.52 * Math.sin(flap) * power
    wings.forEach((w, i) => {
      w.rotation.x = (i ? 1 : -1) * (0.09 + power * 0.61 * Math.sin(flap) + 0.07 * Math.cos(2 * u))
      const bend = -power * Math.cos(flap) + 0.18 * (1 - power)
      w.morphTargetInfluences![0] = Math.max(0, -bend)
      w.morphTargetInfluences![1] = Math.max(0, bend)
    })
    tail.forEach((m, i) => {
      m.rotation.z = 0.076 * Math.sin(2 * u - i * 0.39 + 0.51) + 0.015
      m.rotation.y = 0.087 * Math.cos(u - i * 0.47)
    })
  }
  update(0)
  return { root, update, dispose: () => disposeTree(root) }
}
