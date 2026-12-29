import type { CraftSpec } from './poses'
import { Rig } from './rig'
import { stand } from './fitting'
import { metal, lit, mirror, joint, blend, TAU, type XY } from './workshop'

export const HOVERBOARD_SPEC: CraftSpec = {
  id: 'hoverboard',
  code: 'BOARD',
  name: '磁悬浮滑板',
  category: '街头',
  tagline: '分体磁靴 · 霓虹电弧压弯',
  pose: 'board_surf',
  uprightRace: true,
  previewYaw: -0.992,
  previewPitch: 0.282,
}
const black = 0x0c0d23,
  bevel = metal(0x393561, 0.81),
  rubber = 0x25213d,
  white = metal(0xece6ff, 0.37)
const violet = 0x7543fa,
  neon = lit(0x9b57ff),
  warn = lit(0xf9ff42, 0.68)

export function createHoverboardCraft(accent: number) {
  const rig = new Rig(HOVERBOARD_SPEC, accent)
  const tint = blend(0x00f2ff, accent, 0.32)
  const edge = lit(tint, 0.87)
  const deck = joint(rig.group, 0, 0.334, 0)
  const h = rig.part()
  const plan: XY[] = [
    [0, 1.488],
    [0.324, 1.244],
    [0.385, 0.939],
    [0.361, 0.529],
    [0.304, 0.278],
    [0.358, -0.64],
    [0.327, -1.239],
    [0.148, -1.315],
    [0.11, -1.01],
    [-0.11, -1.01],
    [-0.148, -1.315],
    [-0.327, -1.239],
    [-0.358, -0.64],
    [-0.304, 0.278],
    [-0.361, 0.529],
    [-0.385, 0.939],
    [-0.324, 1.244],
  ]
  h.plate(black, plan, 0, 0.134, 'xz', bevel)
  h.plate(
    edge,
    plan.map(([x, z]) => [x * 1.012, z * 1.007]),
    -0.022,
    0.029,
    'xz',
  )
  h.plate(
    rubber,
    plan.map(([x, z]) => [x * 0.947, z * 0.981]),
    0.072,
    0.028,
    'xz',
  )
  h.plate(
    violet,
    [
      [-0.31, 0.994],
      [0, 1.393],
      [0.316, 0.986],
      [0.18, 0.682],
      [0.054, 0.92],
      [-0.096, 0.822],
    ],
    0.091,
    0.019,
    'xz',
  )
  h.plate(
    warn,
    [
      [0.036, 1.39],
      [-0.159, 1.051],
      [-0.02, 1.053],
      [-0.121, 0.761],
      [0.163, 1.125],
      [0.024, 1.123],
    ],
    0.106,
    0.008,
    'xz',
  )
  // Recessed, ribbed non-slip pads and a large racing number, readable at menu zoom.
  for (const z of [-0.298, 0.274]) {
    h.box(black, [0, 0.093, z], [0.54, 0.03, 0.387], [0, 0.113, 0])
    for (let k = 0; k < 7; k++)
      h.box(0x3f3d57, [0, 0.109, z + 0.046 * (k - 3)], [0.485, 0.009, 0.016], [0, 0.113, 0])
  }
  for (const s of [-1, 1]) {
    h.box(violet, [s * 0.214, 0.091, -0.789], [0.139, 0.019, 0.523], [0, -0.268, 0])
    h.box(white, [s * 0.299, 0.094, -0.467], [0.031, 0.023, 0.444])
    h.box(warn, [s * 0.308, 0.101, 0.745], [0.048, 0.024, 0.228])
    for (const z of [-0.844, 0.76]) {
      h.box(black, [s * 0.364, -0.042, z], [0.346, 0.099, 0.191])
      h.box(bevel, [s * 0.431, 0.004, z], [0.204, 0.053, 0.22])
      h.box(white, [s * 0.5, 0.021, z], [0.132, 0.038, 0.118])
      h.gem(neon, [s * 0.501, 0.053, z], [0.042, 0.017, 0.041])
    }
  }
  for (const [x, z, w, d] of [
    [-0.128, -0.635, 0.112, 0.029],
    [-0.128, -0.859, 0.112, 0.029],
    [-0.184, -0.748, 0.033, 0.255],
    [-0.072, -0.748, 0.033, 0.255],
    [0.097, -0.636, 0.138, 0.034],
  ]) {
    h.box(white, [x, 0.117, z], [w, 0.011, d])
  }
  h.box(white, [0.093, 0.12, -0.758], [0.039, 0.014, 0.256], [0, 0.432, 0])
  h.box(black, [0, 0, -1.034], [0.361, 0.136, 0.119])
  for (let i = 0; i < 4; i++)
    h.box(i === 0 ? warn : neon, [(i - 1.5) * 0.076, 0, -1.096], [0.038, 0.072, 0.022], [0, 0, 0.18])
  h.mount(deck)

  const rails = [-1, 1].map((s) => {
    rig.spill(deck, [s * 0.412, 0.203, s * 0.235], s < 0 ? 0x8c59ff : tint, 1.08, 1.81)
    const rail = rig.part()
    rail.box(bevel, [0, 0, -0.057], [0.157, 0.163, 0.674])
    rail.box(neon, [0, 0.048, -0.044], [0.174, 0.029, 0.712])
    rail.box(black, [0, -0.012, -0.401], [0.183, 0.162, 0.059])
    rail.box(edge, [0, -0.009, -0.434], [0.156, 0.087, 0.034])
    rail.box(lit(0xeefffb), [0, -0.011, -0.453], [0.108, 0.028, 0.009])
    for (let i = 0; i < 3; i++)
      rail.box(warn, [0, 0.087, -0.154 + i * 0.086], [0.132, 0.014, 0.038], [0, 0.33, 0])
    const rod = rail.mount(mirror(deck, s, 0.257, 0, -0.961))
    const slot = rig.mark(rod, [0, 0, -0.486])
    const light = rig.shine(slot, tint, 0.348, 0.49, 1.2)
    const track = rig.ribbon(slot, 'rail', tint, 0.105, 6, 0.83)
    return { rod, track, light }
  })
  const boots = [-1, 1].flatMap((s) =>
    [-1, 1].map((end) => {
      const base = mirror(deck, s, 0.522, -0.195, end * 0.81)
      const shoe = rig.part()
      shoe.tube(black, [0, -0.05, 0], [0, 0.057, 0], 0.225, 0.224, 10)
      shoe.tube(end > 0 ? white : bevel, [0, 0.043, 0], [0, 0.11, 0], 0.237, 0.129, 10)
      shoe.tube(neon, [0, -0.063, 0], [0, -0.049, 0], 0.205, 0.219, 10)
      shoe.tube(edge, [0, 0.095, 0], [0, 0.122, 0], 0.066, 0.044, 8)
      shoe.tube(black, [0, -0.082, 0], [0, -0.063, 0], 0.166, 0.195, 10)
      shoe.ring(edge, [0, -0.084, 0], 0.128, 0.037, 'xz', 20)
      shoe.mount(base)
      const ring = rig.part()
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8
        ring.ring(i % 2 ? edge : neon, [0, 0.009, 0], 0.258, 0.037, 'xz', 4, a, 0.637)
        ring.box(
          i % 2 ? neon : edge,
          [0.226 * Math.cos(a), -0.006, 0.226 * Math.sin(a)],
          [0.052, 0.047, 0.137],
          [0, -a, 0],
        )
      }
      const rotor = ring.mount(base)
      const cap = rig.mark(base, [0, -0.093, 0])
      const light = rig.shine(cap, end < 0 ? 0x9754ff : tint, 0.318, 0.45, 0.47)
      const arc = end < 0 ? rig.ribbon(cap, 'bolt', 0xa573ff, 0.23, 4, 0.8) : null
      const chips = rig.dust(cap, 'chip', end > 0 ? 0x86fff4 : 0xae7bff, 4, 0.063, 0.36, 1.17, -0.51, 0.78)
      const spark = rig.part()
      spark.wire(
        lit(0xe1feff),
        [
          [0, 0, 0],
          [0.023, 0.032, 0.006],
          [-0.018, 0.048, 0],
          [0.017, 0.069, -0.016],
          [0, 0.095, 0],
        ],
        0.008,
        4,
      )
      spark.wire(
        neon,
        [
          [0, 0, 0],
          [-0.022, 0.047, -0.027],
          [0.009, 0.058, -0.017],
          [0, 0.095, 0],
        ],
        0.006,
        4,
      )
      const bolt = spark.mount(base, 0, 0.112, 0)
      return { s, end, base, rotor, light, arc, chips, bolt }
    }),
  )
  rig.animate = ({ menu, time }) => {
    const { bank, pulse, phase, power, gate, climb } = rig
    deck.position.y = 0.334 + (menu ? Math.sin(phase) * 0.047 : 0)
    deck.rotation.z = menu ? 0.027 * Math.sin(phase * 0.7) : -bank * 0.217
    deck.rotation.x = menu ? -0.022 * Math.sin(phase) : -0.095 * climb + 0.043 * power
    for (const { rod, track, light } of rails) {
      rod.position.z = -power * 0.31 - 0.132 * gate
      track.width = 0.103 + 0.053 * power
      track.alpha = 0.61 + 0.31 * power
      light.alpha = 0.39 + 0.28 * power + 0.21 * pulse
    }
    for (const { s, end, base, rotor, light, arc, chips, bolt } of boots) {
      const outer = Math.max(0, -s * bank)
      base.position.y = -0.197 - 0.126 * outer - 0.024 * power + 0.021 * Math.sin(phase * 1.76 + end + s * 0.83)
      base.rotation.z = s * (0.19 + 0.28 * outer + 0.085 * Math.sin(phase + end))
      base.rotation.x = 0.1 * end + 0.11 * climb
      bolt.rotation.y = Math.floor(time * 22 + s + end) * 2.41
      bolt.scale.y = Math.max(0.08, (-base.position.y - 0.12) / 0.095)
      bolt.visible = power > 0.2 || outer > 0.22 || Math.sin(time * 12 + end + s * 3) > 0.28
      rotor.rotation.y = phase * 1.38 * end
      light.alpha = 0.325 + 0.38 * outer + 0.24 * power + 0.09 * Math.sin(time * 10)
      if (arc) {
        arc.width = 0.173 + 0.1 * power + 0.167 * outer
        arc.length = 1.76 + 1.77 * power + outer
        arc.alpha = 0.31 + 0.31 * power + 0.36 * outer
      }
      chips.rate = menu ? 0.92 : 3 + 16 * outer + 9 * power
      if (rig.passed || rig.ignite) chips.burst = 5
    }
  }
  rig.applyPilotTransform = (anchor, ctx, skin) => {
    if (!skin) return
    stand(anchor, skin, 0.113, 1.039, 0.262, 0)
    anchor.position.applyQuaternion(deck.quaternion).add(deck.position)
    anchor.quaternion.premultiply(deck.quaternion)
    skin.pieces.body.rotation.set(0.084 + 0.129 * rig.power, -0.14, rig.bank * 0.144)
    skin.pieces.head.rotation.y = ctx.menu ? -0.16 : -0.74 - rig.bank * 0.11
  }
  return rig
}
