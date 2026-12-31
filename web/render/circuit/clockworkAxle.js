import * as T from 'three'
import { R, TAU, length, wrap, zoneOf } from '../../game'
import { align, metal, Foundry } from './foundry'
import { dialGeometry, wheelGeometry, orreryGeometry } from './sanctum'
import { marks, movement } from './midnight'
import { valveSpray } from './valveSpray'

// Matches center-axle in race.cpp. Phase and hit angles use race time, never render time.
const COUNT = 6,
  OMEGA = 0.58,
  HAND = 0.14,
  WINDOW = 0.52
const brassVertex = /* glsl */ `
 attribute vec4 motion;
 uniform float time,at;
 uniform bool wide;
 void main(){
 if(control.x>3.5){
 float d=control.y-at;
 float lit=(1.-smoothstep(7.,34.,abs(d-14.)));
 paint=color*(.48+.95*lit)+vec3(.88,.47,.045)*lit;
 if(control.x>4.5)paint=color;
 glow=control.z+lit;
 visibility=smoothstep(-12.,-3.,d)*(1.-smoothstep(68.,128.,d))*(.43+.57*lit);
 vec4 eye=modelViewMatrix*vec4(position,1.);
 viewPoint=-eye.xyz;
 gl_Position=projectionMatrix*eye;
 return;
 }
 float a=control.x<.5?0.:control.x<1.5?motion.y:control.x<2.5?motion.z:motion.y*.21;
 vec2 xy=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
 vec4 eye=modelViewMatrix*instanceMatrix*vec4(xy,position.z,1.);
 viewPoint=-eye.xyz;
 float gleam=pow(.5+.5*cos(atan(xy.y,xy.x)*3.+motion.y),8.);
 paint=color*(.79+.37*gleam)+gleam*vec3(.13,.084,.04);
 if(motion.z==200.)paint=vec3(1.,.64,.09);
 float impulse=motion.w*smoothstep(15.,17.,length(xy));
 if(motion.w < 0.){
 float cycle=mod(time,wide?6.:8.);
 float order=fract(.25-atan(xy.y,xy.x)/6.2831853+.04166667);
 float lit=cycle<3.?1.-smoothstep(2.5,3.,cycle):step(order,(cycle-6.)*.5);
 if(wide)lit=cycle<2.?1.:max(.25,step(order,(cycle-4.)*.5));
 float gold=lit*smoothstep(16.,17.,length(xy))*(1.-smoothstep(19.4,20.2,length(xy)));
 paint+=gold*vec3(.98,.48,.07);
 impulse=0.;
 }
 paint+=impulse*vec3(.06,.65,.49);
 glow=control.z+impulse;
 visibility=motion.x;
 gl_Position=projectionMatrix*eye;
 }`
function faceMaterial(uniforms, expanded, wide) {
  return new T.ShaderMaterial({
    uniforms: {
      wide: { value: wide },
      expanded: { value: expanded },
      time: uniforms.time,
      radius: { value: R },
    },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: /* glsl */ `
 attribute vec4 motion;
 attribute vec4 drive;
 varying vec4 phase,gear;
 varying vec2 local;
 void main(){
 local=position.xy; phase=motion; gear=drive;
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`,
    fragmentShader: /* glsl */ `
 uniform float time,radius;
 uniform bool expanded,wide;
 varying vec4 phase,gear;
 varying vec2 local;
 float delta(float a){return atan(sin(a),cos(a));}
 float line(float d,float w){return 1.-smoothstep(w,w+max(fwidth(d),.014),abs(d));}
 void main(){
 float r=length(local);
 if(r>radius-.69)discard;
 bool finale=gear.z<0.;
 float cycle=mod(time,wide?6.:8.);
 if(finale){
 float pulse=exp(-abs(r-cycle*31.)*1.12);
 float gateR=wide?(cycle<2.?7.:4.):5.;
 if((wide||cycle<3.) && r<=gateR){
 float wave=pow(.5+.5*cos(6.283*r-time*11.),4.);
 float rim=smoothstep(gateR-1.4,gateR,r);
 float countdown=step(fract(.25-atan(local.y,local.x)/6.283),wide?(cycle<2.?1.-cycle/2.:(cycle-2.)/4.):1.-cycle/3.)*line(r-gateR+.52,.13);
 float rays=pow(.5+.5*cos(atan(local.y,local.x)*32.+r*1.7+time*3.),6.);
 gl_FragColor=vec4(1.,.69+.25*wave,.16+.36*wave,phase.x*gear.w*(.14+.21*wave+.52*rim+.16*rays+.6*countdown));
 #include <colorspace_fragment>
 return;
 }
 if(pulse>.04 || (cycle>(wide?4.:6.)&&r>14.7&&r<15.4&&fract((atan(local.y,local.x)/6.283+.75)*12.)<.76&&fract(.25-atan(local.y,local.x)/6.283)<(cycle-(wide?4.:6.))*.5)){
 gl_FragColor=vec4(1.,.86,.4,phase.x*max(.42,pulse));
 return;
 }
 }
 if(r<1.36)discard;
 float a=atan(local.y,local.x);
 float h=delta(a-phase.y),w=delta(a-phase.z);
 float u=(r-1.6)/(radius-2.3);
 float hd=(abs(h)-${HAND})*r,wd=(abs(w)-(wide?.78539816:${WINDOW}))*r;
 vec3 c=vec3(0.);
 float alpha=0.;
 if(!expanded && abs(h)<.32 && r>=1.4){
 // True sweep width incl. a bright cutting edge and a trailing fan.
 float inside=1.-smoothstep(-.05,.05,hd);
 float edge=line(hd,.061);
 float tail=step(h*gear.x,0.)*exp(-max(0.,hd)*2.2);
 c=mix(vec3(.96,.086,.045),vec3(1.,.8,.32),edge);
 alpha=.52*inside+.21*tail+.56*edge;
 }else if(abs(w)<(wide?.89:.62) && r>=1.6){
 float inside=1.-smoothstep(-.04,.04,wd);
 float rail=line(wd,.084);
 float edge=exp(-abs(wd)*3.8);
 float a1=u-abs(w)*.39;
 float wave=pow(.5+.5*cos(a1*29.-time*9.),6.);
 float flow=pow(.5+.5*cos(w*104.+sin(u*12.-time*5.)),11.);
 float arch=line(r-radius+1.04,.086);
 float arrow=line((u-.65+abs(w)*.33)*r,.16)*step(abs(w),.24);
 float light=max(max(rail,arrow),arch*inside);
 c=mix(vec3(.015,.56,.55),vec3(.1,1.,.89),wave*.5+edge*.5+phase.w*.35);
 c=mix(c,vec3(.68,1.,.96),light);
 alpha=inside*(.28+.23*wave+.1*flow+.18*phase.w)+.28*edge+.79*light;
 }
 // Arrival diamond, on the outer rim only. Converges to the moving aperture at crossing.
 float lead=abs(delta(a-gear.y));
 float diamond=abs(lead*14.)+abs(r-radius+2.);
 float pin=line(diamond-.74,.105)+.78*(1.-smoothstep(.23,.36,diamond));
 if(pin*abs(gear.z)>.02){
 c=mix(c,vec3(1.,1.,.83),pin*abs(gear.z));
 alpha=max(alpha,pin*abs(gear.z));
 }
 if(alpha<.005)discard;
 gl_FragColor=vec4(c,min(1.,alpha)*phase.x*gear.w);
 #include <colorspace_fragment>
 }`,
  })
}

function batch(group, geometry, material, count, field = false) {
  const attr = () => new T.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage)
  const motion = attr(),
    drive = field ? attr() : null
  geometry.setAttribute('motion', motion)
  if (drive) geometry.setAttribute('drive', drive)
  const mesh = new T.InstancedMesh(geometry, material, count)
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.renderOrder = field ? 3 : 0
  group.add(mesh)
  return {
    mesh,
    motion,
    drive,
    finish(n) {
      mesh.visible = n > 0
      mesh.count = n
      if (n) {
        mesh.instanceMatrix.needsUpdate = motion.needsUpdate = true
        if (drive) drive.needsUpdate = true
      }
    },
  }
}
// A pressure wave races along the wall to the next clock after a successful pass.
// Isolated dashes leave the centre clear and never resemble a collectible ring.
function relay(group, material) {
  const f = new Foundry()
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24
    for (let j = 0; j < 4; j++) {
      f.arc(
        a,
        0.095 - j * 0.021,
        R - 0.42,
        0.12,
        j * 1.3,
        0.83 - j * 0.16,
        j === 0 ? 0xfff7bd : 0x4afdec,
        [0, 0, 1.4],
      )
    }
  }
  const train = batch(group, f.geometry(), material, 1)
  const matrix = new T.Matrix4()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  return (s, age, distance, gold) => {
    if (reduced || age < 0 || age >= 0.44) {
      train.finish(0)
      return
    }
    const progress = age / 0.44
    train.mesh.setMatrixAt(0, align(s + progress * distance, 0, 0, matrix))
    train.motion.setXYZW(0, 0.83 * (1 - T.MathUtils.smoothstep(progress, 0.76, 1)), age * 4, gold ? 200 : 0, 0)
    train.finish(1)
  }
}
const signed = (d) => wrap(d + length / 2) - length / 2
export function clockworkAxleStage(uniforms) {
  const group = new T.Group(),
    zone = zoneOf('center-axle')
  group.name = '时之圣堂'
  if (!zone || zone.s1 <= zone.s0) return { group, update() {} }
  const expanded = zone.id === 'sanctum-v1',
    wide = expanded && !zone.legacySanctum,
    count = expanded ? marks.length : COUNT
  const metalwork = metal({ ...uniforms, wide: { value: wide } }, brassVertex)
  const dials = batch(group, dialGeometry(expanded, wide), metalwork, count)
  const fields = batch(
    group,
    new T.PlaneGeometry(2 * R, 2 * R),
    faceMaterial(uniforms, expanded, wide),
    count,
    true,
  )
  const planets = batch(group, wheelGeometry(), metalwork, expanded ? 64 : 24)
  const heavens = batch(group, orreryGeometry(), metalwork, 3)
  const mechanism = expanded ? movement(group, batch, metalwork, zone) : null
  const spray = valveSpray(group),
    wave = relay(group, metalwork)
  const spacing = (zone.s1 - zone.s0) / (COUNT + 1)
  const clocks = Array.from({ length: count }, (_, k) => {
    const s = zone.s0 + (expanded ? (!wide && k === 9 ? 1260 : marks[k]) : spacing * (k + 1))
    const matrix = align(s),
      satellites = []
    const n = expanded ? [0, 2, 2, 3, 4, 4, 4, 6, 6, 8][k] : [0, 2, 3, 4, 6, 8][k]
    for (let j = 0; j < n; j++) {
      const a = (j * TAU) / n + k * 0.47
      satellites.push(
        matrix
          .clone()
          .multiply(new T.Matrix4().makeTranslation((R + 5.8) * Math.cos(a), (R + 5.8) * Math.sin(a), 1.3)),
      )
    }
    return { s, matrix, satellites, dir: k % 2 ? -1 : 1, k }
  })
  const spin = new T.Matrix4(),
    pose = new T.Matrix4(),
    tilt = new T.Matrix4()
  function update(g, p, events) {
    let n = 0,
      m = 0,
      o = 0,
      first = true,
      source = 0,
      distance = spacing,
      elapsed = 1
    const t = g.time,
      smooth = T.MathUtils.smoothstep
    spray.reset()
    for (const { s, matrix, satellites, dir, k } of clocks) {
      const d = signed(s - p.s)
      if (d < -130 || d > 305) continue
      const hand = k * 1.04719755 + dir * OMEGA * t,
        aperture = wide
          ? TAU * 0.25 + ((TAU * 22) / 360) * t + (marks[k] - marks[0]) * 0.0014
          : hand + (dir * Math.PI) / 2
      let impulse = 0
      for (const e of events) {
        if (e.i !== p.i) continue
        const age = t - e.when
        if (age < 0 || age > 0.72) continue
        const ds = signed(e.s - s)
        // The impulse travels to the following dial while it is still in view.
        if (
          k > 0 &&
          e.kind === 'gate' &&
          e.other === 1 &&
          (!expanded || k !== 5) &&
          Math.abs(ds + (expanded ? (!wide && k === 9 ? 1260 : marks[k]) - marks[k - 1] : spacing)) < 2
        )
          impulse = Math.max(impulse, smooth(age, 0.33, 0.44) * (1 - smooth(age, 0.44, 0.71)))
        const boost = e.kind === 'gate' && e.other === 1 && Math.abs(ds) < 2
        const strike =
          e.kind === 'hit' &&
          e.other === -1 &&
          Math.abs(ds) < 2.1 &&
          Math.hypot(e.x, e.y) <= R - 1.235 &&
          (expanded || Math.cos(e.angle - hand + dir * OMEGA * age) > 0.97)
        if (boost || strike) spray.fire(e, age, boost)
        if (boost) {
          impulse = 1 - smooth(age, 0, 0.29)
          if (age < elapsed) {
            source = s
            if (expanded)
              distance = Math.min(
                115,
                (!wide && k === 8 ? 1260 : (marks[k + 1] ?? 1350)) - (!wide && k === 9 ? 1260 : marks[k]),
              )
            elapsed = age
          }
        }
      }
      if (d < -4) continue
      const vis = (1 - smooth(d, 225, 305)) * smooth(d, -4, 0)
      const focus = first && d >= 0
      if (focus) first = false
      mechanism?.draw(matrix, k, t, vis)
      const lead = aperture + ((wide ? (TAU * 22) / 360 : dir * OMEGA) * Math.max(d, 0)) / Math.max(25, p.v)
      for (const b of [dials, fields]) {
        b.mesh.setMatrixAt(n, matrix)
        b.motion.setXYZW(n, vis, hand, aperture, expanded && k === 9 && b === dials ? -1 : impulse)
      }
      fields.drive.setXYZW(
        n,
        dir,
        lead,
        expanded && k === 9 ? -(focus ? 1 : 0.001) : focus ? 1 - smooth(d, 90, 135) : 0,
        focus ? 1 : d < 0 ? 0 : 0.46,
      )
      n++
      for (let j = 0; j < satellites.length; j++) {
        const base = satellites[j]
        pose.multiplyMatrices(base, spin.makeRotationZ(hand * (j % 2 ? 1 : -1) * 1.65))
        planets.mesh.setMatrixAt(m, pose)
        planets.motion.setXYZW(m++, vis, hand, 0, 0)
      }
      if (k === count - 1)
        for (let j = 0; j < 3; j++) {
          pose.multiplyMatrices(matrix, spin.makeRotationZ((j * TAU) / 3 + t * 0.16))
          pose.multiply(tilt.makeRotationX(0.72)).multiply(spin.makeRotationZ(t * (j % 2 ? 0.32 : -0.32)))
          heavens.mesh.setMatrixAt(o, pose)
          heavens.motion.setXYZW(o++, vis, hand, 0, impulse)
        }
    }
    dials.finish(n)
    fields.finish(n)
    planets.finish(mechanism ? mechanism.finish(planets, m, t, wrap(p.s)) : m)
    heavens.finish(o)
    const finale=wide && source===clocks[9].s
    wave(source, elapsed, finale?78:distance,finale)
    spray.finish()
  }
  return { group, update }
}
