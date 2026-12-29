import * as T from 'three'
import { Rig } from './rig'
import { joint, metal, lit, type V } from './workshop'
import { seat } from './fitting'
import type { CraftSpec } from './poses'

export const LUNA_SPEC: CraftSpec = {
  id: 'luna',
  code: 'LUNA',
  name: '月神摇篮',
  category: '奇幻',
  pose: 'cloud_ride',
  tagline: '星河入梦 · 穿环时月相圆满',
  uprightRace: true,
  previewYaw: -0.28,
  previewPitch: 0.06,
}
const gilt = metal(0xffbc4a, 0.52),
  honey = 0xb85c27,
  gleam = lit(0xffe99c, 0.75),
  pearl = lit(0xfff8e1)
const r = 1.34,
  start = 1.09,
  end = 5.83,
  axis = (start + end) * 0.5 - Math.PI
const cx = 0.57 * Math.cos(axis),
  cy = 0.57 * Math.sin(axis)
const inner = Math.hypot(r * Math.cos(start) - cx, r * Math.sin(start) - cy)
const edge = Math.atan2(r * Math.sin(start) - cy, r * Math.cos(start) - cx)
// The two arcs share their horns. Sweep a beveled section between matching arc fractions.
function point(t: number, w: number, z: number): V {
  const a = start + (end - start) * t,
    b = edge + 2 * (Math.PI + axis - edge) * t
  return [
    r * Math.cos(a) * (1 - w) + (cx + inner * Math.cos(b)) * w,
    r * Math.sin(a) * (1 - w) + (cy + inner * Math.sin(b)) * w,
    z * (0.13 + 0.87 * Math.pow(Math.max(0, Math.sin(t * Math.PI)), 0.53)),
  ]
}
function enamel(rig: Rig, parent: T.Group) {
  const shell = rig.part(),
    pos: number[] = [],
    uv: number[] = []
  const stops = [
    [0, 0.082],
    [0.06, 0.151],
    [0.11, 0.163],
    [0.165, 0.153],
    [0.19, 0.135],
    [0.81, 0.135],
    [0.835, 0.153],
    [0.89, 0.163],
    [0.94, 0.151],
    [1, 0.082],
  ]
  const paint = [honey, gilt, gleam, gilt, 0x1c225e, gilt, gleam, gilt, honey]
  for (let i = 0; i < 64; i++) {
    const t = i / 64,
      u = (i + 1) / 64
    for (const s of [-1, 1]) {
      const w = s === 1 ? 0 : 1
      shell.quad(gilt, point(t, w, 0.082), point(u, w, 0.082), point(u, w, -0.082), point(t, w, -0.082))
      for (let j = 0; j < 9; j++) {
        const [a, h] = stops[j],
          [b, k] = stops[j + 1]
        if (j === 4) {
          for (const [x, y] of [
            [t, 0],
            [u, 0],
            [u, 1],
            [t, 0],
            [u, 1],
            [t, 1],
          ]) {
            pos.push(...point(x, 0.19 + 0.62 * y, s * 0.135))
            uv.push(x, y)
          }
        } else
          shell.quad(paint[j], point(t, a, h * s), point(u, a, h * s), point(u, b, k * s), point(t, b, k * s))
      }
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 18; i++) {
      const t = 0.08 + i * 0.046
      const p = point(t, 0.5 + 0.19 * Math.sin(i * 2.22), 0.151 * s)
      const size = i % 3 ? 0.022 : 0.068
      shell.star(i % 3 ? pearl : gleam, p, size, 4, 0.29)
      if (!(i % 3)) shell.ring(gilt, p, size * 0.68, 0.009)
    }
    for (const t of [0.28, 0.5, 0.72]) {
      const p = point(t, 0.5, s * 0.179)
      shell.star(gilt, p, 0.158, 4, 0.37)
      shell.gem(honey, p, [0.079, 0.104, 0.034])
      shell.gem(lit(0x74f7ff), [p[0], p[1], p[2] + s * 0.028], [0.053, 0.078, 0.038])
    }
  }
  shell.mount(parent)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: rig.surface.uniforms,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;uniform float uTime,uPower,uFlash;
 void main(){
 float x=v.x*29.-uTime*.67,y=v.y-.5+.17*sin(x)+.09*sin(2.1*x+uTime);
 float veil=exp(-8.*y*y);
 float streak=exp(-85.*pow(abs(y+.06*sin(x*2.8)),2.));
 vec3 c=mix(vec3(.016,.013,.118),vec3(.21,.078,.63),veil);
 c+=vec3(.08,.57,.86)*streak*(.54+.39*cos(x*.72)+uPower*.32);
 vec2 p=v*vec2(118.,10.)-vec2(uTime*2.,0.);
 float star=fract(sin(dot(floor(p),vec2(11.93,65.7)))*4375.17);
 c+=smoothstep(.82,1.,star)*(1.-smoothstep(.01,.22,length(fract(p)-.5)))*vec3(.9,.87,1.);
 c+=uFlash*vec3(.18,.26,.28);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
  })
  parent.add(new T.Mesh(geo, material))
}

export function createLunaCraft(accent: number) {
  const rig = new Rig(LUNA_SPEC, accent),
    moon = joint(rig.group, 0, 1.18, -0.16)
  enamel(rig, moon)
  const cushion = rig.part()
  cushion.bulb([gilt, 0x523675, 0xa56ca1, 0xffcee4], [0.067, -0.832, 0.201], [0.373, 0.104, 0.265], 16, 6)
  cushion.ring(gleam, [0.067, -0.84, 0.201], 0.259, 0.018, 'xz')
  cushion.mount(moon)
  const pendants = [0, 0.061, 0.93].map((t, i) => {
    const pivot = joint(moon, ...point(t, 0.5, 0)),
      h = rig.part(),
      d = [0.665, 0.365, 0.338][i],
      size = i ? 0.103 : 0.192
    h.tube(gilt, [0, 0, 0], [0, -d, 0], 0.012)
    for (let k = 0; k < 4; k++) h.gem(k % 2 ? gleam : gilt, [0, (-d * k) / 4, 0], [0.029, 0.044, 0.029])
    h.ring(gilt, [0, -d, 0], size * 0.8, 0.018)
    h.star(gilt, [0, -d, 0], size, 5, 0.47)
    for (const s of [-1, 1]) h.star(gleam, [0, -d, 0.017 * s], size * 0.77, 5, 0.43)
    h.gem(lit(i ? 0xfffaff : accent), [0, -d, 0], [size * 0.32, size * 0.37, 0.053])
    h.mount(pivot)
    const socket = rig.mark(pivot, [0, -d, 0])
    rig.shine(socket, 0xffda60, size * 3, 0.45, 1.2)
    const dust = rig.dust(socket, 'star', 0xffda73, 4, 0.092, 0.88, 0.51, -0.23, 0.65)
    return { pivot, dust }
  })
  const trails = [0.38, 0.59].map((t, i) => {
    const p = rig.mark(moon, point(t, 0.5, -0.16))
    rig.shine(p, 0x7dafff, 0.46, 0.51)
    return rig.ribbon(p, 'silk', i ? 0xffc475 : 0x95afff, 0.068, 5, 0.55)
  })
  rig.spill(moon, [-0.62, 0, 0.19], 0xffc267, 1.48, 1.25)
  rig.spill(moon, [0.56, -0.74, 0.21], 0x958aff, 1.14, 0.94)
  const fullness = { value: 0 }
  const halo = new T.Mesh(
    new T.PlaneGeometry(3, 3),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: T.AdditiveBlending,
      uniforms: { uFlash: fullness },
      vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;uniform float uFlash;
 void main(){float r=length(p);float d=abs(r-1.34);
 float a=.16*(1.-smoothstep(.96,1.34,r))+.48*exp(-13.*d)+.92*exp(-90.*d);
 gl_FragColor=vec4(mix(vec3(.38,.58,1.),vec3(1.,.81,.37),smoothstep(1.,1.34,r)),a*uFlash);
 #include <colorspace_fragment>
 }`,
    }),
  )
  moon.add(halo)
  rig.animate = ({ time, menu, preview, charge }) => {
    const { phase, bank, power, gate, flow } = rig
    moon.position.y = 1.18 + 0.043 * Math.sin(2 * time)
    moon.rotation.x = -0.21 * power
    moon.rotation.z = 0.042 * Math.sin(phase * 0.72) - 0.09 * bank
    fullness.value = preview ? power * 0.83 : Math.min(1, charge * 2.2)
    halo.visible = fullness.value > 0.01
    halo.scale.setScalar(1 + 0.09 * (1 - gate))
    pendants.forEach(({ pivot, dust }, i) => {
      pivot.rotation.z = 0.21 * Math.sin(2.32 * time + 0.71 * i) - bank * 0.53
      pivot.rotation.x = 0.12 * Math.sin(phase + i) + 0.52 * flow + 0.39 * power
      dust.rate = menu ? 1.5 : 4 + 10 * power
      if (rig.passed) dust.burst = 3
    })
    for (const tail of trails) {
      tail.width = 0.048 + 0.055 * power
      tail.alpha = 0.35 + 0.29 * power
    }
  }
  const hip = new T.Vector3()
  rig.applyPilotTransform = (anchor, ctx, skin) => {
    hip.set(0.067, -0.61, 0.285).applyQuaternion(moon.quaternion).add(moon.position)
    seat(anchor, skin, hip.toArray(), 0.49, 0.04 + rig.power * 0.1)
    skin.pieces.head.rotation.y = ctx.menu ? -0.13 : -0.37
  }
  return rig
}
