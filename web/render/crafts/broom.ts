import { Rig } from './rig'
import type { CraftSpec } from './poses'
import { metal, lit, blend, joint, TAU, type V } from './workshop'
import { grip, seat } from './fitting'

export const BROOM_SPEC: CraftSpec = {
  id: 'witch-broom',
  code: 'BROOM',
  name: '星夜扫帚',
  category: '奇幻',
  tagline: '月牙星灯 · 螺旋星尘尾流',
  pose: 'broom_sit',
  uprightRace: true,
  previewYaw: -1.17,
  previewPitch: 0.105,
}
const oak = 0x723747,
  heart = 0xb8653d,
  dark = 0x371e3c,
  velvet = 0x502664
const gilt = metal(0xe69c3e, 0.85),
  honey = lit(0xffcc65, 0.76),
  moon = lit(0xfff4bc, 1.05)

export function createBroomCraft(accent: number) {
  const rig = new Rig(BROOM_SPEC, accent)
  const wood = rig.part(),
    broom = joint(rig.group, 0, 0.692, 0)
  const points: V[] = [
    [0, 0.034, -0.95],
    [0, -0.013, -0.554],
    [0, 0, 0.17],
    [0, 0.073, 0.58],
    [0, 0.234, 0.959],
    [0, 0.333, 1.227],
    [0, 0.369, 1.458],
  ]
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i]
    wood.tube(i % 2 ? oak : heart, a, b, 0.065, 0.072, 8)
    for (const s of [-1, 1])
      wood.tube(
        i % 2 ? heart : oak,
        [s * 0.059, a[1] + 0.021, a[2]],
        [s * 0.064, b[1] + 0.021, b[2]],
        0.012,
        0.01,
        5,
      )
    if (i !== 2)
      wood.tube(gilt, [0, b[1] - 0.005, b[2] - 0.021], [0, b[1] + 0.006, b[2] + 0.02], 0.086, 0.09, 8)
  }
  // Saddle, spine and stitched leather pouch with a folded map.
  wood.box(dark, [0, 0.032, -0.041], [0.374, 0.118, 0.563])
  wood.box(0x993c57, [0, 0.092, -0.041], [0.381, 0.086, 0.535])
  wood.box(gilt, [0, 0.124, -0.297], [0.386, 0.054, 0.061], [0.13, 0, 0])
  for (const z of [-0.525, -0.387, 0.282]) {
    wood.tube(gilt, [0, 0, z - 0.033], [0, 0, z + 0.033], 0.103, 0.103, 10)
    wood.tube(velvet, [0, 0, z - 0.015], [0, 0, z + 0.015], 0.114, 0.114, 10)
  }
  wood.box(oak, [0, -0.103, -0.472], [0.395, 0.296, 0.251])
  wood.box(dark, [0, -0.02, -0.472], [0.418, 0.176, 0.276])
  for (const s of [-1, 1]) {
    wood.box(heart, [s * 0.21, -0.06, -0.472], [0.042, 0.144, 0.278])
    wood.box(gilt, [s * 0.232, -0.112, -0.472], [0.046, 0.083, 0.068])
    wood.box(lit(accent), [s * 0.26, -0.112, -0.472], [0.02, 0.042, 0.04], [0.785, 0, 0])
  }
  wood.tube(0xffdd97, [-0.25, 0.079, -0.489], [0.25, 0.079, -0.489], 0.068)
  wood.tube(oak, [-0.077, 0.079, -0.489], [0.077, 0.079, -0.489], 0.074)
  // Handle loop set high enough for both S8 arm lengths.
  wood.tube(gilt, [0, 0.06, 0.397], [0, 0.298, 0.41], 0.034)
  wood.tube(velvet, [-0.182, 0.296, 0.41], [0.182, 0.296, 0.41], 0.046)
  for (const s of [-1, 1]) wood.gem(gilt, [s * 0.181, 0.296, 0.41], [0.06, 0.063, 0.067])
  for (let i = 0; i < 6; i++) {
    const t = i / 6
    wood.tube(
      i % 2 ? velvet : dark,
      [0, 0.079 + t * 0.142, 0.598 + t * 0.329],
      [0, 0.099 + t * 0.142, 0.653 + t * 0.329],
      0.08,
      0.079,
      9,
    )
  }
  // A brass crescent arcs around a hanging five-point lamp.
  wood.ring(gilt, [0, 0.458, 1.485], 0.141, 0.045, 'zy', 19, -1.86, 4.16)
  wood.ring(honey, [0, 0.458, 1.485], 0.151, 0.015, 'zy', 19, -1.86, 4.16)
  wood.gem(moon, [0, 0.48, 1.483], [0.047, 0.08, 0.057])
  wood.mount(broom)
  const lamp = joint(broom, 0, 0.347, 1.509)
  const h = rig.part()
  for (let i = 0; i < 3; i++) h.ring(gilt, [0, -i * 0.052, 0], 0.037, 0.012, i % 2 ? 'xy' : 'zy', 10)
  h.tube(gilt, [0, -0.129, 0], [0, -0.192, 0], 0.044, 0.114, 6)
  h.tube(lit(0xff9f48), [0, -0.192, 0], [0, -0.355, 0], 0.098, 0.086, 6)
  h.tube(gilt, [0, -0.36, 0], [0, -0.405, 0], 0.114, 0.049, 6)
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5
    h.tube(
      gilt,
      [0.097 * Math.cos(a), -0.171, 0.097 * Math.sin(a)],
      [0.09 * Math.cos(a), -0.373, 0.09 * Math.sin(a)],
      0.011,
      0.011,
      5,
    )
  }
  h.gem(moon, [0, -0.27, 0], [0.116, 0.112, 0.116])
  h.gem(lit(accent), [0, -0.441, 0], [0.038, 0.065, 0.038])
  h.mount(lamp)
  const wick = rig.mark(lamp, [0, -0.256, 0])
  rig.spill(wick, [0, 0, 0], 0xff9035, 1.95, 1.4)
  const aura = rig.shine(wick, 0xffa13a, 0.442, 0.8, 1.1)
  rig.dust(wick, 'star', 0xffdf75, 3, 0.069, 0.85, 0.25, 0.31, 0.59)
  const head = joint(broom, 0, 0.016, -0.664)
  const wrap = rig.part()
  wrap.tube(velvet, [0, 0, 0.11], [0, 0, -0.247], 0.129, 0.207, 12)
  for (const z of [0, -0.18]) {
    const r = 0.169 - z * 0.365
    wrap.tube(gilt, [0, 0, z + 0.044], [0, 0, z - 0.046], r, r + 0.021, 12)
    wrap.tube(honey, [0, 0, z + 0.006], [0, 0, z - 0.012], r + 0.013, r + 0.026, 12)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8
    wrap.gem(
      lit(i % 2 ? 0xcc88ff : accent),
      [Math.cos(a) * 0.191, Math.sin(a) * 0.191, -0.091],
      [0.03, 0.036, 0.076],
    )
  }
  wrap.mount(head)
  const brush = joint(head, 0, 0, -0.202)
  rig.spill(brush, [0, 0.178, -0.084], 0xc875ff, 1.52, 1.21)
  const bristles = [0, 1, 2].map((layer) => {
    const h = rig.part()
    const n = [9, 13, 17][layer]
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n + layer * 0.21,
        x = Math.cos(a),
        y = Math.sin(a)
      const l = [1.04, 0.89, 0.79][layer] + 0.126 * Math.cos(3.4 * i + layer)
      const at = (r: number, z: number, s = 0): V => [x * r - y * s, y * r + x * s, -l * z]
      const r = [0.088, 0.228, 0.344][layer]
      const base = at(0.064 + layer * 0.052, 0),
        mid = at(r, 0.56, 0.048),
        tip = at(r * 1.15, 1, 0.115)
      const color = [0x753e97, 0x583073, 0x321c5b][layer]
      const hair = i % 3 === 1 ? 0xb57448 : i % 3 === 0 ? 0x9d4a83 : 0xf0ae51
      h.tube(color, base, mid, 0.083, 0.093, 5)
      h.tube(blend(color, hair, 0.35), mid, tip, 0.094, 0.014, 5)
      h.tube(i % 2 ? gilt : lit(0xffb84c, 0.53), at(r + 0.073, 0.51, 0.06), tip, 0.019, 0.007, 5)
      if (i % 3 === 0) h.gem(honey, tip, [0.032, 0.032, 0.081])
    }
    return h.mount(brush)
  })
  const spell = joint(brush, 0, 0, -0.627)
  const ring = rig.part()
  for (let i = 0; i < 8; i++) {
    ring.ring(honey, [0, 0, 0], 0.491, 0.017, 'xy', 6, (i * TAU) / 8 + 0.105, 0.571)
    ring.ring(lit(0xda84ff), [0, 0, 0], 0.547, 0.009, 'xy', 6, (i * TAU) / 8 + 0.11, 0.559)
    ring.star(
      i % 2 ? honey : moon,
      [0.51 * Math.cos((i * TAU) / 8), 0.51 * Math.sin((i * TAU) / 8), 0],
      i % 2 ? 0.041 : 0.082,
      4,
    )
  }
  ring.star(lit(0xffdc83), [0, 0, -0.451], 0.161, 5, 0.45)
  ring.mount(spell)
  const star = rig.mark(brush, [0, 0, -1.096])
  const core = rig.shine(star, 0xff982b, 0.612, 0.45, 1.1)
  const gold = rig.dust(star, 'star', 0xffdb68, 10, 0.11, 0.77, 1.22, 0.11, 0.78)
  const magic = rig.dust(star, 'petal', 0xd388ff, 8, 0.066, 0.59, 1.58, 0.19, 0.79)
  const mist = rig.ribbon(star, 'magic', 0xb360ff, 0.309, 6, 0.74)
  const thread = rig.ribbon(star, 'silk', 0xffcf65, 0.102, 5, 0.72)
  rig.animate = ({ menu, time }) => {
    const { phase, flow, bank, power, gate, pulse } = rig
    broom.position.y = 0.692 + (menu ? 0.042 * Math.sin(phase) : 0.013 * Math.sin(phase))
    lamp.rotation.z = 0.07 * Math.cos(phase) + bank * 0.47
    lamp.rotation.x = 0.08 * Math.sin(phase - 0.3) + flow * 0.72 + 0.23 * power + 0.12 * pulse
    aura.alpha = 0.61 + 0.088 * Math.sin(time * 4.5)
    brush.rotation.y = -bank * 0.39 + 0.041 * Math.sin(phase)
    brush.rotation.x = 0.068 * Math.cos(phase) - 0.14 * rig.climb
    brush.scale.z = 1 + 0.27 * power
    bristles.forEach((tuft, i) => {
      const width = 1 + 0.04 * Math.sin(phase - i * 0.73) - 0.24 * power + 0.15 * gate
      tuft.scale.set(width, width, 1)
      tuft.rotation.z = 0.09 * Math.sin(phase - i * 0.55)
    })
    spell.rotation.z = phase * 0.56
    spell.scale.setScalar(0.946 + 0.06 * Math.sin(phase) + 0.21 * power + 0.28 * gate)
    core.alpha = 0.37 + 0.36 * power + 0.16 * pulse
    gold.rate = menu ? 3.9 : 23 + 30 * power
    magic.rate = menu ? 3.2 : 17 + 34 * power
    mist.width = 0.241 + 0.19 * power
    thread.width = 0.092 + 0.058 * power
    if (rig.ignite || rig.passed) {
      gold.burst = 11
      magic.burst = 9
    }
  }
  rig.applyPilotTransform = (anchor, ctx, skin) => {
    if (!skin) return
    seat(anchor, skin, [0.065, broom.position.y + 0.216, -0.04], 1.12, 0.056 + 0.123 * rig.power)
    grip(anchor, skin, -1, [0.098, broom.position.y + 0.296, 0.41])
    skin.pieces.head.rotation.y = ctx.menu ? -0.06 : -0.85 - rig.bank * 0.19
  }
  return rig
}
