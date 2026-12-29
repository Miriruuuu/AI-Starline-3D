import * as T from 'three'
import { Architecture } from '../core/architecture'
import { randomStream } from '../core/world'
import { tau, steel, iron, brass, gold, copper, jade, lamp, aqua } from './metal'

export function district(seed: number) {
  const rand = randomStream(seed),
    b = new Architecture(),
    root = new T.Group()
  const vents = [new T.Vector3(), new T.Vector3()]
  function tower(x: number, y: number, z: number, r: number) {
    b.drum(steel, x, y - 61, z, r, 122)
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12,
        dx = Math.sin(a) * r,
        dz = Math.cos(a) * r
      b.box(i % 2 ? lamp : aqua, x + dx, y - 7, z + dz, r * 0.22, 8, 0.4, 1.8, 0, a)
      b.drum(copper, x + dx * 1.03, y - 29, z + dz * 1.03, 0.35, 55)
    }
    for (const h of [0, -2, -13, -15, -26]) b.drum(h === -2 ? gold : brass, x, y + h, z, r * 1.14, 0.77)
    for (let i = 0; i < 9; i++) {
      const k = i / 9
      b.drum(i === 7 ? brass : jade, x, y + r * (k + 0.05), z, r * Math.sqrt(1 - k * k), r * 0.121)
    }
    b.drum(brass, x, y + r + 1, z, r * 0.28, 4)
    b.drum(iron, x, y + r + 5, z, 0.3, 9)
    b.drum(lamp, x, y + r + 9, z, 0.49, 1.7, 3)
  }
  function chimney(x: number, y: number, z: number, r: number) {
    b.drum(0x613339, x, y - 49, z, r, 98)
    for (const h of [0, -2, -8, -19, -22]) {
      b.drum(h === -2 ? gold : steel, x, y + h, z, r * 1.14, 1.2)
    }
    b.drum(iron, x, y + 0.61, z, r * 0.88, 0.21)
  }
  for (let i = 0; i < 90; i++) {
    const a = (tau * i) / 90,
      r = 256 + rand() * 68,
      h = 15 + rand() * 72
    b.origin(r * Math.sin(a), 0, -r * Math.cos(a), -a)
    b.box(steel, 0, h - 90, 0, 22, 180, 30)
    b.box(iron, 0, h, 0, 24, 2, 32)
    b.box(brass, 0, h - 5, 15, 22, 1.5, 2)
    for (let j = -2; j <= 2; j++) b.box(lamp, 4 * j, h - 14, 15, 1.77, 11, 1, 1.4)
    if (i % 3 === 0) chimney(0, h + 22, 0, 3)
    else b.drum(steel, 0, h + 3, 0, 6, 10)
  }
  for (let i = 0; i < 30; i++) {
    const a = (tau * i) / 30,
      r = 180 + rand() * 19,
      h = 13 + rand() * 29
    b.origin(r * Math.sin(a), 0, -r * Math.cos(a), -a)
    b.box(i % 2 ? 0x532e31 : steel, 0, h - 66, 0, 35, 132, 34)
    for (const y of [h, h - 15, h - 29]) {
      b.box(iron, 0, y, 0, 37, 1.8, 36)
      b.box(copper, 0, y + 1, 18, 37, 0.67, 1)
      for (let j = -4; j <= 4; j++) {
        b.box(iron, j * 3.7, y - 7, 17, 3, 9, 1.3)
        b.box(rand() > 0.28 ? lamp : 0xbc5431, j * 3.7, y - 7, 17.7, 1.6, 7, 0.4, 1.5)
      }
      b.box(steel, 0, y - 6, 18, 35, 0.54, 0.37)
    }
    if (i % 3 === 0) tower(0, h + 12, 0, 10)
    else {
      for (const x of [-9, 0, 9]) {
        const y = h + 12 + rand() * 26
        chimney(x, y, 0, 2.65)
        if (x === 0) vents.push(new T.Vector3(r * Math.sin(a), y, -r * Math.cos(a)))
      }
    }
  }
  for (let i = 0; i < 2; i++) {
    b.origin(0, 54, i ? 145 : -145, i * Math.PI)
    b.box(steel, 0, -82, -6, 83, 112, 17)
    for (const s of [-1, 1]) {
      tower(s * 48, 4, -2, 6.4)
      tower(s * 59, -6, -7, 4)
      b.box(iron, s * 35, -41, -7, 17, 124, 11)
      for (const x of [31, 35, 39]) {
        b.box(brass, s * x, 15, -1, 0.63, 11, 1)
        b.box(lamp, s * x, 15, -0.4, 0.27, 8, 1, 2)
      }
      for (let j = 0; j < 7; j++)
        b.box(j % 2 ? brass : jade, s * 35, 21 + j, -6, 17 - j * 2, 1.2, 14 - j * 1.6)
      b.drum(brass, 35 * s, 30, -6, 0.45, 9)
      for (let j = 0; j < 3; j++) {
        b.drum(j % 2 ? copper : brass, (42 + j) * s, -22, 3, 0.5, 67)
        b.drum(steel, (42 + j) * s, 11, 3, 0.57, 1)
      }
      for (const y of [-24, -13, 0, 10]) {
        b.beam(copper, [s * 22, y, -4], [s * 35, y + 12, -4], 2, 0, 3)
      }
    }
    for (const h of [-33, -39, -52]) {
      b.box(iron, 0, h, 5, 84, 1.67, 2)
      b.box(brass, 0, h + 0.82, 6, 84, 0.37, 1.52)
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 9; j++) {
        b.box(copper, s * (j * 4.6 + 2), -36, 6, 0.47, 7, 0.47, 0, j % 2 ? 0.7 : -0.7)
        b.box(gold, s * (j * 4.6 + 2), -39, 7, 0.6, 0.6, 0.58)
      }
      for (let j = 0; j < 4; j++) {
        b.drum(j % 2 ? copper : brass, s * (28 + j * 2), -66, 5, 0.9, 53)
      }
    }
    for (let x = -24; x <= 24; x += 4) {
      b.box(jade, x, -48, 3, 2, 38, 2)
      b.box(lamp, x, -48, 4.1, 0.42, 29, 0.6, 1.8)
    }
  }
  for (const s of [-1, 1]) {
    b.origin(143 * s, 0, 0, (-s * Math.PI) / 2)
    tower(0, 51, 0, 12)
    for (const side of [-1, 1]) {
      tower(32 * side, 41, 0, 7)
      for (const x of [16, 21, 26]) {
        chimney(x * side, 44 + (26 - x) * 1.5, 0, 1.95)
      }
      // Berthing platforms with cantilevered trusses, pipework and boiler tanks.
      b.box(iron, side * 17, 33, 5, 37, 2, 17)
      b.beam(brass, [0, 18, 10], [side * 32, 33, 10], 1.32)
      for (let j = 0; j < 6; j++) {
        b.box(j % 2 ? brass : steel, (j * 5 + 4) * side, 30, 12, 0.75, 7, 0.92, 0, j % 2 ? 0.89 : -0.89)
        b.box(lamp, (j * 5 + 4) * side, 34, 12, 1, 0.8, 1, 2)
      }
      for (const x of [17, 26]) {
        b.drum(jade, x * side, 11, 10, 4.2, 29)
        for (let y = 0; y < 26; y += 6) b.drum(brass, x * side, y, 10, 4.48, 0.58)
        b.drum(copper, x * side, 13, 14, 0.51, 32)
      }
    }
  }
  b.build(root)
  return { root, vents }
}
