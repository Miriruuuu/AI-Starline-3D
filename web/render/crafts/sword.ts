import * as T from 'three'
import { Rig } from './rig'
import { stand } from './fitting'
import type { CraftSpec } from './poses'
import { Hull, metal, lit, joint, TAU, type V, type XY } from './workshop'

export const SWORD_SPEC: CraftSpec = {
  id: 'cloud-sword',
  code: 'SWORD',
  name: '御剑青冥',
  category: '仙侠',
  pose: 'board_surf',
  tagline: '青玉灵刃 · 剑气落墨成锋',
  uprightRace: true,
  previewYaw: -1.03,
  previewPitch: 0.31,
}
const dark = 0x0b394b,
  teal = 0x108284,
  jade = lit(0x59fcda, 0.69)
const frost = metal(0xc5fffa, 0.32),
  ivory = 0xfffee5,
  gold = metal(0xf9be53, 0.72),
  shadow = metal(0x995122, 0.73)
const sun = lit(0xffdf7c, 0.76),
  silk = 0xb72847,
  red = 0xff5741

// A double-bevelled crystal blade. The six cross sections taper into one long point.
function blade(h: Hull) {
  const stations = [
    [-0.82, 0.28],
    [-0.56, 0.357],
    [-0.28, 0.336],
    [0.74, 0.306],
    [1.29, 0.247],
    [2.068, 0],
  ]
  for (const face of [-1, 1])
    for (const s of [-1, 1]) {
      const bands = [jade, teal, 0x77c8cc, frost, ivory]
      const sections = stations.map(([z, w]) => {
        const r = w * s,
          f = Math.min(1, w * 5) * face
        return [
          [0, 0.081 * f, z],
          [r * 0.108, 0.064 * f, z],
          [r * 0.26, 0.055 * f, z],
          [r * 0.69, 0.041 * f, z],
          [r * 0.87, 0.022 * f, z],
          [r, 0, z],
        ] as V[]
      })
      for (let i = 0; i < sections.length - 1; i++)
        for (let j = 0; j < bands.length; j++) {
          const a = sections[i],
            b = sections[i + 1]
          h.quad(bands[j], a[j], a[j + 1], b[j + 1], b[j])
        }
      // Hairline gilding inset into both flats.
      const inlay = (p: XY[]) =>
        h.plate(
          gold,
          p.map(([x, z]) => [s * x, z]),
          0.054 * face,
          0.006,
          'xz',
        )
      inlay([
        [0.201, -0.538],
        [0.216, -0.528],
        [0.163, 0.647],
        [0.085, 1.48],
        [0.141, 0.62],
      ])
      inlay([
        [0.146, 0.842],
        [0.083, 1.048],
        [0.056, 1.391],
        [0.082, 1.254],
      ])
      inlay([
        [0.076, 0.52],
        [0.122, 0.679],
        [0.089, 0.856],
      ])
      inlay([
        [0.227, -0.632],
        [0.264, -0.413],
        [0.191, -0.222],
        [0.216, -0.394],
      ])
    }
  h.plate(
    dark,
    [
      [0, -0.82],
      [0.166, -0.526],
      [0, -0.318],
      [-0.166, -0.526],
    ],
    0,
    0.165,
    'xz',
  )
  h.plate(
    gold,
    [
      [0, -0.756],
      [0.124, -0.535],
      [0, -0.344],
      [-0.124, -0.535],
    ],
    0,
    0.176,
    'xz',
  )
  h.gem(jade, [0, 0.066, -0.527], [0.089, 0.083, 0.153])
}

function seal(rig: Rig) {
  const m = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
  })
  const h = new Hull(m)
  h.ring(0xffdb72, [0, 0, 0], 0.797, 0.011, 'xz', 80)
  h.ring(0x7dffeb, [0, 0, 0], 0.594, 0.012, 'xz', 64)
  const code = [7, 6, 5, 4, 0, 1, 2, 3]
  for (let j = 0; j < 8; j++) {
    const a = (TAU * j) / 8
    const point = (r: number, t: number): V => [
      r * Math.sin(a) + t * Math.cos(a),
      0,
      r * Math.cos(a) - t * Math.sin(a),
    ]
    for (let k = 0; k < 3; k++) {
      const r = 0.74 - k * 0.043
      const bar = (lo: number, hi: number) =>
        h.quad(0xffe999, point(r, lo), point(r, hi), point(r - 0.022, hi), point(r - 0.022, lo))
      if (code[j] & (1 << k)) bar(-0.105, 0.105)
      else {
        bar(-0.105, -0.022)
        bar(0.022, 0.105)
      }
    }
    h.ring(0x67fff0, [0, 0, 0], 0.838, 0.025, 'xz', 8, a + 0.065, 0.655)
    h.gem(0xfff4af, point(0.836, 0), [0.038, 0.022, 0.038])
    h.tri(0x96fdf1, point(0.565, -0.031), point(0.565, 0.031), point(0.42, 0))
    h.quad(0x62eee2, point(0.546, -0.006), point(0.546, 0.006), point(0.196, 0.006), point(0.196, -0.006))
  }
  const wheel = h.mount(rig.group, 0, 0.092, -0.16)
  wheel.renderOrder = 3
  return { wheel, m }
}

export function createSwordCraft(accent: number) {
  const rig = new Rig(SWORD_SPEC, accent)
  const root = joint(rig.group, 0, 0.319, 0)
  rig.spill(root, [0, 0.11, -0.417], 0x23fedb, 1.1, 1.57)
  rig.spill(root, [0, 0.063, 0.511], 0x51dfff, 1.12, 1.48)
  const h = rig.part()
  blade(h)
  const edges = [-1, 1].map((s) => {
    const cloud = (color: number | ReturnType<typeof metal>, path: XY[], thickness: number) =>
      h.plate(
        color,
        path.map(([x, z]) => [x * s, z]),
        0,
        thickness,
        'xz',
        shadow,
      )
    cloud(
      shadow,
      [
        [0, -0.749],
        [0.33, -0.871],
        [0.57, -0.764],
        [0.674, -0.522],
        [0.562, -0.286],
        [0.498, -0.496],
        [0.305, -0.573],
        [0.216, -0.504],
      ],
      0.179,
    )
    cloud(
      gold,
      [
        [0, -0.735],
        [0.325, -0.842],
        [0.526, -0.755],
        [0.649, -0.533],
        [0.579, -0.301],
        [0.502, -0.537],
        [0.391, -0.622],
        [0.246, -0.567],
      ],
      0.192,
    )
    cloud(
      dark,
      [
        [0.158, -0.718],
        [0.338, -0.802],
        [0.492, -0.748],
        [0.538, -0.642],
        [0.461, -0.548],
        [0.351, -0.572],
      ],
      0.206,
    )
    cloud(
      sun,
      [
        [0.226, -0.708],
        [0.333, -0.769],
        [0.438, -0.736],
        [0.46, -0.65],
        [0.393, -0.61],
        [0.352, -0.644],
        [0.386, -0.69],
        [0.315, -0.661],
      ],
      0.218,
    )
    cloud(
      jade,
      [
        [0.518, -0.73],
        [0.709, -0.477],
        [0.632, -0.164],
        [0.613, -0.439],
      ],
      0.068,
    )
    h.gem(lit(accent), [s * 0.569, 0, -0.601], [0.072, 0.136, 0.104])
    const edge = rig.mark(root, [s * 0.563, 0, -0.709])
    const brush = rig.ribbon(edge, 'ink', 0x58e7d3, 0.098, 5, 0.59)
    const mote = rig.dust(edge, 'petal', 0x7effe4, 3, 0.082, 0.57, 0.62, 0.42, 0.86)
    const fire = rig.shine(edge, 0x2bffed, 0.389, 0.32, 0.63)
    return { s, brush, mote, fire }
  })
  h.tube(dark, [0, 0, -0.786], [0, 0, -1.511], 0.114, 0.082, 8)
  for (let i = 0; i < 9; i++) {
    const z = -0.822 - i * 0.077
    h.tube(
      i === 0 || i === 8 ? gold : teal,
      [0, 0, z],
      [0, 0, z - 0.039],
      0.127 - i * 0.002,
      0.117 - i * 0.002,
      8,
    )
    h.box(i % 2 ? sun : gold, [0, 0.106 - i * 0.002, z], [0.047, 0.025, 0.051], [0, 0.785, 0])
  }
  h.tube(gold, [0, 0, -1.46], [0, 0, -1.556], 0.124, 0.154, 8)
  h.tube(dark, [0, 0, -1.556], [0, 0, -1.615], 0.154, 0.124, 8)
  h.ring(gold, [0, 0, -1.622], 0.112, 0.024, 'xy', 12)
  h.gem(jade, [0, 0, -1.632], [0.085, 0.095, 0.074])
  h.mount(root)
  // A knotted cinnabar cord with separately moving tassel sections.
  const cord = joint(root, 0, -0.089, -1.49)
  const knot = rig.part()
  knot.tube(gold, [0, 0, 0], [0, -0.104, 0], 0.022)
  knot.ring(silk, [0, -0.179, 0], 0.09, 0.024, 'zy', 8)
  knot.ring(silk, [0, -0.179, 0], 0.09, 0.024, 'xy', 8)
  knot.gem(jade, [0, -0.179, 0], [0.068, 0.078, 0.064])
  knot.gem(gold, [0, -0.282, 0], [0.051, 0.067, 0.056])
  knot.mount(cord)
  const fringe = rig.part()
  for (let i = 0; i < 9; i++) {
    const a = (i * TAU) / 9
    fringe.tube(
      i % 2 ? red : silk,
      [0.02 * Math.cos(a), 0, 0.02 * Math.sin(a)],
      [0.069 * Math.cos(a), -0.294 - 0.058 * Math.cos(3 * a), 0.068 * Math.sin(a)],
      0.019,
      0.012,
      5,
    )
  }
  const strands = fringe.mount(cord, 0, -0.288, 0)
  const { wheel, m } = seal(rig)
  const rear = rig.mark(root, [0, 0, -1.69])
  const bladeWake = rig.ribbon(rear, 'silk', 0xa0fff4, 0.116, 5.2, 0.81)
  const lamp = rig.shine(rear, 0x4fffe5, 0.47, 0.47, 1.29)
  const petals = rig.dust(rear, 'petal', 0xffd57e, 7, 0.063, 0.703, 0.97, 0.38, 0.84)
  const point = rig.mark(root, [0, 0, 1.968])
  rig.shine(point, 0x6cefff, 0.242, 0.44, 1.48)
  rig.animate = ({ menu, time }) => {
    const { power, phase, bank, gate, climb, pulse } = rig
    root.position.y = 0.319 + (menu ? 0.032 * Math.sin(phase) : 0)
    wheel.rotation.y = phase * 0.28
    wheel.position.y = root.position.y - 0.211
    wheel.scale.setScalar(menu ? 0.9 + 0.025 * Math.sin(phase) : 0.63 + 0.25 * power + 0.35 * gate)
    wheel.visible = menu || gate > 0.006 || pulse > 0.02
    m.opacity = menu ? 0.59 : Math.max(gate, pulse) * 0.9
    cord.rotation.set(
      menu ? 0.18 + 0.13 * Math.cos(phase) : 1.08 + 0.31 * power + climb * 0.12,
      0,
      bank * 0.45 + 0.098 * Math.sin(phase),
    )
    strands.rotation.set(0.19 + 0.16 * Math.cos(phase - 0.47), 0, 0.22 * Math.sin(phase - 0.4))
    for (const { s, brush, mote, fire } of edges) {
      const outside = Math.max(0, -s * bank)
      brush.width = 0.083 + 0.087 * power + outside * 0.235
      brush.alpha = 0.39 + 0.27 * power + 0.34 * outside
      brush.length = 3.2 + 2 * outside + power
      fire.alpha = 0.23 + 0.18 * outside + 0.32 * gate
      mote.rate = menu ? 1.6 : 5 + 16 * outside + 6 * power
      if (rig.passed) mote.burst = 11
    }
    petals.rate = menu ? 1.5 : 8 + 10 * power
    lamp.alpha = 0.3 + 0.16 * power + 0.25 * pulse + 0.04 * Math.sin(time * 6)
    bladeWake.width = 0.048 + 0.073 * power
  }
  rig.applyPilotTransform = (anchor, ctx, skin) => {
    if (!skin) return
    stand(anchor, skin, root.position.y + 0.061, 1.108, 0.255, 0.117)
    skin.pieces.head.rotation.y = ctx.menu ? -0.19 : -0.82 - rig.bank * 0.14
  }
  return rig
}
