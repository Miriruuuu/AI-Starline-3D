import * as T from 'three'
import { Rig } from './rig'
import { joint, lit, metal, TAU, type Hull, type V } from './workshop'
import { seat, grip } from './fitting'
import type { CraftSpec } from './poses'

export const LONG_SPEC: CraftSpec = {
  id: 'jade-long',
  code: 'LONG',
  name: '东方游龙',
  category: '仙侠',
  tagline: '游龙摆尾 · 金鳞逐节点亮',
  pose: 'saddle',
  uprightRace: true,
  previewYaw: -0.96,
  previewPitch: 0.16,
}
const jade = 0x128578,
  ink = 0x123846,
  sea = 0x43d9af,
  gold = metal(0xffb639, 0.6),
  sun = lit(0xffdf78),
  ivory = 0xffedbe
function face(h: Hull) {
  h.bulb([ink, jade, jade, sea], [0, 0, 0], [0.403, 0.325, 0.435], 12)
  h.box(jade, [0, -0.035, 0.327], [0.524, 0.238, 0.448])
  h.box(0x601831, [0, -0.161, 0.385], [0.515, 0.091, 0.466])
  h.box(ivory, [0, -0.226, 0.355], [0.491, 0.085, 0.475])
  h.bulb([jade, sea], [0, 0.009, 0.534], [0.304, 0.134, 0.174])
  h.gem(gold, [0, 0.265, 0.224], [0.144, 0.131, 0.154])
  h.gem(lit(0x6cffff), [0, 0.302, 0.308], [0.064, 0.087, 0.09])
  for (const s of [-1, 1]) {
    h.box(ink, [s * 0.136, 0.066, 0.665], [0.082, 0.059, 0.046], [0, s * 0.27, s * 0.34])
    h.tube(ivory, [s * 0.216, -0.097, 0.544], [s * 0.209, -0.254, 0.594], 0.049, 0, 6)
    h.bulb(ink, [s * 0.284, 0.091, 0.266], [0.121, 0.126, 0.162], 8, 4)
    h.bulb(sun, [s * 0.306, 0.09, 0.287], [0.107, 0.093, 0.151], 8, 4)
    h.box(ink, [s * 0.385, 0.086, 0.333], [0.048, 0.126, 0.053], [0, s * 0.55, 0])
    h.box(ivory, [s * 0.399, 0.132, 0.35], [0.04, 0.034, 0.026])
    h.box(gold, [s * 0.29, 0.185, 0.288], [0.331, 0.064, 0.197], [0.11, s * 0.42, s * 0.44])
    const horn: V[] = [
      [s * 0.216, 0.205, -0.054],
      [s * 0.319, 0.444, -0.176],
      [s * 0.303, 0.486, -0.432],
      [s * 0.423, 0.714, -0.61],
    ]
    for (let i = 0; i < 3; i++)
      h.tube(gold, horn[i], horn[i + 1], 0.096 - 0.022 * i, i === 2 ? 0.006 : 0.074 - 0.022 * i, 7)
    h.tube(ivory, horn[1], [s * 0.421, 0.661, -0.172], 0.047, 0, 6)
    for (let j = 0; j < 4; j++) {
      const p: V = [s * 0.294, 0.196 - j * 0.121, 0.045]
      h.tube(
        j % 2 ? gold : 0xf6802a,
        p,
        [s * (0.455 + 0.069 * Math.sin(j)), p[1] + 0.243 - j * 0.115, -0.519 + 0.046 * j],
        0.136,
        0.004,
        5,
      )
    }
    h.tube(gold, [s * 0.078, -0.24, 0.451], [s * 0.092, -0.495, 0.244], 0.076, 0, 6)
  }
}
function claw(h: Hull, s: number) {
  const a: V = [0.14 * s, 0, 0.039],
    b: V = [0.341 * s, -0.167, -0.122],
    c: V = [0.43 * s, -0.312, 0.096]
  h.tube(jade, a, b, 0.096, 0.086, 7)
  h.tube(gold, b, c, 0.083, 0.059, 7)
  h.gem(sea, c, [0.102, 0.067, 0.117])
  for (let k = -1; k <= 1; k++)
    h.tube(ivory, [c[0] + k * 0.058, -0.325, 0.121], [c[0] + k * 0.093, -0.415, 0.218], 0.038, 0.003, 5)
}
export function createLongCraft(accent: number) {
  const rig = new Rig(LONG_SPEC, accent),
    root = joint(rig.group, 0, 0.57, 0)
  const h = rig.part()
  face(h)
  const head = h.mount(root, 0, 0.15, 1.04)
  const reins = rig.part()
  reins.bulb([ink, 0xa92b28, 0xe65332], [0, 0.238, 0], [0.314, 0.081, 0.283])
  reins.tube(gold, [-0.345, 0.556, 0.283], [0.345, 0.556, 0.283], 0.038)
  for (const s of [-1, 1]) {
    reins.tube(ink, [s * 0.179, 0.222, 0.226], [s * 0.242, 0.556, 0.283], 0.033)
    reins.gem(sun, [s * 0.35, 0.556, 0.283], [0.056, 0.061, 0.061])
  }
  reins.mount(root)
  const whiskers = [-1, 1].map((s) => {
    const w = rig.part()
    w.wire(
      gold,
      [
        [0, 0, 0],
        [s * 0.216, -0.028, 0.066],
        [s * 0.365, -0.169, -0.198],
        [s * 0.488, -0.12, -0.623],
        [s * 0.473, 0.041, -0.872],
      ],
      0.016,
      5,
    )
    w.gem(sun, [s * 0.473, 0.041, -0.872], [0.038, 0.063, 0.042])
    const mesh = w.mount(head, s * 0.231, -0.028, 0.503)
    rig.shine(rig.mark(mesh, [s * 0.473, 0.041, -0.872]), 0xffce52, 0.153, 0.37)
    return mesh
  })
  // Vertebrae follow the preceding tangent. Their spacing stays fixed even in a hard bank.
  const spine = Array.from({ length: 16 }, (_, i) => {
    const b = rig.part(),
      r = 0.265 - 0.143 * Math.pow(i / 15, 2)
    b.tube(ink, [0, 0, 0.158], [0, 0, -0.155], r * 0.91, r * 0.84, 10)
    b.tube(jade, [0, 0, 0.116], [0, 0, -0.064], r * 0.88, r, 10)
    b.tube(gold, [0, 0, -0.065], [0, 0, -0.093], r, r * 0.96, 10)
    for (let k = 0; k < 10; k++) {
      const a = (TAU * k) / 10,
        x = Math.sin(a),
        y = Math.cos(a)
      b.gem(
        y < -0.4 ? ivory : k % 2 ? sea : jade,
        [x * r * 0.91, y * r * 0.91, -0.008],
        [r * 0.29, r * 0.26, 0.145],
      )
    }
    if (i < 3 || i > 6) {
      b.plate(
        i % 2 ? gold : 0xff8432,
        [
          [0.082, r * 0.87],
          [-0.084, r + 0.141],
          [-0.16, r + 0.163],
          [-0.132, r * 0.77],
        ],
        0,
        0.046,
        'zy',
      )
    }
    if (i === 2 || i === 9) for (const s of [-1, 1]) claw(b, s)
    if (i === 15)
      for (let k = -2; k <= 2; k++)
        b.tube(
          k % 2 ? gold : sea,
          [0, 0, 0],
          [k * 0.127, 0.137 - 0.05 * Math.abs(k), -0.568 + 0.079 * Math.abs(k)],
          0.103,
          0,
          5,
        )
    const mesh = b.mount(root, 0, 0, 0.825 - 0.19 * i)
    const lamp = rig.shine(rig.mark(mesh, [0, r, -0.053]), 0xffbf4a, 0.33, 0.12, 1)
    return { mesh, lamp, bend: 0, lift: 0 }
  })
  const end = spine[15].mesh
  const tip = rig.mark(end, [0, 0.124, -0.486])
  const trail = rig.ribbon(tip, 'silk', 0xffad2c, 0.112, 5, 0.72)
  const embers = rig.dust(tip, 'ember', 0xffc14d, 12, 0.083, 0.69, 1.24, 0.17, 0.82)
  const orb = rig.part()
  orb.gem(lit(accent), [0, 0, 0], [0.099, 0.099, 0.099])
  orb.ring(sun, [0, 0, 0], 0.127, 0.013)
  const pearl = orb.mount(head, 0, -0.331, 0.643)
  rig.shine(pearl, 0x50fff3, 0.431, 0.54, 1)
  rig.spill(root, [0, 0.45, 0.63], 0x64ffde, 1.21, 0.94)
  rig.spill(root, [0, 0.27, -0.55], 0xff9539, 1.18, 0.94)
  const direction = new T.Vector3(),
    forward = new T.Vector3(0, 0, 1)
  rig.animate = ({ time, dt, menu }) => {
    const { phase, bank, power, climb, fold, flow, gate } = rig
    root.position.y = 0.57 + 0.043 * Math.sin(phase)
    head.rotation.set(
      0.111 * Math.sin(phase + 0.52) - 0.086 * power,
      0.193 * Math.sin(phase) - 0.26 * bank,
      0.06 * Math.sin(phase),
    )
    pearl.position.y = -0.347 + 0.052 * Math.sin(phase * 1.42)
    whiskers.forEach((w, i) => {
      w.rotation.x = 0.16 * Math.sin(phase * 1.61 + i)
      w.rotation.z = bank * 0.33
    })
    const steps = rig.discontinuity ? 1 : Math.max(1, Math.min(24, Math.ceil(dt * 180)))
    const ease = rig.discontinuity ? 1 : 1 - Math.exp((-dt * (34 + flow * 27)) / steps)
    for (let j = 0; j < steps; j++)
      for (let i = spine.length - 1; i >= 0; i--) {
        const v = spine[i],
          prev = spine[i - 1]
        v.bend += ((rig.discontinuity || !prev ? bank : prev.bend) - v.bend) * ease
        v.lift += ((rig.discontinuity || !prev ? climb : prev.lift) - v.lift) * ease
      }
    const wave = (1 - 0.79 * power) * (1 - 0.53 * fold)
    spine.forEach(({ mesh, bend, lift, lamp }, i) => {
      const t = i / 15,
        k = Math.max(0, (i - 5) / 10)
      if (i < 6)
        mesh.position.set(0.046 * Math.sin(phase) * (1 - i / 5), 0.154 * (1 - i / 5) ** 2, 0.825 - 0.19 * i)
      else {
        // +X on the upright vehicle is opposite the track's right vector.
        direction
          .set(
            (0.76 * Math.sin(phase - i * 0.58) * wave - 0.64 * bend) * Math.sqrt(k),
            (0.34 * Math.cos(phase * 0.86 - i * 0.54) * wave + 0.53 * lift) * k - 0.049,
            1,
          )
          .normalize()
        mesh.position.copy(spine[i - 1].mesh.position).addScaledVector(direction, -0.19)
        mesh.quaternion.setFromUnitVectors(forward, direction)
      }
      lamp.alpha = (0.21 + 0.46 * power + 0.26 * gate) * Math.max(0, Math.cos(time * 6.9 - t * 6.28)) ** 6
    })
    trail.width = 0.068 + 0.165 * Math.abs(bank) + 0.075 * power
    trail.alpha = 0.47 + 0.32 * power
    embers.rate = menu ? 2 : 9 + 21 * power + 14 * Math.abs(bank)
    if (rig.passed) embers.burst = 16
  }
  rig.applyPilotTransform = (anchor, ctx, skin) => {
    const y = root.position.y
    seat(anchor, skin, [0, y + 0.442, 0], 0, 0.08 + 0.175 * rig.power)
    skin.pieces.head.rotation.y = ctx.menu ? 0.32 : -rig.bank * 0.18
    for (const s of [-1, 1] as const) grip(anchor, skin, s, [s * 0.242, y + 0.556, 0.283])
  }
  return rig
}
