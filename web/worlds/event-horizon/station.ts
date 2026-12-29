import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { disposeTree } from '../core/world'

const navy = 0x13233d,
  graphite = 0x334567,
  white = 0xbad1e4,
  amber = 0xff9332,
  cyan = 0x58efff
export const tau = 2 * Math.PI

// Bake panel colors and directional shading into one mesh per rigid assembly.
// The same geometry can be exported without lights, instancing or custom shaders.
export class Hull {
  private pieces: T.BufferGeometry[] = []
  private matrix = new T.Matrix4()
  add(g: T.BufferGeometry, c: number, x: number, y: number, z: number, a = 0, lit = 0) {
    this.matrix.makeRotationZ(a).setPosition(x, y, z)
    g.applyMatrix4(this.matrix)
    g.deleteAttribute('uv')
    const color = new T.Color(c),
      normal = g.getAttribute('normal')
    const values = new Float32Array(normal.count * 3)
    for (let i = 0; i < normal.count; i++) {
      const k =
        lit ||
        0.19 + 0.84 * Math.max(0, normal.getX(i) * 0.52 + normal.getY(i) * 0.77 + normal.getZ(i) * 0.39)
      values[i * 3] = color.r * k
      values[i * 3 + 1] = color.g * k
      values[i * 3 + 2] = color.b * k * (lit ? 1 : 1.21)
    }
    g.setAttribute('color', new T.BufferAttribute(values, 3))
    this.pieces.push(g)
  }
  box(c: number, x: number, y: number, z: number, w: number, h: number, d: number, a = 0, l = 0) {
    this.add(new T.BoxGeometry(w, h, d), c, x, y, z, a, l)
  }
  radial(c: number, a: number, r: number, z: number, w: number, h: number, d: number, l = 0) {
    this.box(c, -r * Math.sin(a), r * Math.cos(a), z, w, h, d, a, l)
  }
  tube(c: number, z: number, r: number, d: number, light = 0) {
    this.add(new T.CylinderGeometry(r, r, d, 32).rotateX(Math.PI / 2), c, 0, 0, z, 0, light)
  }
  ring(c: number, r: number, w: number, z: number, l = 0) {
    this.add(new T.TorusGeometry(r, w, 8, 96), c, 0, 0, z, 0, l)
  }
  build(name: string) {
    const mesh = new T.Mesh(mergeGeometries(this.pieces), new T.MeshBasicMaterial({ vertexColors: true }))
    mesh.name = name
    this.pieces = []
    return mesh
  }
}

export function createStation() {
  const root = new T.Group()
  root.name = 'Kepler'
  const hull = new Hull()
  for (const z of [-1, 1]) {
    hull.ring(graphite, 17, 0.86, z * 1.26)
    hull.ring(cyan, 16.1, 0.13, z * 1.8, 2.1)
    hull.ring(white, 19.3, 0.22, z * 1.66)
    hull.ring(amber, 12.9, 0.11, z, 2)
  }
  for (let i = 0; i < 48; i++) {
    const a = (i * tau) / 48
    hull.radial(i % 4 ? white : amber, a, 18, 0, 2.23, 2.16, 3.45)
    hull.radial(navy, a, 18, 1.8, 1.95, 1.5, 0.41)
    hull.radial(i % 4 ? cyan : amber, a, 18, 2.06, 1.51, 0.36, 0.18, 2.5)
    hull.radial(graphite, a, 13.45, 0, 1.72, 0.96, 2)
    if (i % 4 === 0) {
      hull.radial(graphite, a, 16, 0, 1.34, 7, 2.46)
      hull.radial(white, a, 20, 0, 1.14, 2.35, 1.18)
      hull.radial(amber, a, 21.3, 0, 0.47, 0.66, 0.64, 2.4)
    }
    if (i % 8 === 0) {
      for (const s of [-1, 1]) {
        hull.radial(white, a + 0.092 * s, 10, 1.15, 0.31, 4.83, 0.39)
        hull.radial(amber, a + 0.092 * s, 10.4, 1.46, 0.31, 1.18, 0.32, 1.36)
        hull.radial(graphite, a + 0.12 * s, 15, -0.15, 1.45, 3.54, 2.36)
        hull.radial(white, a + 0.12 * s, 15, 1.04, 1.27, 2.48, 0.37)
      }
      hull.radial(navy, a, 8, 0, 1.76, 12, 2)
      hull.radial(white, a, 8, 1, 1.21, 11, 0.58)
      hull.radial(cyan, a, 8, 1.42, 0.29, 9, 0.23, 2)
      for (const s of [-1, 1]) hull.radial(graphite, a + 0.19 * s, 11, 0, 0.38, 6, 0.52)
    }
  }
  const rotor = hull.build('Habitat')
  const core = new Hull()
  core.tube(navy, 0, 3.3, 23)
  for (let i = -5; i <= 5; i++) {
    core.tube(i % 3 ? white : amber, i * 2, 4.08 - Math.abs(i) * 0.21, 1.52)
    core.tube(cyan, i * 2 + 0.84, 3.9 - Math.abs(i) * 0.21, 0.18, 1.85)
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      core.radial(white, (j * tau) / 8, 3.28, s * 9, 0.52, 0.47, 4.4)
      core.radial(amber, (j * tau) / 8, 3.28, s * 11.24, 0.32, 0.33, 0.41, 2)
    }
    core.tube(graphite, s * 12, 2.42, 3)
    core.tube(cyan, s * 13.6, 1.79, 0.38, 3.2)
    core.tube(white, s * 14, 0.74, 1)
    core.box(graphite, s * 19, 0, -7, 35, 1.1, 1.1)
    core.box(amber, s * 20, 0.57, -7, 30, 0.23, 0.47)
    for (let i = 0; i < 4; i++) {
      const x = s * (11.2 + 6.9 * i)
      for (const j of [-1, 1]) {
        core.box(white, x, j * 4.71, -7.0, 6.54, 8.58, 0.3)
        core.box(0x203679, x, j * 4.71, -6.58, 6.26, 8.28, 0.24, 0, 1)
        for (let k = 1; k < 5; k++) {
          core.box(0x6993ca, x, j * (0.57 + 1.66 * k), -6.34, 6.17, 0.08, 0.12, 0, 0.82)
        }
        core.box(0x75a9e4, x, j * 4.71, -6.22, 0.11, 8.29, 0.12, 0, 0.85)
      }
    }
    core.box(amber, 36 * s, 0, -7, 1.1, 1.66, 1.66, 0, 2.6)
  }
  const hub = core.build('Dock')
  const lights = new Hull()
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 6; j++) {
      lights.radial(cyan, (i * tau) / 6 - j * 0.056, 15, 2.4, 0.76, 0.29, 0.21, 3.2 - j * 0.48)
    }
  const beacon = lights.build('Beacon')
  root.add(hub, rotor, beacon)
  function update(time: number, age = -1, intensity = 1) {
    rotor.rotation.z = (tau * time) / 48
    const wave = age >= 0 && age < 4 ? Math.sin((age * Math.PI) / 4) ** 2 * intensity : 0
    beacon.rotation.z = (-tau * time) / 12 + (age < 0 ? 0 : T.MathUtils.smoothstep(age, 0, 4) * tau)
    beacon.material.color.setScalar(0.18 + wave * 3)
  }
  update(0)
  return { root, update, dispose: () => disposeTree(root) }
}

export function fleet() {
  const p = new Hull()
  p.box(white, 0, 0, 0, 8, 1.23, 1.75)
  p.add(new T.CylinderGeometry(0.17, 1, 2.5, 8).rotateZ(-Math.PI / 2), white, 5.12, 0, 0)
  p.box(amber, 5.98, 0, 0, 0.36, 0.66, 0.71)
  p.box(graphite, -0.7, -0.62, 0, 6.7, 0.45, 1.24)
  for (let i = 0; i < 4; i++) p.box(graphite, -3.34 + i * 0.46, 0.69, 0, 0.29, 0.38, 1.86)
  p.add(new T.CylinderGeometry(0.88, 0.72, 1, 12).rotateZ(-Math.PI / 2), graphite, -4.37, 0, 0)
  p.add(new T.CylinderGeometry(0.68, 0.6, 0.26, 12).rotateZ(-Math.PI / 2), cyan, -4.94, 0, 0, 0, 4)
  p.box(navy, 2, 0.73, 0, 2.77, 0.6, 1.34)
  p.box(cyan, 2, 0.85, 0, 2.4, 0.32, 1.42, 0, 2)
  for (const s of [-1, 1]) {
    p.box(graphite, -1, 0, 1.7 * s, 3, 0.37, 2.4)
    p.box(graphite, 1.48, -0.1, 0.93 * s, 4.22, 0.46, 0.17)
    p.box(cyan, 2.18, -0.1, 1.05 * s, 2.37, 0.14, 0.13, 0, 2)
    p.box(amber, -1.65, 0, 2.55 * s, 3.1, 0.73, 0.71)
    p.box(cyan, -3.4, 0, 2.55 * s, 0.59, 0.56, 0.62, 0, 4)
    p.box(cyan, -5, 0, 2.55 * s, 3.2, 0.15, 0.17, 0, 1.8)
    p.box(white, -2.6, 0.86, 1.1 * s, 1.16, 1.6, 0.27, 0.38)
  }
  const ship = p.build('Courier')
  const root = new T.Group()
  const ships = Array.from({ length: 18 }, (_, i) => {
    const m = i ? ship.clone() : ship
    root.add(m)
    return m
  })
  function update(time: number) {
    ships.forEach((m, i) => {
      const wing = (i % 3) - 1,
        j = Math.floor(i / 3)
      const a = (j * tau) / 6 + (time * tau) / 36 - Math.abs(wing) * 0.13
      const r = 91 + wing * 7
      m.position.set(Math.sin(a) * r, 28 + 7 * Math.sin(2 * a) + wing * 2, -Math.cos(a) * r)
      m.rotation.set(0.28, -a, 0.13 * Math.cos(2 * a), 'YXZ')
      m.scale.setScalar(wing ? 0.54 : 0.89)
    })
  }
  return { root, update }
}

export function satellites() {
  const hull = new Hull()
  hull.tube(graphite, 0, 1.86, 5.7)
  for (const z of [-2.8, -1.9, 1.9, 2.8]) hull.tube(amber, z, 2, 0.34)
  for (const s of [-1, 1]) {
    // Keep strut, backing frame, solar cells, and amber rib strictly separated in Z
    // so distant 24-bit depth precision never causes z-fighting when satellites orbit.
    hull.box(white, 7 * s, 0, 0, 12, 0.33, 0.18)
    for (let j = 0; j < 3; j++) {
      const x = s * (4.96 + 3.54 * j)
      hull.box(white, x, 0, 0, 3.44, 6.25, 0.26)
      for (let i = -2; i <= 2; i++) {
        hull.box(0x295bba, x, 1.21 * i, 0, 3.21, 1.1, 0.54, 0, 0.82)
      }
      hull.box(amber, x, 0, 0, 0.12, 6.22, 0.72)
    }
  }
  hull.tube(white, 3.36, 0.55, 1.42)
  hull.add(
    new T.SphereGeometry(3.1, 32, 10, 0, tau, 0, 1.16).rotateX(-Math.PI / 2).scale(1, 1, 0.57),
    white,
    0,
    0,
    5.73,
  )
  hull.ring(cyan, 2.84, 0.11, 5.04, 2)
  hull.tube(graphite, 5.6, 0.126, 3.5)
  hull.tube(amber, 7.38, 0.29, 0.56, 3)
  const probe = hull.build('Relay')
  probe.material.side = T.DoubleSide
  const root = new T.Group()
  const nodes = Array.from({ length: 5 }, (_, i) => {
    const node = i ? probe.clone() : probe
    root.add(node)
    return node
  })
  function update(time: number) {
    nodes.forEach((m, i) => {
      const a = -0.79 + (i * tau) / 5 - (time * tau) / 120
      const h = 49 + 13 * Math.sin(2 * a + 0.91)
      m.position.set(111 * Math.sin(a), h, -111 * Math.cos(a))
      m.rotation.set(0.18, -a + 0.58, 0.48 * Math.cos(3 * a), 'YXZ')
      m.scale.setScalar(i % 2 ? 0.49 : 0.73)
    })
  }
  return { root, update }
}
