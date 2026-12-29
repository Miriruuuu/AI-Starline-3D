import { Rig } from './rig'
import { joint, lit, metal, TAU, type V, type Hull } from './workshop'
import { seat, grip } from './fitting'
import type { CraftSpec } from './poses'
export const SAKURA_SPEC: CraftSpec = {
  id: 'sakura',
  code: 'SAKURA',
  name: '绯樱和伞',
  category: '和风',
  tagline: '绯樱纷飞 · 合伞疾行',
  pose: 'parasol',
  uprightRace: true,
  previewYaw: -0.46,
  previewPitch: 0.16,
}
const gold = metal(0xffbc53, 0.64),
  sun = lit(0xffcf77),
  wood = 0x4b1932,
  pink = 0xffadc1
const N = 28
// Radii and heights of the lacquered paper, including the narrow rim bands.
const ribs = [
  [0, 0],
  [0.164, -0.025],
  [0.207, -0.032],
  [0.651, -0.122],
  [0.811, -0.186],
  [0.832, -0.196],
  [1.033, -0.308],
  [1.065, -0.328],
  [1.11, -0.355],
]
function panel(i: number, j: number): V {
  const [r, y] = ribs[j],
    a = (i * TAU) / N
  return [r * Math.cos(a), y, r * Math.sin(a)]
}
function blossom(h: Hull, i: number, dist: number, size: number, side: number) {
  const a = ((i + 0.5) * TAU) / N
  const center: V = [dist * Math.cos(a), -0.196 - (dist - 0.832) * 0.56 + 0.014 * side, dist * Math.sin(a)]
  function point(x: number, z: number): V {
    return [
      center[0] + x * Math.cos(a) - z * Math.sin(a),
      center[1] - 0.56 * x,
      center[2] + x * Math.sin(a) + z * Math.cos(a),
    ]
  }
  for (let k = 0; k < 5; k++) {
    const t = (TAU * k) / 5 + a
    const petal = (d: number, w: number) =>
      point(size * (d * Math.cos(t) - w * Math.sin(t)), size * (d * Math.sin(t) + w * Math.cos(t)))
    const col = k % 2 ? 0xffe3d4 : 0xffa8b5
    h.quad(col, center, petal(0.53, -0.33), petal(1, -0.18), petal(0.82, 0))
    h.quad(col, center, petal(0.82, 0), petal(1, 0.18), petal(0.53, 0.33))
  }
  h.gem(sun, center, [0.015, 0.013, 0.014])
}
export function createSakuraCraft(accent: number) {
  const rig = new Rig(SAKURA_SPEC, accent),
    base = joint(rig.group, 0.319, 1.524, 0.21),
    axis = joint(base)
  const pole = rig.part()
  pole.tube(wood, [0, -0.341, 0], [0, 1.115, 0], 0.025)
  pole.tube(0x982239, [0, -0.272, 0], [0, 0.11, 0], 0.038)
  for (const y of [-0.31, -0.205, 0.108, 0.556, 0.643, 1.061])
    pole.tube(gold, [0, y, 0], [0, y + 0.034, 0], 0.05)
  pole.gem(lit(accent), [0, -0.334, 0], [0.055, 0.074, 0.055])
  const tip = rig.part()
  tip.tube(gold, [0, -0.24, 0], [0, 0, 0], 0.031)
  tip.tube(wood, [0, 0, 0], [0, 0.102, 0], 0.082, 0.054)
  tip.gem(sun, [0, 0.12, 0], [0.062, 0.067, 0.062])
  const cap = tip.mount(axis, 0, 1.114, 0)
  pole.mount(axis)
  const paper = rig.part()
  for (let i = 0; i < N; i++) {
    const paints = [
      wood,
      gold,
      i % 2 ? 0xda1e3f : 0xf63948,
      i % 2 ? 0xae123a : 0xbf1433,
      gold,
      i % 2 ? 0x83173e : 0x6c153d,
      sun,
      wood,
    ]
    for (let j = 0; j < 8; j++)
      paper.quad(paints[j], panel(i, j), panel(i + 1, j), panel(i + 1, j + 1), panel(i, j + 1))
    const end = panel(i, 8)
    paper.wire(i % 2 ? wood : gold, [panel(i, 0), panel(i, 3), panel(i, 5), end], 0.009, 4)
    paper.tube(gold, [0, -0.454, 0], panel(i, 3), 0.007, 0.008, 4)
    paper.gem(sun, end, [0.022, 0.028, 0.022])
    for (const side of [-1, 1]) blossom(paper, i, 0.926, i % 2 ? 0.055 : 0.084, side)
  }
  const canopy = paper.mount(axis, 0, 1.114, 0)
  const tassels = [1, 8, 15, 22].map((i, k) => {
    const h = rig.part()
    h.tube(gold, [0, 0, 0], [0, -0.133, 0], 0.009)
    h.gem(sun, [0, -0.138, 0], [0.035, 0.054, 0.035])
    h.tube(0xe32751, [0, -0.161, 0], [0, -0.324, 0], 0.018, 0.044, 7)
    for (let n = -1; n <= 1; n++)
      h.tube(pink, [0, -0.219, 0], [n * 0.034, -0.368 + 0.029 * Math.abs(n), 0.034], 0.012, 0.006, 4)
    const mesh = h.mount(axis, ...panel(i, 8))
    const socket = rig.mark(mesh, [0, -0.333, 0])
    rig.shine(socket, 0xff6294, 0.184, 0.47)
    const dust = rig.dust(socket, 'petal', pink, 2, 0.102, 0.91, 0.82, -0.44, 0.74)
    const trail = k % 2 ? rig.ribbon(socket, 'silk', 0xff679a, 0.048, 4, 0.6) : null
    return { mesh, dust, trail, pos: panel(i, 8) }
  })
  rig.spill(axis, [0, 0.68, 0], 0xff577b, 1.38, 0.91)
  rig.spill(axis, [0, 0, 0], 0xffbd50, 0.94, 0.55)
  rig.animate = ({ time, menu }) => {
    const { phase, power, flow, bank, fold, gate } = rig
    base.position.y = 1.524 + 0.048 * Math.sin(2 * time)
    base.position.x = 0.349 + 0.182 * power + 0.054 * flow
    base.position.z = 0.21 - 0.23 * power
    axis.rotation.set(
      -0.153 - 0.136 * flow - 0.83 * power,
      -0.21 + 0.17 * Math.sin(time),
      -0.115 - 0.23 * flow - 0.19 * power + 0.076 * bank,
      'ZXY',
    )
    const close = Math.max(0.84 * power, 0.67 * fold, 0.24 * flow)
    const radius = 1 - close * 0.81
    const height = Math.sqrt(1.11 ** 2 * (1 - radius ** 2) + 0.355 ** 2) / 0.355
    canopy.scale.set(radius, height, radius)
    canopy.position.y = 1.114 + 0.186 * close
    cap.position.y = canopy.position.y
    canopy.rotation.y = 0.29 * phase + 0.64 * power
    tassels.forEach(({ mesh, dust, trail, pos }, i) => {
      mesh.position.set(pos[0] * radius, pos[1] * height, pos[2] * radius).applyQuaternion(canopy.quaternion)
      mesh.position.y += canopy.position.y
      mesh.rotation.set(
        0.18 * Math.sin(phase + i) + 0.87 * flow + 0.79 * power,
        0,
        0.21 * Math.sin(time * 3 + i) - 0.29 * bank,
      )
      dust.rate = menu ? 1.04 : 4 + power * 6
      if (rig.release || rig.passed) dust.burst = 5
      if (trail) {
        trail.width = 0.036 + 0.043 * power
        trail.alpha = 0.32 + 0.31 * power + 0.24 * gate
      }
    })
  }
  rig.applyPilotTransform = (anchor, ctx, skin) => {
    seat(anchor, skin, [0, base.position.y - 0.702, 0], -0.09, 0.021 + 0.23 * rig.power, 0.089)
    skin.pieces.head.rotation.y = ctx.menu ? 0.21 : 0.13
    grip(anchor, skin, 1, base.position.toArray())
  }
  return rig
}
