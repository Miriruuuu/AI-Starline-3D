import * as T from 'three'
import { R, TAU } from '../../game'
import { Foundry, align, metal, polar } from './foundry'
import { quads, noiseGLSL } from './flow'
import { pathGLSL } from './path'

const hull = 0x23304a,
  lip = 0x9caec1,
  recess = 0x0d1426,
  copper = 0xba5729,
  hot = 0xff5418,
  ice = 0x7fddff
const lamp = [0, 0, 1.5],
  flash = [1, 0, 1.5]

// Staggered structural ribs. Each stringer shears at a different length.
function breach() {
  const f = new Foundry()
  for (let i = 0; i < 32; i++) {
    const a = (i * TAU) / 32,
      k = ((i * 17) % 13) / 13
    const r = R + 0.24 + 2.7 * k * k,
      z = 1 - 4 * k
    if (i % 7 === 2 || i === 23) continue
    f.arc(a, 0.185, r, 0.94, z, 3.4, hull)
    f.arc(a, 0.19, r + 0.99, 0.6, z - 0.4, 2.4, lip)
    f.arc(a, 0.15, r + 0.2, 0.59, z + 1.75, 0.18, recess)
    f.arc(a, 0.12, r + 0.38, 0.16, z + 1.87, 0.09, i % 4 ? hot : ice, flash)
    for (const side of [-1, 1]) {
      f.arc(a + side * 0.079, 0.013, r + 0.1, 0.85, z + 1.8, 0.25, lip)
      f.arc(a + side * 0.078, 0.033, r + 0.74, 1.2, z, 0.53, recess)
    }
    if (i % 3 === 0) {
      f.arc(a, 0.17, r + 1.55, 1.9, z, 3.7, hull, [0, 0, 0], 0.045)
      for (let j = 0; j < 4; j++)
        f.arc(
          a - 0.06 + j * 0.04,
          0.021,
          r + 1.75,
          1.36,
          z + 1.89,
          0.15,
          j % 2 ? copper : lip,
          [0, 0, 0],
          0.032,
        )
    }
    const end = 3 + k * 12
    const section = (d, b, h) => [
      polar(b - 0.055, h, -d),
      polar(b + 0.055, h, -d - 1),
      polar(b + 0.055, h + 0.38, -d - 1),
      polar(b - 0.055, h + 0.38, -d),
    ]
    f.prism(section(-z, a, r + 0.46), section(end, a + 0.13 * k, r + 1 + 5 * k), i % 2 ? hull : lip, [0, 0, 0])
    // Bent exposed cooling pipes, with a live core at the broken tip.
    const line = (b, h, d, w) =>
      Array.from({ length: 7 }, (_, j) =>
        polar(b + (w * Math.sin((TAU * j) / 7)) / h, h + w * Math.cos((TAU * j) / 7), d),
      )
    for (let j = 0; j < 2; j++) {
      let prev = line(a - 0.09 + j * 0.023, r + 0.24, z, 0.14)
      for (let u = 1; u <= 6; u++) {
        const t = u / 6,
          next = line(
            a - 0.09 + j * 0.023 - 0.16 * t * t,
            r + 0.24 + (2 + 3 * k) * t * t,
            z - (end + j) * t,
            0.14,
          )
        f.prism(prev, next, u === 6 ? ice : j ? copper : recess, u === 6 ? lamp : [0, 0, 0])
        prev = next
      }
    }
  }
  return f.geometry()
}

function bulkhead() {
  const f = new Foundry()
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16
    f.arc(a, 0.38, R + 0.18, 0.64, 0, 1.18, hull)
    f.arc(a, 0.365, R + 0.82, 0.18, 0, 1.55, lip)
    f.arc(a, 0.33, R + 0.3, 0.29, 0.62, 0.12, recess)
    for (let j = -2; j <= 2; j++) f.arc(a + j * 0.061, 0.05, R + 0.35, 0.17, 0.71, 0.06, hot, flash)
    f.arc(a, 0.24, R + 0.99, 0.94, 0, 1.4, hull)
    f.arc(a, 0.17, R + 1.12, 0.49, 0.74, 0.16, copper)
    for (let j = -2; j <= 2; j++)
      f.arc(a + 0.031 * j, 0.016, R + 1.11, 0.5, 0.84, 0.1, recess, [0, 0, 0], 0.021)
  }
  return f.geometry()
}

function warning() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 160
  const c = canvas.getContext('2d')
  c.fillStyle = '#170e19e6'
  c.fillRect(0, 0, 1024, 160)
  c.fillStyle = '#ff8131'
  for (const y of [0, 154]) c.fillRect(0, y, 1024, 6)
  for (let i = 0; i < 6; i++)
    for (const x of [18 + i * 17, 895 + i * 17]) {
      c.beginPath()
      c.moveTo(x, 130)
      c.lineTo(x + 10, 130)
      c.lineTo(x + 36, 30)
      c.lineTo(x + 26, 30)
      c.fill()
    }
  c.textAlign = 'center'
  c.font = 'bold 55px Arial'
  c.fillStyle = '#fff4d8'
  c.fillText('GRAVITATIONAL ANOMALY', 512, 78, 710)
  c.font = 'bold 31px Arial'
  c.fillStyle = '#ff9f42'
  c.fillText('H O R I Z O N     / /     H U L L   B R E A C H', 512, 126)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.Mesh(
    new T.PlaneGeometry(16, 2.5),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
}

// Camera-facing discharge ribbons, vent plumes and embers share one GPU batch.
function discharge(uniforms) {
  return quads(
    uniforms,
    2560,
    /* glsl */ `
 ${noiseGLSL}
 uniform float time,radius;
 varying vec2 uv0;
 varying vec4 ink;
 varying float mist;
 vec3 bolt(float i,float t,float phase){
   float a=i*.785398+ .14 + t*.48;
   float h=sin(3.14159*t);
   float seed=phase+i*31.+t*64.;
   float r=radius-.1+3.2*h+1.8*h*(random01(seed)-.5);
   return vec3(axis(a)*r, 3.+h*(random01(seed+23.)*2.-1.)-t*3.);
 }
 void main(){
   float id=float(gl_InstanceID);
   float i=floor(id/64.),j=mod(id,32.);
   float k=random01(id+3.),w=random01(id+53.),b=random01(id+66.);
   vec2 q=position.xy;
   uv0=q;mist=0.;
   vec4 p;
   if(id<512.){
     float phase=floor(time*13.+i*2.);
     vec3 a=bolt(i,j/32.,phase),z=bolt(i,(j+1.)/32.,phase);
     vec4 m=modelViewMatrix*vec4(a,1.),n=modelViewMatrix*vec4(z,1.);
     vec2 d=normalize(n.xy-m.xy+vec2(.00001));
     float halo=step(32.,mod(id,64.));
     p=mix(m,n,q.x*.5+.5);
     p.xy+=vec2(-d.y,d.x)*q.y*mix(.072,.68,halo)+d*q.x*.046;
     ink=vec4(mix(vec3(.72,.92,1.),vec3(.26,.14,1.),halo),
              mix(1.,.46,halo)*smoothstep(.26,.62,random01(i*47.+phase)));
   }else{
     mist=1.;
     float smoke=step(2015.5,id);
     float angle=floor(w*9.)*6.283185/9.+.11;
     float age=fract(k+time*mix(1.15,.68,smoke)*(.55+.7*b));
     vec3 x=vec3(axis(angle)*(radius+.65),2.65);
     x+=vec3(axis(angle+.85*(w-.5))*(.4+b*3.)+axis(angle+1.57)*(k-.5)*10.,3.+7.*w)*age;
     p=modelViewMatrix*vec4(x,1.);
     vec2 dir=axis(angle+(k-.5)*1.8);
     vec2 size=mix(vec2(.32,.067),vec2(.32+age*2.1),smoke);
     p.xy+=mat2(dir,vec2(-dir.y,dir.x))*(q*size);
     ink=vec4(mix(vec3(1.,.27,.045),vec3(.36,.62,1.),smoke),mix(1.,.107,smoke)*(1.-age));
   }
   ink.a*=smoothstep(.4,4.,-p.z);
   gl_Position=projectionMatrix*p;
 }`,
    /* glsl */ `
 varying vec2 uv0;
 varying vec4 ink;
 varying float mist;
 void main(){
   float r=uv0.y*uv0.y+mist*uv0.x*uv0.x;
   gl_FragColor=vec4(ink.rgb,ink.a*pow(max(0.,1.-r),3.));
 }`,
  )
}

// Suspended panels and shield cells beyond the 34 m flight envelope.
function wreckage(uniforms) {
  const f = new Foundry()
  f.arc(0, 0.47, 12, 0.65, 0, 4, hull)
  for (const sign of [-1, 1]) {
    f.arc(0.21 * sign, 0.035, 11.6, 1.37, 0, 4.42, lip)
    f.arc(0, 0.44, 11.77, 0.24, sign * 1.6, 0.35, copper)
    f.arc(0, 0.41, 11.92, 0.2, sign * 2.04, 0.15, hot, lamp)
  }
  f.arc(0, 0.045, 11.87, 0.14, 0, 4.2, ice, lamp)
  const panel = f.geometry()
  panel.translate(-12, 0, 0)
  const shield = new T.CircleGeometry(1, 6)
  const group = new T.Group()
  for (const cell of [true, false]) {
    const count = cell ? 158 : 82
    const geo = new T.InstancedBufferGeometry().copy(cell ? shield : panel)
    geo.instanceCount = count
    const mat = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      depthWrite: !cell,
      vertexColors: !cell,
      defines: cell ? { CELL: 1 } : {},
      vertexShader: /* glsl */ `
   ${noiseGLSL}
   ${pathGLSL}
   uniform vec2 openSky;
   uniform float time,at;
   varying vec3 paint,eye;
   varying float alpha;
   varying vec2 local;
   #ifndef CELL
   attribute vec3 control;
   #endif
   void main(){
    float i=float(gl_InstanceID);
    float k=random01(i+13.),j=random01(i+82.),w=random01(i+71.);
    float t=.24*time*(.28+j);
    float a=6.283185*k+.068*sin(t);
    float s=openSky.x+18.+w*w*235.;
    float r=41.+23.*j;
    float scale=.15+1.35*j*j*j;
    #ifdef CELL
    s=openSky.x+8.+w*w*105.;
    scale=.55+1.88*j;
    r=40.+14.*k;
    paint=mix(vec3(.19,.38,1.),vec3(.25,.97,1.),k);
    #else
    paint=color*(1.+control.z);
    #endif
    local=position.xy;
    vec3 v=position*scale;
    #ifndef CELL
    v.z*=.35+1.7*k;
    #endif
    vec2 rot=axis(t+i);
    v.xz=mat2(rot,vec2(-rot.y,rot.x))*v.xz;
    rot=axis(3.*i-t*.6);
    v.xy=mat2(rot,vec2(-rot.y,rot.x))*v.xy;
    vec3 center=pointOnPath(s,axis(a)*(r+1.8*sin(t+i)));
    vec4 p=modelViewMatrix*vec4(center+v,1.);
    eye=-p.xyz;
    alpha=smoothstep(2.,22.,-p.z)*(1.-smoothstep(170.,290.,s-at));
    gl_Position=projectionMatrix*p;
   }`,
      fragmentShader: /* glsl */ `
   varying vec3 paint,eye;
   varying float alpha;
   varying vec2 local;
   void main(){
     if(alpha<.002)discard;
     #ifdef CELL
     vec2 p=abs(local);
     float d=.866025-max(p.y,dot(p,vec2(.866025,.5)));
     float rim=1.-smoothstep(.018,.042+fwidth(d),d);
     gl_FragColor=vec4(paint,alpha*(.09+.64*rim));
     #else
     vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
     gl_FragColor=vec4(paint*(.62+.52*n.y)+vec3(.17,.13,.21)*pow(1.-abs(n.z),4.),alpha);
     #endif
     #include <colorspace_fragment>
   }`,
    })
    const mesh = new T.Mesh(geo, mat)
    mesh.frustumCulled = false
    group.add(mesh)
  }
  return group
}

export function fracture(uniforms, s0) {
  const group = new T.Group()
  const mat = metal(
    uniforms,
    /* glsl */ `
 uniform float time;
 void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   viewPoint=-p.xyz;
   glow=control.z*(1.-control.x*(.37+.36*sin(time*6.+position.x*.17)));
   paint=color;
   visibility=smoothstep(.3,2.,-p.z)*(1.-smoothstep(146.,204.,-p.z));
   gl_Position=projectionMatrix*p;
 }`,
  )
  const rib = bulkhead()
  const warningSign = warning()
  warningSign.material.addEventListener('dispose', () => warningSign.material.map.dispose())
  warningSign.applyMatrix4(align(s0 - 92, 0, 10.4))
  warningSign.renderOrder = 3
  group.add(warningSign)
  for (const [i, d] of [148, 92, 48, 21].entries()) {
    const ring = new T.Mesh(rib, mat)
    ring.applyMatrix4(align(s0 - d))
    ring.rotateZ(0.032 * i)
    ring.rotateX(0.013 * i)
    group.add(ring)
  }
  const mouth = new T.Group()
  mouth.applyMatrix4(align(s0))
  mouth.add(new T.Mesh(breach(), mat), discharge(uniforms))
  group.add(mouth, wreckage(uniforms))
  return {
    group,
    update(s) {
      const d = s0 - s
      group.visible = d < 360 && d > -295
      mouth.visible = d < 196 && d > -32
      warningSign.material.opacity =
        T.MathUtils.smoothstep(d, 98, 120) * (1 - T.MathUtils.smoothstep(d, 202, 248))
      warningSign.visible = warningSign.material.opacity > 0.005
    },
  }
}
