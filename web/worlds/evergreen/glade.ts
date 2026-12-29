import * as T from 'three'
import { randomStream } from '../core/world'
import { Batch, tau, add, type P, type Wind } from './grove'

export function twilight(u: Wind) {
  const mat = new T.ShaderMaterial({
    uniforms: u,
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 ray;
 void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 ray=p.xyz*mat3(modelViewMatrix);
 gl_Position=projectionMatrix*p;
 }`,
    fragmentShader: `
 varying vec3 ray;
 uniform float time;
 float hash(vec3 p){
 p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
 }
 void main(){
 vec3 d=normalize(ray);
 vec3 sun=normalize(vec3(-.16,.46,-1.));
 float dist=length(d-sun);
 float h=d.y;
 vec3 col=mix(vec3(.47,.71,.59),vec3(.027,.23,.34),smoothstep(.03,.46,h));
 col=mix(col,vec3(.019,.025,.124),smoothstep(.41,.9,h));
 col+=vec3(1.26,.64,.22)*exp(-dist*4.1);
 col+=vec3(2.4,2.31,1.66)*(1.-smoothstep(.066,.069,dist));
 vec3 p=d*91.;
 col+=vec3(.74,.99,.88)*smoothstep(.85,1.,hash(floor(p)))*exp(-length(fract(p)-.5)*18.);
 col=mix(vec3(.013,.046,.087),col,smoothstep(-.33,.09,h));
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  const sky = new T.Mesh(new T.SphereGeometry(475, 48, 24), mat)
  sky.renderOrder = 90
  return sky
}

export function wilderness(seed: number, mat: T.Material) {
  const rand = randomStream(seed),
    b = new Batch()
  for (let i = 0; i < 126; i++) {
    const a = (tau * i) / 126,
      r = 215 + rand() * 145
    const h = 36 + rand() * (i % 3 ? 42 : 69)
    b.origin(Math.sin(a) * r, 0, -Math.cos(a) * r, -a)
    const top: P = [0, h, 0]
    b.limb([[0, -69, 0], [-5, h * 0.36, 0], top], [13, 6, 3], 0x352441, 7)
    for (const s of [-1, 1]) {
      const end: P = [s * (14 + rand() * 14), h - 14 - rand() * 9, 2]
      b.rod([0, h * 0.31, 0], end, 3.9, 0x253338, 1)
      b.bead(end, [25, 13, 23], 0x175249)
    }
    for (let j = 0; j < 5; j++) {
      const p = add(top, rand() * 32 - 16, rand() * 11, rand() * 15)
      b.bead(p, [12 + rand() * 13, 8 + rand() * 9, 18], j % 2 ? 0x256447 : 0x469653)
    }
    b.bead([0, -18, 0], [43, 37, 45], 0x106152)
    for (let k = 0; k < 12; k++) {
      const x = (rand() - 0.5) * 42,
        z = rand() * 23,
        y = rand() * 31
      const w = rand() * 11 + 8
      b.bead([x, y, z], [w, 0.71 * w, w], k % 2 ? 0x23542f : 0x34633b)
    }
    for (let k = 0; k < 5; k++) {
      const x = rand() * 27 - 13
      b.rod([x, 0, 19], [x + 2, h * 0.69, 19], 1.05, 0x302c33, 0.24)
    }
  }
  return b.mesh('Farwoods', mat)
}

export function fireflies(u: Wind, seed: number) {
  const random = randomStream(seed)
  const points = []
  for (let i = 0; i < 830; i++) {
    const a = random() * tau,
      r = 69 + random() * 86
    points.push(r * Math.sin(a), 8 + random() * 62, r * Math.cos(a))
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const m = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
 uniform float time;
 varying float brightness;
 varying vec3 tint;
 void main(){
 vec3 p=position;
 p.x+=2.2*sin(.54*time+p.z);
 p.y+=1.7*cos(.8*time+p.x*.18);
 p.z+=sin(time*.68+p.x)*1.7;
 brightness=.08+.81*pow(.5+.5*sin(time*1.64+position.x),3.);
 tint=mix(vec3(1.,.76,.14),vec3(.16,1.,.71),step(.47,fract(position.z)));
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(900.*length(modelViewMatrix[0].xyz)/max(1.,-mv.z),3.,27.);
 }`,
    fragmentShader: `
 varying float brightness;
 varying vec3 tint;
 void main(){
 float r=length(gl_PointCoord-.5);
 gl_FragColor=vec4(tint*brightness*(exp(-r*r*24.)*.67+3.*exp(-r*r*279.)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  return new T.Points(g, m)
}

export function butterflies(u: Wind, seed: number) {
  const rand = randomStream(seed),
    positions: number[] = [],
    colors: number[] = [],
    offsets: number[] = []
  for (let j = 0; j < 65; j++) {
    const a = (tau * j) / 65,
      r = 73 + rand() * 41,
      y = 21 + rand() * 29
    const col = new T.Color([0x5dfaff, 0xffab45, 0xff8ce1][j % 3])
    for (const side of [-1, 1])
      for (let k = 0; k < 2; k++) {
        for (let i = 0; i < 8; i++) {
          const pt = (n: number) => [
            Math.cos((n * tau) / 8) * (k ? 0.45 : 0.72) + (k ? -0.31 : 0.48),
            0,
            side * (0.78 + Math.sin((n * tau) / 8) * 0.72) * (k ? 0.74 : 1),
          ]
          positions.push(0, 0, 0, ...pt(i), ...pt(i + 1))
          for (const f of [1.64, 1, 0.38]) {
            colors.push(col.r * f, col.g * f, col.b * f)
            offsets.push(r * Math.sin(a), y, -r * Math.cos(a))
          }
        }
      }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('anchor', new T.Float32BufferAttribute(offsets, 3))
  const m = new T.ShaderMaterial({
    uniforms: u,
    vertexColors: true,
    side: T.DoubleSide,
    vertexShader: `
 attribute vec3 anchor;
 varying vec3 tone;
 uniform float time;
 void main(){
 float t=time+anchor.x;
 float angle=sin(t*9.)*1.21;
 vec3 p=vec3(position.x,abs(position.z)*sin(angle),position.z*cos(angle));
 float a=atan(anchor.x,-anchor.z)+.58*sin(t*.47);
 p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
 p+=anchor+vec3(5.*sin(t*.67),3.*cos(t*.91),4.*cos(t*.67));
 tone=color;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
 varying vec3 tone;
 void main(){
 gl_FragColor=vec4(tone,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  const mesh = new T.Mesh(g, m)
  mesh.frustumCulled = false
  return mesh
}

// Feather each shaft across its width and fade both ends into the valley.
// Depth testing leaves the foreground and the stadium untouched.
export function shafts(u: Wind) {
  const pos: number[] = [],
    uv: number[] = []
  for (let i = 0; i < 15; i++) {
    const a = ((i % 5) - 2) * 0.044 + Math.floor(i / 5) * 2.094 - 0.16
    for (const j of [0, 1, 2, 0, 2, 3]) {
      const h = j > 1 ? 1 : 0,
        w = j === 0 || j === 3 ? -1 : 1
      const x = 34 * (1 - h) + w * (h ? 2.1 : 6.1) * (i % 2 ? 1 : 0.44)
      pos.push(166 * Math.sin(a) + x * Math.cos(a), -4 + 98 * h, -166 * Math.cos(a) + x * Math.sin(a))
      uv.push(w, h)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const m = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `
 varying vec2 v;
 uniform float time;
 void main(){
 vec3 p=position;
 p.x+=sin(time*.27+floor(position.z/50.))*1.53*(1.-uv.y);
 v=uv;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
 varying vec2 v;
 void main(){
 float a=(1.-smoothstep(.0,1.,abs(v.x)))*sin(v.y*3.14159);
 gl_FragColor=vec4(.89,.74,.34,.139*a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  m.forceSinglePass = true
  return new T.Mesh(g, m)
}
