import { Rig } from './rig'
import { seat } from './fitting'
import { lit, joint, mirror, TAU, type Hull, type V } from './workshop'
import type { CraftSpec } from './poses'

export const NIMBUS_SPEC: CraftSpec = {
  id: 'nimbus-cloud',
  code: 'NIMBUS',
  name: '筋斗云',
  category: '奇幻',
  pose: 'cloud_ride',
  tagline: '如意卷云 · 金霞随风舒展',
  uprightRace: true,
  previewYaw: -1.03,
  previewPitch: 0.12,
}
const milk = [0xc39bc1, 0xffbf84, 0xffdc97, 0xffefba, 0xfff6d7, 0xfffcf4]
const warm = [0xc08497, 0xee9970, 0xffbd57, 0xffcf74, 0xffe69c, 0xfff4cc]
const vapor = [0xe9b3b0, 0xffd4a7, 0xffedc2, 0xfff5de, 0xffffec, 0xffffff]
const silk = lit(0xffc04e, 0.68),
  gold = lit(0xffe378, 0.86)

// The scroll has real depth. Each cross section shrinks towards the center of the curl.
function curl(h: Hull, [x, y, z]: V, r: number, hand: number, bright = false) {
  const p = (i: number, off: number, d: number): V => {
    const t = i / 29,
      a = hand * (TAU * 1.47 * t - 0.94)
    const rad = r * (1.01 - 0.926 * t + off * (0.18 - 0.119 * t))
    return [x + d * r * (0.22 - 0.144 * t), y + rad * Math.sin(a), z + rad * Math.cos(a)]
  }
  for (let i = 0; i < 29; i++) {
    h.quad(bright ? 0xfffcda : 0xffe89f, p(i, -1, 0), p(i, 0, 1), p(i + 1, 0, 1), p(i + 1, -1, 0))
    h.quad(bright ? gold : 0xffb344, p(i, 0, 1), p(i, 1, 0), p(i + 1, 1, 0), p(i + 1, 0, 1))
    h.quad(0xffc277, p(i, -1, 0), p(i, 0, -1), p(i + 1, 0, -1), p(i + 1, -1, 0))
    h.quad(0xfff2b2, p(i, 0, -1), p(i, 1, 0), p(i + 1, 1, 0), p(i + 1, 0, -1))
  }
}

export function createNimbusCraft(accent: number) {
  const rig = new Rig(NIMBUS_SPEC, accent)
  const cloud = joint(rig.group, 0, 0.533, 0)
  rig.spill(cloud, [0.26, 0.253, -0.529], 0xffb144, 1.24, 1.05)
  rig.spill(cloud, [0.49, 0.311, 0.564], 0xffd879, 1.02, 1.1)
  const bed = rig.part()
  bed.bulb(milk, [-0.083, -0.026, 0], [0.663, 0.342, 0.957], 14, 8)
  bed.bulb(warm, [-0.094, -0.232, -0.117], [0.592, 0.231, 0.828], 12, 6)
  bed.bulb(vapor, [-0.281, 0.123, -0.15], [0.454, 0.318, 0.57])
  bed.bulb(milk, [0.117, 0.021, -0.258], [0.43, 0.269, 0.476])
  bed.bulb(vapor, [-0.564, 0.028, 0.26], [0.374, 0.256, 0.37])
  bed.bulb(milk, [-0.476, -0.068, -0.473], [0.381, 0.287, 0.441])
  bed.mount(cloud)
  const front = rig.part()
  front.bulb(milk, [0, 0.126, 0.037], [0.489, 0.397, 0.467], 12, 8)
  front.bulb(vapor, [0.301, 0.035, -0.036], [0.346, 0.302, 0.327], 10, 8)
  front.bulb(warm, [0.282, -0.119, 0.205], [0.331, 0.237, 0.377])
  front.bulb(vapor, [0.072, 0.066, 0.384], [0.28, 0.255, 0.303])
  front.bulb(milk, [-0.31, -0.058, 0.31], [0.36, 0.269, 0.365])
  front.bulb(vapor, [0, 0.246, 0.603], [0.139, 0.133, 0.161], 8)
  front.bulb(warm, [0, 0.369, 0.704], [0.065, 0.069, 0.074], 8)
  curl(front, [0.615, 0.024, -0.032], 0.245, 1, true)
  curl(front, [-0.524, 0.084, 0.08], 0.245, 1)
  const prow = front.mount(cloud, 0, 0, 0.716)
  const tail = joint(cloud, 0, 0, -0.59)
  const deck = rig.part()
  deck.bulb(milk, [0.093, 0.068, -0.107], [0.554, 0.361, 0.504], 12, 8)
  deck.bulb(vapor, [0.128, 0.041, -0.452], [0.378, 0.268, 0.387], 10)
  deck.bulb(warm, [-0.119, -0.121, -0.821], [0.25, 0.195, 0.328], 10)
  deck.bulb(milk, [-0.092, -0.018, -1.119], [0.146, 0.137, 0.238], 8)
  deck.bulb(vapor, [0.007, 0.066, -1.351], [0.079, 0.085, 0.118], 8)
  curl(deck, [0.616, 0.099, -0.118], 0.28, -1, true)
  curl(deck, [-0.434, 0.068, -0.173], 0.247, 1)
  deck.mount(tail)
  const strands = [-1, 1].map((s) => {
    const tuft = mirror(cloud, s, 0.61, -0.145, -0.472)
    const h = rig.part()
    h.bulb(milk, [0.059, 0.026, -0.164], [0.265, 0.204, 0.361])
    h.bulb(vapor, [0.193, 0.131, -0.332], [0.224, 0.163, 0.239])
    h.bulb(warm, [0.271, 0.122, -0.549], [0.139, 0.127, 0.204])
    h.bulb(vapor, [0.344, 0.211, -0.72], [0.076, 0.061, 0.088], 8)
    curl(h, [0.407, 0.129, -0.337], 0.165, -1)
    h.mount(tuft)
    const tailTip = rig.mark(tuft, [0.313, 0.178, -0.688])
    const puff = rig.dust(tailTip, 'mist', 0xffdda5, 7, 0.156, 0.632, 0.55, 0.2, 0.77)
    const ring = rig.dust(tailTip, 'scroll', 0xffd96f, 3, 0.196, 0.59, 0.48, 0.17, 0.86)
    const line = rig.ribbon(tailTip, 'silk', 0xffc567, 0.044, 3, 0.47)
    return { s, tuft, puff, ring, line }
  })
  const stars = Array.from({ length: 5 }, (_, i) => {
    const spark = rig.part()
    spark.star(silk, [0, 0, 0], 0.115, 4)
    spark.gem(i % 2 ? lit(accent) : gold, [0, 0, 0], [0.037, 0.097, 0.035])
    const star = spark.mount(cloud)
    const flare = rig.shine(star, 0xffbd3d, 0.24, 0.54, 1)
    return { star, flare }
  })
  const base = rig.mark(tail, [-0.064, 0, -0.97])
  const cloudlets = rig.dust(base, 'mist', 0xffedc2, 22, 0.269, 0.62, 1.08, -0.21, 0.74)
  const drops = rig.dust(base, 'star', 0xffc65a, 7, 0.099, 0.63, 1.56, 0.24, 0.76)
  const light = rig.shine(base, 0xffc771, 0.62, 0.4, 0.54)

  rig.animate = ({ menu, time }) => {
    const { power, gate, bank, phase, climb, pulse, recoil } = rig
    const bounce = 0.055 * Math.sin(phase * 0.89) + recoil * 0.096 * Math.sin(time * 17)
    cloud.position.y = 0.533 + bounce * 0.66
    prow.scale.y = 1 + 0.08 * Math.sin(phase) - 0.27 * power - 0.19 * pulse
    prow.position.y = bounce - 0.056 * power
    prow.position.x = bank * 0.09
    tail.scale.set(
      1 - 0.18 * power,
      1 - 0.15 * power + 0.06 * Math.sin(phase - 0.5),
      1 + 0.68 * power + 0.12 * gate,
    )
    tail.rotation.y = -0.35 * bank + 0.047 * Math.sin(phase - 0.83)
    tail.rotation.x = -0.24 * climb + 0.049 * Math.sin(phase)
    for (const { s, tuft, puff, ring, line } of strands) {
      tuft.position.x = s * (0.6 + 0.041 * Math.sin(phase + s)) + 0.116 * bank
      tuft.position.y = -0.145 + 0.058 * Math.cos(phase + s)
      tuft.scale.z = 1 + power * 0.62 + pulse * 0.16
      puff.rate = menu ? 0.8 : 12 + 11 * power
      ring.rate = menu ? 0.33 : 2 + 2.5 * power
      line.width = 0.049 + 0.062 * power
      if (rig.ignite || rig.passed) {
        puff.burst = 6
        ring.burst = 2
      }
    }
    stars.forEach(({ star, flare }, i) => {
      const a = (i * TAU) / 5 + phase * 0.27
      star.position.set(1.008 * Math.sin(a), 0.133 + 0.237 * Math.cos(3 * a + phase), 1.397 * Math.cos(a))
      star.rotation.y = phase * 0.41 + a
      star.scale.setScalar(0.58 + 0.22 * Math.sin(phase + i) + 0.25 * gate)
      flare.alpha = 0.32 + 0.21 * Math.cos(phase + i)
    })
    cloudlets.rate = menu ? 0.84 : 21 + 34 * power
    drops.rate = menu ? 1.22 : 8 + 15 * power
    light.alpha = 0.26 + 0.28 * power
  }
  rig.applyPilotTransform = (anchor, ctx, skin) => {
    if (!skin) return
    seat(anchor, skin, [0.402, cloud.position.y + 0.316, -0.039], 1.32, 0.032 + 0.149 * rig.power)
    skin.pieces.head.rotation.y = ctx.menu ? -0.32 : -1.015 - rig.bank * 0.12
  }
  return rig
}
