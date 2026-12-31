import { Foundry, polar } from './foundry'
import { R, TAU } from '../../game'

// Local Z points to the pilot. Only the lance and the light field enter the flight envelope.
const ink = 0x13182b,
  brass = 0xc87a36,
  gold = 0xffcd72,
  pearl = 0xffefbe,
  blue = 0x156773,
  mint = 0x53ffeb
const fixed = [0, 0, 0],
  hand = [1, 0, 0],
  windowFrame = [2, 0, 0]
function stroke(f, a, b, width, z, colour, code = fixed, depth = 0.11) {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    k = (width * 0.5) / Math.hypot(x, y)
  f.plate(
    [
      [a[0] - y * k, a[1] + x * k],
      [b[0] - y * k, b[1] + x * k],
      [b[0] + y * k, b[1] - x * k],
      [a[0] + y * k, a[1] - x * k],
    ],
    z,
    depth,
    colour,
    code,
  )
}
export function hour(f, h, a) {
  const label = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][h]
  const point = (u, v) => [
    Math.cos(a) * (R + 1.22 + v) + Math.sin(a) * u,
    Math.sin(a) * (R + 1.22 + v) - Math.cos(a) * u,
  ]
  for (let i = 0; i < label.length; i++) {
    const c = label[i],
      x = (i - (label.length - 1) / 2) * 0.83
    const bar = (u, v, s, t, w) => stroke(f, point(x + u, v), point(x + s, t), w, 1.01, pearl, [0, 0, 0.65])
    if (c === 'I') bar(0, 0.78, 0, -0.78, 0.17)
    else {
      bar(-0.34, 0.78, c === 'V' ? 0 : 0.34, -0.78, 0.17)
      bar(0.34, 0.78, c === 'V' ? 0 : -0.34, -0.78, 0.105)
    }
    const w = c === 'I' ? 0.27 : 0.43
    bar(-w, 0.78, w, 0.78, 0.09)
    bar(-w, -0.78, w, -0.78, 0.09)
  }
}
export function dialGeometry(expanded = false, wide = false) {
  const f = new Foundry()
  const ring = (r, w, z, d, c, code = fixed) => f.arc(0, TAU, r, w, z, d, c, code)
  // Midnight enamel chapter ring and gilded stepped lips.
  ring(R - 0.64, 3.64, 0, 1.48, ink)
  for (const [r, w, z, c] of [
    [-0.77, 0.26, 0.69, gold],
    [-0.47, 0.1, 0.81, pearl],
    [0.14, 0.1, 0.82, brass],
    [2.25, 0.1, 0.82, gold],
    [2.48, 0.43, 0.57, brass],
    [2.95, 0.12, 0.72, pearl],
  ]) {
    ring(R + r, w, z, 0.29, c)
  }
  for (let j = 0; j < 60; j++) {
    const a = (j * TAU) / 60,
      major = j % 5 === 0
    f.arc(
      a,
      major ? 0.015 : 0.006,
      R - 0.38,
      major ? 0.56 : 0.35,
      0.89,
      0.12,
      major ? mint : gold,
      [0, 0, 0.65],
    )
    f.arc(a, 0.053, R + 3, 0.71, 0, 1.04, brass, [3, 0, 0])
    if (major) {
      hour(f, j / 5, Math.PI / 2 - a)
      const b = a + TAU / 24
      f.arc(b, 0.038, R + 0.29, 1.86, 0.87, 0.24, brass)
      f.arc(b, 0.018, R + 0.69, 1.04, 1.06, 0.19, mint, [0, 0, 0.8])
      // Lancet arches with inset coloured glass and a pointed finial.
      const pt = (angle, r) => polar(b + angle, R + r)
      for (const side of [-1, 1]) {
        const p = pt(0.216 * side, 3.2),
          q = pt(0.137 * side, 6.6),
          tip = pt(0, 9.1)
        f.plate([p, q, tip, pt(0, 3.4)], -0.76, 0.25, j % 2 ? 0x174051 : 0x322854)
        stroke(f, p, q, 0.46, 0, brass, fixed, 0.88)
        stroke(f, q, tip, 0.38, 0, gold, fixed, 0.88)
        stroke(f, pt(0.148 * side, 3.4), pt(0, 8.13), 0.16, 0.13, pearl)
      }
      f.arc(b, 0.016, R + 4.2, 6.31, 0.15, 0.48, gold)
      for (const side of [-1, 1]) {
        const p = pt(0.118 * side, 3.68),
          q = pt(0.069 * side, 6.34),
          t = pt(0.017 * side, 5.04)
        f.plate([p, q, t], -0.21, 0.08, j % 2 ? 0x18a7b7 : 0x8661b2, [0, 0, 0.45])
        stroke(f, p, t, 0.081, 0.13, gold)
      }
      f.arc(b, 0.046, R + 5.25, 1.45, 0.47, 0.31, blue)
      f.arc(b, 0.016, R + 5.46, 1.03, 0.68, 0.16, mint, [0, 0, 0.9])
    }
  }
  if (!expanded) {
    // Floating tourbillon and skeletonised spear. No false counterweight obstacle.
    ring(0.04, 1.29, 0, 1.42, ink, hand)
    ring(1.12, 0.26, 0.68, 0.37, gold, hand)
    ring(0.64, 0.24, 0.8, 0.42, brass, hand)
    ring(0.025, 0.5, 0.96, 0.45, mint, [1, 0, 1])
    for (let j = 0; j < 12; j++) f.arc((j * TAU) / 12, 0.19, 0.89, 0.19, 0.91, 0.13, pearl, hand)
    const blade = (p, z, d, c, glow = 0) => f.plate(p, z, d, c, [1, 0, glow])
    for (const side of [-1, 1]) {
      const pts = [
        [1.12, 0.16],
        [5.4, 0.49],
        [11.8, 0.9],
        [R - 2.9, 1.51],
        [R - 0.48, 0],
      ]
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i - 1],
          q = pts[i]
        stroke(f, [p[0], side * p[1]], [q[0], side * q[1]], 0.32, 0, ink, hand, 0.76)
        stroke(f, [p[0], side * p[1]], [q[0], side * q[1]], 0.155, 0.4, gold, [1, 0, 0.6])
      }
    }
    blade(
      [
        [1.2, 0],
        [5, 0.35],
        [10, 0],
        [5, -0.35],
      ],
      0.12,
      0.51,
      brass,
    )
    blade(
      [
        [8, 0],
        [R - 3, 1.22],
        [R - 0.48, 0],
        [R - 3, -1.22],
      ],
      0.03,
      0.58,
      0x781d28,
    )
    blade(
      [
        [2, 0],
        [R - 3, 0.37],
        [R - 0.41, 0],
        [R - 3, -0.37],
      ],
      0.52,
      0.14,
      0xff7336,
      1.3,
    )
  }
  // A pair of pressure valves seated on the rim, never across the portal.
  for (const sign of [-1, 1]) {
    const a = (wide ? TAU / 8 : 0.52) * sign
    f.arc(a, 0.092, R - 1.16, 1.94, 1.05, 0.62, ink, windowFrame)
    for (let j = 0; j < 4; j++)
      f.arc(a, 0.081, R - 1.02 + j * 0.44, 0.19, 1.39, 0.19, j === 2 ? mint : gold, [2, 0, 0.65])
  }
  return f.geometry()
}

// A common planet wheel, instanced at the corners of the later clocks.
export function wheelGeometry() {
  const f = new Foundry()
  f.arc(0, TAU, 2.59, 0.54, 0, 0.58, brass)
  f.arc(0, TAU, 2.68, 0.14, 0.35, 0.13, pearl)
  f.arc(0, TAU, 0.08, 0.71, 0, 0.89, ink)
  f.arc(0, TAU, 0.43, 0.29, 0.5, 0.22, gold)
  f.arc(0, TAU, 0.04, 0.28, 0.57, 0.16, mint, [0, 0, 0.8])
  for (let i = 0; i < 24; i++) {
    f.arc((i * TAU) / 24, 0.127, 3.08, 0.41, 0, 0.56, gold)
    if (i % 4 === 0) f.arc((i * TAU) / 24, 0.144, 0.76, 1.89, 0, 0.32, brass, fixed, 0.21)
  }
  return f.geometry()
}
export function orreryGeometry() {
  const f = new Foundry()
  for (const r of [29, 29.6, 33]) {
    f.arc(0, TAU, r, 0.23, 0, 0.38, gold)
  }
  for (let j = 0; j < 96; j++) {
    const a = (j * TAU) / 96
    f.arc(a, 0.009, 29.78, j % 4 === 0 ? 2.95 : 1.1, 0, 0.29, pearl)
    if (j % 8 === 0) {
      const gem = (size, z, c, shine) =>
        f.plate(
          [
            polar(a, 33 - size * 1.4),
            polar(a + size / 33, 33),
            polar(a, 33 + size * 1.4),
            polar(a - size / 33, 33),
          ],
          z,
          0.24,
          c,
          [0, 0, shine],
        )
      gem(1.52, 0.29, gold, 0.35)
      gem(1.27, 0.55, ink, 0)
      gem(0.83, 0.8, mint, 1)
      gem(0.35, 1.05, pearl, 1)
    }
  }
  return f.geometry()
}
