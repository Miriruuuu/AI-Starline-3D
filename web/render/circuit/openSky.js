import { fracture } from './fracture'
import * as T from 'three'
import { isRiftTrack, R, TAU, length, openSkyRange, wrap } from '../../game'
import { Foundry, align, metal } from './foundry'

// Heavy fractured stabilization ring mounted flush at both open-sky tube ends (s0 & s1).
function portalMould() {
  const f = new Foundry()
  const count = 8
  const step = TAU / count
  for (let i = 0; i < count; i++) {
    const a = i * step
    // Primary dark titanium collar segments (thick industrial hull)
    f.arc(a, step - 0.04, R + 0.14, 1.15, 0, 2.2, 0x16243b, [0, 0, 0])
    f.arc(a, step - 0.07, R + 0.36, 0.68, 1.12, 0.36, 0x5c7694, [0, 0, 0])
    f.arc(a, step - 0.07, R + 0.36, 0.68, -1.12, 0.36, 0x5c7694, [0, 0, 0])
    // Inner glowing cyan containment rim facing the void cut
    f.arc(a, step - 0.05, R + 0.02, 0.18, 0, 2.35, 0x46efff, [0, 0, 1.15])
    // Outer heavy stabilization pylons + amber hazard strobes
    f.arc(a, 0.19, R + 1.25, 1.45, 0, 1.75, 0x223450, [0, 0, 0])
    f.arc(a, 0.11, R + 1.45, 1.15, 0.92, 0.24, 0x8ea6be, [0, 0, 0])
    f.arc(a, 0.07, R + 2.55, 0.26, 0, 1.05, 0xff9a3c, [0, 0, 1.65])
    for (const side of [-1, 1]) {
      f.arc(a + side * 0.14, 0.042, R + 1.05, 0.82, 0, 1.9, 0x88a2bd, [0, 0, 0])
      f.arc(a + side * 0.25, 0.032, R + 0.82, 0.24, 1.22, 0.14, 0x62f4ff, [0, 0, 1.25])
    }
  }
  return f.geometry()
}

// Heavy 4-quadrant docking gantry brackets guiding re-entry (thick industrial framing).
function dockingMould() {
  const f = new Foundry()
  const count = 4
  const step = TAU / count
  for (let i = 0; i < count; i++) {
    const a = i * step + Math.PI * 0.25
    // Thick beveled titanium gantry bracket
    f.arc(a, 0.66, R + 0.26, 1.05, 0, 1.45, 0x162740, [1, 0, 0])
    f.arc(a, 0.56, R + 0.72, 0.56, 0.74, 0.28, 0x5c7a98, [1, 0, 0])
    f.arc(a, 0.56, R + 0.72, 0.56, -0.74, 0.28, 0x435c78, [1, 0, 0])
    // Bright inner cyan alignment rail
    f.arc(a, 0.62, R + 0.06, 0.22, 0, 1.58, 0x4df2ff, [1, 0, 1.35])
    // Center structural rib + outer beacon fin
    f.arc(a, 0.1, R + 1.28, 0.95, 0, 1.05, 0x2a405e, [1, 0, 0])
    f.arc(a, 0.055, R + 2.18, 0.22, 0, 0.62, 0xffaa44, [1, 0, 1.6])
    // Twin bracket end-clamps
    for (const side of [-1, 1]) {
      f.arc(a + side * 0.34, 0.058, R + 0.18, 1.22, 0, 1.28, 0x9cb8d0, [1, 0, 0])
      f.arc(a + side * 0.34, 0.036, R + 1.38, 0.24, 0, 0.78, 0x7ef8ff, [1, 0, 1.55])
    }
  }
  return f.geometry()
}

// Curved fractured collar debris arc, centered around +X at radius R so outward +X translation
// always pushes it strictly OUTSIDE the open-sky flight corridor (never blocks the player's view).
function debrisMould() {
  const f = new Foundry()
  const span = 0.52 // ~30 deg fractured arc segment
  f.arc(0, span, R + 0.35, 0.78, 0, 1.45, 0x1c2e48, [0, 0, 0])
  f.arc(0, span * 0.86, R + 0.64, 0.48, 0.76, 0.24, 0x627c98, [0, 0, 0])
  f.arc(0, span * 0.86, R + 0.64, 0.48, -0.76, 0.24, 0x485f7a, [0, 0, 0])
  f.arc(0, span * 0.65, R + 1.12, 0.42, 0, 0.95, 0x263a56, [0, 0, 0])
  // Fractured glowing conduit tips at both broken ends
  f.arc(-span * 0.48, 0.048, R + 0.48, 0.56, 0, 1.22, 0x48ecff, [0, 0, 1.4])
  f.arc(span * 0.48, 0.042, R + 0.48, 0.44, 0.14, 0.98, 0xff8a36, [0, 0, 1.4])
  f.arc(0, span * 0.92, R + 0.22, 0.1, 0, 1.3, 0x35c9ff, [0, 0, 0.85])
  return f.geometry()
}

export function openSkyLandmarks(uniforms) {
  const group = new T.Group()
  const [s0, s1] = openSkyRange()
  if (s1 <= s0) {
    return {
      group,
      update() {},
    }
  }

  const instMeta = /* glsl */ `
    attribute vec3 markFX;
    uniform float time;
    void main(){
      vec2 xy=position.xy;
      if(control.x>.5){
        float a=markFX.y*time;
        xy=mat2(cos(a),sin(a),-sin(a),cos(a))*xy;
      }
      vec4 eye=modelViewMatrix*instanceMatrix*vec4(xy,position.z,1.);
      viewPoint=-eye.xyz;
      float pulse=control.z>1.2?(.82+.32*sin(time*5.5+markFX.z)):1.;
      glow=control.z*pulse;
      paint=color;
      visibility=markFX.x;
      gl_Position=projectionMatrix*eye;
    }`

  function makeBatch(geometry, items) {
    const fx = new T.InstancedBufferAttribute(new Float32Array(items.length * 3), 3).setUsage(
      T.DynamicDrawUsage,
    )
    geometry.setAttribute('markFX', fx)
    const mat = metal(uniforms, instMeta)
    const mesh = new T.InstancedMesh(geometry, mat, items.length)
    mesh.frustumCulled = false
    group.add(mesh)
    return { mesh, fx, items }
  }

  // 1. Two heavy fractured stabilization portals at s0 & s1
  const portalItems = [
    { s: s0, matrix: align(s0), spin: 0, phase: 0, maxDist: 280 },
    { s: s1, matrix: align(s1), spin: 0, phase: 1.5, maxDist: 310 },
  ]
  const rift = isRiftTrack() ? fracture(uniforms, s0) : null
  if (rift) {
    group.add(rift.group)
    portalItems.shift()
  }
  const portals = makeBatch(portalMould(), portalItems)

  // 2. Three progressive heavy docking gantries before s1 (46 m -> 16 m)
  const dockSpecs = [
    { offset: 46, scale: 1.36, spin: 0.22, phase: 0.0 },
    { offset: 31, scale: 1.19, spin: -0.28, phase: 1.4 },
    { offset: 16, scale: 1.06, spin: 0.34, phase: 2.8 },
  ]
  const dockItems = dockSpecs
    .filter((d) => s1 - d.offset > s0 + 20)
    .map((d) => {
      const m = align(s1 - d.offset)
      m.multiply(new T.Matrix4().makeScale(d.scale, d.scale, 1))
      return { s: s1 - d.offset, matrix: m, spin: d.spin, phase: d.phase, maxDist: 270 }
    })
  const docks = dockItems.length ? makeBatch(dockingMould(), dockItems) : null

  // 3. Sparse curved fractured tube collar arcs strictly OUTSIDE the flight void (r >= R + 16 m)
  const debrisItems = []
  let idx = 0
  for (let s = s0 + (rift ? 170 : 68); s < s1 - 85; s += 92) {
    for (const side of [-1, 1]) {
      const ang = (idx * 1.48 + (side > 0 ? 0.42 : Math.PI + 0.42)) % TAU
      const m = align(s)
      // Translate strictly along +X (outward radial of the arc) so debris sits at R + 16..22 m
      const outward = (rift ? 32 : 16) + (idx % 3) * 3.0
      const place = new T.Matrix4()
        .makeRotationZ(ang)
        .multiply(new T.Matrix4().makeTranslation(outward, 0, 0))
        .multiply(new T.Matrix4().makeRotationX(0.22 * side))
        .multiply(new T.Matrix4().makeRotationY(0.18 * (idx % 2 === 0 ? 1 : -1)))
      m.multiply(place)
      debrisItems.push({ s, matrix: m, spin: 0, phase: idx * 1.1 + side, maxDist: 260 })
    }
    idx++
  }
  const debris = debrisItems.length ? makeBatch(debrisMould(), debrisItems) : null

  const batches = [portals, docks, debris].filter(Boolean)

  function update(p, g) {
    rift?.update(wrap(p.s))
    for (const b of batches) {
      if (g.stars && b !== debris) {
        b.mesh.visible = false
        continue
      }
      let n = 0
      for (const item of b.items) {
        const d = wrap(item.s - p.s + length * 0.5) - length * 0.5
        if (d < -25 || d > item.maxDist) continue
        const vis =
          (1 - T.MathUtils.smoothstep(d, item.maxDist - 60, item.maxDist)) * T.MathUtils.smoothstep(d, -22, -4)
        if (vis <= 0.003) continue
        b.mesh.setMatrixAt(n, item.matrix)
        b.fx.setXYZ(n, vis, item.spin, item.phase)
        n++
      }
      b.mesh.count = n
      b.mesh.visible = n > 0
      if (n) {
        b.mesh.instanceMatrix.needsUpdate = true
        b.fx.needsUpdate = true
      }
    }
  }

  return { group, update }
}
