import type { CraftSpec } from './poses'
import { Rig } from './rig'
import { joint, mirror, lit, metal, TAU, Hull, type V, type XY } from './workshop'

export const SERAPH_SPEC: CraftSpec = {
  id: 'seraph-wings',
  code: 'SERAPH',
  name: '炽天使羽翼',
  category: '奇幻',
  tagline: '三重圣羽 · 光羽随翼尖飘落',
  pose: 'wing_glide',
  previewYaw: -0.22,
  divePitch: 0.74,
}
const gold = metal(0xf5b342, 0.73),
  sun = lit(0xffdb78, 0.79),
  pearl = 0xfffaec
const bronze = metal(0xa95823, 0.74),
  pale = 0xe4e0ff,
  shade = 0xa69ccb
// A split vane with an asymmetric ridge. Stagger the vanes in depth on both faces.
function quill(h: Hull, base: XY, tip: XY, width: number, z: number, edge: boolean, cover: boolean) {
  const dx = tip[0] - base[0],
    dy = tip[1] - base[1],
    s = width / Math.hypot(dx, dy)
  const point = (t: number, v: number, k: number = 0): V => [
    base[0] + dx * t - dy * s * v,
    base[1] + dy * t + dx * s * v,
    z + k,
  ]
  // A single double-sided translucent vane avoids accumulating opacity on its reverse.
  for (const face of cover ? [1, -1] : [1]) {
    const ridge = face * (cover ? 0.022 : 0.036)
    const a = point(0, 0, ridge),
      b = point(0.54, -0.02, ridge * 1.23),
      c = point(0.87, 0.04, ridge * 0.68)
    const top = point(1, 0.16, 0),
      u = point(0.34, 0.53),
      v = point(0.68, 0.4)
    const l = point(0.23, -0.53),
      m = point(0.58, -0.46),
      cut = point(0.54, -0.28),
      n = point(0.68, -0.34)
    h.tri(cover ? 0xffefce : 0xe2d7fa, a, u, b)
    h.quad(cover ? pearl : 0xfff7ed, u, v, c, b)
    h.tri(edge ? sun : pearl, v, c, top)
    h.tri(cover ? 0xeab674 : shade, a, b, l)
    h.tri(cover ? 0xffdda1 : pale, l, b, m)
    h.tri(cover ? 0xffefd5 : 0xd1c9ef, m, b, cut)
    h.quad(cover ? 0xfff2d9 : 0xe9e5ff, cut, b, c, n)
    h.tri(edge ? gold : 0xfffcf8, n, c, top)
    if (!cover) {
      const o = face * 0.052
      h.tri(
        edge ? sun : lit(0xfff4cb, 0.45),
        point(0.27, 0.065, o),
        point(0.87, 0.035, o * 0.74),
        point(0.29, -0.035, o),
      )
      if (edge)
        h.tri(gold, point(0.77, -0.26, o * 0.7), point(0.94, 0.09, o * 0.42), point(0.78, 0.32, o * 0.7))
    }
  }
}

function pinion(h: Hull, vanes: Hull) {
  const tips: XY[] = [
    [0.57, -0.07],
    [0.85, -0.06],
    [1.12, 0],
    [1.41, 0.14],
    [1.66, 0.35],
    [1.83, 0.59],
    [1.99, 0.88],
    [2.02, 1.19],
  ]
  tips.forEach((tip, i) =>
    quill(
      vanes,
      [0.025 + 0.111 * i, 0.01 + i * 0.081],
      tip,
      0.25 + i * 0.007,
      (i - 4) * 0.018,
      i === 7 || i === 4,
      false,
    ),
  )
  // Filigree runs over the warm golden coverts. Leaves stay readable from behind.
  for (const f of [1, -1]) {
    const z = f * 0.124
    for (let i = 0; i < 6; i++) {
      const t = i / 5
      quill(
        h,
        [0.018 + t * 0.62, 0.048 + t * 0.49],
        [0.31 + t * 0.95, 0.035 + t * 0.56],
        0.157,
        z + f * 0.007 * i,
        i === 5,
        true,
      )
    }
    h.plate(
      bronze,
      [
        [0.02, 0.055],
        [0.34, 0.42],
        [0.52, 0.55],
        [0.97, 0.7],
        [0.67, 0.48],
        [0.42, 0.4],
        [0.17, 0.06],
      ],
      f * 0.19,
      0.014,
    )
    h.plate(
      gold,
      [
        [0.02, 0.07],
        [0.36, 0.44],
        [0.53, 0.57],
        [1.05, 0.72],
        [0.73, 0.55],
        [0.43, 0.425],
        [0.19, 0.08],
      ],
      f * 0.204,
      0.016,
    )
    h.plate(
      sun,
      [
        [0.1, 0.138],
        [0.416, 0.476],
        [0.78, 0.62],
        [0.455, 0.456],
      ],
      f * 0.22,
      0.01,
    )
    h.gem(bronze, [0.39, 0.374, f * 0.225], [0.114, 0.12, 0.02])
    h.gem(sun, [0.39, 0.374, f * 0.24], [0.067, 0.083, 0.024])
    for (let k = 0; k < 3; k++)
      h.gem(gold, [0.56 + k * 0.127, 0.436 + k * 0.048, f * 0.218], [0.034, 0.052, 0.02])
  }
}
export function createSeraphCraft(accent: number) {
  const rig = new Rig(SERAPH_SPEC, accent)
  const crest = rig.part()
  crest.plate(
    bronze,
    [
      [0, 0.43],
      [0.23, 0.2],
      [0.19, -0.07],
      [0, -0.39],
      [-0.19, -0.07],
      [-0.23, 0.2],
    ],
    0,
    0.15,
  )
  crest.star(gold, [0, 0, -0.087], 0.375, 4, 0.49)
  crest.gem(lit(accent), [0, 0, -0.12], [0.096, 0.17, 0.043])
  crest.ring(sun, [0, 0, -0.142], 0.218, 0.022)
  crest.gem(lit(0xfffbeb), [0, 0.04, -0.168], [0.034, 0.056, 0.01])
  const heart = crest.mount(rig.group, 0, 0.957, -0.434)
  const glow = rig.shine(rig.mark(heart, [0, 0, -0.19]), 0xffbf45, 0.53, 0.39, 1)
  rig.spill(heart, [0, 0, -0.26], 0xffb844, 1.13, 1.39)
  const veil = rig.surface.clone()
  const flight = { value: 0 }
  veil.uniforms = { ...rig.surface.uniforms, uFlight: flight }
  veil.defines = { LIGHT_FEATHER: 1 }
  veil.transparent = true
  veil.depthWrite = false
  veil.forceSinglePass = true
  const wings = [-1, 1].flatMap((side) =>
    [0, 1, 2].map((layer) => {
      const socket = mirror(rig.group, side, 0.135, 1.15 - layer * 0.194, -0.32 - layer * 0.044)
      const pivot = joint(socket)
      const h = rig.part()
      const vanes = new Hull(veil)
      pinion(h, vanes)
      const wing = h.mount(pivot)
      vanes.mount(wing)
      wing.scale.set([1, 0.88, 0.67][layer], [1, 0.63, 0.54][layer], 1 - layer * 0.14)
      const tip = rig.mark(wing, [2.02, 1.19, 0])
      const light = rig.shine(tip, 0xffce67, 0.27, 0.48, 1.4)
      const plume = rig.dust(
        rig.mark(wing, [1.58, 0.39, 0]),
        'feather',
        0xffbe4e,
        1,
        0.124,
        0.94,
        0.82,
        -0.58,
        0.84,
      )
      const dust = rig.dust(tip, 'star', 0xffdf89, 3, 0.075, 0.49, 0.75, 0.18, 0.81)
      const trail =
        layer < 2 ? rig.ribbon(tip, 'silk', layer ? 0xffcc73 : 0xffedb6, 0.047, 5, 0.6, [0, 1, 0]) : null
      return { side, layer, pivot, light, plume, dust, trail }
    }),
  )
  const crown = joint(rig.group, 0, 2.255, -0.04)
  rig.spill(crown, [0, 0, 0], 0xffd476, 0.78, 1.02)
  const halo = rig.part()
  halo.ring(sun, [0, 0, 0], 0.439, 0.025, 'xz', 56)
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8
    halo.ring(gold, [0, 0.005, 0], 0.522, 0.036, 'xz', 7, a + 0.063, 0.663)
    halo.ring(lit(0xfff6cb), [0, 0.017, 0], 0.54, 0.013, 'xz', 7, a + 0.063, 0.663)
    halo.gem(
      i % 2 ? sun : lit(accent),
      [0.523 * Math.cos(a), 0.01, 0.523 * Math.sin(a)],
      [0.037, i % 2 ? 0.041 : 0.079, 0.037],
    )
  }
  const wheel = halo.mount(crown)
  const emblem = rig.part()
  emblem.star(gold, [0, 0, 0], 0.143)
  emblem.star(lit(0xfff5bd), [0, 0, 0.009], 0.108)
  const jewel = emblem.mount(crown, 0, 0.037, 0.526)
  rig.shine(jewel, 0xffc747, 0.28, 0.51, 1.2)
  rig.animate = ({ time, menu }) => {
    const { power, gate, bank, fold, pulse, phase } = rig
    flight.value = menu ? 0 : 1
    crown.position.y = 2.245 + 0.035 * Math.sin(time * 2)
    crown.rotation.x = menu ? -0.11 : -0.35
    wheel.rotation.y = phase * 0.37
    glow.alpha = 0.34 + 0.23 * power + 0.34 * gate + 0.06 * Math.sin(phase)
    for (const { side, layer, pivot, light, plume, dust, trail } of wings) {
      const beat = Math.sin(phase - 0.62 * layer)
      const bend = side * bank
      const open = pulse + gate * 0.35
      pivot.rotation.order = 'XYZ'
      pivot.rotation.x = menu ? 0.03 : -0.56 + 0.07 * beat
      pivot.rotation.y = (menu ? 0.16 : 0.29) + 0.11 * beat + 0.51 * fold + 0.18 * bend - 0.15 * open
      pivot.rotation.z =
        [0.025, -0.522, -1.06][layer] +
        beat * 0.055 -
        0.073 * power +
        0.11 * open -
        0.067 * bend -
        (menu ? 0 : 0.095)
      const span = menu ? 1 : 0.74 - 0.055 * power
      pivot.scale.set(span * (1 - fold * 0.27 - 0.075 * Math.max(0, bend)), menu ? 1 : 0.63, span)
      light.alpha = 0.25 + 0.24 * power + 0.28 * open
      plume.rate = menu ? 0.46 : 1.1 + 2.4 * power
      if (rig.ignite || rig.passed) plume.burst = rig.passed ? 3 : 1
      dust.rate = menu ? 1.3 : 4 + 7 * power
      if (trail) {
        trail.width = (layer ? 0.034 : 0.058) + power * 0.027
        trail.length = 3 + power * 2 + gate
        trail.alpha = (layer ? 0.22 : 0.52) + 0.14 * power
      }
    }
  }
  return rig
}
