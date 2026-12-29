import type { CraftSpec } from './poses'
import { Rig } from './rig'
import { mirror, metal, lit, TAU, type V } from './workshop'
import { exhaust } from './plume'

export const JETPACK_SPEC: CraftSpec = {
  id: 'turbo-jetpack',
  code: 'JETPACK',
  name: '双联喷气背包',
  category: '机能',
  tagline: '可变喷瓣 · 冷热双态冲压焰',
  pose: 'prone_fly',
  previewYaw: -0.76,
  divePitch: 0.84,
}
const black = 0x10182b,
  iron = metal(0x465168),
  silver = metal(0xa2b1bc),
  brass = metal(0xf4ab4f, 0.81)
const orange = metal(0xf96524, 0.47),
  enamel = metal(0xffe8c9, 0.31),
  oil = metal(0x293042, 0.78)

export function createJetpackCraft(accent: number) {
  const rig = new Rig(JETPACK_SPEC, accent)
  const rack = rig.part()
  rack.box(black, [0, 0, 0], [0.764, 0.574, 0.229])
  rack.box(iron, [0, 0, -0.093], [0.528, 0.473, 0.163])
  rack.box(oil, [0, -0.173, -0.179], [0.394, 0.287, 0.103])
  for (let i = 0; i < 3; i++)
    rack.box(i === 0 ? lit(accent) : silver, [0, -0.116 - i * 0.076, -0.24], [0.276, 0.034, 0.038])
  // Analogue boost gauge. The needle sweeps from idle amber to blue.
  const dialY = 0.132
  rack.tube(brass, [0, dialY, -0.175], [0, dialY, -0.251], 0.191, 0.181, 16)
  rack.tube(black, [0, dialY, -0.252], [0, dialY, -0.263], 0.156, 0.156, 16)
  rack.ring(lit(0xff9141), [0, dialY, -0.265], 0.132, 0.016, 'xy', 11, -0.34, 2.34)
  rack.ring(lit(0x51ddff), [0, dialY, -0.265], 0.132, 0.016, 'xy', 8, 2.011, 1.46)
  for (let i = 0; i < 11; i++) {
    const a = -0.33 + i * 0.381
    rack.box(
      enamel,
      [0.112 * Math.cos(a), dialY + 0.112 * Math.sin(a), -0.27],
      [i % 5 ? 0.023 : 0.04, 0.012, 0.008],
      [0, 0, a],
    )
  }
  rack.gem(silver, [0, dialY, -0.291], [0.028, 0.028, 0.018])
  rack.tube(black, [0.144, 0.244, 0], [0.144, 0.59, 0], 0.024, 0.014, 6)
  rack.tube(orange, [0.144, 0.569, 0], [0.144, 0.626, 0], 0.026)
  const frame = rack.mount(rig.group, 0, 1.021, -0.433)
  const led = rig.shine(rig.mark(frame, [0.144, 0.633, 0]), 0xff783b, 0.136, 0.47, 1)
  const arm = rig.part()
  arm.tri(lit(0xfffbce), [0, 0.014, 0], [0.112, 0, 0], [0, -0.014, 0])
  const needle = arm.mount(frame, 0, dialY, -0.28)
  const engines = [-1, 1].map((s) => {
    const pod = mirror(frame, s, 0.435, 0.021, 0)
    const tank = rig.part()
    tank.tube(iron, [0, -0.31, 0], [0, 0.352, 0], 0.191, 0.229, 12)
    tank.tube(orange, [0, -0.088, 0], [0, 0.337, 0], 0.222, 0.224, 12)
    tank.tube(enamel, [0, 0.079, 0], [0, 0.19, 0], 0.225, 0.228, 12)
    tank.tube(oil, [0, 0.328, 0], [0, 0.431, 0], 0.24, 0.187, 12)
    tank.tube(silver, [0, 0.421, 0], [0, 0.473, 0], 0.181, 0.131, 12)
    tank.tube(black, [0, 0.474, 0], [0, 0.501, 0], 0.117, 0.108, 12)
    for (const y of [-0.121, 0.304]) {
      tank.tube(black, [0, y - 0.057, 0], [0, y + 0.052, 0], 0.239, 0.244, 12)
      tank.tube(brass, [0, y - 0.027, 0], [0, y + 0.021, 0], 0.252, 0.25, 12)
      for (let k = 0; k < 8; k++) {
        const a = (TAU * k) / 8
        tank.box(silver, [0.244 * Math.cos(a), y, 0.244 * Math.sin(a)], [0.036, 0.079, 0.042], [0, -a, 0])
      }
    }
    // Copper return pipes and caged fuel-level window.
    tank.wire(
      brass,
      [
        [0.113, 0.419, 0],
        [0.269, 0.383, 0],
        [0.316, 0.276, 0],
        [0.316, -0.129, 0],
        [0.166, -0.22, 0],
      ],
      0.031,
      8,
    )
    tank.wire(
      iron,
      [
        [-0.065, 0.393, 0.017],
        [-0.168, 0.526, 0.017],
        [-0.307, 0.477, 0.017],
        [-0.315, 0.212, 0.017],
      ],
      0.045,
      8,
    )
    tank.box(black, [0, 0.076, -0.223], [0.157, 0.328, 0.044])
    for (let j = 0; j < 4; j++)
      tank.box(j === 3 ? lit(0xfbaa52) : lit(accent), [0, 0.182 - 0.066 * j, -0.25], [0.104, 0.036, 0.02])
    for (const d of [-1, 1]) tank.box(silver, [d * 0.078, 0.072, -0.246], [0.016, 0.311, 0.027])
    for (let k = 0; k < 4; k++)
      tank.tube(k === 3 ? brass : iron, [0, -0.188 - 0.04 * k, 0], [0, -0.212 - 0.04 * k, 0], 0.248, 0.248, 12)
    tank.tube(black, [0, -0.308, 0], [0, -0.499, 0], 0.195, 0.155, 12)
    tank.tube(lit(0x5aeaff), [0, -0.419, 0], [0, -0.453, 0], 0.2, 0.203, 12)
    tank.ring(lit(0xffde9c), [0, -0.502, 0], 0.127, 0.023, 'xz', 16)
    tank.mount(pod)
    const bell = rig.part()
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12
      const p = (r: number, y: number, off: number): V => [r * Math.cos(a + off), y, r * Math.sin(a + off)]
      bell.quad(
        i % 2 ? iron : oil,
        p(0.231, -0.319, -0.237),
        p(0.231, -0.319, 0.237),
        p(0.177, -0.536, 0.21),
        p(0.177, -0.536, -0.21),
      )
      bell.quad(
        i % 2 ? brass : silver,
        p(0.186, -0.493, -0.21),
        p(0.186, -0.493, 0.21),
        p(0.179, -0.537, 0.21),
        p(0.179, -0.537, -0.21),
      )
      bell.quad(
        black,
        p(0.179, -0.537, -0.21),
        p(0.179, -0.537, 0.21),
        p(0.129, -0.493, 0.21),
        p(0.129, -0.493, -0.21),
      )
    }
    const petals = bell.mount(pod)
    const exhaustPort = exhaust(rig, pod, [0, -0.508, 0], 0.154, 0xff611d, 0x159dff)
    const spill = rig.spill(pod, [0, -0.58, 0], 0xff8e42, 1.11, 1.72)
    const steam = rig.dust(
      rig.mark(pod, [0.212, 0.37, 0]),
      'mist',
      0xbde2ff,
      0.54,
      0.066,
      0.7,
      0.22,
      0.26,
      0.85,
    )
    const ember = rig.dust(exhaustPort.pivot, 'ember', 0xffab46, 14, 0.066, 0.46, 1.05, 0.03, 0.84)
    const jet = rig.ribbon(exhaustPort.pivot, 'jet', 0xff7f3b, 0.173, 5, 0.74)
    return { s, exhaustPort, jet, petals, steam, ember, spill }
  })
  rig.animate = ({ menu, time }) => {
    const { power, pulse, gate, recoil, bank, flow } = rig
    led.alpha = 0.3 + 0.47 * Math.pow(Math.max(0, Math.sin(time * 6.6)), 5)
    needle.rotation.z = 0.19 + 0.84 * flow + 1.83 * power + 0.28 * gate + 0.06 * Math.sin(time * 21.8)
    for (const { s, jet, petals, steam, ember, exhaustPort, spill } of engines) {
      const load = s * bank
      const open = 1 + 0.184 * power + 0.154 * pulse - 0.12 * load
      petals.scale.set(open, 1, open)
      exhaustPort.pivot.rotation.set(menu ? -1.58 : -1.08, 0, -load * 0.13)
      exhaustPort.update(
        time,
        power,
        (menu ? 0.42 : 0.58 + 0.29 * flow + 1.08 * power + 0.29 * gate) * (1 - 0.19 * load),
        open,
      )
      ember.rate = menu ? 2 : 14 + 16 * power
      steam.rate = menu ? 0.37 : 0.4 + recoil * 12
      jet.width = 0.094 + 0.108 * power
      jet.length = 3.8 + power * 2
      jet.color = power > 0.36 ? 0x4ccbff : 0xff8f3b
      spill.color = jet.color
      if (rig.release) {
        steam.burst = 4
        ember.burst = 9
      }
      if (rig.passed) ember.burst = 12
    }
  }
  rig.applyPilotTransform = (_, ctx, skin) => {
    const shoulder = skin.mesh.position.y + skin.pieces.armA.position.y * skin.mesh.scale.y
    frame.position.y = shoulder - 0.439 + 0.006 * rig.power * Math.sin(ctx.time * 48)
  }
  return rig
}
