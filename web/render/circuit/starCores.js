import * as T from 'three'
import { TAU, wrap, gates, length } from '../../game'
import { align, Foundry, metal, polar } from './foundry'
import { quads, noiseGLSL } from './flow'
import { pathGLSL } from './path'

// Six-sided split crystals. The central cut spins on its vertical axis, the
// smaller satellites orbit in the pickup plane. All pickups share one mesh.
function crystal() {
  const f = new Foundry()
  function cut(a, dist, w, h, kind) {
    const origin = new T.Vector3(...polar(a, dist))
    const point = (x, y, z) =>
      new T.Vector3(x, y, z)
        .applyAxisAngle(new T.Vector3(0, 0, 1), a - Math.PI / 2)
        .add(origin)
        .toArray()
    const ink = [0x2159ec, 0x30e4ff, 0xffffff, 0xa29bff, 0x1e92ff, 0xecffff]
    for (let j = 0; j < 6; j++) {
      const waist = (k) => point(w * Math.cos((k * TAU) / 6), 0.1 * h, w * Math.sin((k * TAU) / 6))
      for (const sign of [-1, 1]) {
        const start = f.xyz.length / 3
        for (const v of [point(0, sign * h, 0), waist(j), waist(j + 1)])
          f.vertex(v, ink[(j + (sign + 1)) % 6], [kind, a, sign === 1 ? 1 : 0.68])
        f.cap(start, 3)
      }
    }
  }
  cut(Math.PI / 2, 0, 1.08, 1.94, 0)
  for (let i = 0; i < 4; i++) cut((i * TAU) / 4 + 0.5, 2.84, 0.32, 0.77, 1)
  for (let i = 0; i < 12; i++) cut((i * TAU) / 12, 5.64, 0.095, i % 3 ? 0.18 : 0.38, 2)
  return f.geometry()
}
export function starCores(base) {
  const group = new T.Group()
  const slots = gates.filter((g) => g.mini).map((g) => ({ ...g, m: align(g.s, g.x, g.y) }))
  const data = new T.InstancedBufferAttribute(new Float32Array(slots.length * 4), 4).setUsage(
    T.DynamicDrawUsage,
  )
  const body = new T.InstancedMesh(
    crystal(),
    metal(
      base,
      /* glsl */ `
 uniform float time;
 attribute vec4 coreFX;
 void main(){
   vec3 v=position;
   float a=time*1.85+coreFX.y;
   if(control.x<.5){
    v.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*v.xz;
    v*=.78+.22*coreFX.z+.06*sin(6.*time);
   }else{
    a*=control.x>1.5?-.16:.53;
    v.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*v.xy;
    v.z+=sin(a+control.y)*.5;
   }
   vec4 p=modelViewMatrix*instanceMatrix*vec4(v,1.);
   glow=control.z;
   paint=mix(color,vec3(.94,1.,1.),.19*coreFX.z);
   if(coreFX.w>.5)paint=mix(paint,vec3(1.,.64,.1),.64);
   visibility=coreFX.x*smoothstep(2.,10.,-p.z);
   viewPoint=-p.xyz;
   gl_Position=projectionMatrix*p;
 }`,
    ),
    slots.length,
  )
  const light = new T.InstancedMesh(
    new T.PlaneGeometry(14, 14),
    new T.ShaderMaterial({
      uniforms: base,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: /* glsl */ `
 attribute vec4 coreFX;
 varying vec2 q;
 varying vec4 fx;
 void main(){
   q=position.xy;
   fx=coreFX;
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`,
      fragmentShader: /* glsl */ `
 uniform float time;
 varying vec2 q;
 varying vec4 fx;
 void main(){
   float r=length(q);
   float glint=exp(-abs(q.x*q.y)*4.)*(1.-smoothstep(.2,6.6,r));
   float a=atan(q.y,q.x);
   float mark=pow(max(0.,cos(4.*a+time*.8)),8.);
   float halo=exp(-r*.72)+.32*glint;
   float rim=exp(-abs(r-5.75)*8.)*(.08+.63*mark);
   float wave=fract(time*1.45);
   float flare=fx.z*exp(-abs(r-5.7*(1.-wave))*4.)*sin(3.1416*wave)*.35;
   vec3 color=mix(vec3(.14,.54,1.),vec3(.4,1.,.95),fx.z);
   if(fx.w>.5)color=vec3(1.,.68,.26);
   gl_FragColor=vec4(color,fx.x*(halo*(1.+fx.z)+rim+flare));
 }`,
    }),
    slots.length,
  )
  for (const mesh of [body, light]) {
    mesh.frustumCulled = false
    mesh.geometry.setAttribute('coreFX', data)
    group.add(mesh)
  }
  light.renderOrder = 3
  const focus = new T.Vector4(),
    burst = new T.Vector4()
  // Pack only nearby rivals into the same draw as the local shatter.
  const tails = Array.from({ length: 7 }, () => new T.Vector4())
  const shards = quads(
    { ...base, tails: { value: tails }, focus: { value: focus }, shatter: { value: burst } },
    400 + 7 * 60,
    /* glsl */ `
 ${noiseGLSL}
 ${pathGLSL}
 uniform float time,at;
 uniform vec4 focus,shatter,tails[7];
 varying vec2 q;
 varying vec4 ink;
 void main(){
   float i=float(gl_InstanceID);
   float k=random01(i+7.),b=random01(i+85.),h=random01(i+9.);
   q=position.xy;
   float a=k*6.283185;
   float t=shatter.w/(.25+.24*b);
   float size=.031+.106*h;
   float s=at;
   vec2 xy;
   float alpha;
   if(i<180.){
     t=clamp(t,0.,1.);
     xy=mix(shatter.xy,focus.xy,t)+axis(a)*(1.1+(2.+5.*b)*sin(2.75*t));
     s+=mix(1.8,-5.,t)+h;
     alpha=(1.-t)*.79;
   }else if(i<400.){
     t=fract(time*(1.55+h)+k);
     s-=t*7.;
     xy=focus.xy+axis(a+time*1.6)*(.68+b*(.9+1.2*focus.w)+t*.6);
     alpha=focus.z*sin(3.14159*t)*.8;
     size*=.51;
   }else{
     vec4 rival=tails[(gl_InstanceID-400)/60];
     t=fract(time*(2.+h)+k);
     s=rival.z-1.2-t*(5.+rival.w*7.);
     xy=rival.xy+axis(a+t*3.)*(.46+b*.66+t*.38);
     alpha=.8*sin(3.14159*t)*(1.-smoothstep(45.,95.,rival.z-at));
     size*=.96;
   }
   vec4 p=viewMatrix*vec4(pointOnPath(s,xy),1.);
   vec2 v=axis(a+t*3.);
   p.xy+=mat2(v,vec2(-v.y,v.x))*q*vec2(size,size*2.4);
   ink=vec4(mix(vec3(.2,.62,1.),vec3(.92,1.,.92),h),alpha*smoothstep(1.,4.,-p.z));
   gl_Position=projectionMatrix*p;
 }`,
    /* glsl */ `
 varying vec2 q;
 varying vec4 ink;
 void main(){
   float d=abs(q.x)+abs(q.y);
   gl_FragColor=vec4(ink.rgb,ink.a*(1.-smoothstep(.35,1.,d)));
 }`,
  )
  group.add(shards)
  return {
    group,
    update(g, p, events) {
      const state = g.stars?.[p.i]
      group.visible = !!state
      if (!state) return
      let n = 0
      for (const slot of slots) {
        const d = wrap(slot.s - p.s + length / 2) - length / 2
        if (d < 0 || d > 240) continue
        const vis = (1 - T.MathUtils.smoothstep(d, 180, 240)) * T.MathUtils.smoothstep(d, 0, 6)
        data.setXYZW(n, vis, slot.s, n === 0 ? 1 : 0, g.aurora && slot.s >= 2200 ? 1 : 0)
        body.setMatrixAt(n, slot.m)
        light.setMatrixAt(n++, slot.m)
      }
      body.count = light.count = n
      body.instanceMatrix.needsUpdate = light.instanceMatrix.needsUpdate = data.needsUpdate = true
      focus.set(p.x, p.y, state.streak >= 4 || state.flow ? 1 : 0, state.flow ? 1 : 0)
      burst.w = 1
      for (const e of events)
        if (e.i === p.i && e.kind === 'star_core') burst.set(e.x, e.y, e.s, Math.max(0, g.time - e.when))
      let count = 0
      for (const rival of g.players) {
        const other = g.stars[rival.i]
        if (rival.i === p.i || !other || (other.streak < 4 && !other.flow)) continue
        const gap = wrap(rival.s - p.s + length / 2) - length / 2
        if (gap > 0 && gap < 95 && count < tails.length)
          tails[count++].set(rival.x, rival.y, base.at.value + gap, other.flow ? 1 : 0)
      }
      shards.geometry.instanceCount = 400 + 60 * count
      shards.visible = count > 0 || focus.z > 0 || burst.w < 0.5
    },
  }
}
