import * as T from 'three'
import { clockCase } from './clockCase'
import { hour } from './sanctum'
import { TAU, R } from '../../game'
import { Foundry, align, polar } from './foundry'

// Mirror include/starline/sanctum.hpp. All animation is a function of race time.
export const marks = [68, 168, 258, 358, 458, 800, 900, 1000, 1100, 1315]
const reach = [0.55, 0.8, 0.96],
  half = [0.15, 0.093, 0.047],
  period = [36, 12, 4]
export function poseAt(k, t, wide) {
  const phase = t % (wide ? 6 : 8),
    dir = k % 2 ? -1 : 1
  const hands = []
  for (let j = 0; j < (k < 2 ? 1 : k < 5 ? 2 : 3); j++) {
    const rate = TAU / period[j],
      u = Math.max(0, phase - (wide ? 2 : 3))
    hands.push(
      k === 9
        ? TAU / 4 -
            rate * u -
            ((j + 1) * TAU - rate * (wide ? 4 : 5)) * Math.pow(Math.max(0, (u - (wide ? 2 : 3)) * 0.5), 2)
        : k * 1.79 + j * 2.094395102 + dir * rate * (k < 5 ? 1 : 0.85 + 0.1 * (k - 5)) * t,
    )
  }
  return { hands, open: k === 9 && phase < (wide ? 2 : 3) }
}
function needle(j, start = 1.4) {
  const f = new Foundry(),
    L = reach[j] * R,
    w = half[j]
  const z = 0.48 * j
  const edge = [0xffc25c, 0xffdf8a, 0xff1c38][j]
  const core = [0x151021, 0x894317, 0xb60825][j]
  const glow = [0, 0, 1]
  const tip = (x, y) => [x, y * w * x]
  // Each tip terminates at the actual radial cutoff.
  f.plate(
    [tip(start, -0.99), tip(0.79 * L, -0.98), tip(L, 0), tip(0.79 * L, 0.98), tip(start, 0.99)],
    z,
    0.31,
    core,
  )
  for (const side of [-1, 1]) {
    f.arc(side * w * 0.92, w * 0.16, start, L - start, z + 0.17, 0.11, edge, glow)
  }
  f.plate([tip(start, 0), tip(0.76 * L, -0.36), tip(L, 0), tip(0.76 * L, 0.36)], z + 0.24, 0.1, edge, glow)
  if (start > 2) return f.geometry()
  if (j === 0) {
    for (let i = 0; i < 4; i++) f.arc(0, 0.21, 2.5 + i * 0.8, 0.23, z + 0.32, 0.09, 0xffaf32)
    f.plate(
      [tip(L * 0.6, 0), tip(L * 0.76, -0.64), tip(L * 0.91, 0), tip(L * 0.76, 0.64)],
      z + 0.37,
      0.12,
      0x873526,
    )
  } else if (j === 1) {
    for (const sign of [-1, 1]) f.arc(sign * 0.052, 0.019, 3, 7.5, z + 0.32, 0.13, 0xff8b23, glow)
  } else f.arc(0, 0.013, 1.4, L - 1.4, z + 0.37, 0.12, 0xffeee2, glow)
  return f.geometry()
}
function jewel() {
  const f = new Foundry()
  f.arc(0, TAU, 0.01, 1.35, 0.6, 1.7, 0x212133)
  f.arc(0, TAU, 1.1, 0.29, 1.43, 0.22, 0xffcd72)
  f.arc(0, TAU, 0.04, 0.64, 1.53, 0.26, 0x5fffe9, [0, 0, 1])
  for (let i = 0; i < 12; i++) f.arc((i * TAU) / 12, 0.26, 0.76, 0.27, 1.5, 0.16, 0xffdf87)
  return f.geometry()
}
function aligned(start) {
  const f = new Foundry()
  for (let j = 0; j < 3; j++) {
    f.arc(
      TAU / 4,
      half[j] * 2,
      start,
      reach[j] * R - start,
      1.2 + j * 0.15,
      0.13,
      [0x482139, 0xffad42, 0xee3040][j],
      [0, 0, 0.55],
    )
  }
  f.arc(TAU / 4, 0.017, start, R * 0.96 - start, 1.57, 0.08, 0xffeec0, [0, 0, 1])
  return f.geometry()
}
function petals() {
  const f = new Foundry()
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12
    f.arc(a, 0.48, 4.97, 0.53, 1.52, 0.41, 0x98521d, [0, 0, 0], 0.1)
    f.arc(a, 0.46, 4.93, 0.14, 1.78, 0.13, 0xfff4b8, [0, 0, 1.3])
    f.plate([polar(a - 0.16, 5.39), polar(a, 5.93), polar(a + 0.16, 5.39)], 1.72, 0.11, 0xffbd46, [0, 0, 1])
  }
  return f.geometry()
}
export function movement(group, batch, material, zone) {
  const wide = !zone.legacySanctum
  const chamber = wide ? clockCase(group, material, zone) : null
  const procession = wide ? hourProcession(group, material, zone.s0) : null
  const blades = [0, 1, 2].map((j) => batch(group, needle(j), material, 10))
  const outer = wide ? [0, 1, 2].map((j) => batch(group, needle(j, 4), material, 1)) : null
  const locked = batch(group, aligned(wide ? 7 : 5), material, 1)
  const hubs = batch(group, jewel(), material, 10),
    iris = batch(group, petals(), material, 1)
  const pivot = new T.Matrix4(),
    spin = new T.Matrix4()
  const counts = [0, 0, 0]
  let h = 0,
    b = 0,
    l = 0
  const train = []
  for (let i = 0; i < 7; i++) {
    const s = zone.s0 + 515 + 36 * i
    for (const side of [-1, 1]) {
      const a = i * 0.32 + (side * Math.PI) / 2
      train.push({
        s,
        side,
        base: align(s, 27 * Math.cos(a), 27 * Math.sin(a)).scale(new T.Vector3(2.75, 2.75, 2)),
      })
    }
  }
  return {
    draw(matrix, k, t, vis) {
      const { hands, open } = poseAt(k, t, wide)
      const phase = t % 8
      if (k === 9) {
        const scale = wide
          ? open
            ? 1.4
            : 0.8
          : open
            ? 1
            : 0.235 + 0.765 * T.MathUtils.smoothstep(phase, 7.55, 8)
        pivot.multiplyMatrices(matrix, spin.makeRotationZ(t * 1.7)).scale(new T.Vector3(scale, scale, 1))
        iris.mesh.setMatrixAt(0, pivot)
        iris.motion.setXYZW(0, vis, 0, 0, 0)
        b = 1
      }
      if (open) {
        locked.mesh.setMatrixAt(0, matrix)
        locked.motion.setXYZW(0, vis, 0, 0, 0)
        l = 1
        return
      }
      const fade = k === 9 ? 1 - T.MathUtils.smoothstep(phase, 7.55, 8) : 0
      if (!wide || k !== 9) {
        hubs.mesh.setMatrixAt(h, matrix)
        hubs.motion.setXYZW(h++, vis * (k === 9 ? fade : 1), hands[0], 0, 0)
      }
      for (let j = 0; j < hands.length; j++) {
        if (wide && k === 9) {
          outer[j].mesh.setMatrixAt(0, pivot.multiplyMatrices(matrix, spin.makeRotationZ(hands[j])))
          outer[j].motion.setXYZW(0, vis, hands[j], 0, 0)
          continue
        }
        const slot = counts[j]++
        blades[j].mesh.setMatrixAt(slot, pivot.multiplyMatrices(matrix, spin.makeRotationZ(hands[j])))
        blades[j].motion.setXYZW(slot, vis, hands[j], 0, 0)
      }
    },
    finish(planets, m, t, s) {
      chamber?.(s, t)
      procession?.(s)
      hubs.finish(h)
      iris.finish(b)
      locked.finish(l)
      outer?.forEach((blade) => blade.finish(b - l))
      h = b = l = 0
      for (let j = 0; j < 3; j++) {
        blades[j].finish(counts[j])
        counts[j] = 0
      }
      for (const wheel of train) {
        const d = wheel.s - s
        if (d < -30 || d > 260) continue
        const vis = T.MathUtils.smoothstep(d, -30, 0) * (1 - T.MathUtils.smoothstep(d, 160, 260))
        planets.mesh.setMatrixAt(
          m,
          pivot.multiplyMatrices(wheel.base, spin.makeRotationZ(wheel.side * t * 0.88)),
        )
        planets.motion.setXYZW(m++, vis, t, 0, 0)
      }
      return m
    },
  }
}

// Twelve wall-mounted chapter rings. A moving pool of light follows the focused pilot,
// independent of the shared six-second physical clock.
function hourProcession(group, material, start) {
  const f = new Foundry()
  for (let i = 0; i < 12; i++) {
    const first = f.controls.length
    const angle = Math.PI / 2 + 0.52
    f.arc(angle, 0.27, R - 0.03, 2.5, 0.2, 0.22, 0x17182b)
    for (const r of [R - 0.14, R + 2.36]) f.arc(angle, 0.28, r, 0.13, 0.39, 0.15, 0xffcb68)
    hour(f, (i + 1) % 12, angle)
    for (let q = 0; q < 12; q++) {
      const a = (q * TAU) / 12
      f.arc(a, 0.477, R - 0.45, 0.14, 0, 0.2, 0xfbc369, [0, 0, 0.6], 0, 6)
      f.arc(a, 0.076, R - 0.72, 0.25, 0, 0.28, 0xffdd96)
    }
    const station = start + 1150 + i * 13.5
    const matrix = align(station),
      v = new T.Vector3()
    for (let n = first; n < f.controls.length; n += 3) {
      v.fromArray(f.xyz, n).applyMatrix4(matrix).toArray(f.xyz, n)
      f.controls[n] = f.controls[n + 2] === 0 && f.rgb[n] < 0.1 ? 5 : 4
      f.controls[n + 1] = station
    }
  }
  const mesh = new T.InstancedMesh(f.geometry(), material, 1)
  mesh.geometry.setAttribute('motion', new T.InstancedBufferAttribute(new Float32Array([1, 0, 0, 0]), 4))
  mesh.setMatrixAt(0, new T.Matrix4())
  mesh.frustumCulled = false
  group.add(mesh)
  return (s) => {
    mesh.visible = s > start + 970 && s < start + 1330
  }
}
