import type { CraftSpec } from './poses'
import { Rig } from './rig'
import { grip, seat, stand } from './fitting'
import { mirror, lit, type V, type XY, type Paint } from './workshop'

export const GLIDER_SPEC: CraftSpec = {
  id: 'paper-glider',
  code: 'GLIDER',
  name: '巨型纸飞机',
  category: '整活',
  pose: 'glider_prone',
  tagline: '手折信笺 · 双翼卷起白色气流',
  uprightRace: true,
  previewYaw: -0.85,
  previewPitch: 0.311,
}
const milk = 0xfff8dd,
  white = 0xfffdf4,
  shade = 0xc2ceef,
  fold = 0x7c92c6,
  ink = 0x22467c
const coral = 0xff504d,
  blue = 0x2989ed,
  yellow = 0xffbe3e
export function createGliderCraft(accent: number) {
  const rig = new Rig(GLIDER_SPEC, accent)
  const plane = rig.mark(rig.group, [0, 0.42, 0])
  rig.spill(plane, [0.63, 0.17, 0], 0x72bbff, 1.08, 0.68)
  rig.spill(plane, [-0.63, 0.17, 0], 0xff875e, 1.08, 0.68)
  const keel = rig.part()
  const nose: V = [0, 0.057, 1.924]
  const back: V = [0, -0.393, -1.498]
  for (const side of [-1, 1]) {
    const a: V = [0.149 * side, 0.047, -1.487],
      b: V = [0.018 * side, 0.046, 1.684],
      c: V = [0.026 * side, 0.013, -1.259]
    keel.quad(side > 0 ? fold : shade, a, b, nose, back)
    keel.tri(0x6b8ec7, a, c, b)
    keel.tri(white, [0.154 * side, 0.064, -1.477], c, nose)
    keel.tri(milk, [0.038 * side, 0.053, 1.277], [0.159 * side, 0.054, -1.199], nose)
    keel.tri(coral, [0.049 * side, 0.065, 1.438], nose, [0.074 * side, 0.065, 1.492])
    keel.tube(0x8295bc, [0.009 * side, -0.386, -1.49], nose, 0.009, 0.006, 4)
  }
  keel.mount(plane)

  const wings = [-1, 1].map((side) => {
    const pivot = rig.mark(mirror(plane, side), [0, 0, 0])
    const sheet = rig.part()
    // Folded edges, underside, narrow dark valley and a second flap over the leading edge.
    const map = (x: number, z: number, offset = 0): V => [x, 0.053 + x * 0.086 + offset, z]
    const patch = (paint: Paint, vertices: XY[], y = 0.01) => {
      const pts = vertices.map(([x, z]) => map(x, z, y))
      for (let i = 1; i < pts.length - 1; i++) sheet.tri(paint, pts[0], pts[i], pts[i + 1])
    }
    const A: XY = [0.014, 1.864],
      B: XY = [1.726, -1.307],
      C: XY = [0.139, -1.472]
    patch(milk, [A, B, C], 0)
    patch(shade, [A, B, C], -0.025)
    patch(white, [A, B, [0.342, -1.192]], 0.006)
    patch(0xced9ef, [A, [0.342, -1.192], C], 0.004)
    patch(0x98abd0, [A, [0.139, -1.46], [0.182, -1.461]], 0.009)
    patch(
      white,
      [
        [0.341, -1.19],
        [1.727, -1.307],
        [0.267, -1.418],
      ],
      0.008,
    )
    for (const [a, b] of [
      [A, B],
      [B, C],
      [C, A],
    ]) {
      sheet.quad(fold, map(...a), map(...b), map(...b, -0.025), map(...a, -0.025))
    }
    // Ruled writing paper, postage stripes and the hand-drawn 08 / shooting star.
    for (let j = 0; j < 16; j++) {
      const z = -1.177 + j * 0.163
      const x = 0.543 * (1.838 - z) - 0.025
      if (x < 0.25) continue
      const left = 0.167 - 0.04 * (z + 1)
      patch(
        0xd0dfeb,
        [
          [left, z],
          [x, z],
          [x - 0.008, z + 0.009],
          [left, z + 0.009],
        ],
        0.011,
      )
    }
    for (let j = 0; j < 11; j++) {
      const z = -1.231 + j * 0.245,
        x = 0.539 * (1.869 - z)
      patch(
        j % 2 ? blue : coral,
        [
          [x, z],
          [x - 0.083, z + 0.155],
          [x - 0.161, z + 0.155],
          [x - 0.077, z],
        ],
        0.014,
      )
    }
    patch(
      blue,
      [
        [0.849, -1.358],
        [1.013, -1.34],
        [0.616, 0.282],
        [0.483, 0.503],
      ],
      0.015,
    )
    patch(
      coral,
      [
        [0.719, -1.37],
        [0.801, -1.357],
        [0.459, 0.483],
        [0.401, 0.538],
      ],
      0.016,
    )
    patch(
      lit(accent, 0.58),
      [
        [0.65, -1.378],
        [0.695, -1.375],
        [0.38, 0.347],
      ],
      0.017,
    )
    const line = (a: XY, b: XY, color: Paint, width = 0.018) =>
      sheet.tube(color, map(...a, 0.032), map(...b, 0.032), width, width, 4)
    if (side > 0) {
      for (const d of [0, 0.194]) {
        const bottom = -1.226,
          top = -0.918,
          x = 1.054 + d
        line([x, bottom], [x + 0.13, bottom], ink)
        line([x + 0.13, bottom], [x + 0.08, top], ink)
        line([x + 0.08, top], [x - 0.048, top], ink)
        line([x - 0.048, top], [x, bottom], ink)
        if (d) line([x - 0.021, -1.074], [x + 0.101, -1.074], ink)
      }
    } else {
      const star: XY[] = [
        [1.226, -0.819],
        [1.131, -1.235],
        [1.424, -0.963],
        [0.977, -0.982],
        [1.351, -1.228],
        [1.226, -0.819],
      ]
      for (let j = 1; j < star.length; j++) line(star[j - 1], star[j], ink, 0.015)
      line([1.074, -0.891], [0.946, -0.561], yellow, 0.031)
      line([1.16, -0.774], [1.096, -0.601], coral, 0.019)
    }
    // The winglets lift out of the wing plane and catch the crosswind independently.
    const tip = rig.part()
    tip.tri(white, [0, 0, 0], [-0.058, 0.238, -0.116], [-0.401, 0, 0.731])
    tip.tri(blue, [0.003, 0.004, 0], [-0.054, 0.24, -0.116], [-0.204, 0.129, 0.241])
    tip.tri(coral, [-0.023, 0.124, -0.058], [-0.051, 0.241, -0.116], [-0.208, 0.133, 0.25])
    const winglet = tip.mount(pivot, ...map(...B))
    sheet.mount(pivot)
    const edge = rig.mark(winglet, [-0.037, 0.18, -0.071])
    const wind = rig.ribbon(edge, 'wind', 0xe4f6ff, 0.095, 6, 0.81, [0.4, 0.92, 0])
    const thread = rig.ribbon(rig.mark(pivot, [0.418, 0.103, -1.412]), 'silk', 0xfffdff, 0.031, 4, 0.46)
    const flecks = rig.dust(edge, 'chip', side > 0 ? 0xff7767 : 0x64ccff, 6, 0.046, 0.49, 0.85, 0.38, 0.76)
    const glint = rig.shine(edge, 0xcaecff, 0.173, 0.28, 0.88)
    return { pivot, side, winglet, wind, thread, flecks, glint }
  })
  rig.animate = ({ menu, time }) => {
    const { phase, bank, power, gate, pulse, climb } = rig
    plane.position.y = 0.42 + 0.037 * Math.sin(phase)
    plane.rotation.set(
      menu ? -0.029 * Math.sin(phase + 0.7) : -0.08 * climb,
      0,
      menu ? 0.048 * Math.sin(phase * 0.8) : -0.131 * bank,
    )
    for (const { pivot, side, winglet, wind, thread, flecks, glint } of wings) {
      const flutter = Math.sin(time * 26 + side * 0.81) * 0.057 + Math.cos(time * 15.1) * 0.029
      const outer = Math.max(0, -bank * side)
      pivot.rotation.z =
        (menu ? 0.068 * Math.sin(phase - 0.38) : 0.062 + 0.127 * outer + 0.057 * climb + flutter * 0.43) *
          (1 - 0.83 * power) +
        0.49 * rig.fold
      winglet.rotation.z = (menu ? 0.067 * Math.sin(phase) : flutter * 1.8) - 0.26 * pulse - 0.53 * rig.fold
      wind.width = 0.102 + 0.093 * power + 0.127 * outer
      wind.alpha = 0.57 + 0.24 * power + outer * 0.18
      wind.length = 3.4 + 2.44 * power + outer
      thread.alpha = 0.24 + 0.32 * power
      flecks.rate = menu ? 0.51 : 3 + 12 * power + 8 * outer
      glint.alpha = 0.23 + 0.51 * gate
      if (rig.ignite || rig.passed) flecks.burst = 7
    }
  }
  rig.applyPilotTransform = (anchor, ctx, skin) => {
    if (!skin) return
    const p = skin.pieces
    if (ctx.menu) {
      stand(anchor, skin, 0.085, 0.971, 0.185, -0.293)
      p.head.rotation.y = -0.149
    } else {
      seat(anchor, skin, [0, 0.329, -0.212], 0, 1.266 + 0.075 * rig.power)
      for (const s of [-1, 1] as const) {
        const foot = s > 0 ? p.footA : p.footB,
          knee = s > 0 ? p.kneeA : p.kneeB
        foot.rotation.set(0.29 + 0.045 * Math.sin(rig.phase + s), 0, s * 0.065)
        knee.rotation.x = 0.25 + 0.075 * Math.sin(rig.phase + s)
        grip(anchor, skin, s, [s * 0.18, 0.148, 0.538])
      }
    }
    anchor.position.applyQuaternion(plane.quaternion).add(plane.position)
    anchor.quaternion.premultiply(plane.quaternion)
  }
  return rig
}
