import * as T from 'three'
import { R, TAU, spacing, throat, wrap, length, track, squeeze, isNoSqueezeZone } from '../../game'
import { Foundry, align, metal } from './foundry'

function mould() {
  const a = new Foundry()
  const count = 14
  const step = TAU / count
  for (let i = 0; i < count; i++) {
    const t = i * step
    // Fixed outer toroid holding the blade motors, split to keep the sky visible.
    const root = [0, 0, 0]
    a.arc(t, step - 0.018, R + 1.45, 0.67, 0, 1.28, 0x263550, root)
    a.arc(t, step - 0.025, R + 1.56, 0.31, 0.695, 0.12, 0x849cb4, root)
    a.arc(t, step - 0.052, R + 1.68, 0.067, 0.778, 0.058, 0xff8836, [0, 0, 1])
    a.arc(t, 0.11, R + 1.04, 1.36, 0, 1.86, 0x122139, root)
    a.arc(t, 0.074, R + 1.22, 0.99, 0.978, 0.16, 0x6c809b, root)
    a.arc(t, 0.052, R + 1.33, 0.75, 1.07, 0.105, 0x263550, root)
    a.arc(t, 0.028, R + 1.48, 0.45, 1.14, 0.06, 0xff693c, [0, 0, 2])
    for (const sign of [-1, 1]) {
      a.arc(t + sign * 0.068, 0.024, R + 1.38, 0.86, 0.079, 1.42, 0xb0c3d2, root)
      a.arc(t + sign * 0.125, 0.079, R + 1.33, 0.56, 0.06, 1.45, 0x344557, root)
      a.arc(t + sign * 0.125, 0.064, R + 1.44, 0.32, 0.827, 0.08, 0x101c33, root)
      a.arc(t + sign * 0.125, 0.042, R + 1.55, 0.092, 0.876, 0.028, 0xff9d49, [0, 0, 1])
      for (let k = 0; k < 3; k++)
        a.arc(t + sign * (0.18 + k * 0.016), 0.008, R + 1.395, 0.74, 0.695, 0.17, 0x657587, root, 0.015)
    }
    // Open hydraulic fork. Inner ends retract with the field, outer ends stay on the stator.
    a.arc(t, 0.097, R + 0.39, 1.15, 0, 0.88, 0x19334c, [2, 0, 0], 0.007)
    a.arc(t, 0.044, R + 0.41, 1.13, 0.48, 0.1, 0x607794, [2, 0, 0], 0.007)
    for (const side of [-1, 1]) {
      a.arc(t + side * 0.066, 0.019, R + 0.41, 1.12, 0, 0.51, 0x9ca9be, [2, 0, 0], 0.007)
      a.arc(t + side * 0.068, 0.009, R + 0.42, 1.1, 0.27, 0.04, 0xffb447, [2, 0, 1], 0.007)
    }
    // Overlapping iris leaves, with two faces and high contrast leading teeth.
    const leaf = [1, 0, 0]
    // As the iris closes these vanes telescope between staggered sleeves.
    // Radii at the root and at the tip have different compression weights.
    const middle = [0.66, 0, 0],
      outer = [0.33, 0, 0]
    a.arc(t - 0.13, 0.26, R + 0.83, 0.41, 0, 0.38, 0x25344b, middle, 0.036)
    a.arc(t - 0.14, 0.19, R + 0.845, 0.36, 0.216, 0.055, 0x556c82, middle, 0.035)
    a.arc(t - 0.14, 0.16, R + 0.888, 0.29, 0.249, 0.045, 0x12243c, middle, 0.035)
    for (let k = 0; k < 5; k++) {
      a.arc(
        t - 0.204 + 0.031 * k,
        0.012,
        R + 0.9,
        0.258,
        0.285,
        0.041,
        k === 0 ? 0xff8a41 : 0x536681,
        [0.66, 0, k === 0 ? 1 : 0],
        0.027,
      )
    }
    a.arc(t - 0.085, 0.178, R + 0.92, 0.52, -0.27, 0.29, 0x192841, outer, 0.06)
    a.arc(t - 0.089, 0.116, R + 0.92, 0.45, -0.1, 0.16, 0x41546b, outer, 0.061)
    a.arc(t - 0.141, 0.009, R + 0.97, 0.355, -0.003, 0.068, 0xff8441, [0.33, 0, 1], 0.06)
    a.arc(t, step * 0.94, R + 0.26, 0.73, 0, 1.53, 0x152437, leaf, 0.04)
    a.arc(t, step * 0.84, R + 0.29, 0.65, 0.81, 0.18, 0x667a94, leaf, 0.04)
    a.arc(t, step * 0.75, R + 0.33, 0.52, 0.93, 0.1, 0x293a53, leaf, 0.036)
    a.arc(t - 0.037, step * 0.43, R + 0.38, 0.34, 0.996, 0.07, 0xf45434, leaf, 0.022)
    a.arc(t + 0.031, step * 0.45, R + 0.81, 0.06, 1.004, 0.07, 0xffbe59, [1, 0, 1], 0.005)
    a.arc(t, step * 0.92, R + 0.18, 0.144, 0, 1.82, 0xff341e, [1, 0, 1])
    a.arc(t, step * 0.55, R + 0.164, 0.06, 0, 0.78, 0xffc260, [1, 0, 2])
    for (let k = 0; k < 3; k++) {
      a.arc(t + 0.078 + k * 0.043, 0.015, R + 0.4, 0.3, 1.014, 0.06, 0xffdd82, [1, 0, 2], 0.016)
    }
  }
  return a.geometry()
}

export function irises(uniforms) {
  const geometry = mould()
  const data = new T.InstancedBufferAttribute(new Float32Array(track.bands * 2), 2).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('aperture', data)
  const material = metal(
    uniforms,
    /* glsl */ `
    attribute vec2 aperture;
    uniform float radius,time;
    void main(){
      float radius0=length(position.xy);
      float f=control.x;
      if(f>1.5)f=1.-smoothstep(radius+.47,radius+1.45,radius0);
      else if(f==.66)f=mix(.98,.65,smoothstep(radius+.9,radius+1.14,radius0));
      else if(f==.33)f=mix(.73,.31,smoothstep(radius+.98,radius+1.30,radius0));
      float compression=aperture.x*f;
      float spin=compression*.048;
      vec2 p=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*position.xy;
      p*=1.-compression/radius0;
      vec4 eye=modelViewMatrix*instanceMatrix*vec4(p,position.z,1.);
      viewPoint=-eye.xyz;
      float lamp=.5+.5*cos(atan(position.y,position.x)*7.-time*7.);
      glow=control.z>1.5?.66+lamp:control.z;
      paint=color;
      visibility=aperture.y;
      gl_Position=projectionMatrix*eye;
    }`,
  )
  const mesh = new T.InstancedMesh(geometry, material, track.bands)
  mesh.name = 'Heliostat / adaptive iris'
  mesh.frustumCulled = false
  const slots = Array.from({ length: track.bands }, (_, i) => {
    const s = throat + i * spacing
    return { s, matrix: align(s) }
  })
  function update(g, p) {
    mesh.visible = Boolean(g.combat || (g.rules ?? 1) >= 2)
    if (!mesh.visible) return
    let n = 0
    for (const { s, matrix } of slots) {
      if (isNoSqueezeZone(s)) continue
      const d = Math.abs(wrap(s - p.s + length / 2) - length / 2)
      if (d > 156) continue
      mesh.setMatrixAt(n, matrix)
      data.setXY(n, squeeze(s, g.time), 1 - T.MathUtils.smoothstep(d, 102, 156))
      n++
    }
    mesh.count = n
    data.needsUpdate = mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, update }
}
