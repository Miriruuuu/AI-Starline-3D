import * as T from 'three'
import { Parts, tau, steel, iron, brass, gold, copper, jade, lamp, aqua, metal } from './metal'
import { disposeTree } from '../core/world'

export const trainOfGears = [32, 16, 24]
export function gearAngle(i: number, time: number) {
  return ((i === 1 ? Math.PI : 0) + (i === 1 ? -1 : 1) * time * tau * 2) / trainOfGears[i]
}
export function linkage(t: number) {
  const a = (t * tau) / 3,
    x = 2 * Math.cos(a),
    y = 2 * Math.sin(a)
  return { x, y, top: y + Math.sqrt(81 - x * x) }
}

function gear(teeth: number, paint: number) {
  const r = teeth / 4,
    p = new Parts()
  // Symmetric tooth flanks with root clearance. All pitch circles use module 0.5.
  const shape = new T.Shape()
  for (let i = 0; i < teeth; i++) {
    for (const [f, dr] of [
      [-0.5, -0.58],
      [-0.32, -0.58],
      [-0.225, 0],
      [-0.095, 0.43],
      [0.095, 0.43],
      [0.225, 0],
      [0.32, -0.58],
    ]) {
      const a = (tau * (i + f)) / teeth
      const x = (r + dr) * Math.cos(a),
        y = (r + dr) * Math.sin(a)
      if (i === 0 && f === -0.5) shape.moveTo(x, y)
      else shape.lineTo(x, y)
    }
  }
  const hole = new T.Path()
  hole.absarc(0, 0, r - 1.45, 0, tau, true)
  shape.holes.push(hole)
  p.add(
    new T.ExtrudeGeometry(shape, {
      depth: 0.8,
      curveSegments: 36,
      bevelSize: 0.032,
      bevelThickness: 0.08,
      bevelSegments: 1,
    }),
    paint,
    0,
    0,
    -0.4,
  )
  p.ring(gold, 0, 0, 0.45, r - 1.23, 0.09)
  for (let j = 0; j < 8; j++) {
    const a = (j * tau) / 8,
      x = Math.cos(a),
      y = Math.sin(a)
    p.box(paint, x * r * 0.44, y * r * 0.44, 0, r * 0.88 - 1, 0.65, 0.62, a)
    p.disc(iron, x * (r - 1), y * (r - 1), 0.49, 0.19, 0.13, 8)
  }
  p.disc(paint, 0, 0, 0, 1.42, 1.15)
  p.disc(iron, 0, 0, 0.6, 0.91, 0.48, 12)
  p.disc(gold, 0, 0, 0.89, 0.52, 0.2, 6)
  return p
}

function dial() {
  const p = new Parts()
  p.disc(iron, 0, 0, -2, 29, 4, 128)
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32
    p.disc(brass, 28.54 * Math.cos(a), 28.54 * Math.sin(a), 0.41, 0.26, 0.6, 8)
  }
  p.disc(jade, 0, 0, 0, 26, 0.28, 128)
  p.disc(iron, 0, 0, 0.15, 20, 0.32, 128)
  for (const r of [3, 10, 13, 16, 18, 19, 20, 21, 25, 26, 27, 28, 29]) {
    p.ring(
      r === 20 || r === 26 ? lamp : r % 2 ? brass : copper,
      0,
      0,
      0.4,
      r,
      r === 29 ? 0.65 : r >= 19 ? 0.23 : 0.087,
      r === 20 || r === 26 ? 2 : 1,
      144,
    )
  }
  const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
  for (let i = 0; i < 120; i++) {
    const a = (-tau * i) / 120,
      x = -Math.sin(a),
      y = Math.cos(a)
    p.box(
      i % 10 ? gold : aqua,
      x * 27.5,
      y * 27.5,
      0.76,
      i % 10 ? 0.18 : 0.55,
      i % 10 ? 0.92 : 2,
      0.28,
      a,
      1.7,
    )
    if (i % 10) continue
    const word = numerals[i / 10]
    for (let j = 0; j < word.length; j++) {
      const ch = word[j],
        u = (j - (word.length - 1) / 2) * (ch === 'I' && word === 'III' ? 1 : 1.72)
      const stroke = (offset: number, tilt: number) =>
        p.box(
          lamp,
          x * 23 + y * (u + offset),
          y * 23 - x * (u + offset),
          0.72,
          0.31,
          3,
          0.33,
          a + tilt,
          2.15,
        )
      if (ch === 'I') stroke(0, 0)
      else for (const s of [-1, 1]) stroke(ch === 'X' ? 0 : s * 0.58, -s * 0.37)
    }
    p.box(brass, x * 17.8, y * 17.8, 0.6, 0.81, 3, 0.25, a)
    p.box(aqua, x * 18, y * 18, 0.86, 0.66, 0.66, 0.2, a + 0.785, 2)
  }
  // Planetary subdial and crescent
  p.ring(brass, 0, 11, 0.9, 5, 0.2)
  for (let i = 0; i < 26; i++) {
    const a = (tau * i) / 26
    const x = 14 * Math.cos(a),
      y = 14 * Math.sin(a)
    if (y > 6 && Math.abs(x) < 6) continue
    p.box(gold, x, y, 0.72, 0.49, 0.49, 0.225, 0.785, 1.5)
  }
  p.disc(jade, 0, 11, 0.7, 4.8, 0.41)
  p.disc(lamp, 0, 11, 1.1, 3, 0.24, 48, 2)
  p.disc(jade, 1, 11.7, 1.35, 2.74, 0.22)
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16
    p.box(gold, 4.4 * Math.sin(a), 11 + 4.4 * Math.cos(a), 1.21, 0.17, 0.66, 0.22, -a)
  }
  return p
}

export function createClock(mat: T.Material = metal()) {
  const root = new T.Group()
  root.name = 'Meridian'
  function part(p: Parts, name: string, x = 0, y = 0, z = 0) {
    const m = p.mesh(mat, name)
    m.position.set(x, y, z)
    root.add(m)
    return m
  }
  part(dial(), 'Enamel')
  const halo = new Parts()
  halo.ring(brass, 0, 0, 0, 31, 0.38)
  halo.ring(gold, 0, 0, 0, 32, 0.11)
  for (let i = 0; i < 48; i++) {
    const a = (i * tau) / 48,
      x = -Math.sin(a),
      y = Math.cos(a)
    halo.box(i % 4 ? copper : brass, 31 * x, 31 * y, 0, i % 4 ? 0.74 : 2, i % 4 ? 3.7 : 6, 1, a)
    if (i % 4 === 0) halo.box(aqua, 31 * x, 31 * y, 0.7, 1.23, 1.23, 0.4, a + 0.785, 2.5)
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    for (const s of [-1, 1]) {
      const angle = a + s * 0.071
      halo.box(gold, -31 * Math.sin(angle), 31 * Math.cos(angle), 0.57, 2.7, 0.43, 0.32, angle + s * 0.55)
    }
  }
  const rim = part(halo, 'Zodiac')
  const gears = trainOfGears.map((n, i) =>
    part(gear(n, [brass, jade, copper][i]), 'Wheel' + n, [-10, 2, 12][i], 0, 1.9),
  )
  const escape = part(gear(20, gold), 'Escape', 2, -9, 3.15)
  const fork = new Parts()
  for (const s of [-1, 1]) {
    fork.box(brass, 2.57 * s, 1.36, 0, 6, 0.67, 0.65, 0.49 * s)
    fork.box(gold, 4.72 * s, 3.23, 0, 0.59, 2.2, 0.72, -s * 0.55)
  }
  fork.disc(copper, 0, 0, 0.2, 0.92, 1)
  const anchor = part(fork, 'Anchor', 2, -15.6, 3.27)
  const hands = [12, 18].map((length, i) => {
    const p = new Parts()
    p.box(gold, 0, length / 2 - 2, 0, i ? 0.56 : 1.15, length + 4, 0.35)
    p.box(i ? aqua : lamp, 0, length * 0.56, 0.27, 0.29, length * 0.78, 0.2, 0, 2)
    p.box(gold, 0, length, 0, 1.54, 1.54, 0.42, 0.785)
    p.disc(brass, 0, 0, 0.1, 1.6, 0.7)
    p.disc(aqua, 0, 0, 0.54, 0.7, 0.3, 32, 2)
    return part(p, 'Hand' + i, 0, 0, 4.8 + i * 0.9)
  })
  const frame = new Parts()
  const engines = [-1, 1].map((s) => {
    const x = s * 36
    for (let j = 0; j < 3; j++) {
      const sx = x + s * (j + 4.75)
      frame.box(copper, sx, 5, 3, 0.88, 11, 0.88)
      frame.box(brass, x + s * 4.45, 0, 3, 5.6, 0.77, 0.77)
      frame.add(new T.CylinderGeometry(0.51, 0.51, 2.4, 12), brass, sx, 11, 3)
      frame.add(new T.CylinderGeometry(0.61, 0.61, 0.33, 12), gold, sx, 12, 3)
    }
    frame.box(steel, x * 0.84, -8, -2, 12, 3, 3)
    frame.box(brass, x * 0.84, 5, -2, 12, 1, 3)
    frame.box(steel, x, -14, -3, 10, 55, 7)
    for (const dx of [-3.7, 3.7]) {
      frame.box(brass, x + dx, -14, 1, 0.53, 54, 1)
      frame.box(copper, x + dx * 0.6, 3, 1.7, 0.52, 12, 0.7)
    }
    for (let j = 0; j < 6; j++) frame.box(j % 2 ? copper : gold, x, j * 0.82 + 6, 2, 6.3, 0.82, 3)
    const wheel = part(gear(16, jade), 'Flywheel' + (s + 1), x, -9, 2)
    const rod = new Parts()
    rod.box(gold, 0, 4.5, 0, 0.84, 9, 0.7)
    for (const h of [0, 9]) rod.disc(copper, 0, h, 0, 0.94, 0.9, 12)
    const piston = new Parts()
    piston.box(brass, 0, 0, 0, 4.2, 2, 1)
    piston.box(gold, 0, 3, 0, 1.1, 6, 1)
    return { x, wheel, rod: part(rod, 'Rod' + (s + 1)), piston: part(piston, 'Piston' + (s + 1)) }
  })
  part(frame, 'Casing')
  function update(t: number, age = -1) {
    gears.forEach((g, i) => (g.rotation.z = gearAngle(i, t)))
    const tick = t * 2,
      k = Math.floor(tick)
    escape.rotation.z = (-(k + T.MathUtils.smoothstep(tick - k, 0.36, 0.59)) * tau) / 40
    anchor.rotation.z = 0.16 * Math.cos(t * tau)
    hands[0].rotation.z = 1.07 - (t * tau) / 720
    hands[1].rotation.z = -0.93 - (t * tau) / 60
    rim.rotation.z = (t * tau) / 96 + (tau / 12) * T.MathUtils.smoothstep(age, 0, 2.4)
    engines.forEach(({ x, wheel, rod, piston }, i) => {
      const phase = t + i * 1.5,
        l = linkage(phase)
      wheel.rotation.z = (phase * tau) / 3
      rod.position.set(x + l.x, l.y - 9, 3.12)
      rod.rotation.z = Math.asin(l.x / 9)
      piston.position.set(x, l.top - 9, 2.52)
    })
  }
  update(0)
  return { root, update, dispose: () => disposeTree(root) }
}
