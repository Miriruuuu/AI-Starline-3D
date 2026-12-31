import * as T from 'three'
import { TAU, wrap, zoneOf } from '../../game'
import { align, Foundry, metal } from './foundry'
import { pathGLSL } from './path'
import { noiseGLSL, quads } from './flow'

const night = 0x0c1932,
  steel = 0x536789,
  edge = 0x9eafc8,
  enamel = 0xe2eff5,
  brass = 0xd67433
const plasma = 0x38ebff,
  warm = 0xff9d37,
  lit = [0, 0, 1.6],
  pulse = [1, 0, 1.4]

// Structural yoke, induction coil and iris. The three bores stay outside
// the physics envelope, including the full depth of each extrusion.
function rotor(stage, r) {
  const f = new Foundry()
  const n = [12, 18, 12][stage],
    step = TAU / n
  const rail = (d, h, z, w, c, m) => f.arc(0, TAU, r + d, h, z, w, c, m)
  rail(0.38, 0.72, 0, 1.95, night)
  rail(0.58, 0.21, 1.02, 0.2, plasma, lit)
  rail(1.56, 0.52, -0.82, 0.76, steel)
  rail(2.42, 0.19, -0.09, 1.24, edge)
  for (let i = 0; i < n; i++) {
    const a = step * i
    const part = (offset, span, d, h, z, w, c, m, skew = 0) =>
      f.arc(a + step * offset, step * span, r + d, h, z, w, c, m, step * skew)
    part(0, 0.9, 0.88, 1.48, 0, 2.65, steel)
    part(0, 0.83, 0.98, 1.27, 1.37, 0.22, night)
    part(0, 0.73, 1.26, 0.55, 1.51, 0.13, plasma, pulse)
    part(0.45, 0.085, 0.14, 2.63, 0.23, 3.12, edge)
    part(0.45, 0.052, 0.6, 1.84, 1.84, 0.23, night)
    part(0.45, 0.025, 0.82, 1.28, 2, 0.16, warm, lit)
    if (stage === 0) {
      // Forked thruster pods with louvres, heat sinks and amber running lights.
      part(0, 0.62, 2.3, 3.9, 0, 4.2, night, undefined, 0.08)
      part(0, 0.52, 5.8, 0.63, 0.3, 4.5, edge, undefined, 0.06)
      for (const side of [-1, 1]) {
        part(side * 0.212, 0.127, 1.87, 4.3, 0.53, 4.9, enamel, undefined, 0.09)
        part(side * 0.212, 0.077, 2.32, 2.62, 3.02, 0.25, steel, undefined, 0.06)
        part(side * 0.212, 0.04, 2.56, 2, 3.17, 0.1, warm, lit, 0.053)
        part(side * 0.35, 0.036, 2.34, 3.1, 0.14, 2.57, brass, undefined, 0.075)
      }
      for (let j = 0; j < 6; j++) part(0.044, 0.24, 2.58 + 0.51 * j, 0.27, 2.26, 0.69, j % 2 ? steel : edge)
      for (let j = 0; j < 4; j++) part(0.036, 0.21, 6.5 + j * 0.31, 0.15, -0.4, 2.8, steel)
      part(0.04, 0.18, 6.45, 0.55, -0.52, 0.9, plasma, lit)
      part(0.045, 0.12, 6.7, 1.8, -0.7, 0.72, plasma, pulse)
    } else if (stage === 1) {
      for (let j = 0; j < 8; j++) {
        const u = (j - 3.5) * 0.097
        part(u, 0.064, 1.07, 2.85, 0.14, 3.27, j === 0 || j === 7 ? enamel : brass, undefined, 0.12)
        part(u, 0.031, 1.22, 2.42, 1.83, 0.11, plasma, pulse, 0.105)
      }
      part(0.09, 0.77, 3.93, 0.24, 0.11, 1.1, night)
      part(0.09, 0.64, 4.21, 0.09, 0.14, 0.87, plasma, lit)
    } else {
      part(-0.04, 0.71, 1.94, 2.78, 0.27, 2.46, enamel, undefined, -0.16)
      part(-0.06, 0.59, 2.21, 2.21, 1.6, 0.33, night, undefined, -0.12)
      part(-0.05, 0.37, 2.46, 1.59, 1.84, 0.17, plasma, pulse, -0.105)
      for (let j = 0; j < 7; j++) part((j - 3) * 0.11, 0.052, 0, 0.44, 0, 1.6, j === 3 ? warm : plasma, lit)
    }
  }
  return f.geometry()
}

function tractor(uniforms) {
  const g = new T.InstancedBufferGeometry()
  const xyz = [],
    idx = []
  for (let i = 0; i <= 64; i++) {
    for (const side of [-1, 1]) xyz.push(i / 64, side, 0)
    const k = 2 * i
    if (i < 64) idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
  }
  g.instanceCount = 48
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setIndex(idx)
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    blending: T.AdditiveBlending,
    vertexShader: /* glsl */ `
 ${pathGLSL}
 ${noiseGLSL}
 uniform float at,time;
 uniform vec2 openSky;
 varying vec3 flow;
 varying float fade;
 void main(){
   float i=float(gl_InstanceID),u=position.x;
   float ahead=112.*u;
   float a=i*6.283185/48.+.54*u+.24*time;
   float r=14.+20.*smoothstep(0.,55.,ahead)+8.*u*u;
   float w=mod(i,4.)==0.?1.3:.36;
   vec2 n=axis(a);
   vec2 xy=n*r+vec2(-n.y,n.x)*position.y*w;
   float s=openSky.y-ahead;
   vec4 p=viewMatrix*vec4(pointOnPath(s,xy),1.);
   flow=vec3(u,position.y,i);
   fade=smoothstep(1.,8.,-p.z)*(1.-smoothstep(245.,345.,openSky.y-at));
   gl_Position=projectionMatrix*p;
 }`,
    fragmentShader: /* glsl */ `
 uniform float time;
 varying vec3 flow;
 varying float fade;
 void main(){
   float t=flow.x,y=abs(flow.y);
   float power=pow(.5+.5*cos(16.*t+8.*time+.65*flow.z),6.);
   float a=(.16+.64*power)*(1.-smoothstep(.62,1.,t))*(1.-y);
   gl_FragColor=vec4(mix(vec3(.06,.38,1.),vec3(.28,1.,.91),power),a*fade);
 }`,
  })
  const m = new T.Mesh(g, mat)
  m.frustumCulled = false
  m.renderOrder = 2
  return m
}

// A projected 4.8 m aperture with four moving navigation marks.
function target(uniforms, s) {
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: /* glsl */ `
 varying vec2 q;
 void main(){
   q=position.xy;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
    fragmentShader: /* glsl */ `
 varying vec2 q;
 uniform vec4 capture;
 uniform float time,at;
 uniform vec2 openSky;
 void main(){
   float r=length(q),a=atan(q.y,q.x),d=openSky.y-at;
   float mark=step(.56,cos(a*4.));
   float radial=abs(r-4.8);
   float core=1.-smoothstep(.09,.16+fwidth(r),radial);
   float halo=exp(-radial*1.7);
   float beam=exp(-abs(r-13.6)*1.3);
   float spokes=pow(max(0.,cos(a*36.-time*3.)),9.)*exp(-abs(r-12.2));
   float sweep=exp(-abs(r-5.-7.*fract(-time*.82))*3.)*mark;
   float chevron=exp(-abs(r-6.2-abs(sin(2.*a))*4.+.46*sin(time*5.))*5.)*step(.92,cos(4.*a));
   vec3 c=mix(vec3(.1,.72,1.),vec3(1.,.66,.15),capture.x);
   vec3 light=c*(core*(.41+mark)+halo*.57+.84*chevron+.29*sweep)+vec3(.05,.64,1.)*(beam+spokes);
   float fade=smoothstep(-2.,6.,d)*(1.-smoothstep(215.,325.,d));
   gl_FragColor=vec4(light,fade);
 }`,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(32, 32), mat)
  mesh.applyMatrix4(align(s))
  mesh.renderOrder = 3
  return mesh
}

export function orbitalDock(base) {
  const zone = zoneOf('open-sky')
  if (zone?.id !== 'rift-v1') return null
  const end = zone.s1,
    group = new T.Group()
  const capture = new T.Vector4()
  const uniforms = { ...base, capture: { value: capture } }
  const mat = metal(
    uniforms,
    /* glsl */ `
 uniform float time,at;
 uniform vec2 openSky;
 uniform vec4 capture;
 void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   viewPoint=-p.xyz;
   float wave=.5+.5*cos(atan(position.y,position.x)*6.-time*5.);
   glow=control.z*(1.-.54*control.x*wave);
   paint=mix(color,vec3(1.,.64,.12),capture.x*control.x);
   visibility=smoothstep(.4,2.5,-p.z)*(1.-smoothstep(270.,360.,openSky.y-at));
   gl_Position=projectionMatrix*p;
 }`,
  )
  const rings = [
    [64, 35.6, 0.125],
    [31, 28, -0.36],
    [0, 14.25, 0.5],
  ].map(([offset, radius, spin], i) => {
    const mount = new T.Group(),
      mesh = new T.Mesh(rotor(i, radius), mat)
    mount.applyMatrix4(align(end - offset))
    mount.add(mesh)
    group.add(mount)
    return { mesh, spin }
  })
  group.add(tractor(uniforms), target(uniforms, end))
  const flare = quads(
    uniforms,
    270,
    /* glsl */ `
 ${pathGLSL}
 ${noiseGLSL}
 uniform float at,time;
 uniform vec4 capture;
 varying vec2 q;
 varying vec4 ink;
 void main(){
  float id=float(gl_InstanceID),k=random01(id+4.),b=random01(id+29.);
  float t=fract(time*1.54+k);
  float r=4.5+8.6*b;
  q=position.xy;
  vec4 p=viewMatrix*vec4(pointOnPath(at+36.-40.*t,axis(id*2.4)*r),1.);
  vec2 v=axis(id*2.4);
  p.xy+=mat2(v,vec2(-v.y,v.x))*q*vec2(.75,.065);
  ink=vec4(mix(vec3(.16,.8,1.),vec3(1.,.68,.18),capture.z),capture.y*sin(t*3.14159));
  gl_Position=projectionMatrix*p;
 }`,
    /* glsl */ `
 varying vec2 q;
 varying vec4 ink;
 void main(){gl_FragColor=vec4(ink.rgb,ink.a*max(0.,1.-dot(q,q)));}
 `,
  )
  group.add(flare)
  return {
    group,
    update(g, p) {
      const state = g.stars?.[p.i]
      const d = end - wrap(p.s)
      group.visible = !!state && d < 365 && d > -130
      if (!group.visible) return
      capture.set(
        !g.rift[p.i].recoil && Math.hypot(p.x, p.y) <= 4.8 && Math.hypot(p.vx, p.vy) <= 14 ? 1 : 0,
        T.MathUtils.smoothstep(-d, 0, 5) * (1 - T.MathUtils.smoothstep(-d, 38, 112)),
        state.dock ? 1 : 0,
        0,
      )
      for (const { mesh, spin } of rings) mesh.rotation.z = g.time * spin
      flare.visible = capture.y > 0
    },
  }
}
