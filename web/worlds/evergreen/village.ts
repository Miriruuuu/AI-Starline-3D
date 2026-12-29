import * as T from 'three'
import { randomStream } from '../core/world'
import { Batch, tau, add, mix, vec, xyz, gold, wood, bark, honey, mint, type P } from './grove'
import { canopy, vine } from './tree'

const radial = (p: P, a: number, r: number, h = 0): P => add(p, Math.sin(a) * r, h, Math.cos(a) * r)
const teal = 0x13696c
function round(b: Batch, p: P, r: number, h: number, c: number, n = 16) {
  for (let j = 0; j < n; j++) {
    const a = (j * tau) / n,
      f = ((j + 1) * tau) / n
    const x = radial(p, a, r),
      y = radial(p, f, r)
    b.quad(x, y, add(y, 0, h, 0), add(x, 0, h, 0), c)
    b.tri(add(p, 0, h, 0), add(x, 0, h, 0), add(y, 0, h, 0), c)
    b.tri(p, y, x, bark)
  }
}

function cottage(b: Batch, p: P, r: number, level: number, c: number) {
  const n = 10,
    delay = 0.8 + level * 0.52
  round(b, p, r, 1.66 * r, 0x9c5632, n)
  round(b, add(p, 0, 0.1 * r, 0), r * 1.05, 0.14 * r, gold, n)
  round(b, add(p, 0, 1.47 * r, 0), r * 1.13, 0.18 * r, bark, n)
  for (let j = 0; j < n; j++) {
    const a = (tau * (j + 0.5)) / n
    b.rod(radial(p, a - tau / 20, r), radial(p, a - tau / 20, r, 1.7 * r), 0.072 * r, bark)
    const window = radial(p, a, 0.975 * r, 0.87 * r)
    b.box(window, [0.44 * r, 0.99 * r, 0.14 * r], bark, a)
    b.box(
      radial(window, a, 0.09 * r),
      [0.33 * r, 0.86 * r, 0.07 * r],
      j % 4 ? honey : 0xffdf83,
      a,
      2.03,
      delay,
    )
    b.box(radial(window, a, 0.14 * r), [0.045 * r, 0.9 * r, 0.04 * r], wood, a)
    b.box(radial(window, a, 0.14 * r, 0.11 * r), [0.37 * r, 0.049 * r, 0.04 * r], wood, a)
    b.bead(radial(window, a, 0.13 * r, 0.49 * r), [0.12 * r, 0.19 * r, 0.12 * r], honey, 2.37, 0, delay)
  }
  // Overlapping petal eaves curl upward at their tips.
  for (let tier = 0; tier < 2; tier++) {
    const roof = add(p, 0, (1.54 + tier * 0.97) * r, 0)
    const at = (a: number, w: number, y: number) => radial(roof, a, w * r * (tier ? 0.73 : 1), y * r)
    for (let j = 0; j < n; j++) {
      const a = (tau * j) / n,
        f = (tau * (j + 1)) / n,
        m = (a + f) * 0.5
      const left = at(a, 1.49, 0.12),
        right = at(f, 1.49, 0.12),
        point = at(m, 1.72, -0.16)
      const q = at(m, 0.86, 0.53),
        peak = at(m, 0.13, 1.64)
      const ca = at(a, 0.74, 0.74),
        cb = at(f, 0.74, 0.74)
      b.tri(left, point, q, c, 0.76)
      b.tri(q, point, right, c, 1.11)
      b.quad(left, q, peak, ca, c, 0.89)
      b.quad(q, right, cb, peak, c, 1.19)
      b.tri(ca, peak, cb, c, 0.94)
      b.rod(left, point, 0.029 * r, gold)
      b.rod(point, right, 0.029 * r, gold)
      b.rod(left, ca, 0.031 * r, gold)
      b.rod(ca, peak, 0.031 * r, gold)
      if (!tier && j % 2 === 0) {
        b.rod(point, add(point, 0, -0.4 * r, 0), 0.059, bark)
        b.bead(add(point, 0, -0.48 * r, 0), [0.4, 0.72, 0.4], honey, 2.7, 0, delay)
      }
    }
  }
  b.rod(add(p, 0, 3.55 * r, 0), add(p, 0, 4.6 * r, 0), 0.22 * r, gold, 0.031 * r)
  b.bead(add(p, 0, 4.41 * r, 0), [0.51, 0.94, 0.51], mint, 2.42, 0, delay)
}

function platform(b: Batch, p: P, r: number) {
  round(b, add(p, 0, -1.42, 0), r, 1.42, wood, 24)
  round(b, add(p, 0, -0.48, 0), r * 1.026, 0.27, gold, 24)
  for (let j = 0; j < 24; j++) {
    const a = (tau * j) / 24
    if (j % 12 < 4 || j % 12 > 8) {
      b.rod(radial(p, a, r), radial(p, a, r, 2.1), 0.17, wood)
      if (j % 12 !== 3) b.rod(radial(p, a, r, 1.81), radial(p, a + tau / 24, r, 1.81), 0.12, gold)
    }
    if (j % 4 === 0) b.rod(radial(p, a, r * 0.92, -1.2), add(p, 0, -8, 0), 0.61, bark, 0.87)
  }
}

function crossing(b: Batch, a: P, z: P) {
  const dir = vec(z).sub(vec(a)),
    yaw = Math.atan2(-dir.z, dir.x)
  const count = Math.round(dir.length() / 1.93)
  const side = dir
    .clone()
    .cross(new T.Vector3(0, 1, 0))
    .normalize()
  const at = (i: number, w: number, y: number) => {
    const t = i / count
    return xyz(
      vec(mix(a, z, t))
        .addScaledVector(side, w)
        .add(new T.Vector3(0, y - 7.1 * Math.sin(t * Math.PI), 0)),
    )
  }
  for (let j = 0; j < count; j++) {
    const p = at(j + 0.5, 0, 0)
    const start = vec(at(j, 0, 0)),
      end = vec(at(j + 1, 0, 0))
    const pitch = Math.asin((end.y - start.y) / start.distanceTo(end))
    b.box(p, [start.distanceTo(end) * 0.96, 0.41, 4.63], j % 2 ? 0x9f5b37 : wood, yaw, 0, -1, pitch)
    for (const sign of [-1, 1]) {
      const s = sign * 2
      for (const h of [-0.34, 2.38])
        b.rod(at(j, s, h), at(j + 1, s, h), h > 0 ? 0.094 : 0.16, h > 0 ? gold : bark)
      if (j % 2 === 0) b.rod(at(j, s, -0.55), at(j, s, 2.64), 0.12, wood)
      if (j % 6 === 0) {
        b.rod(at(j, s, 0), at(j, s, 3.36), 0.17, wood)
        b.bead(at(j, s, 3.68), [0.42, 0.76, 0.42], honey, 2.66, 0, 0.56)
        if (j > 1 && sign > 0) {
          b.rod(at(j, s, 0), at(j, s, -2.2), 0.057, gold)
          b.bead(at(j, s, -2.62), [0.49, 0.88, 0.49], mint, 1.83, 0, 0.74)
        }
      }
    }
  }
  for (const s of [-2, 2]) b.rod(at(count, s, -0.6), at(count, s, 2.61), 0.17, wood)
}

function fungi(b: Batch, p: P, r: number, c: number) {
  const tip = add(p, 0, 1.39 * r, 0)
  b.rod(p, tip, r * 0.22, 0xffcbb2, r * 0.15)
  b.bead(tip, [r, r * 0.48, r], c, 1.29)
  b.bead(add(tip, 0, -0.21 * r, 0), [r * 0.86, r * 0.22, r * 0.86], honey, 1.95)
  for (let j = 0; j < 5; j++)
    b.bead(radial(tip, (j * tau) / 5, 0.59 * r, 0.318 * r), [0.109 * r, 0.086 * r, 0.1 * r], 0xfff5de, 1.66)
}

export function village(seed: number, mat: T.Material) {
  const rand = randomStream(seed)
  const woodwork = new Batch(),
    trees = new Batch(),
    flora = new Batch()
  const anchors: P[] = []
  const high = new Map<number, P>()
  for (let i = 0; i < 12; i++) {
    const a = 0.22 + (i * tau) / 12,
      y = i === 0 ? 22 : 26 + 11 * Math.sin(i * 1.52) + rand() * 6
    const r = i ? 139 : 133
    const center: P = [r * Math.sin(a), y, -r * Math.cos(a)]
    anchors.push(center)
    woodwork.origin(center[0], 0, center[2], -a)
    trees.origin(center[0], 0, center[2], -a)
    flora.origin(center[0], 0, center[2], -a)
    const floor: P = [0, y, 0]
    platform(woodwork, floor, 10)
    if (i === 0) {
      trees.rod([0, 9, -18], [0, 21, 0], 4.3, wood, 2.81)
      for (const s of [-1, 1]) {
        trees.rod([0, 9, -18], [s * 7, 21, 0], 2.19, bark, 1.51)
        cottage(woodwork, [s * 5.8, y, -2], 2.21, 0, teal)
        const perch: P = [s * 24, 43 + s * 8, -11]
        trees.limb(
          [[s * 6, 20, -22], [s * 17, 29, -17], add(perch, 0, -2, 0)],
          [3.9, 3, 2.1],
          wood,
          9,
          0,
          -1,
          0.65,
        )
        platform(woodwork, perch, 6.8)
        cottage(woodwork, perch, 3.66, 2, s === 1 ? 0xcf494a : 0x4e9e4a)
        high.set(s > 0 ? 12 : -1, [
          center[0] + perch[0] * Math.cos(a) - perch[2] * Math.sin(a),
          perch[1],
          center[2] + perch[0] * Math.sin(a) + perch[2] * Math.cos(a),
        ])
        for (let j = 0; j < 4; j++)
          vine(flora, add(perch, s * (j - 2), -1, 4.4), 5 + rand() * 7, rand, j === 1)
      }
    } else {
      const h = 61 + rand() * 21
      const path: P[] = [
        [-4, -49, -5],
        [1, 0, -5],
        [0, y - 9, -4],
        [1, y + 7, -11],
        [-2, h - 11, -10],
        [3, h, -11],
      ]
      const rings = trees.limb(path, [13, 9, 7, 5.7, 4.3, 2], wood, 13, 0, -1, 1)
      for (let k = 0; k < 13; k++) {
        const line = rings.map((row) => row[k])
        trees.limb(line, [0.64, 0.53, 0.34, 0.26, 0.21, 0.14], k % 3 ? bark : 0xaf6744, 5)
      }
      for (let k = 0; k < 4; k++) {
        const branch: P = [(k % 2 ? 1 : -1) * (5.7 + k), y + 4 + k * 3, -6]
        trees.rod(path[3], branch, 1.33, wood, 0.23)
        vine(flora, branch, 7 + rand() * 6, rand, k % 2 === 0)
      }
      for (const side of [-1, 1]) {
        const end: P = [side * (18 + rand() * 12), h - rand() * 9, -9 + rand() * 6]
        trees.limb(
          [path[3], [side * 10, h - 18, -10], add(end, 0, -6, 0), end],
          [4, 3, 2, 1],
          wood,
          9,
          0,
          -1,
          0.6,
        )
        canopy(flora, end, 13 + rand() * 7, rand)
        for (let j = 0; j < 4; j++)
          vine(flora, add(end, rand() * 4 - 2, -2, rand() * 5 - 2), 9 + rand() * 16, rand, j % 2 === 0)
      }
      canopy(flora, [2, h + 4, -12], 19, rand)
      cottage(woodwork, [0, y, 0.52], i % 3 ? 4.32 : 5.13, 0, i % 3 ? teal : 0xa84054)
      if (i % 2) {
        const top: P = [i === 11 ? 10 : -10, Math.max(y + 15, 42), -7]
        high.set(i, [
          center[0] + top[0] * Math.cos(a) - top[2] * Math.sin(a),
          top[1],
          center[2] + top[0] * Math.sin(a) + top[2] * Math.cos(a),
        ])
        trees.rod([1, y - 1, -7], top, 3, wood, 1.8)
        platform(woodwork, top, 6)
        cottage(woodwork, top, 3.28, 1, 0x458e50)
      }
      for (let j = 0; j < 5; j++) {
        const p: P = [(rand() - 0.5) * 33, rand() * 13 - 9, rand() * 13]
        trees.rod([0, y - 9, -4], p, 3.08, wood, 0.37)
        trees.bead(p, [9, 6, 7], 0x245b47)
        fungi(flora, add(p, 0, 4.6, 0), 1 + rand() * 2.2, j % 2 ? 0xff5f81 : 0xb77afa)
      }
    }
    for (let j = 0; j < 11; j++) {
      const f = (tau * j) / 11
      const point = radial(floor, f, 9.69, -0.18)
      flora.bead(point, [1.84, 1.16, 1.82], j % 2 ? 0x43863e : 0x25654a)
      if (j % 3 === 0) vine(flora, point, 6 + rand() * 8, rand, j % 2 === 0)
      for (let k = 0; k < 8; k++) {
        const leaf = radial(point, rand() * tau, 1.36)
        const tip = add(leaf, 0, rand() * 1.43 + 0.8, 0)
        flora.tri(point, add(leaf, -0.45, 0, 0), tip, 0x61c65b, 0.94)
        flora.tri(point, tip, add(leaf, 0.45, 0, 0), 0x31965b, 0.91)
      }
    }
    for (let j = 0; j < 8; j++) {
      const f = (rand() - 0.5) * 1.27
      const p = radial(floor, f, 7.79)
      if (j % 2) fungi(flora, p, 0.74 + rand() * 0.89, 0xf35785)
      else {
        const q = add(p, rand() - 0.5, 2.3 + rand() * 3, 0)
        flora.rod(p, q, 0.72, 0x44bdeb, 0.48, 1.29)
        flora.rod(q, add(q, 0, 1.43, 0), 0.51, mint, 0.01, 1.63)
      }
    }
  }
  woodwork.origin(0, 0, 0)
  for (const [a, b] of [
    [high.get(-1)!, high.get(11)!],
    [high.get(12)!, high.get(1)!],
  ]) {
    const f = 5 / vec(a).distanceTo(vec(b))
    const x = mix(a, b, f),
      z = mix(a, b, 1 - f)
    x[1] = a[1]
    z[1] = b[1]
    crossing(woodwork, x, z)
  }
  anchors.forEach((a, i) => {
    const z = anchors[(i + 1) % anchors.length],
      f = 8.4 / vec(a).distanceTo(vec(z))
    const left = mix(a, z, f),
      right = mix(a, z, 1 - f)
    left[1] = a[1]
    right[1] = z[1]
    crossing(woodwork, left, right)
  })
  const root = new T.Group()
  root.add(woodwork.mesh('Lantern village', mat), trees.mesh('Boughs', mat))
  return { root, plants: flora.mesh('Orchids', mat) }
}
