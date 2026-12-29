import * as T from 'three'
import { Architecture } from '../core/architecture'
import { randomStream } from '../core/world'

const tau = Math.PI * 2,
  stone = 0x45628e,
  slate = 0x20355c,
  ivory = 0x9bbde7,
  snow = 0xe0faff,
  glacier = 0x1586ce,
  glass = 0x46c9f3,
  amber = 0xffaa47,
  halo = 0x63efff,
  gold = 0xc49658
const radius = 157,
  step = tau / 8
type Point = [number, number, number]

class Shards {
  private rows: { m: T.Matrix4; c: T.Color }[] = []
  add(x: number, y: number, z: number, r: number, h: number, c: number, lean = 0, yaw = 0) {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(h < 0 ? Math.PI : 0, yaw, lean, 'YXZ'))
    m.scale(new T.Vector3(r, Math.abs(h), r)).setPosition(x, y + h / 2, z)
    this.rows.push({ m, c: new T.Color(c) })
  }
  build(root: T.Group, mat: T.Material) {
    const g = new T.ConeGeometry(1, 1, 7).toNonIndexed()
    g.computeVertexNormals()
    const m = new T.InstancedMesh(g, mat, this.rows.length)
    this.rows.forEach((v, i) => {
      m.setMatrixAt(i, v.m)
      m.setColorAt(i, v.c)
    })
    root.add(m)
  }
}

function mountains(random: () => number, mat: T.Material) {
  const vertices: number[] = [],
    colors: number[] = []
  function face(a: Point, b: Point, c: Point, color: number) {
    vertices.push(...a, ...b, ...c)
    const tint = new T.Color(color)
    for (let i = 0; i < 3; i++) colors.push(tint.r, tint.g, tint.b)
  }
  for (let i = 0; i < 78; i++) {
    const a = (tau * i) / 78,
      r = i % 2 ? 305 : 381
    const h = (i % 2 ? 39 : 75) + random() * 49
    const x = r * Math.sin(a),
      z = -r * Math.cos(a)
    const top: Point = [x + random() * 34 - 17, h, z + random() * 33 - 16],
      ridge: Point[] = [],
      foot: Point[] = []
    for (let j = 0; j < 13; j++) {
      const angle = (j * tau) / 13,
        w = 39 + random() * 52
      const dx = w * Math.cos(angle),
        dz = w * Math.sin(angle)
      const f = 0.1 + random() * 0.43
      ridge.push([x + dx * f, h - (h + 49) * f, z + dz * f])
      foot.push([x + dx, -70, z + dz])
    }
    for (let j = 0; j < 13; j++) {
      const k = (j + 1) % 13
      const crease: Point = [
        (ridge[j][0] + ridge[k][0] + top[0] * 2) * 0.25 + random() * 8 - 4,
        (h + ridge[j][1]) * 0.5,
        (ridge[j][2] + ridge[k][2] + top[2] * 2) * 0.25 + random() * 7 - 3,
      ]
      face(top, ridge[k], crease, ivory)
      face(top, crease, ridge[j], j % 3 ? snow : stone)
      face(crease, ridge[k], ridge[j], j % 4 ? ivory : stone)
      face(ridge[j], ridge[k], foot[j], j % 3 ? stone : ivory)
      face(foot[j], ridge[k], foot[k], slate)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return new T.Mesh(g, mat)
}

export function kingdom(seed: number, mat: T.Material) {
  const rand = randomStream(seed),
    b = new Architecture(),
    spires = new Shards(),
    root = new T.Group()
  const runes = new T.Group()

  const lamps: T.Matrix4[] = [],
    phases: number[] = []
  function bridge(a: number) {
    const distance = radius * Math.cos(step / 2),
      length = 2 * radius * Math.sin(step / 2)
    const frame = new T.Matrix4()
      .makeRotationY(-a)
      .setPosition(distance * Math.sin(a), 0, -distance * Math.cos(a))
    b.origin(distance * Math.sin(a), 0, -distance * Math.cos(a), -a)
    b.box(slate, 0, 22, 0, length, 2.7, 6)
    b.box(snow, 0, 23.44, 0, length, 0.41, 6.38)
    b.box(glacier, 0, 21.3, 3, length, 0.68, 0.53)
    for (let j = 0; j < 6; j++) {
      const x = ((j - 2.5) * length) / 6
      for (const s of [-1, 1]) {
        const posts: Point[] = [
          [x + 10 * s, 5, 0],
          [x + 8.9 * s, 11, 0],
          [x + 6 * s, 16, 0],
          [x, 20.45, 0],
        ]
        for (let k = 0; k < 3; k++) {
          const p = posts[k],
            q = posts[k + 1]
          b.beam(stone, p, q, 2.18, 0, 4.3)
          b.beam(ivory, [p[0], p[1], 2.21], [q[0], q[1], 2.21], 0.52)
        }
      }
      b.drum(0x304972, x - 10, -32, 0, 1.66, 86)
      b.drum(ivory, x - 10, 10, 0, 2, 1)
      b.box(iceColor(j), x - 10, 16, 0, 2.66, 12, 4.45)
      b.box(amber, x - 10, 16, 2.43, 0.81, 6, 0.29, 2)
    }
    for (let j = 0; j < 30; j++) {
      const x = ((j - 14.5) * length) / 30
      b.box(ivory, x, 24.9, 2.86, 0.51, 2.68, 0.6)
      if (j % 5 === 2) {
        b.drum(slate, x, 26, 2.8, 0.48, 5.6)
        b.drum(amber, x, 29, 2.8, 0.53, 1.76, 2.7)
        b.drum(snow, x, 30, 2.8, 0.76, 0.39)
      }
      const m = new T.Matrix4().makeRotationZ(0.785).setPosition(x, 22.56, 3.33).premultiply(frame)
      lamps.push(m)
      phases.push((Math.abs(x) * 2) / length)
    }
    b.box(snow, 0, 26, 2.86, length, 0.37, 0.57)
  }
  function iceColor(i: number) {
    return i % 2 ? glacier : stone
  }
  for (let i = 0; i < 8; i++) {
    const a = i * step + 0.22,
      s = Math.sin(a),
      c = Math.cos(a)
    bridge(a + step / 2)
    const main = i % 2 === 0
    const wx = radius * s,
      wz = -radius * c
    function spike(x: number, y: number, z: number, w: number, h: number, color: number, lean = 0) {
      spires.add(wx + x * c - z * s, y, wz + x * s + z * c, w, h, color, lean, -a)
    }
    b.origin(wx, 0, wz, -a)
    b.drum(slate, 0, -30, 0, 23, 102)
    b.drum(ivory, 0, 21, 0, 23.7, 2.6)
    b.drum(snow, 0, 22.74, 0, 24, 0.75)
    for (let k = 0; k < 29; k++) {
      const f = (tau * k) / 29,
        x = Math.cos(f) * 22,
        z = Math.sin(f) * 22
      const h = 16 + rand() * 6
      b.rock(k % 4 ? iceColor(k) : glass, x, h - 42, z, 4 + rand() * 4, 43, f)
      if (k % 3) {
        const width = 3 + rand() * 3
        spike(x, h - 19, z, width, 19 + rand() * 6, k % 2 ? glacier : glass, 0.27 * (rand() - 0.5))
        b.drum(glacier, x, h - 43, z, width, 51)
      }
      b.drum(ivory, x, 21.78, z, 2.2, 0.72)
      spike(x, 20.8, z, 1.21, -(2 + rand() * 7), glass)
    }
    for (let k = 0; k < 20; k++) {
      const x = (rand() - 0.5) * 40,
        z = -8 - rand() * 9,
        y = 23
      const h = 4 + rand() * 8
      spike(x, y, z, h * 0.24, h, slate)
      spike(x, y + 0.23 * h, z, h * 0.21, h * 0.83, snow)
    }
    function tower(x: number, z: number, r: number, h: number, royal = false) {
      const y = 23 + h
      b.drum(stone, x, 23 + h / 2, z, r, h)
      for (const v of [23.6, y - 2, y]) {
        b.drum(slate, x, v, z, r * 1.16, 1.15)
        b.drum(ivory, x, v + 0.55, z, r * 1.21, 0.54)
      }
      for (let j = 0; j < 8; j++) {
        const f = (j * tau) / 8,
          dx = Math.sin(f),
          dz = Math.cos(f)
        const px = x + dx * r,
          pz = z + dz * r
        b.drum(
          ivory,
          x + Math.sin(f + 0.393) * r,
          23 + h / 2,
          z + Math.cos(f + 0.393) * r,
          0.24 * r * 0.44,
          h,
        )
        for (let k = 0; k < (royal ? 2 : 1); k++) {
          const cy = y - 7.8 - k * 11
          b.box(slate, px, cy, pz, r * 0.48, 7, 0.52, 0, 0, f)
          b.box(
            (j + k) % 3 ? amber : halo,
            px + dx * 0.31,
            cy,
            pz + dz * 0.31,
            r * 0.31,
            5.98,
            0.16,
            2.4,
            0,
            f,
          )
          b.box(gold, px + dx * 0.42, cy, pz + dz * 0.42, 0.14, 6, 0.2, 0, 0, f)
          b.box(gold, px + dx * 0.42, cy + 0.81, pz + dz * 0.42, r * 0.38, 0.18, 0.2, 0, 0, f)
          for (const sign of [-1, 1])
            b.box(
              ivory,
              px + dx * 0.45 + sign * dz * r * 0.12,
              cy + 3.78,
              pz + dz * 0.45 - sign * dx * r * 0.12,
              0.28,
              2.45,
              0.33,
              0,
              0.46 * sign,
              f,
            )
        }
      }
      spike(x, y + 0.47, z, 1.26 * r, 3.4 * r, glacier)
      for (let l = 0; l < 3; l++) {
        const f = 0.19 + l * 0.21
        b.drum(l === 1 ? gold : ivory, x, y + 0.47 + 3.4 * r * f, z, 1.27 * r * (1 - f), 0.34)
      }
      for (let j = 0; j < 7; j++) {
        const f = (tau * j) / 7
        const dx = Math.sin(f) * r,
          dz = Math.cos(f) * r
        b.beam(
          glass,
          [x + dx * 1.21, y + 0.73, z + dz * 1.21],
          [x + dx * 0.27, y + 2.69 * r, z + dz * 0.27],
          0.14,
          1.51,
        )
      }
      spike(x, y + 2.55 * r, z, 0.38 * r, 1.56 * r, glass)
      b.drum(gold, x, y + 3.43 * r, z, 0.18, r * 1.56)
      b.drum(halo, x, y + 4.12 * r, z, 0.33, 0.92, 3.2)
      for (let j = 0; j < 7; j++) {
        const f = (tau * j) / 7
        b.beam(
          ivory,
          [x + Math.sin(f) * r * 1.26, y + 0.45, z + Math.cos(f) * r * 1.26],
          [x, y + 3.5 * r, z],
          0.21,
        )
      }
    }
    if (!main) {
      // Glacier beacons have their own silhouette and sit between the palace islands.
      tower(-9, -4, 4, 21)
      tower(12, 2, 3, 15)
      b.drum(slate, 1, 27, 4, 6.6, 8)
      for (let j = 0; j < 3; j++) b.drum(j === 1 ? gold : ivory, 1, 31 + j * 0.51, 4, 7 - j * 0.66, 0.52)
      for (let j = 0; j < 7; j++) {
        const f = (tau * j) / 7
        spike(1 + Math.sin(f) * 4.1, 32, 4 + Math.cos(f) * 4.1, 1.51, 7, glass, -0.32 * Math.sin(f))
      }
      spike(1, 32, 4, 4.1, 22, glass)
      for (let j = 0; j < 9; j++) {
        const x = rand() * 25 - 12,
          z = 11 + rand() * 6
        const h = 4 + 8 * rand()
        for (let l = 0; l < 3; l++) {
          spike(x, 23 + h * l * 0.22, z, h * (0.25 - l * 0.044), h * 0.58, slate)
          spike(x, 23 + h * (l * 0.22 + 0.12), z, h * (0.23 - l * 0.044), h * 0.51, snow)
        }
      }
      continue
    }
    tower(0, -6, 8, i % 4 === 0 ? 39 : 34, true)
    for (const side of [-1, 1]) {
      tower(12 * side, -4, 4.2, 29)
      tower(16 * side, 8, 3.05, 16)
      tower(8.3 * side, 12, 2.65, 21)
      b.box(stone, side * 12, 29, 6, 7, 12, 6)
      for (let j = 0; j < 3; j++) b.box(amber, side * 12 + (j - 1) * 1.9, 30, 9.1, 0.7, 4, 0.28, 2)
      b.beam(ivory, [side * 15, 23, 15], [side * 7, 39, 8], 1.17, 0, 1.8)
      b.beam(ivory, [side * 18, 23, 1], [side * 7, 46, -4], 1.46)
    }
    for (const side of [-1, 1]) {
      // Split pennants with embroidered diamond emblems.
      const x = side * 11.4
      b.box(gold, x, 37.5, 12, 4, 0.25, 0.28)
      b.box(0x254179, x, 32.5, 12, 3, 9.8, 0.27)
      for (const k of [-1, 1]) {
        b.box(gold, x + 1.38 * k, 32.5, 12.16, 0.14, 9.8, 0.23)
        b.box(0x254179, x + 0.77 * k, 27.5, 12, 1.46, 2, 0.22, 0.33 * k)
      }
      b.box(gold, x, 32.82, 12.29, 1.78, 1.78, 0.14, 0, 0.785)
      b.box(halo, x, 32.82, 12.47, 1.12, 1.12, 0.15, 1.6, 0.785)
      for (let j = 0; j < 4; j++) {
        b.box(snow, side * (5.6 + j * 0.34), 23.22 + j * 0.4, 15, 2.54, 0.41, 6 - j * 0.64)
      }
    }
    // Cathedral gable, stepped lancet and rose window
    b.box(stone, 0, 33, 5, 15, 20, 18)
    for (const side of [-1, 1]) {
      b.box(slate, side * 4, 46, 5, 1.33, 13, 19, 0, side * 0.72)
      b.box(snow, side * 4.5, 46.52, 5, 1.07, 13, 19.4, 0, side * 0.72)
      for (let k = 0; k < 3; k++) {
        b.box(ivory, side * (3.4 + k * 0.72), 27, 14.5, 0.41, 9, 1)
        b.beam(ivory, [side * (3.4 + k * 0.72), 31, 14.5], [0, 36 + k * 0.67, 14.5], 0.5)
      }
    }
    for (let k = -7; k <= 7; k++)
      b.box(slate, k, 43 + (7 - Math.abs(k)) * 0.45, 13, 1.06, 1 + (7 - Math.abs(k)) * 0.91, 2)
    for (let k = -3; k <= 3; k++) {
      const h = 12 - Math.abs(k) * 1.42
      b.box(k % 2 ? amber : halo, k, 23 + h / 2, 14.1, 0.78, h, 0.35, 1.85)
    }
    for (let j = 0; j < 16; j++) {
      const f = (tau * j) / 16
      b.box(gold, 3.52 * Math.sin(f), 41 + 3.52 * Math.cos(f), 14.32, 1.51, 0.43, 0.65, 0, -f)
      b.box(j % 2 ? amber : halo, 2 * Math.sin(f), 41 + 2 * Math.cos(f), 14.35, 0.61, 2.36, 0.51, 2.2, -f)
    }
    b.box(halo, 0, 41, 14.53, 1.38, 1.38, 0.72, 3, 0.785)
    for (let j = 0; j < 8; j++) {
      const f = (j * tau) / 8
      b.box(ivory, 4 * Math.sin(f), 41 + 4 * Math.cos(f), 14.34, 0.66, 0.66, 0.47, 0, 0.785)
    }
    for (let j = 0; j < 5; j++)
      b.box(ivory, 0, 23.11 + j * 0.19, 19 - j * 0.56, 9 - j * 0.44, 0.26, 6 - j * 0.5)
    b.box(gold, 0, 29, 14.48, 6.68, 0.24, 0.28)
    b.box(gold, 0, 26, 14.48, 6.68, 0.24, 0.28)
    b.box(glass, 0, 48, 14.69, 1.58, 1.58, 0.32, 1.67, 0.785)
    for (let j = 0; j < 8; j++) {
      const f = (j * tau) / 8
      const x = Math.sin(f) * 6.2,
        z = -6 + Math.cos(f) * 6.2
      spike(x, i % 4 === 0 ? 62 : 57, z, 1.34, 10, glass)
    }
  }
  // Hinterland hamlets and snow-covered pine ridges beyond the viaduct.
  for (let j = 0; j < 48; j++) {
    const a = (tau * j) / 48,
      r = 211 + rand() * 24
    const s = Math.sin(a),
      c = Math.cos(a),
      y = 14 + rand() * 22
    b.origin(r * s, 0, -r * c, -a)
    b.rock(slate, 0, y - 56, 0, 31, 59, a)
    b.rock(ivory, 0, y - 8, 0, 26, 11, a)
    b.drum(stone, 0, y - 26, 0, 19, 53)
    b.drum(snow, 0, y + 0.56, 0, 19.25, 0.68)
    for (let k = 0; k < 11; k++) {
      const x = rand() * 30 - 15,
        z = rand() * 27 - 12,
        h = 6 + rand() * 13
      const base = y - 3
      for (let l = 0; l < 3; l++) {
        const px = (r - z) * s + x * c,
          pz = -(r - z) * c + x * s
        spires.add(px, base + l * h * 0.24, pz, h * (0.24 - 0.046 * l), h * 0.61, 0x103953)
        spires.add(px, base + (l * 0.24 + 0.12) * h, pz, h * (0.214 - 0.046 * l), h * 0.55, snow)
      }
    }
    if (j % 3 === 0) continue
    for (let k = 0; k < 3; k++) {
      const x = (k - 1) * 8.71,
        h = 6 + rand() * 5
      b.box(0x283054, x, y + h / 2 - 2, 10, 7, h + 4, 8)
      b.box(stone, x, y + h + 1.1, 10, 4.51, 4.51, 7.7, 0, 0.785)
      for (const sign of [-1, 1]) {
        b.box(amber, x + sign * 1.57, y + h - 2.7, 14, 1.36, 2.97, 0.3, 2.44)
        b.box(snow, x + sign * 2, y + h + 1.9, 10, 0.72, 6.24, 9, 0, sign * 0.76)
      }
      b.box(slate, x + 1.9, y + h + 1.68, 10, 1.36, 6, 1.47)
      b.box(snow, x + 1.9, y + h + 4.72, 10, 1.69, 0.48, 1.76)
      b.box(gold, x, y + h - 1.12, 14.26, 7, 0.19, 0.34)
    }
  }
  b.build(root)
  root.traverse((n) => {
    if (n instanceof T.InstancedMesh) n.material = mat
  })
  spires.build(root, mat)
  // Distance-stabilized rune lamp shader: prevents distant castle/bridge lights from strobing when camera moves
  const runeLampMat = new T.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAtten;
      void main() {
        #ifdef USE_INSTANCING_COLOR
          vColor = instanceColor;
        #else
          vColor = vec3(0.4, 0.85, 1.0);
        #endif
        vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vAtten = mix(0.72, 1.0, smoothstep(155.0, 45.0, length(mvPos.xyz)));
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAtten;
      void main() {
        vec3 col = vColor;
        float peak = max(col.r, max(col.g, col.b));
        if (peak > 0.94) {
          float damped = 0.94 + (peak - 0.94) * vAtten * 0.28;
          col *= damped / peak;
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  })
  const lights = new T.InstancedMesh(
    new T.BoxGeometry(0.95, 0.95, 0.38),
    runeLampMat,
    lamps.length,
  )
  lamps.forEach((m, i) => lights.setMatrixAt(i, m))
  runes.add(lights)

  const col = new T.Color()
  function update(age: number, strength: number) {
    const m = lights
    phases.forEach((phase, i) => {
      const v = age - phase
      const glow = v < 0 || v > 1 ? 0 : strength * Math.sin(v * Math.PI) ** 2
      m.setColorAt(i, col.setRGB(0.16 + glow * 0.45, 0.56 + glow * 0.85, 0.88 + glow * 0.95))
    })
    m.instanceColor!.needsUpdate = true
  }
  return { root, runes, update, peaks: mountains(rand, mat) }
}
