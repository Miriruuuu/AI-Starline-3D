import * as T from 'three'
import { celestialEnd, wrap, TAU } from '../../game'
import { Foundry, align, metal } from './foundry'
import { pathGLSL } from './path'
import { craneGeometry } from '../../worlds/celestial/cranes'
import { quads } from './flow'

export function clearance(p, t) {
  const s = wrap(p.s),
    f = T.MathUtils.clamp((s - 870) / 180, 0, 1)
  return (
    p.y +
    16 -
    10 * f * f * (3 - 2 * f) -
    0.68 * Math.sin(s * 0.034 + t * 0.9 + p.x * 0.12) -
    0.32 * Math.sin(s * 0.081 - t * 1.25 - p.x * 0.24)
  )
}

function shrine(u) {
  const f = new Foundry(),
    gold = 0xffc358,
    red = 0xad3230,
    stone = 0xfff6da,
    jade = 0x116373
  // Control holds distance, emissive fraction and wind displacement.
  function block(s, x, y, w, h, d, color, lit = 0) {
    f.plate(
      [
        [x - w / 2, y - h / 2],
        [x + w / 2, y - h / 2],
        [x + w / 2, y + h / 2],
        [x - w / 2, y + h / 2],
      ],
      0,
      d,
      color,
      [s, lit, 0],
    )
  }
  for (let s = 351; s < 646; s += 5) {
    block(s, 0, -15, 25, 1, 3.95, stone)
    block(s, 0, -14.48, 4, 0.08, 4, red)
    for (const k of [-1, 1]) {
      block(s, 2.15 * k, -14.46, 0.16, 0.12, 4, gold, 1)
      block(s, 12 * k, -13, 1, 3.9, 1, stone)
      block(s, 12 * k, -11, 1.2, 0.34, 1.2, gold)
    }
  }
  for (let s of [350, 425, 500, 575, 650, 1500]) {
    const main = s === 650
    for (const k of [-1, 1]) {
      const x = k * 15.5
      block(s, x, 0, main ? 2.6 : 1.4, 36, 2.3, red)
      for (let y of [-14, -12, 10, 13, 16]) block(s, x, y, main ? 3.3 : 1.85, 0.65, 3.1, gold, 0.4)
      block(s, k * 14, 0, 0.17, 25, 0.24, gold, 1)
      block(s, k * 17, -2, 0.5, 30, 0.5, stone)
      for (let j = 0; j < 3; j++) {
        let lx = k * (19 + j * 2.6),
          y = 10 - j * 2
        block(s, lx, 13, 0.095, 2 * (13 - y), 0.1, gold)
        for (let row = -3; row <= 3; row++) {
          const r = 1.9 - 0.095 * row * row
          block(s, lx, y + row * 0.35, r, 0.36, r, row % 2 ? 0xf1421c : 0xfd6022, 0.42)
        }
        for (let t = -1; t <= 1; t++) block(s, lx + t * 0.13, y - 2.9, 0.068, 1.3, 0.09, gold, 0.6)
        for (let d of [-1, 1]) block(s, lx, y + d * 1.3, 1.1, 0.24, 1.15, gold, 1)
        block(s, lx, y - 2.3, 0.15, 2.1, 0.15, red)
      }
    }
    for (const k of [-1, 1]) {
      for (let i = 0; i < 4; i++)
        block(s, k * 15.5, 11.6 + i * 0.65, 3 + i * 1.4, 0.6, 3.3, i % 2 ? jade : gold, 0.25)
      for (let i = 1; i <= 14; i++) block(s, k * i * 1.46, 15, 0.19, 1.9, 2.48, gold, 0.3)
      for (let i = 0; i < 3; i++)
        block(s, k * (15.5 + i * 0.27 - 0.27), 0, 0.08, 19, 2.39, i === 1 ? gold : 0xe2522f, 0.23)
    }
    block(s, 0, 15, 44, 1.2, 2.35, jade)
    block(s, 0, 15, 44, 2, 2.2, red)
    block(s, 0, 14, 44, 0.28, 2.4, gold, 1)
    for (let level = 0; level < (main ? 3 : 1); level++) {
      const w = 27 - level * 5,
        h = 16 + level * 4
      for (const k of [-1, 1])
        for (let i = 0; i < 10; i++) {
          const e = i / 10,
            a = k * w * e,
            b = k * w * (e + 0.1),
            lift = (x) => h + 4 * x ** 4
          for (let j = 0; j < 2; j++) {
            const dy = j ? 0 : 0.45
            f.plate(
              [
                [a, lift(e) + dy],
                [b, lift(e + 0.1) + dy],
                [b, lift(e + 0.1) + dy + (j ? 0.45 : 2)],
                [a, lift(e) + dy + (j ? 0.45 : 2)],
              ],
              0,
              j ? 6 : 5,
              j ? gold : jade,
              [s, j * 0.65, 0],
            )
          }
        }
      block(s, 0, h + 3.3, w * 1.55, 2, 3, red)
      block(s, 0, h + 4.2, w * 1.6, 0.3, 3.4, gold, 0.5)
    }
    if (main) {
      for (const r of [24, 25, 29]) f.arc(0, TAU, r, 0.32, -4, 0.5, gold, [s, 1, 0])
      for (let i = 0; i < 96; i++) f.arc((i * TAU) / 96, 0.009, 26, i % 4 ? 1.4 : 5, -4, 0.25, gold, [s, 1, 0])
      block(s, 0, 16, 12, 4.7, 5.9, gold)
      block(s, 0, 16, 11.5, 4.2, 6, 0x142838)
    }
  }
  for (let s = 360; s < 1500; s += 24) {
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8
      if (s > 900 && Math.sin(a) < -0.1) continue
      f.arc(a, 0.17, 13.94, 0.13, 0, 0.22, gold, [s, 1, 0])
      f.arc(a, 0.024, 13.7, 0.53, 0, 0.56, stone, [s, 1, 0])
    }
  }
  // Wind-borne silk rails and gold selvages.
  for (const k of [-1, 1])
    for (let s = 350; s < 1500; s += 2) {
      const y = 4 * Math.sin(s * 0.048) + 2,
        x = k * 15
      for (let j = 0; j < 2; j++) {
        const dy = j ? 0.63 : 0
        const b = f.xyz.length / 3
        for (const step of [0, 2])
          for (const side of [-1, 1])
            f.vertex(
              [
                x,
                y + dy + side * (j ? 0.065 : 0.62) + 4 * (Math.sin((s + step) * 0.048) - Math.sin(s * 0.048)),
                0,
              ],
              j ? gold : s < 650 ? red : 0x258694,
              [s + step, j, 1],
            )
        f.ids.push(b, b + 1, b + 2, b + 2, b + 1, b + 3)
      }
    }
  const mesh = new T.Mesh(
    f.geometry(),
    metal(
      u,
      `
 ${pathGLSL}
 uniform float at,time;
 void main(){
 float s=control.x;
 vec2 q=position.xy;
 q.y+=control.z*1.35*sin(s*.18-time*3.);
 vec3 p=pointOnPath(s,q)-normalize(frameAt(sampleIndex(s+.5),0)-frameAt(sampleIndex(s-.5),0))*position.z;
 vec4 eye=modelViewMatrix*vec4(p,1.);
 viewPoint=eye.xyz;paint=color;glow=control.y;
 visibility=(1.-smoothstep(140.,260.,abs(s-at)))*smoothstep(.5,2.,-eye.z);
 gl_Position=projectionMatrix*eye;
 }`,
    ),
  )
  mesh.frustumCulled = false
  return mesh
}
function plaque() {
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 256
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#102e3e'
  ctx.fillRect(0, 0, 768, 256)
  ctx.strokeStyle = '#d9a948'
  ctx.lineWidth = 6
  ctx.strokeRect(9, 9, 750, 238)
  ctx.font = 'bold 194px KaiTi, STKaiti, serif'
  ctx.fillStyle = '#ffe389'
  ctx.textAlign = 'center'
  ctx.fillText('南 天 门', 384, 194)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  const m = new T.Mesh(new T.PlaneGeometry(11, 4), new T.MeshBasicMaterial({ map: tex, transparent: true }))
  m.applyMatrix4(align(650, 0, 16))
  m.translateZ(3.12)
  return m
}

// Same smooth shoulder, rising face and breaking lip as sky::roller.
const waveGLSL = /* glsl */ `
uniform float surfing;
float roller(float s,float x) {
  float second=step(1240.,s);
  float d=s-1140.-second*200.;
  float edge=abs(x-second*4.5)-mix(4.5,2.,second);
  return surfing*(3.4+.8*second)*(1.-smoothstep(0.,5.,edge))*smoothstep(-56.,0.,d)*(1.-smoothstep(0.,22.,d));
}
`

function spindrift(u) {
  return quads(
    u,
    440,
    `
 ${pathGLSL}
 ${waveGLSL}
 uniform float time;
 varying float alpha;
 varying vec2 corner;
 void main(){
 float i=float(gl_InstanceID);
 float second=mod(i,2.);
 float scale=fract(i*.54761);
 float t=fract(i*.31415+time*(.62+.57*scale));
 float x=second*4.5+(fract(i*.754877)-.5)*(16.-second*5.);
 float s=1140.+second*200.-5.+scale*6.;
 float height=roller(s,x);
 float y=-6.+.68*sin(s*.034+time*.9+x*.12)+.32*sin(s*.081-time*1.25-x*.24)+height;
 y+=t*(2.-t)*(1.+scale*1.6);
 vec4 eye=modelViewMatrix*vec4(pointOnPath(s+t*6.,vec2(x,y)),1.);
 eye.xy+=position.xy*(.05+.24*scale+.26*t);
 alpha=sin(t*3.14159)*smoothstep(.4,2.4,height)*smoothstep(3.,11.,-eye.z);
 corner=position.xy;
 gl_Position=projectionMatrix*eye;
 }`,
    `
 varying float alpha;
 varying vec2 corner;
 void main(){gl_FragColor=vec4(1.,.93,.72,alpha*max(0.,1.-dot(corner,corner)));}
 `,
  )
}

function sea(u) {
  const g = new T.PlaneGeometry(2, 2, 160, 420)
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: u,
      side: T.DoubleSide,
      transparent: true,
      forceSinglePass: true,
      vertexShader: `
 ${pathGLSL}
 ${waveGLSL}
 uniform float time,at;
 varying vec2 q;
 varying float billow;
 void main(){
 float s=855.+uv.y*695.,x=position.x*94.;
 q=vec2(x,s);
 float k=clamp((s-870.)/180.,0.,1.);
 float y=-16.+10.*k*k*(3.-2.*k)+.68*sin(s*.034+time*.9+x*.12)+.32*sin(s*.081-time*1.25-x*.24);
 float b=smoothstep(12.,48.,abs(x));
 billow=b*(6.+4.*sin(x*.17+time*.46+s*.095)+2.*cos(s*.24-x*.27-time*.7));
 y+=roller(s,x)+billow-28.*smoothstep(1480.,1550.,s)-42.*(1.-smoothstep(855.,910.,s));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(pointOnPath(s,vec2(x,y)),1.);
 }`,
      fragmentShader: `
 ${waveGLSL}
 varying vec2 q;
 varying float billow;
 uniform float time,at;
 uniform vec4 wakes[8];
 float hash(vec2 p){
 vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
 }
 float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 float mist(vec2 p){return .54*noise(p)+.28*noise(p*2.1)+.13*noise(p*4.3)+.05*noise(p*9.);}
 void main(){
 float x=q.x,s=q.y;
 vec2 p=q*.1+time*vec2(.044,.023);
 float n=mist(p),c=mist(p*1.8+vec2(n*2.2,time*.07));
 float light=.54*n+.46*c+billow*.024;
 vec3 col=mix(vec3(.095,.33,.62),vec3(.81,.937,1.),smoothstep(.2,.64,light));
 col=mix(col,vec3(1.,.895,.674),smoothstep(.59,.8,light));
 float filigree=abs(fract(light*5.)-.5);
 col+=vec3(.15,.104,.068)*(1.-smoothstep(.01,.055+fwidth(light)*4.,filigree));
 float streak=noise(vec2(x*5.+n,s*.072+time*2.));
 col+=.19*smoothstep(.74,.92,streak);
 // Jade shadow on the rising face, sunlit scallops breaking over the lip.
 float rise=roller(s,x);
 if(rise>.001){
   float side=step(1240.,s);
   float crest=rise/(3.4+.8*side);
   float foam=smoothstep(.78,1.,crest+(c-.5)*.43);
   float curl=fract(crest*3.2-.86*n-time*.65);
   float threads=smoothstep(.82,.98,curl)*(1.-smoothstep(.98,1.,curl));
   vec3 face=mix(vec3(.006,.19,.29),vec3(.02,.67,.68),n);
   face+=vec3(.31,.34,.25)*threads;
   face=mix(face,vec3(1.,.68,.19),smoothstep(.67,.85,crest+.12*n));
   face=mix(face,vec3(1.4,1.32,1.),foam);
   col=mix(col,face,smoothstep(0.,.34,crest)*.94);
 }
 float wake=0.,shade=0.;
 for(int i=0;i<8;i++){
 vec4 r=wakes[i];float d=r.x-s;
 shade+=r.z*.56*exp(-.22*d*d-.39*(x-r.y)*(x-r.y));
 if(d>0. && d<48. && r.z>0.){
 float a=abs(x-r.y+r.w*d);
 float line=a-.28*d-.36+(c-.5)*min(4.,d*.4);
 float w=exp(-abs(line)*1.7)+.32*exp(-abs(line-1.5)*2.);
 shade+=r.z*.65*exp(-abs(line+1.)*.9)*(1.-smoothstep(1.,32.,d));
 wake+=r.z*w*(1.-smoothstep(8.,48.,d));
 }}
 col=mix(col,vec3(.014,.155,.36),min(.88,shade));
 col+=wake*vec3(.85,.72,.51);
 float border=abs(abs(x)-11.);
 col+=vec3(1.,.57,.15)*(1.-smoothstep(.03,.17+fwidth(x),border))*smoothstep(.15,.42,fract(s/12.));
 float opacity=(1.-smoothstep(60.,92.,abs(x)))*smoothstep(855.,910.,s)*(1.-smoothstep(1490.,1550.,s));
 if(opacity<.02)discard;
 gl_FragColor=vec4(col,opacity);
 #include <colorspace_fragment>
 }`,
    }),
  )
  m.frustumCulled = false
  m.renderOrder = -2
  return m
}
function wisps(u) {
  return quads(
    u,
    680,
    `
 ${pathGLSL}
 uniform float time,at;
 varying vec2 uv0;
 varying float alpha;
 void main(){
 float i=float(gl_InstanceID),t=fract(i*.618+time*.43);
 float s=at+fract(i*.754877-time*.29)*154.-14.;
 float a=i*13.374,r=9.+fract(i*.328)*5.;
 vec2 q=vec2(cos(a),sin(a))*r;
 float strand=position.y*mix(.21,3.8,step(650.,s))*fract(i*.579);
 vec4 eye=modelViewMatrix*vec4(pointOnPath(s+strand,q),1.);
 eye.x+=position.x*(.025+.052*t);
 uv0=position.xy;
 alpha=smoothstep(350.,400.,s)*(1.-smoothstep(1460.,1500.,s))*smoothstep(1.,12.,-eye.z)*(1.-smoothstep(65.,135.,-eye.z));
 gl_Position=projectionMatrix*eye;
 }`,
    `
 varying vec2 uv0;varying float alpha;
 void main(){
 gl_FragColor=vec4(1.,.84,.51,alpha*(1.-abs(uv0.x))*(1.-abs(uv0.y))*.94);
 }`,
  )
}
export function stairway(uniforms) {
  if (!celestialEnd()) return
  const group = new T.Group(),
    wakes = Array.from({ length: 8 }, () => new T.Vector4())
  const u = {
    ...uniforms,
    wakes: { value: wakes },
    surfing: { value: 0 },
    splashes: { value: new Float32Array(8) },
  }
  const sign = plaque()
  sign.material.addEventListener('dispose', () => sign.material.map.dispose())
  group.add(shrine(u), sign, sea(u), wisps(u), flock(u), spray(u), spindrift(u))
  return {
    group,
    update(g, me) {
      const s = wrap(me.s)
      group.visible = s > 92 && s < 1640
      sign.visible = Math.abs(s - 650) < 175
      u.surfing.value = g.clouds ? 1 : 0
      for (const w of wakes) w.z = 0
      for (const p of g.players) {
        const d = wrap(p.s)
        const run = g.clouds?.[p.i]
        u.splashes.value[p.i] = (run?.splash || 0) / 40
        if (d >= 910 && d < 1500)
          wakes[p.i].set(
            d,
            p.x,
            run?.airborne ? 0 : run?.riding ? 1 : 1 - T.MathUtils.smoothstep(clearance(p, g.time), 1, 6),
            p.vx / Math.max(p.v, 30),
          )
      }
    },
  }
}

function flock(u) {
  const birds = new T.InstancedMesh(
    craneGeometry(),
    new T.ShaderMaterial({
      uniforms: u,
      vertexColors: true,
      side: T.DoubleSide,
      vertexShader: `
 ${pathGLSL}
 uniform float time,at;
 varying vec3 hue;
 void main(){
 float id=float(gl_InstanceID),j=mod(id,7.)-3.,i=floor(id/7.);
 float side=mod(i,2.)*2.-1.;
 float s=1050.+105.*i+sin(time*.64+i)*37.-abs(j)*5.;
 float beat=sin(time*3.35+id*7.5);
 vec3 p=position;
 float t=pow(abs(p.z)/3.1,1.52);
 p.y+=t*(.32+beat*1.95);
 p.z*=1.-.19*t*beat*beat;
 p.x-=t*.48;
 p*=.67;
 vec2 q=vec2(side*(23.+j*3.3)+p.z,2.5+2.*sin(time*.94+i)+.75*j+p.y);
 hue=color*(.82+.17*beat);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(pointOnPath(s+p.x,q),1.);
 }`,
      fragmentShader: `
 varying vec3 hue;
 void main(){
 gl_FragColor=vec4(hue,1.);
 #include <colorspace_fragment>
 }`,
    }),
    28,
  )
  birds.frustumCulled = false
  return birds
}

function spray(u) {
  // Two wingtip vortices per rider. Wakes use the same time and position on replay seeks.
  return quads(
    u,
    8 * 96,
    `
 ${pathGLSL}
 ${waveGLSL}
 uniform vec4 wakes[8];
 uniform float splashes[8];
 uniform float time;
 varying vec2 corner;
 varying float opacity;
 void main(){
 int rider=gl_InstanceID/96;
 float i=float(gl_InstanceID);
 vec4 r=wakes[rider];
 float t=fract(i*.618034+time*3.7);
 float side=mod(i,2.)*2.-1.;
 float d=t*(9.+fract(i*.712)*11.);
 float bloom=splashes[rider];
 float x=r.y-r.w*d+side*(.88+d*(.22+.14*fract(i*.716)+.46*bloom));
 float s=r.x-d;
 float f=clamp((s-870.)/180.,0.,1.);
 float y=-16.+10.*f*f*(3.-2.*f)+.68*sin(s*.034+time*.9+x*.12)+.32*sin(s*.081-time*1.25-x*.24);
 y+=roller(s,x)+.18+sin(t*3.14)*(.55+1.32*fract(i*.368)+bloom*3.5);
 vec4 eye=modelViewMatrix*vec4(pointOnPath(s,vec2(x,y)),1.);
 eye.xy+=position.xy*vec2(.16+.52*t,.09+.26*t)*(1.+bloom);
 corner=position.xy;
 opacity=r.z*(1.-t)*smoothstep(1.,4.,-eye.z);
 gl_Position=projectionMatrix*eye;
 }`,
    `
 varying vec2 corner;
 varying float opacity;
 void main(){
 float v=max(0.,1.-dot(corner,corner));
 gl_FragColor=vec4(.65,.92,1.,v*v*opacity);
 }`,
  )
}
