import { aurora } from './aurora'
import * as T from 'three'
import { wrap, zoneOf, track } from '../../game'
import { quads, noiseGLSL } from './flow'
import { pathGLSL } from './path'

// Camera transverse basis, metres from the breach. Same projected lens sweep as gravity.hpp.
const ease = T.MathUtils.smoothstep
export function currentAt(s, p) {
  const a = ((156 + 39 * ease(s, 140, 480) - 22 * ease(s, 630, 840)) * Math.PI) / 180
  return { a, depth: p.x * Math.cos(a) + p.y * Math.sin(a) }
}

const field = /* glsl */ `
 ${pathGLSL}
 ${noiseGLSL}
 uniform vec2 openSky;
 uniform float at,time;
 uniform vec4 run;
 uniform vec2 lensRange;
 float actualS(float s){return lensRange.x+(s-140.)*lensRange.y;}
 vec2 normalAt(float s){
   return axis(radians(156.+39.*smoothstep(140.,480.,s)-22.*smoothstep(630.,840.,s)));
 }
 vec3 stream(float s,float d,float h){
   vec2 n=normalAt(s);
   return pointOnPath(openSky.x+actualS(s),n*d+vec2(-n.y,n.x)*h);
 }
 float fadeAt(float s){
   float z=openSky.x+actualS(s)-at;
   return smoothstep(140.,162.,s)*(1.-smoothstep(815.,840.,s))*
    smoothstep(-10.,12.,z)*(1.-smoothstep(142.,238.,z));
 }
`

// Thin sheets following the bent track, with rippling filaments on the
// charging seam, a soft aurora and a serrated red overload boundary.
function curtains(uniforms) {
  const g = new T.InstancedBufferGeometry()
  const verts = [],
    idx = []
  for (let i = 0; i <= 240; i++) {
    for (const j of [-1, 1]) verts.push(i / 240, j, 0)
    const k = i * 2
    if (i < 240) idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  g.setIndex(idx)
  g.instanceCount = 42
  const mat = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    forceSinglePass: true,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: /* glsl */ `
 ${field}
 varying vec4 ink;
 varying vec3 uv0;
 void main(){
   float id=float(gl_InstanceID);
   float s=140.+position.x*700.;
   float k=random01(id+7.),b=random01(id+71.);
   float h=(k-.5)*38.;
   float wave=sin(.054*s+time*1.4+b*6.28)+.44*cos(.139*s-time+k*6.);
   float d=14.+10.*b+wave*1.7;
   float width=.17+.74*k;
   vec3 color=mix(vec3(.055,.28,1.),vec3(.52,.20,1.),b);
   float alpha=.44;
   if(id<9.){
     d=id<3.?10.:id<6.?14.:27.;
     h=(mod(id,3.)-1.)*9.;
     width=.28;
     color=id<3.?vec3(.03,.7,1.):id<6.?vec3(.61,.3,1.):vec3(1.,.03,.13);
     alpha=id<3.?.52:.96;
   }else if(id<12.){
     d=id<10.?27.:id<11.?14.:22.;
     h=0.;
     width=26.;
     color=id<10.?vec3(1.,.014,.048):id<11.?vec3(.23,.18,1.):vec3(.42,.04,.95);
     alpha=id<10.?.44:.21;
   }else{
     h+=wave*1.9;
   }
   vec3 p=stream(s,d,h+width*position.y);
   vec4 v=modelViewMatrix*vec4(p,1.);
   ink=vec4(color,alpha*fadeAt(s)*smoothstep(1.,12.,-v.z));
   uv0=vec3(s,position.y,id);
   gl_Position=projectionMatrix*v;
 }`,
    fragmentShader: /* glsl */ `
 uniform float time;
 varying vec4 ink;
 varying vec3 uv0;
 void main(){
   float s=uv0.x,h=uv0.y,id=uv0.z;
   float pulse=.5+.5*cos(.24*s-8.*time+id);
   float a=pow(max(0.,1.-abs(h)),2.)*(.5+pulse);
   if(id>=9.&&id<12.){
     float ray=pow(.5+.5*sin(74.*h+sin(.14*s+time)+3.*sin(17.*h-time)),6.);
     float rip=pow(.5+.5*cos(.32*s-5.*time+3.*sin(16.*h+time)+h*18.),9.);
     a=(.12+.45*ray+.57*rip)*(1.-smoothstep(.45,1.,abs(h)));
     if(id<10.)a+=.43*step(.74,fract(s*.084+abs(fract(h*6.)-.5)-time*.63))*(1.-abs(h));
   }
   gl_FragColor=vec4(ink.rgb,ink.a*a);
 }`,
  })
  const m = new T.Mesh(g, mat)
  m.frustumCulled = false
  m.renderOrder = 3
  return m
}

export function gravityStage(base) {
  const group = new T.Group(),
    zone = zoneOf('open-sky')
  if (zone?.id !== 'rift-v1') return { group, update() {} }
  const run = new T.Vector4()
  const extended = track.id === 'horizon-aurora'
  const lensRange = extended ? new T.Vector2(450, 650 / 700) : new T.Vector2(140, 1)
  const uniforms = { ...base, lensRange: { value: lensRange }, run: { value: run } }
  const dust = quads(
    uniforms,
    4608,
    /* glsl */ `
 ${field}
 varying vec2 uv0;
 varying vec4 ink;
 void main(){
   float i=float(gl_InstanceID), k=random01(i+51.),b=random01(i+137.),c=random01(i+7.);
   vec2 q=position.xy;
   uv0=q;
   vec4 p;
   if(i<4096.){
     float age=fract(k+time*(.23+c*.34));
     float s=140.+700.*fract(b+time*(.02+.036*c));
     float h=(c-.5)*42.+3.*sin(.047*s+k*6.);
     float d=7.+22.*age*age;
     vec4 start=modelViewMatrix*vec4(stream(s,d,h),1.);
     vec4 tip=modelViewMatrix*vec4(stream(s+1.+4.*k,d+.3+age*1.4,h+.3),1.);
     vec2 dir=normalize(tip.xy-start.xy+vec2(.00001));
     p=mix(start,tip,.5+.5*q.x);
     p.xy+=vec2(-dir.y,dir.x)*q.y*(.032+.097*c);
     vec3 color=mix(vec3(.19,.53,1.),vec3(.86,.37,1.),age);
     color=mix(color,vec3(1.,.055,.12),smoothstep(22.,27.,d));
     ink=vec4(color,fadeAt(s)*sin(age*3.14159)*smoothstep(2.,9.,-p.z));
   }else{
     // Focused pilot speed streaks in view space, derived from the recorded timers.
     float power=max(run.x*.28,max(run.y,run.z));
     vec2 v=axis(6.283185*b);
     float t=fract(c+time*(1.4+2.*k));
     p=vec4(v*(6.+k*16.),-43.+t*39.+q.x*(1.+3.*k),1.);
     p.xy+=vec2(-v.y,v.x)*q.y*.065;
     ink=vec4(mix(mix(vec3(.26,.75,1.),vec3(1.,.72,.2),step(2.5,run.w)),vec3(1.,.08,.18),step(.001,run.z)),power*sin(3.14159*t));
   }
   gl_Position=projectionMatrix*p;
 }`,
    /* glsl */ `
 varying vec2 uv0;
 varying vec4 ink;
 void main(){
    gl_FragColor=vec4(ink.rgb,ink.a*(1.-abs(uv0.x))*pow(1.-abs(uv0.y),2.));
 }`,
  )
  const lights = extended ? aurora(uniforms) : null
  if (lights) group.add(lights.mesh)
  const current = curtains(uniforms)
  group.add(current, dust)
  return {
    group,
    update(g, p) {
      const r = g.rift?.[p.i],
        s = wrap(p.s) - zone.s0
      group.visible =
        !!r && s > (extended ? 200 : 0) && (s < (extended ? 1380 : 860) || r.flight > 0 || r.recoil > 0)
      lights?.update(p)
      current.visible = !extended || s < 1120
      dust.visible = current.visible || !!r?.flight || !!r?.recoil
      if (group.visible)
        run.set(
          r.charge / 240,
          r.flight / (g.aurora?.[p.i]?.duration || 144),
          r.recoil / 108,
          g.aurora?.[p.i]?.tier || 0,
        )
    },
  }
}

export function updateGravityHud(g, p, radius) {
  const meter = document.getElementById('riftMeter'),
    band = document.getElementById('riftBand')
  const r = g.rift?.[p.i],
    z = r && zoneOf('open-sky')
  const bonus = g.aurora?.[p.i]
  const metres = z ? wrap(p.s) - z.s0 : -1
  const s = bonus ? 140 + ((metres - 450) * 700) / 650 : metres
  const visible = metres >= 0 && metres < z.s1 - z.s0
  const active = visible && s >= 60 && s < 840
  const stars = g.stars?.[p.i]
  const capture = stars && visible && (bonus ? metres >= 1350 : s >= 840)
  const river = bonus && visible && metres < 450
  const corridor = bonus && metres >= 1100 && metres < 1350
  const bank = document.getElementById('starBank')
  bank.hidden = !(bonus && visible && metres < 1100)
  if (!bank.hidden) {
    bank.textContent =
      '星能 ' +
      bonus.energy +
      '/9　' +
      ['基础', '延时', '强化', '超级'][bonus.tier] +
      '弹射　' +
      (bonus.duration / 120).toFixed(1) +
      ' s'
    bank.classList.toggle('charged', bonus.tier === 3)
  }
  meter.hidden = !(active || river || corridor || capture || r?.flight || r?.recoil)
  band.hidden = !active || (river && metres < 400)
  document.getElementById('ring').style.width = document.getElementById('ring').style.height = visible
    ? '17%'
    : ''
  const room = visible ? radius + z.param * ease(z.s1 - z.s0 - metres, 0, 55) : radius
  if (meter.hidden) return room
  const { a, depth } = currentAt(s, p)
  band.style.transform = 'rotate(' + -a + 'rad)'
  const ready = r.charge >= 240
  const risk = depth >= 22 && s >= 140 && active

  const left = Math.ceil(bonus ? 1100 - metres : 840 - s)
  let state = depth >= 14 ? '保持紫区' : '向左切入紫区'
  let status = Math.floor((r.charge * 100) / 240) + '%'
  if (s < 140) {
    state = '引力流即将开启'
    status = Math.ceil(140 - s) + ' m'
  } else if (r.recoil) {
    state = '过载 · 安全回拉'
    status = (r.recoil / 120).toFixed(1) + ' s'
  } else if (risk) {
    state = '危险 · 向右拉'
    status = '余 ' + Math.max(0, 27 - depth).toFixed(1) + ' m'
  } else if (r.flight) {
    state = '弹射中'
    status = (r.flight / 120).toFixed(1) + ' s'
  } else if (r.spent) {
    state = '本圈已弹射'
    status = '✓'
  } else if (ready) {
    state = '已蓄满 · 向右拉'
    status = left < 200 ? '余 ' + left + ' m' : '100%'
  } else if (left < 120) {
    state = '引力流即将结束'
    status = left + ' m'
  }
  let progress = r.recoil / 108 || r.flight / (bonus?.duration || 144) || r.charge / 240
  let color
  if (bonus && !r.recoil && !risk) {
    if (river) {
      state = metres > 395 ? '准备向左切入' : '星河航道'
      status = metres > 395 ? Math.ceil(450 - metres) + ' m' : '◆ × ' + stars.streak
      progress = bonus.energy / 9
      color = bonus.tier === 3 ? '#ffdc89' : '#8beaff'
    } else if (corridor) {
      state = '极光回廊'
      status = '◆ × ' + stars.streak
      progress = stars.streak / 14
      color = '#89ffdc'
    } else if (r.flight) {
      state = bonus.tier === 3 ? '超级弹射' : '弹射中'
      color = bonus.tier === 3 ? '#ffdc89' : '#8beaff'
    } else if (r.spent) {
      state = '回到中央 · 准备碎星'
      status = left + ' m'
      color = '#89ffdc'
    } else if (ready) {
      status = '余 ' + left + ' m'
    }
  }
  if (!bonus && stars && !risk && !r.recoil && !r.flight && !r.charge && !capture && (r.spent || depth < 9)) {
    if (stars.streak) {
      state = stars.flow ? '星流加速' : stars.streak >= 4 ? '星尘尾迹' : '星核连携'
      status = '◆ × ' + stars.streak
      progress = Math.min(1, stars.streak / 6)
      color = stars.flow ? '#ffe39c' : '#8beaff'
    } else if (!r.spent && s >= 140) {
      state = '左侧弹弓　·　中路星核'
      status = ''
    }
  }
  if (capture && !r.recoil) {
    const centered = Math.hypot(p.x, p.y) <= 4.8
    const steady = Math.hypot(p.vx, p.vy) <= 14
    const distance = z.s1 - z.s0 - metres
    state = !centered ? '轨道捕获 · 靠近中心' : !steady ? '轨道捕获 · 稳住方向' : '航向锁定 · 保持居中'
    status = Math.ceil(distance) + ' m'
    color = centered && steady ? '#ffdc89' : '#8beaff'
    progress = 1 - distance / (bonus ? 200 : 160)
  }
  meter.style.color = color || (r.recoil || risk ? '#ff6d79' : ready || r.flight ? '#80fff5' : '#d2baff')
  meter.querySelector('strong').textContent = (capture || color || !status ? '' : '引力弹弓　') + state
  meter.querySelector('span').textContent = status
  meter.querySelector('i').style.width = 100 * progress + '%'
  return room
}
