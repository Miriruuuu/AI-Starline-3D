import * as T from 'three'
import { Architecture } from '../core/architecture'
import { Parts, tau, steel, iron, brass, gold, copper, jade, lamp, aqua } from './metal'
import { railAngle } from './sky'

export function viaduct(b: Architecture, mat: T.Material) {
  const root = new T.Group()
  for (const r of [92.5, 95.5, 91, 97]) {
    const ring = new T.Mesh(
      new T.TorusGeometry(r, r === 91 || r === 97 ? 0.43 : 0.17, 6, 240).rotateX(Math.PI / 2),
      mat,
    )
    const color = new T.Color(r === 91 || r === 97 ? brass : gold)
    const attr = ring.geometry.attributes.position,
      colors = []
    for (let i = 0; i < attr.count; i++) colors.push(color.r, color.g, color.b)
    ring.geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    ring.position.y = r === 91 || r === 97 ? 21.35 : 21.83
    root.add(ring)
  }
  for (let i = 0; i < 120; i++) {
    const a = (tau * i) / 120
    b.origin(94 * Math.sin(a), 0, -94 * Math.cos(a), -a)
    b.box(iron, 0, 21, 0, 5.03, 1, 6.1)
    for (const z of [-2.8, 2.8]) {
      b.box(steel, 0, 16, z, 5.1, 0.63, 0.62)
      b.box(brass, 0, 15.6, z, 5.08, 0.24, 0.75)
      b.box(steel, 0, 18.5, z, 0.54, 6.62, 0.48, 0, i % 2 ? 0.8 : -0.8)
      b.box(copper, 0, 18.5, z, 0.42, 5, 0.68)
      for (const y of [16.4, 20.4]) b.box(gold, 0, y, z, 0.58, 0.51, 0.87)
    }
    if (i % 5 === 0) {
      b.box(steel, 0, -43, 0, 3.4, 118, 5)
      b.box(copper, 0, 12, 0, 4.2, 2.4, 6)
      for (const s of [-1, 1]) {
        b.beam(steel, [0, 5, 0], [10 * s, 16, 0.58], 1.5, 0, 3.6)
        b.drum(brass, 1.6 * s, -43, 2.42, 0.42, 118)
      }
      b.box(lamp, 0, 12, 3.2, 2.6, 0.57, 0.36, 3)
    }
  }
  b.build(root)
  return root
}

function coach(engine: boolean) {
  const p = new Parts()
  p.box(iron, 0, 2.2, 0, 11.8, 0.69, 4.14)
  p.box(brass, 0, 2.59, 0, 11.73, 0.21, 4.23)
  p.box(steel, 0, 1.38, 0, 13, 0.63, 1.3)
  if (engine) {
    p.add(new T.CylinderGeometry(1.64, 1.64, 8.38, 24), steel, 1.5, 4, 0, 0, 0, Math.PI / 2)
    for (let i = 0; i < 6; i++)
      p.add(new T.CylinderGeometry(1.71, 1.71, 0.22, 24), brass, 5.65 - i * 1.55, 4, 0, 0, 0, Math.PI / 2)
    p.add(new T.CylinderGeometry(0.88, 0.46, 2.8, 16), iron, 4, 6.68, 0)
    p.add(new T.CylinderGeometry(0.96, 0.96, 0.36, 16), gold, 4, 7.87, 0)
    p.add(new T.CylinderGeometry(0.76, 0.76, 1.7, 16), brass, 0, 5.65, 0)
    p.add(new T.CylinderGeometry(1.34, 1.34, 0.46, 24), iron, 5.89, 4, 0, 0, 0, Math.PI / 2)
    p.add(new T.TorusGeometry(1.15, 0.12, 6, 24), gold, 6.15, 4, 0, 0, Math.PI / 2)
    p.add(new T.CylinderGeometry(0.62, 0.62, 0.35, 20), lamp, 6.29, 4, 0, 0, 0, Math.PI / 2, 1, 1, 1, 4)
    for (let i = -4; i <= 4; i++) p.box(copper, 6.05, 1.55, i * 0.45, 0.18, 1.94, 0.19, 0.52)
    for (let j = 0; j < 16; j++)
      for (const side of [-1, 1]) p.disc(gold, j * 0.72 - 5.51, 2.22, side * 2.1, 0.09, 0.1, 6)
    for (const s of [-1, 1]) {
      p.box(brass, 3.9, 4.92, 1.5 * s, 3.32, 0.14, 0.14)
      p.box(steel, 5, 4.4, 1.53 * s, 0.15, 1.18, 0.18)
      p.disc(gold, 0.21, 4.2, 1.72 * s, 0.61, 0.25, 18)
      p.disc(jade, 0.21, 4.2, 1.9 * s, 0.39, 0.18, 18)
    }
    for (const z of [-1, 1]) {
      p.box(copper, 1, 3.4, z * 1.66, 8, 0.32, 0.32)
      p.box(gold, 1, 3, z * 1.66, 8, 0.19, 0.21)
    }
  }
  const x = engine ? -4 : 0,
    w = engine ? 3.4 : 11.2
  p.box(engine ? copper : jade, x, 4.46, 0, w, 3.6, 4)
  p.box(iron, x, 6.55, 0, w + 0.53, 0.62, 4.66)
  p.box(brass, x, 6.19, 0, w + 0.54, 0.19, 4.68)
  for (const s of [-1, 1]) {
    p.box(gold, x, 3.62, 2 * s, w, 0.16, 0.16)
    for (let i = 0; i < (engine ? 2 : 7); i++) {
      const u = x - w / 2 + 0.93 + 1.56 * i
      p.box(iron, u, 5, 2 * s, 1.39, 1.91, 0.16)
      p.box(lamp, u, 5, 2.1 * s, 1.05, 1.55, 0.14, 0, 2)
      p.box(copper, u, 5.37, 2.2 * s, 1.19, 0.12, 0.1)
    }
  }
  return p
}

export const wheelY = 23.17
export function railway(mat: T.Material) {
  const root = new T.Group()
  const wheel = new Parts()
  wheel.disc(iron, 0, 0, 0, 1.17, 0.48, 24)
  for (const s of [-1, 1]) {
    wheel.ring(brass, 0, 0, 0.25 * s, 0.96, 0.11, 1, 24)
    for (let i = 0; i < 4; i++) wheel.box(copper, 0, 0, s * 0.28, 1.92, 0.13, 0.13, (i * tau) / 8)
    wheel.disc(gold, 0.64, 0, 0.36 * s, 0.22, 0.2, 8)
  }
  const tire = wheel.mesh(mat, 'Driver')
  const bodies = [coach(true).mesh(mat, 'Engine'), coach(false).mesh(mat, 'Car')]
  const cars = Array.from({ length: 8 }, (_, i) => {
    const car = bodies[i % 4 ? 1 : 0].clone()
    const wheels = []
    for (const s of [-1, 1])
      for (const side of [-1, 1]) {
        const w = tire.clone()
        w.position.set(3.55 * s, wheelY - 22, 94 - Math.sqrt((94 - 1.5 * side) ** 2 - 3.55 ** 2))
        car.add(w)
        wheels.push(w)
      }
    const bar = new Parts()
    for (const s of [-1, 1]) bar.box(gold, 0, 0, 2 * s, 7.3, 0.22, 0.17)
    const rod = bar.mesh(mat, 'Coupler')
    car.add(rod)
    root.add(car)
    return { car, wheels, rod }
  })
  function update(t: number) {
    cars.forEach(({ car, wheels, rod }, i) => {
      const a = railAngle(t) + Math.floor(i / 4) * Math.PI - ((i % 4) * 12.62) / 94
      car.rotation.y = -a
      car.position.set(94 * Math.sin(a), 22, -94 * Math.cos(a))
      const angle = (-t * tau * 94) / (32 * 1.17)
      for (const w of wheels) w.rotation.z = angle
      rod.position.set(0.64 * Math.cos(angle), 1.17 + 0.64 * Math.sin(angle), 0)
    })
  }
  return { root, update, engine: cars[0].car }
}

export function fleet(mat: T.Material) {
  const root = new T.Group(),
    p = new Parts()
  p.add(new T.SphereGeometry(1, 36, 24), 0xe6a960, 0, 0, 0, 0, 0, Math.PI / 2, 9, 25, 9)
  for (let i = -5; i <= 5; i++) {
    const x = i * 4.58,
      r = 9 * Math.sqrt(1 - (x / 25) ** 2)
    p.add(new T.TorusGeometry(r, 0.17, 6, 32), i % 2 ? copper : steel, x, 0, 0, 0, Math.PI / 2)
  }
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12
    p.add(new T.TorusGeometry(1, 0.009, 5, 40), brass, 0, 0, 0, a, 0, 0, 25, 9, 11)
  }
  for (const s of [-1, 1]) {
    p.box(jade, -20, 5 * s, 0, 9, 5, 0.78, -s * 0.43)
    p.box(brass, -21, 7 * s, 0, 9, 0.47, 0.82, -s * 0.43)
    p.box(jade, -20, 0, 6 * s, 8, 0.88, 6)
    p.box(iron, s * 7, -8, 0, 0.52, 6, 0.58, s * 0.35)
    p.box(steel, 0, -10, 2 * s, 20, 1, 1)
    for (let i = -5; i <= 5; i++) p.box(lamp, i * 1.44, -11, s * 1.95, 0.9, 1, 0.33, 0, 2)
  }
  for (const s of [-1, 1]) {
    for (const z of [-2, 2]) {
      p.box(steel, 12 * s, -7, z, 0.18, 10, 0.21, -s * 0.65)
      p.box(brass, 10 * s, -8, z, 0.14, 6, 0.21, -s * 0.21)
    }
    for (const z of [-9.25, 9.25]) {
      for (let j = 0; j < 3; j++)
        p.box(gold, s * (4.9 + 0.84 * j), 0, Math.sign(z) * (9.08 - j * 0.12), 0.32, 4 - j, 0.25, s * 0.33)
    }
    p.add(new T.CylinderGeometry(0.8, 0.48, 4, 12), copper, -10, -11, s * 2, 0, 0, Math.PI / 2)
  }
  p.box(iron, 0, -11, 0, 17, 3, 3.8)
  p.box(brass, 0, -12.63, 0, 15, 0.5, 3.9)
  p.disc(aqua, 0, 0, 0, 3, 18.25, 36, 1.6)
  for (const z of [-9.14, 9.14]) {
    p.ring(brass, 0, 0, z, 3, 0.37)
    p.box(jade, 0, 0, z, 3.1, 3.1, 0.44, 0.785)
  }
  const ship = p.mesh(mat, 'Imperial airship')
  const ships = [ship, ship.clone(), ship.clone(), ship.clone()]
  root.add(...ships)
  function update(t: number) {
    ships.forEach((m, i) => {
      const a = 0.58 + (tau * i) / 4 + (t * tau) / 144,
        r = i % 2 ? 117 : 112
      m.position.set(r * Math.sin(a), 62 + (i % 2) * 12 + 3 * Math.sin(t * 0.44 + i), -r * Math.cos(a))
      m.rotation.y = -a
    })
  }
  return { root, update }
}
