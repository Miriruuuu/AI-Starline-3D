import { Rig } from './rig'
import { joint, mirror, metal, lit, TAU, type V, type Hull } from './workshop'
import { grip, seat } from './fitting'
import { exhaust } from './plume'
import type { CraftSpec } from './poses'

export const FISH_SPEC: CraftSpec = {
  id: 'turbo-fish',
  code: 'FISH',
  name: '涡轮咸鱼',
  category: '整活',
  pose: 'broom_sit',
  tagline: '咸鱼摆尾 · 工业级涡轮增压',
  uprightRace: true,
  previewYaw: -1.15,
  previewPitch: 0.13,
}
const belly = 0xfff1cb,
  teal = 0x286889,
  blue = 0x183c60,
  silver = 0xa9e1df
const shadow = 0x11243e,
  steel = metal(0x647894),
  copper = metal(0xe78d32),
  leather = 0x623830
const finEdge = 0xffb34b,
  finShade = 0xd7512d,
  fin = 0xf67b38

// Cross sections follow a squared-off mackerel profile, with a light ventral stripe.
function scales(h: Hull) {
  const stations = [
    [1.394, 0.169, 0.18, -0.006],
    [1.25, 0.277, 0.288, 0.021],
    [1.082, 0.326, 0.347, 0.012],
    [0.78, 0.344, 0.39, 0],
    [0.4, 0.346, 0.388, 0],
    [-0.32, 0.337, 0.355, 0],
    [-0.68, 0.263, 0.284, 0],
    [-0.95, 0.19, 0.179, 0],
  ]
  const colors = [blue, teal, 0x3a94ad, 0x7bcad6, silver, belly, 0xe4d1ac]
  for (const side of [-1, 1]) {
    const slices = stations.map(
      ([z, w, h, y]) =>
        [
          [0, y + h, z],
          [side * w * 0.64, y + h, z],
          [side * w * 0.94, y + h * 0.68, z],
          [side * w, y + h * 0.31, z],
          [side * w, y - h * 0.15, z],
          [side * w * 0.94, y - h * 0.59, z],
          [side * w * 0.6, y - h * 0.95, z],
          [0, y - h, z],
        ] as V[],
    )
    for (let i = 0; i < slices.length - 1; i++)
      for (let j = 0; j < 7; j++) {
        const a = slices[i],
          b = slices[i + 1]
        h.quad(colors[j], a[j], a[j + 1], b[j + 1], b[j])
        if (i === 0 || i === slices.length - 2) {
          const end = i === 0 ? a : b
          h.tri(colors[j], [0, 0, end[j][2]], end[j], end[j + 1])
        }
      }
    // Broken rows of pixel scales and the crescent gill plate.
    for (let r = 0; r < 3; r++)
      for (let j = 0; j < 8; j++) {
        const z = 0.53 - j * 0.139 + (r % 2) * 0.062,
          x = side * (0.355 - Math.max(0, -z - 0.22) * 0.17)
        h.box((j + r) % 3 === 0 ? 0xe0f7eb : 0x6eb3c8, [x, 0.122 - r * 0.102, z], [0.023, 0.037, 0.075])
        if ((j + r) % 2 === 0) h.box(0x3a86a3, [x, 0.085 - r * 0.102, z - 0.033], [0.022, 0.027, 0.042])
      }
    h.plate(
      0x245378,
      [
        [0.803, 0.22],
        [0.744, 0.084],
        [0.781, -0.098],
        [0.92, -0.191],
        [0.806, -0.164],
        [0.686, -0.044],
        [0.688, 0.118],
      ],
      side * 0.349,
      0.02,
      'zy',
    )
    h.plate(
      0xd6f2df,
      [
        [0.797, 0.158],
        [0.785, 0.023],
        [0.866, -0.102],
        [0.933, -0.146],
        [0.834, -0.126],
        [0.753, -0.02],
      ],
      side * 0.364,
      0.012,
      'zy',
    )
    // A very serious expression. Small square pupil, flat lid, tiny catchlight.
    h.box(shadow, [side * 0.33, 0.081, 1.062], [0.088, 0.284, 0.281])
    h.box(0xfffffb, [side * 0.378, 0.076, 1.062], [0.018, 0.223, 0.231])
    h.box(0x14243a, [side * 0.394, 0.07, 1.09], [0.018, 0.112, 0.108])
    h.box(0xffffff, [side * 0.408, 0.096, 1.11], [0.012, 0.027, 0.027])
    h.box(blue, [side * 0.379, 0.208, 1.068], [0.044, 0.041, 0.315])
    h.box(0xf48b76, [side * 0.334, -0.113, 1.167], [0.027, 0.044, 0.131])
    h.box(0x23455c, [side * 0.134, 0.083, 1.39], [0.04, 0.03, 0.026])
  }
  for (let i = 0; i < 5; i++) h.box(0x37647c, [0, 0.383, 0.39 - i * 0.183], [0.308, 0.025, 0.057], [0, 0.18, 0])
  h.box(0x592332, [0, -0.063, 1.412], [0.273, 0.118, 0.057])
  h.box(0xff998d, [0, -0.006, 1.457], [0.342, 0.084, 0.092])
  h.box(0xffc5a1, [0, 0.029, 1.468], [0.296, 0.022, 0.071])
}

export function createFishCraft(accent: number) {
  const rig = new Rig(FISH_SPEC, accent),
    body = joint(rig.group, 0, 0.537, 0)
  const h = rig.part()
  scales(h)
  // Thick, over-tight straps, side buckles, saddle and a brass grab rail.
  for (const z of [-0.385, 0.434]) {
    const r = z < 0 ? 0.34 : 0.36
    for (const s of [-1, 1]) {
      h.box(0x362438, [s * r, 0.028, z], [0.041, 0.6, 0.124])
      h.box(leather, [s * (r + 0.014), 0.035, z], [0.031, 0.593, 0.078])
      for (const y of [-0.265, 0.299])
        h.box(0x3f2834, [s * r * 0.82, y, z], [0.075, 0.222, 0.124], [0, 0, s * (y < 0 ? -0.71 : 0.71)])
      h.box(copper, [s * (r + 0.038), -0.006, z], [0.039, 0.152, 0.159])
      h.box(shadow, [s * (r + 0.062), -0.006, z], [0.013, 0.091, 0.102])
      h.box(lit(accent), [s * (r + 0.073), 0.004, z], [0.016, 0.023, 0.078])
    }
    h.box(leather, [0, -r - 0.027, z], [0.451, 0.054, 0.124])
  }
  h.box(0x362334, [0, 0.375, -0.02], [0.533, 0.108, 0.697])
  h.box(0xa45437, [0, 0.423, -0.02], [0.481, 0.071, 0.64])
  h.box(leather, [0, 0.491, -0.329], [0.526, 0.161, 0.104], [0.22, 0, 0])
  for (const s of [-1, 1]) h.tube(copper, [s * 0.166, 0.341, 0.479], [s * 0.166, 0.632, 0.41], 0.028)
  h.tube(leather, [-0.279, 0.627, 0.41], [0.279, 0.627, 0.41], 0.044)
  for (const s of [-1, 1]) h.tube(copper, [s * 0.26, 0.627, 0.41], [s * 0.291, 0.627, 0.41], 0.052)
  h.plate(
    finShade,
    [
      [-0.38, 0.31],
      [-0.58, 0.563],
      [-0.66, 0.43],
      [-0.78, 0.478],
      [-0.829, 0.185],
    ],
    0,
    0.084,
    'zy',
  )
  h.plate(
    finEdge,
    [
      [-0.45, 0.34],
      [-0.58, 0.563],
      [-0.63, 0.408],
      [-0.76, 0.467],
      [-0.71, 0.32],
    ],
    0,
    0.091,
    'zy',
  )
  h.mount(body)
  const mouth = rig.part()
  mouth.box(0xe9606a, [0, 0, 0], [0.321, 0.076, 0.102])
  mouth.box(0xff9781, [0, 0.015, 0.042], [0.262, 0.031, 0.042])
  const jaw = mouth.mount(body, 0, -0.097, 1.45)
  const bubbles = rig.dust(rig.mark(jaw, [0, 0, 0.062]), 'bubble', 0x54cfff, 3, 0.103, 1.14, 0.14, 0.23, 0.62)
  const big = rig.dust(rig.mark(jaw, [0, 0, 0.082]), 'bubble', 0x73e7ff, 0, 0.222, 1.32, 0.19, 0.29, 0.76)
  const tail = joint(body, 0, 0.004, -0.77)
  const fins = [-1, 1].map((side) => {
    const flipper = rig.part()
    flipper.plate(
      finShade,
      [
        [0, 0.02],
        [-0.48, -0.097],
        [-0.377, -0.203],
        [-0.381, -0.276],
        [-0.18, -0.235],
        [0.034, -0.091],
      ],
      0,
      0.068,
      'zy',
    )
    flipper.plate(
      fin,
      [
        [-0.04, 0.026],
        [-0.46, -0.097],
        [-0.27, -0.118],
        [-0.373, -0.22],
        [-0.143, -0.162],
      ],
      0,
      0.078,
      'zy',
    )
    flipper.plate(
      finEdge,
      [
        [0, 0],
        [-0.451, -0.088],
        [-0.217, -0.097],
      ],
      0,
      0.084,
      'zy',
    )
    // Local -Z points towards the tail. Keep the hinge clear of the raised scales.
    flipper.gem(finEdge, [0, -0.038, 0], [0.074, 0.061, 0.055])
    const arm = flipper.mount(mirror(body, side, 0.383, -0.117, 0.263))
    // Forked fins flare outside the turbine so the joke survives the chase camera.
    const blade = rig.part()
    const contour: [number, number][] = [
      [0, 0.062],
      [0.25, 0.31],
      [0.574, 0.532],
      [0.507, 0.279],
      [0.54, 0.146],
      [0.41, 0.01],
      [0.489, -0.116],
      [0.552, -0.427],
      [0.26, -0.292],
      [0, -0.117],
    ]
    blade.plate(finShade, contour, 0, 0.081)
    for (const s of [-1, 1]) {
      blade.plate(
        fin,
        [
          [0.083, 0.05 * s],
          [0.562, 0.51 * s],
          [0.442, 0.192 * s],
          [0.465, 0.067 * s],
          [0.299, 0.047 * s],
        ],
        0,
        0.089,
      )
      blade.plate(
        finEdge,
        [
          [0.066, 0.068 * s],
          [0.554, 0.49 * s],
          [0.374, 0.264 * s],
        ],
        0,
        0.096,
      )
      blade.plate(
        0xffd57d,
        [
          [0.081, 0.037 * s],
          [0.421, 0.2 * s],
          [0.271, 0.112 * s],
        ],
        0,
        0.098,
      )
    }
    return { side, arm, blade: blade.mount(mirror(tail, side, 0.131, 0, -0.477)) }
  })
  const engine = rig.part()
  engine.tube(steel, [0, 0, 0.018], [0, 0, -0.431], 0.198, 0.304, 12)
  engine.tube(copper, [0, 0, -0.179], [0, 0, -0.25], 0.274, 0.282, 12)
  engine.tube(shadow, [0, 0, -0.401], [0, 0, -0.75], 0.308, 0.24, 12)
  engine.tube(copper, [0, 0, -0.552], [0, 0, -0.593], 0.321, 0.319, 12)
  engine.tube(steel, [0, 0, -0.701], [0, 0, -0.776], 0.259, 0.263, 12)
  engine.tube(shadow, [0, 0, -0.777], [0, 0, -0.787], 0.218, 0.207, 12)
  engine.ring(lit(0x55eaff), [0, 0, -0.794], 0.17, 0.037, 'xy', 16)
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12,
      x = Math.cos(a),
      y = Math.sin(a)
    engine.box(i % 2 ? steel : metal(0x334160), [x * 0.286, y * 0.286, -0.625], [0.063, 0.093, 0.14], [0, 0, a])
    engine.box(i % 2 ? 0xffad2f : shadow, [x * 0.246, y * 0.246, -0.793], [0.032, 0.081, 0.019], [0, 0, a])
  }
  engine.mount(tail)
  const turbine = rig.part()
  for (let i = 0; i < 7; i++) {
    const a = (TAU * i) / 7
    turbine.box(steel, [0.091 * Math.cos(a), 0.091 * Math.sin(a), 0], [0.122, 0.045, 0.022], [0, 0, a + 0.36])
  }
  turbine.gem(lit(accent), [0, 0, 0], [0.071, 0.071, 0.055])
  const rotor = turbine.mount(tail, 0, 0, -0.803)
  const flame = exhaust(rig, tail, [0, 0, -0.819], 0.172, 0xff792c, 0x188dff)
  rig.spill(tail, [0, 0.25, -0.49], 0x46ceff, 1.69, 1.62)
  rig.spill(body, [0.387, 0.128, 0.064], 0x4ddafa, 0.74, 0.59)
  const socket = rig.mark(tail, [0, 0, -0.923])
  const wake = rig.ribbon(socket, 'jet', 0x45bbff, 0.147, 6, 0.7)
  const spray = rig.dust(socket, 'bubble', 0x4eccff, 15, 0.078, 0.55, 1.35, 0.45, 0.84)
  const sparks = rig.dust(socket, 'ember', 0xffdf76, 3, 0.067, 0.33, 1.61, 0.2, 0.74)
  const bob = (t: number) => Math.sin(t * 2.07) * 0.037
  rig.animate = ({ time, menu }) => {
    const { phase, power, bank, recoil, gate } = rig
    body.position.y = 0.537 + (menu ? bob(time) : 0)
    jaw.position.y = -0.097 - 0.028 * (1 + Math.sin(phase * 1.6)) - 0.042 * power - 0.039 * recoil
    tail.rotation.y =
      (0.31 * Math.sin(phase * 2.4) + 0.21 * bank) * (1 - 0.95 * power) + 0.16 * recoil * Math.sin(phase * 5)
    tail.rotation.x = 0.047 * Math.sin(phase * 2.1) * (1 - power)
    rotor.rotation.z = phase * 6
    for (const { blade } of fins) blade.rotation.y = 0.23 + 0.81 * power + 0.075 * Math.sin(phase * 2)
    for (const { arm, side } of fins) {
      const paddle = Math.sin(phase * 2.4)
      // Leave clearance for the side-saddle rider's boots on the +X flank.
      arm.rotation.y = -(0.5 + 0.24 * paddle) * (1 - 0.74 * power) * (side > 0 ? 0.52 : 1)
      arm.rotation.x = 0.09 * Math.cos(phase * 2.4) + 0.09 * power
    }
    flame.update(time, power, menu ? 0.38 : 0.51 + 1.3 * power + 0.44 * gate, 1 + 0.23 * power)
    wake.width = 0.11 + 0.124 * power
    wake.alpha = 0.31 + 0.58 * power
    bubbles.rate = menu ? 1.7 : 6 * (1 - power)
    spray.rate = menu ? 1.2 : 16 + 24 * power
    sparks.rate = menu ? 0.5 : 6 + 23 * power
    if (rig.release) {
      big.burst = 1
      spray.burst = 8
    }
    if (rig.ignite || rig.passed) sparks.burst = 12
  }
  rig.applyPilotTransform = (anchor, ctx, skin) => {
    if (!skin) return
    seat(anchor, skin, [0.091, 1.083 + (ctx.menu ? bob(ctx.time) : 0), -0.052], 1.22, 0.07 + rig.power * 0.13)
    const p = skin.pieces
    p.head.rotation.y = ctx.menu ? -0.073 : -0.91 - rig.bank * 0.18
    grip(anchor, skin, -1, [0.12, body.position.y + 0.627, 0.41])
  }
  return rig
}
