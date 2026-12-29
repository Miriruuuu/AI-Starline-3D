import { Rig } from './rig'
import { joint, metal, lit, TAU, type V } from './workshop'
import { seat, grip } from './fitting'
import { exhaust } from './plume'
import type { CraftSpec } from './poses'
export const ZERO_SPEC: CraftSpec = {
  id: 'zero',
  code: 'ZERO',
  name: '零式光轮',
  category: '机车',
  tagline: '无轴双轮 · 超频磁轨展开',
  pose: 'saddle',
  uprightRace: true,
  previewYaw: -1.02,
  previewPitch: 0.18,
}
const tire = 0x101628,
  carbon = metal(0x28364b, 0.71),
  alloy = metal(0x7086a9),
  ceramic = 0xe0edff,
  orange = 0xff531b,
  beam = lit(0x3af3ff),
  amber = lit(0xff8724)
export function createZeroCraft(accent: number) {
  const rig = new Rig(ZERO_SPEC, accent),
    body = joint(rig.group)
  const h = rig.part()
  h.plate(
    carbon,
    [
      [-0.977, 0.714],
      [-0.578, 0.778],
      [0.056, 0.606],
      [0.456, 0.982],
      [0.893, 0.884],
      [0.476, 0.196],
      [-0.455, 0.201],
    ],
    0,
    0.381,
    'zy',
    tire,
  )
  h.plate(
    tire,
    [
      [-0.639, 0.794],
      [-0.49, 0.789],
      [-0.287, 0.684],
      [0.098, 0.672],
      [0.151, 0.72],
      [0.062, 0.583],
      [-0.617, 0.652],
    ],
    0,
    0.41,
    'zy',
  )
  h.plate(
    orange,
    [
      [0.035, 0.693],
      [0.299, 0.953],
      [0.73, 1.021],
      [0.589, 0.628],
      [0.31, 0.492],
    ],
    0,
    0.437,
    'zy',
    0xcc300e,
  )
  h.plate(
    carbon,
    [
      [0.56, 0.951],
      [0.738, 1.236],
      [0.963, 1.079],
      [1.266, 0.948],
      [0.961, 0.866],
    ],
    0,
    0.359,
    'zy',
  )
  h.box(beam, [0, 0.982, 1.165], [0.3, 0.045, 0.056], [0.33, 0, 0])
  h.box(amber, [0, 0.721, -0.933], [0.41, 0.067, 0.078])
  h.tube(alloy, [-0.398, 0.979, 0.354], [0.398, 0.979, 0.354], 0.024)
  for (const s of [-1, 1]) {
    h.tube(tire, [s * 0.215, 0.979, 0.354], [s * 0.403, 0.979, 0.354], 0.039)
    h.tube(beam, [s * 0.405, 0.979, 0.354], [s * 0.425, 0.979, 0.354], 0.044)
    h.tube(alloy, [s * 0.149, 0.784, 0.51], [s * 0.174, 0.979, 0.354], 0.036)
    h.plate(
      ceramic,
      [
        [0.133, 0.702],
        [0.494, 0.913],
        [0.832, 0.956],
        [0.511, 0.533],
        [0.174, 0.411],
        [0.293, 0.619],
      ],
      s * 0.23,
      0.047,
      'zy',
      alloy,
    )
    h.plate(
      orange,
      [
        [0.209, 0.703],
        [0.622, 0.846],
        [0.496, 0.727],
      ],
      s * 0.258,
      0.014,
      'zy',
    )
    h.plate(
      orange,
      [
        [-1.222, 0.929],
        [-0.69, 0.891],
        [-0.306, 0.629],
        [-0.709, 0.636],
        [-0.85, 0.821],
      ],
      s * 0.186,
      0.119,
      'zy',
      carbon,
    )
    h.plate(
      ceramic,
      [
        [-1.215, 0.938],
        [-0.744, 0.909],
        [-0.48, 0.791],
        [-0.968, 0.856],
      ],
      s * 0.254,
      0.016,
      'zy',
    )
    h.plate(
      beam,
      [
        [-1.208, 0.89],
        [-0.769, 0.822],
        [-1.009, 0.821],
      ],
      s * 0.251,
      0.014,
      'zy',
    )
    for (let k = 0; k < 4; k++)
      h.box(carbon, [s * 0.258, 0.57 + k * 0.049, 0.462 + k * 0.063], [0.028, 0.096, 0.035], [0.487, 0, 0])
    for (const z of [-1, 1]) {
      h.wire(
        alloy,
        [
          [s * 0.178, 0.39, z * 0.221],
          [s * 0.249, 0.273, z * 0.553],
          [s * 0.232, 0.339, z * 0.781],
        ],
        0.049,
      )
      h.tube(amber, [s * 0.268, 0.283, z * 0.526], [s * 0.264, 0.367, z * 0.762], 0.016)
    }
    h.tube(tire, [s * 0.168, 0.386, 0], [s * 0.263, 0.386, 0], 0.181, 0.179, 12)
    h.ring(beam, [s * 0.268, 0.386, 0], 0.131, 0.018, 'zy')
    h.gem(lit(accent), [s * 0.275, 0.386, 0], [0.024, 0.084, 0.084])
    h.tube(alloy, [s * 0.12, 0.241, 0.055], [s * 0.404, 0.241, 0.055], 0.038)
    h.tube(carbon, [s * 0.18, 0.513, -0.355], [s * 0.301, 0.584, -0.789], 0.079, 0.108)
    h.tube(tire, [s * 0.301, 0.584, -0.789], [s * 0.301, 0.584, -0.916], 0.108)
    h.ring(amber, [s * 0.301, 0.584, -0.923], 0.083, 0.024)
  }
  h.mount(body)
  const wheels = [-1, 1].map((s) => {
    const hub = joint(body, 0, 0.426, s * 1.063)
    const rim = rig.part()
    const edge = (a: number, r: number, x: number): V => [x, Math.cos(a) * r, Math.sin(a) * r]
    for (let j = 0; j < 32; j++) {
      const a = (TAU * j) / 32,
        b = (TAU * (j + 1)) / 32
      if (j % 4 === 0) {
        for (const f of [-1, 1])
          rim.quad(
            j % 8 ? beam : amber,
            edge(a, 0.436, 0),
            edge(a + 0.062, 0.436, 0),
            edge(b, 0.421, 0.106 * f),
            edge(b - 0.062, 0.421, 0.106 * f),
          )
      }
      for (const f of [-1, 1]) {
        const steps = [
          [0.433, 0],
          [0.414, 0.111],
          [0.384, 0.157],
          [0.328, 0.157],
          [0.295, 0.135],
          [0.277, 0.103],
          [0.277, 0],
        ]
        const colors = [j % 2 ? tire : 0x192137, carbon, tire, j % 4 ? beam : ceramic, alloy, 0x13628c]
        for (let k = 0; k < 6; k++) {
          const [r, x] = steps[k],
            [p, y] = steps[k + 1]
          rim.quad(colors[k], edge(a, r, f * x), edge(b, r, f * x), edge(b, p, f * y), edge(a, p, f * y))
        }
        if (!(j % 4))
          rim.quad(
            orange,
            edge(a, 0.331, 0.16 * f),
            edge(a, 0.389, 0.16 * f),
            edge(b, 0.389, 0.16 * f),
            edge(b - 0.064, 0.331, 0.16 * f),
          )
      }
    }
    const wheel = rim.mount(hub)
    const bolts = rig.part()
    for (const f of [-1, 1])
      for (let n = 0; n < 3; n++) {
        const a = (TAU * n) / 3 + f * 0.48
        bolts.wire(
          lit(0x92faff),
          [
            edge(a, 0.315, 0.155 * f),
            edge(a + 0.17, 0.352, 0.216 * f),
            edge(a + 0.045, 0.344, 0.252 * f),
            edge(a + 0.21, 0.322, 0.324 * f),
          ],
          0.011,
          4,
        )
      }
    const field = bolts.mount(hub)
    const rings = [-1, 1].map((f) => {
      const m = rig.part()
      m.ring(beam, [0, 0, 0], 0.274, 0.019, 'zy', 40)
      for (let k = 0; k < 6; k++) {
        m.ring(k % 2 ? amber : beam, [0, 0, 0], 0.361, 0.024, 'zy', 6, (k * TAU) / 6, 0.72)
        m.ring(ceramic, [0, 0, 0], 0.398, 0.009, 'zy', 5, (k * TAU) / 6, 0.38)
      }
      return { f, mesh: m.mount(hub) }
    })
    return { hub, wheel, rings, s, field }
  })
  const jets = [-1, 1].map((s) => {
    const socket = rig.mark(body, [s * 0.302, 0.584, -0.954])
    rig.spill(body, [s * 0.31, 0.55, 0.224], 0x37eaff, 1.24, 1.1)
    return {
      jet: exhaust(rig, socket, [0, 0, 0], 0.084, 0xff6822, 0x00deff),
      tail: rig.ribbon(socket, 'rail', 0x22dfff, 0.096, 6, 0.64),
      sparks: rig.dust(socket, 'spark', 0x88ffff, 9, 0.061, 0.39, 0.86, 0.13, 0.87),
    }
  })
  const arc = rig.dust(rig.mark(body, [0, 0.072, -1.181]), 'spark', 0xff792b, 11, 0.08, 0.47, 1.05, 0.35, 0.81)
  rig.animate = ({ time, menu }) => {
    const { power, phase, bank, flow, gate } = rig
    body.position.y = 0.034 * Math.sin(phase)
    body.rotation.z = bank * 0.21
    wheels.forEach(({ hub, wheel, rings, s, field }) => {
      field.visible = power > 0.52
      field.rotation.x = phase * 2.1 + 0.31 * Math.floor(time * 18)
      field.scale.x = (0.166 + 0.154 * power + 0.041 * gate) / 0.324
      hub.rotation.y = s > 0 ? -0.18 * bank : 0
      wheel.rotation.x = phase * 3
      rings.forEach(({ f, mesh }) => {
        mesh.position.x = f * (0.166 + 0.154 * power + 0.041 * gate)
        mesh.rotation.x = -phase * 1.76 + f * 0.33
        mesh.scale.setScalar(0.92 + 0.27 * power)
      })
    })
    for (const { jet, tail, sparks } of jets) {
      jet.update(time, power, 0.265 + 1.27 * power + 0.35 * flow)
      tail.width = 0.061 + 0.104 * power
      sparks.rate = menu ? 0.61 : 6 + 24 * power
      if (rig.ignite) sparks.burst = 10
    }
    arc.rate = menu ? 0 : 5 + 34 * Math.abs(bank)
    if (rig.passed) arc.burst = 18
  }
  rig.applyPilotTransform = (anchor, ctx, skin) => {
    const roll = body.rotation.z,
      hip = 0.815
    seat(
      anchor,
      skin,
      [-hip * Math.sin(roll), body.position.y + hip * Math.cos(roll), -0.119],
      0,
      0.34 + 0.26 * rig.power,
      roll,
    )
    skin.pieces.head.rotation.x = -0.252 - 0.19 * rig.power
    skin.pieces.head.rotation.y = ctx.menu ? 0.34 : -0.18 * rig.bank
    for (const s of [-1, 1] as const)
      grip(anchor, skin, s, [
        s * 0.304 * Math.cos(roll) - 0.979 * Math.sin(roll),
        body.position.y + 0.979 * Math.cos(roll) + s * 0.304 * Math.sin(roll),
        0.354,
      ])
  }
  return rig
}
