import * as T from 'three'
import { disposeTree, randomStream } from '../core/world'
import {
  Batch,
  add,
  vec,
  xyz,
  tau,
  gold,
  mint,
  honey,
  wood,
  bark,
  uniforms,
  groveMaterial,
  type P,
} from './grove'

export function canopy(b: Batch, p: P, r: number, random: () => number, rich = false) {
  const tones = [0x156050, 0x197d56, 0x30995c, 0x67b554, 0xa4cf55]
  for (let i = 0; i < (rich ? 20 : 10); i++) {
    const a = i * 2.399,
      w = Math.sqrt(random()),
      x = Math.cos(a) * w,
      z = Math.sin(a) * w
    const center = add(p, r * x, r * (0.34 - w * 0.49 + random() * 0.14), r * z)
    const k = r * (0.39 + random() * 0.34)
    const tone = 1 - w + random() * 0.34
    const color = tones[Math.min(4, Math.floor(tone * 3.5))]
    b.bead(center, [k * 0.89, k * 0.51, k * 0.78], color, 0, 0.52)
    for (let j = 0; j < (rich ? 58 : 34); j++) {
      const f = random() * tau,
        iy = random() * 2 - 1,
        t = Math.sqrt(1 - iy * iy)
      const q = add(center, k * t * Math.cos(f) * 0.96, k * iy * 0.64, k * t * Math.sin(f) * 0.88)
      const size = (0.109 + random() * 0.162) * k
      const leaf = tones[Math.min(4, Math.max(0, Math.floor(2.6 + iy + tone * 2 - random() * 1.87)))]
      const tip = add(q, Math.cos(f) * size * 1.44, -size * 1.24, Math.sin(f) * size * 1.44)
      const base = add(q, -size * Math.cos(f), size * 0.67, -size * Math.sin(f))
      const dx = Math.sin(f) * size * 0.69,
        dz = -Math.cos(f) * size * 0.69
      b.tri(
        base,
        add(q, dx, 0.21 * size, dz),
        tip,
        leaf,
        0.63 + random() * 0.59,
        0.86,
        rich && j % 8 === 0 ? 2.28 : -1,
      )
      b.tri(
        tip,
        add(q, -dx, 0, -dz),
        base,
        leaf,
        0.37 + random() * 0.39,
        0.86,
        rich && j % 8 === 0 ? 2.28 : -1,
      )
    }
  }
}

export function vine(b: Batch, p: P, length: number, random: () => number, flowers: boolean) {
  const path: P[] = [],
    r = []
  const angle = random() * tau
  for (let j = 0; j <= 9; j++) {
    const f = j / 9
    const q = add(p, Math.sin(angle + f * 4) * f * 1.36, -length * f, Math.cos(angle + f * 6) * f * 1.16)
    path.push(q)
    r.push(0.145 - 0.086 * f)
    if (j) {
      const k = (1.3 - f * 0.78) * (0.75 + random() * 0.66)
      const s = j % 2 ? 1 : -1
      b.bead(
        add(q, 0.28 * s, 0, 0),
        [k * 0.57, k, k * 0.46],
        flowers ? (j % 3 ? 0xb279f8 : 0xf9acfc) : 0x50ac55,
        flowers ? 0.92 : 0,
        f * 1.6,
      )
    }
  }
  b.limb(path, r, 0x356f49, 4, 0, -1, 0, 1.6)
  if (random() < 0.41) b.bead(path[9], [0.45, 0.81, 0.45], honey, 2.56, 1.6, 1.8)
}

function branch(b: Batch, points: P[], width: number, veins: number, delay: number) {
  const n = points.length * 3
  const curve = new T.CatmullRomCurve3(points.map(vec))
  const path = curve.getPoints(n).map(xyz)
  const radii = path.map((_, i) => width * (1 - (0.91 * i) / n))
  const rings = b.limb(path, radii, wood, 14, 0, -1, 0.83)
  for (let j = 0; j < 14; j++) {
    const line = rings.map((row, i) => xyz(vec(row[j]).lerp(vec(path[i]), -0.016)))
    const color = j % 4 === 0 ? 0xa46138 : bark
    b.limb(
      line,
      radii.map((r) => r * 0.052),
      color,
      4,
    )
    if ((j + 1) % Math.ceil(14 / veins) === 0) {
      const trace = line.map((p, i) => xyz(vec(p).lerp(vec(path[i]), -0.055)))
      b.limb(
        trace,
        radii.map((r) => r * 0.03 + 0.059),
        mint,
        5,
        1.52,
        delay,
        0,
        0,
        delay === 0,
      )
    }
  }
}

export function createWorldTree(seed = 603) {
  const root = new T.Group(),
    u = uniforms(),
    mat = groveMaterial(u),
    random = randomStream(seed)
  root.name = 'Elderwood'
  const trunk = new Batch(),
    leaves = new Batch(),
    vines = new Batch()
  const path: P[] = [
    [0, -27, 0],
    [-2, 1, 0],
    [4, 23, 0],
    [-2, 47, 1],
    [1, 62, 0],
    [7, 77, 0],
    [-7, 103, -2],
    [-9, 125, -1],
  ]
  const centers = new T.CatmullRomCurve3(path.map(vec)).getPoints(32).map(xyz)
  const radii = centers.map((_, i) => 17 - 13 * (i / 32) ** 1.52 + 3 * Math.exp(-((i - 6) ** 2) / 11))
  const rings = trunk.limb(centers, radii, 0x795036, 36, 0, -1, 1.15)
  for (let j = 0; j < 36; j++) {
    const line = rings.map((row, i) => xyz(vec(row[j]).lerp(vec(centers[i]), -0.013)))
    trunk.limb(
      line,
      radii.map((r) => r * 0.047),
      j % 3 ? 0x503039 : 0x9f6039,
      5,
    )
    if (j % 4 === 0) {
      const lumen = line.map((p, i) => xyz(vec(p).lerp(vec(centers[i]), -0.045)))
      trunk.limb(
        lumen,
        radii.map((r) => r * 0.022),
        mint,
        6,
        1.84,
        0.19,
      )
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12,
      r = 40 + random() * 15
    const x = Math.cos(a),
      z = Math.sin(a)
    branch(
      trunk,
      [
        [x * 7, 26, z * 7],
        [x * 20, 11, z * 20],
        [x * 29, 7, z * 31],
        [x * r, -6, z * r],
        [x * (r + 11), -22, z * (r + 9)],
      ],
      8.8,
      3,
      0,
    )
  }
  for (let i = 0; i < 13; i++) {
    const a = i * 2.399,
      dx = Math.cos(a),
      dz = Math.sin(a)
    const h = 52 + i * 3.46,
      w = (i < 6 ? 61 : 46) + random() * 16
    const elbow: P = [dx * w * 0.59, h + 14 + random() * 7, dz * w * 0.54]
    const tip: P = [dx * w, h + 31 + random() * 8, dz * w * 0.8]
    const start: P = [i < 7 ? 2 : 0, h, 0]
    branch(
      trunk,
      [start, [dx * w * 0.31, h + 12, dz * w * 0.27], elbow, add(tip, -dx * 8, -12, -dz * 7), tip],
      8.9 - i * 0.28,
      3,
      1.11,
    )
    canopy(leaves, tip, 16 + random() * 8, random, true)
    for (const sign of [-1, 1]) {
      const q = add(elbow, dx * 9 + sign * dz * 17, 18 + random() * 8, dz * 9 - sign * dx * 17)
      branch(trunk, [elbow, add(elbow, dx * 6, 7, dz * 6), q], 3.2, 1, 1.54)
      canopy(leaves, q, 12 + random() * 5, random)
    }
    for (let j = 0; j < 6; j++) {
      const p = add(elbow, (random() - 0.5) * 6, -1, (random() - 0.5) * 6)
      vine(vines, p, 9 + random() * 17, random, j % 3 !== 0)
    }
  }
  canopy(leaves, [-9, 124, -1], 26, random, true)
  // Nest the crystal in two living arches tied back to the trunk.
  for (const s of [-1, 1]) {
    branch(
      trunk,
      [
        [0, 20, 12],
        [s * 11, 31, 17],
        [s * 15, 48, 17],
        [s * 11, 61, 15],
        [0, 73, 8],
      ],
      3.67,
      3,
      0.54,
    )
    for (let j = 0; j < 4; j++) {
      const p: P = [s * (12 + j * 0.77), 36 + j * 5, 15]
      trunk.rod(p, add(p, s * 4, 7, 1), 0.99, gold, 0.05)
    }
  }
  // Fronds along the rim of the heartwood.
  for (const s of [-1, 1])
    for (let i = 0; i < 8; i++) {
      const p: P = [s * (12.3 + 2.7 * Math.sin(i * 0.44)), 34 + i * 3.55, 18.7]
      const tip = add(p, s * (3.3 + 1.67 * Math.sin(i)), 3.42, 0.4)
      const mid = add(p, s * 1.33, 2.9, 1.2)
      trunk.tri(p, mid, tip, 0x37964e, 1.18)
      trunk.tri(p, tip, add(p, s * 2.7, 0.62, 1), 0x176047, 0.99)
      trunk.rod(p, tip, 0.128, gold, 0.031, 1.53)
    }
  const ring = new Batch()
  for (let j = 0; j < 72; j++) {
    const f = (tau * j) / 72
    const at = (a: number, r: number): P => [r * Math.sin(a), r * Math.cos(a), 0]
    for (const r of [9.3, 11.54]) ring.rod(at(f, r), at(f + tau / 72, r), 0.13, gold, 0.13, 1.41)
    ring.box(
      at(f, 10.4),
      [j % 6 ? 0.21 : 0.55, j % 6 ? 0.99 : 3.5, 0.35],
      j % 6 ? gold : honey,
      0,
      1.82,
      1.18,
      -f,
    )
    if (j % 6 === 0) ring.bead(at(f, 12.3), [0.52, 0.64, 0.51], mint, 2.8, 0, 1.25)
  }
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    const radial = (theta: number, r: number): P => [Math.sin(theta) * r, Math.cos(theta) * r, 0]
    for (const sign of [-1, 1]) {
      ring.rod(radial(a, 11.8), radial(a + sign * 0.125, 13.2), 0.134, gold, 0.12, 1.59)
      ring.rod(radial(a + sign * 0.125, 13.2), radial(a, 15.8), 0.12, gold, 0.061, 1.63)
    }
    ring.bead(radial(a, 13.39), [0.41, 0.41, 0.37], mint, 2.2, 0, 1.18)
  }
  const aureole = ring.mesh('Aureole', mat)
  aureole.position.set(0, 47, 20)
  const jewel = new Batch()
  for (let i = 0; i < 7; i++) {
    const edge = (a: number): P => [Math.sin(a) * 4.3, 0.4, Math.cos(a) * 4.3]
    const a = (tau * i) / 7,
      b = (tau * (i + 1)) / 7
    jewel.tri([0, 8.2, 0], edge(a), edge(b), i % 2 ? 0x47eac6 : 0xb3ffec, 1.68, 0, 1.14)
    jewel.tri(edge(b), edge(a), [0, -7.9, 0], i % 2 ? 0x13acbb : 0x38dfb4, 1.34, 0, 1.14)
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const a = (tau * i) / 7,
        f = a + tau / 7
      const at = (a: number, r: number, h: number): P => [Math.sin(a) * r, h, Math.cos(a) * r]
      jewel.rod(at(a, 4.41, 0.4), at(f, 4.41, 0.4), 0.12, gold, 0.12, 1.14)
      jewel.rod(at(a, 4.41, 0.4), [0, sign * 8.29, 0], 0.117, 0xecffb3, 0.041, 1.43)
    }
  }
  const heart = jewel.mesh('Heart', mat)
  heart.position.set(0, 47, 20)
  root.add(trunk.mesh('Roots', mat), leaves.mesh('Crown', mat), vines.mesh('Wisteria', mat), aureole, heart)
  function update(time: number, age = -1, power = 1) {
    root.updateWorldMatrix(true, false)
    u.origin.value.setFromMatrixPosition(root.matrixWorld)
    u.scale.value = root.matrixWorld.getMaxScaleOnAxis()
    u.time.value = time
    u.age.value = age
    u.power.value = power
    heart.rotation.y = (time * tau) / 8
    heart.position.y = 47 + Math.sin((time * tau) / 4) * 0.81
    aureole.rotation.z = (-time * tau) / 32
  }
  update(0)
  return { root, update, dispose: () => disposeTree(root) }
}
