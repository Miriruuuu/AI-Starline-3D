import * as T from 'three'
import { track, frame, wrap, TAU } from '../../game'
import { createDragon } from '../../worlds/celestial/dragon'
import { Foundry, metal, align, polar } from './foundry'
import { quads, noiseGLSL } from './flow'
import { pathGLSL } from './path'

const columns = [
  [1550, 0, -4],
  [1670, -4, 1],
  [1800, 4, 3.5],
]
const gold = 0xffc453,
  silk = 0xfff5cb,
  jade = 0x087f86,
  lacquer = 0xab2718

// The open ends of each wind well are framed by lotus petals. Toward the sun
// the same petals fan out to reveal a clear path for the whole field.
function fittings(u) {
  const f = new Foundry()
  function ring(s, x, y, r, ink, glow, thick = 0.16) {
    const start = f.xyz.length
    f.arc(0, TAU, r, thick, 0, 0.26, ink, [s, glow, 0])
    for (let i = start; i < f.xyz.length; i += 3) {
      f.xyz[i] += x
      f.xyz[i + 1] += y
    }
  }
  for (let s = 1510; s <= 2350; s += 30) {
    for (let j = 0; j < 8; j++) {
      const a = (j * TAU) / 8
      f.arc(a, 0.21, 14, 0.11, 0, 0.34, s < 1900 ? jade : gold, [s, 0.4, 0])
      f.arc(a, 0.065, 13.88, 0.29, 0, 0.5, silk, [s, 1, 0])
    }
  }
  for (const [s, x, y] of columns) {
    ring(s, x, y, 6.2, jade, 0.1, 0.34)
    ring(s, x, y, 6.53, gold, 1)
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12
      const poly = [
        [0, 6.4],
        [-0.145, 7.2],
        [0, 8.32],
        [0.145, 7.2],
      ].map(([d, r]) => [x + r * Math.cos(a + d), y + r * Math.sin(a + d)])
      f.plate(poly, 0, 0.34, i % 3 === 0 ? gold : jade, [s, 0.38, 0])
      f.plate(
        poly.map(([px, py]) => [x + (px - x) * 0.94, y + (py - y) * 0.94]),
        0.2,
        0.08,
        silk,
        [s, 0.9, 0],
      )
    }
    for (let j = 0; j < 3; j++) {
      let b = y - 2.6 + j * 1.38
      f.plate(
        [
          [-1.9, b],
          [0, b + 1.1],
          [1.9, b],
          [0, b + 0.62],
        ].map(([v, h]) => [v + x, h]),
        0.12,
        0.08,
        gold,
        [s, 1, 2],
      )
    }
  }
  // Gilded vanes below the tube feed each updraft. Split the curved
  // strokes into short spans so they follow the incline of the course.
  for (const [s, x] of columns) {
    for (let j = 0; j < 16; j++) {
      const a = (j * TAU) / 16
      for (let i = 0; i < 5; i++) {
        const petal = (t, side) => {
          const r = 3 + 8 * t,
            angle = a + t * 0.24 + side * 0.17 * Math.sin(Math.PI * t)
          return [x + r * Math.cos(angle), -16 + 2 * t * t, r * Math.sin(angle)]
        }
        const k = f.xyz.length / 3
        for (const t of [i / 5, (i + 1) / 5])
          for (const side of [-1, 1])
            f.vertex(petal(t, side), i === 4 ? gold : j % 2 ? jade : 0x36cba7, [s, 0.6, 0])
        f.ids.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
      }
    }
  }
  for (let k of [-1, 1])
    for (let s = 1500; s < 1900; s += 2) {
      for (let stripe = 0; stripe < 2; stripe++) {
        let b = f.xyz.length / 3
        for (let d of [s, s + 2])
          for (let side of [-1, 1]) {
            let y = 3.6 * Math.sin((d - 1540) * 0.036) + stripe * 0.41 + side * (stripe ? 0.06 : 0.38)
            f.vertex([k * 14.9, y, 0], stripe ? gold : jade, [d, 0.55, 3])
          }
        f.ids.push(b, b + 1, b + 2, b + 2, b + 1, b + 3)
      }
    }
  for (const r of [14, 15.3, 19.5, 21, 25, 25.6, 32]) ring(2200, 0, 0, r, gold, 0.95, 0.32)
  for (let i = 0; i < 48; i++) {
    const a = (i * TAU) / 48
    f.arc(a, 0.105, 15.7, 3.65, 0.1, 1.7, i % 2 ? lacquer : jade, [2200, 0.18, 0], 0.095)
    f.arc(a, 0.022, 20, 5, 0.4, 0.8, silk, [2200, 1, 0])
    const petal = (r, h, w, c, z, mode) =>
      f.plate(
        [
          [0, r],
          [-w, r + h * 0.42],
          [0, r + h],
          [w, r + h * 0.42],
        ].map(([d, v]) => polar(a + d, v).slice(0, 2)),
        z,
        0.52,
        c,
        [2200, 0.65, mode],
      )
    petal(25.6, i % 2 ? 5 : 12, 0.056, gold, 0, 0)
    if (i % 2 === 0) {
      petal(4.6, 11, 0.145, gold, 0.6, 1)
      petal(5.4, 9.8, 0.105, lacquer, 1, 1)
      petal(6, 8.4, 0.044, silk, 1.4, 1)
    }
  }
  for (let i = 0; i < 10; i++) ring(2205 + i * 15, 0, 0, 14.3, i % 2 ? gold : silk, 1, 0.13)
  const mesh = new T.Mesh(
    f.geometry(),
    metal(
      u,
      `
 ${pathGLSL}
 uniform float time,at;
 void main(){
 float s=control.x;
 vec2 q=position.xy;
 float opening=smoothstep(2100.,2182.,at);
 if(control.z==1.){
   q+=normalize(q)*opening*10.;
   float a=opening*.46;
   q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
 }
 if(control.z==3.)q.y+=.75*sin(s*.14-time*4.);
 if(control.z==2.)q.y+=sin(time*5.)*.38;
 vec4 eye=modelViewMatrix*vec4(pointOnPath(s-position.z,q),1.);
 viewPoint=eye.xyz;paint=color;
 glow=control.y;
 visibility=1.-smoothstep(135.,236.,abs(s-at));
 if(control.z==2.)visibility*=1.-smoothstep(0.,1.,(at-s+32.)/23.);
 gl_Position=projectionMatrix*eye;
 }`,
    ),
  )
  mesh.frustumCulled = false
  return mesh
}
function well(u) {
  const geo = new T.CylinderGeometry(1, 1, 1, 52, 16, true)
  return new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: `
 varying vec2 st;
 uniform float time;
 void main(){
 st=uv;
 float r=4.3+2.5*pow(abs(position.y)*2.,2.)+.45*sin(uv.x*18.8496-time*4.+position.y*7.);
 vec3 p=vec3(position.x*r,position.y*32.,position.z*r);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
      fragmentShader: `
 uniform float time;
 varying vec2 st;
 void main(){
 float h=st.y;
 float u=st.x+h*.36-time*.23;
 float breath=.5+.5*sin(h*22.-time*7.);
 float vein=pow(.5+.5*cos(u*37.699),14.);
 float hair=pow(.5+.5*cos(u*113.097+2.*sin(h*8.-time*4.)),8.);
 vec3 c=mix(vec3(.004,.37,.44),vec3(.33,1.,.87),breath);
 c=mix(c,vec3(1.,.9,.43),vein);
 gl_FragColor=vec4(c,(.24+.51*vein+.22*hair)*smoothstep(0.,.23,h)*(1.-smoothstep(.65,1.,h)));
 #include <colorspace_fragment>
 }`,
    }),
  )
}
function leaves(u) {
  return quads(
    u,
    990,
    `
 ${pathGLSL}
 ${noiseGLSL}
 uniform float time,at;
 varying vec3 tint;
 varying vec2 st;
 varying float fade;
 void main(){
 float i=float(gl_InstanceID),j=mod(i,3.);
 vec3 center=j<.5?vec3(1550.,0.,-4.):j<1.5?vec3(1670.,-4.,1.):vec3(1800.,4.,3.5);
 float seed=random01(i+3.),h=fract(seed+time*(.45+.46*random01(i+4.)));
 float a=random01(i+1.)*6.283+time*3.+h*3.;
 float r=2.4+random01(i+2.)*4.7;
 vec2 q=center.yz+vec2(sin(a)*r,(h-.5)*32.);
 vec4 eye=modelViewMatrix*vec4(pointOnPath(center.x+r*cos(a),q),1.);
 float b=5.*time+seed*100.;
 eye.xy+=mat2(cos(b),sin(b),-sin(b),cos(b))*position.xy*vec2(.065+.18*seed,.12+.18*seed);
 st=position.xy;tint=seed<.3?vec3(1.,.28,.08):vec3(1.,.84,.2);
 fade=sin(h*3.14159)*smoothstep(1.,7.,-eye.z)*(1.-smoothstep(115.,190.,abs(center.x-at)));
 gl_Position=projectionMatrix*eye;
 }`,
    `
 varying vec3 tint;varying vec2 st;varying float fade;
 void main(){
 if(abs(st.x)>.55*(1.+st.y)||length(st)>.95)discard;
 gl_FragColor=vec4(tint,fade);
 }`,
    false,
  )
}

// The stream is a fixed racing line. The dragon flies on its outside so its
// tail never hides the target from a rider following the middle of the wake.
const pathOfLight = `
vec2 current(float s){
 float t=clamp((s-1900.)/300.,0.,1.);
 return vec2(6.2*sin(t*6.2831853),3.6*sin(t*9.424778));
}
`
function wake(u) {
  const geo = new T.PlaneGeometry(1, 1, 48, 330)
  const m = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: u,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
      vertexShader: `
 ${pathGLSL}
 ${pathOfLight}
 uniform float time;
 varying vec2 st;
 void main(){
 float s=1884.+uv.y*460.,a=uv.x*6.283185;
 st=vec2(a,s);
 float r=4.8+smoothstep(2196.,2220.,s)*8.;
 vec2 q=current(s)+r*vec2(cos(a),sin(a));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(pointOnPath(s,q),1.);
 }`,
      fragmentShader: `
 uniform float time,at,inside;
 varying vec2 st;
 void main(){
 float a=st.x,s=st.y;
 float roll=a+s*.053-time*1.9;
 float glint=pow(.5+.5*cos(roll*6.+sin(s*.2+time*3.)),29.);
 float thread=pow(.5+.5*cos(roll*19.+.8*cos(s*.24-time*4.)),26.);
 float pulse=pow(.5+.5*cos(s*.24-time*10.),7.);
 float bands=1.-smoothstep(.16,.55,abs(mod(s-1900.+17.,34.)-17.));
 float alpha=(.087+.52*glint+.21*thread+.57*bands)*(.74+.38*pulse+.28*inside);
 alpha*=smoothstep(1884.,1900.,s)*(1.-smoothstep(2290.,2344.,s))*(1.-smoothstep(96.,170.,abs(s-at)));
 vec3 c=mix(vec3(.96,.34,.015),vec3(1.,.95,.43),glint+pulse*.35);
 gl_FragColor=vec4(c,alpha);
 #include <colorspace_fragment>
 }`,
    }),
  )
  m.frustumCulled = false
  return m
}
function sparks(u) {
  return quads(
    u,
    1350,
    `
 ${pathGLSL}
 ${noiseGLSL}
 ${pathOfLight}
 uniform float time,at;
 varying vec2 st;
 varying float opacity;
 void main(){
 float i=float(gl_InstanceID),t=fract(random01(i+10.)+time*.128);
 float s=1888.+t*458.,a=random01(i+5.)*6.283+time*.4;
 float jet=smoothstep(2190.,2200.,s);
 float r=3.+random01(i+23.)*(2.2+jet*7.);
 vec2 q=current(s)+axis(a)*r;
 vec4 eye=modelViewMatrix*vec4(pointOnPath(s+position.y*(.14+jet*3.),q),1.);
 eye.xy+=position.xy*(.04+.14*random01(i+14.));
 st=position.xy;
 opacity=smoothstep(1.,9.,-eye.z)*(1.-smoothstep(70.,130.,abs(s-at)))*smoothstep(0.,.05,t);
 gl_Position=projectionMatrix*eye;
 }`,
    `
 varying vec2 st;varying float opacity;
 void main(){
 gl_FragColor=vec4(1.,.64,.14,opacity*max(0.,1.-dot(st,st)));
 }`,
  )
}
function disk(u) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(94, 94),
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 st;void main(){st=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
 varying vec2 st;
 uniform float time,at;
 void main(){
 float r=length(st),a=atan(st.y,st.x);
 float open=smoothstep(2100.,2182.,at);
 float rays=pow(.5+.5*cos(36.*a+time),8.)*(1.-smoothstep(16.,45.,r));
 float core=(1.-open)*(1.-smoothstep(11.,15.,r));
 float ring=exp(-abs(r-14.)*.25);
 float flash=exp(-abs(at-2200.)*.064);
 float strength=(.45*ring+.26*rays+core+.29*flash)*(1.-smoothstep(160.,240.,abs(at-2200.)));
 gl_FragColor=vec4(1.,.62,.14,strength);
 }`,
    }),
  )
  mesh.applyMatrix4(align(2200))
  return mesh
}

function skyDragon(group) {
  const { root, bones } = createDragon()
  group.add(root)
  const spine = bones.map(() => new T.Vector3())
  const basis = new T.Matrix4(),
    forward = new T.Vector3(),
    up = new T.Vector3(),
    side = new T.Vector3()
  return {
    dispose: () => root.skeleton.dispose(),
    update(s, time) {
      root.visible = s > 1690 && s < 2280
      if (!root.visible) return
      const reveal = T.MathUtils.smoothstep(s, 1690, 1870)
      const head = Math.max(1890, s + 48) + T.MathUtils.smoothstep(s, 2120, 2260) * 88
      const phase = (s - 1900) * 0.021 - 1.05
      for (let i = 0; i < bones.length; i++) {
        const station = head - i * 1.36,
          h = frame(station)
        const angle = phase - i * (0.043 * reveal + 0.015 * (1 - reveal)) + 0.21 * Math.sin(time * 3 - i * 0.14)
        const r = 16.8 + 2.4 * Math.sin(i * 0.13 - time * 4) + (1 - reveal) * 64
        const dive = T.MathUtils.smoothstep(station, 2145, 2200)
        const rise = T.MathUtils.smoothstep(station, 2200, 2310)
        spine[i]
          .copy(h.c)
          .addScaledVector(h.r, Math.cos(angle) * r * (1 - 0.65 * dive))
          .addScaledVector(h.u, Math.sin(angle) * r * (1 - dive) + dive * 7 + rise * 80)
      }
      for (let i = 0; i < bones.length; i++) {
        const b = bones[i]
        forward.subVectors(spine[Math.max(0, i - 1)], spine[Math.min(i + 1, bones.length - 1)]).normalize()
        side.crossVectors(forward, up.set(0, 1, 0)).normalize()
        up.crossVectors(side, forward)
        b.position.copy(spine[i])
        b.quaternion.setFromRotationMatrix(basis.makeBasis(forward, up, side))
      }
    },
  }
}
export function ascension(uniforms) {
  if (track.id !== 'celestial-dragon') return
  const group = new T.Group(),
    u = { ...uniforms, inside: { value: 0 } }
  const dragon = skyDragon(group)
  group.add(fittings(u), leaves(u), wake(u), sparks(u), disk(u))
  const wells = columns.map(([s, x, y]) => {
    const m = well(u)
    m.applyMatrix4(align(s, x, y))
    group.add(m)
    return m
  })
  return {
    group,
    dispose: dragon.dispose,
    update(g, me) {
      const s = wrap(me.s)
      group.visible = s > 1300 && s < 2500
      if (!group.visible) return
      u.inside.value = g.dragon?.[me.i]?.flow ? 1 : 0
      wells.forEach((m, i) => (m.visible = Math.abs(s - columns[i][0]) < 190))
      dragon.update(s, g.time)
    },
  }
}
