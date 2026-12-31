import * as T from 'three'
import { createWhale } from '../../worlds/atlantis/whale'
import { align } from './foundry'
import { pathGLSL } from './path'
import { noiseGLSL, quads } from './flow'
import { wrap } from '../../game'

const smooth = T.MathUtils.smoothstep
export function waveTarget(a, s) {
  if (!a || s < 1870 || s >= 2250 || a.beat >= 3) return null
  const i = a.beat
  return { x: [4, 0, -4][i], y: [-1, 4, 0][i], s: 1943 + i * 110 + a.age * 0.2 }
}

// The crest's bright lip traces the outer catch radius. The pearl marks the perfect pocket.
function crest(u) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(29, 29, 48, 48),
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: `varying vec2 q; void main(){
    q=position.xy;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(q,.039*dot(q,q),1.);
  }`,
      fragmentShader: `
    uniform float time,strength;
    varying vec2 q;
    void main(){
      float a=atan(q.y,q.x),r=length(q);
      float t=time*4.;
      float noise=.22*sin(8.*a-t)+.11*cos(17.*a+t)+.05*sin(46.*a-t*2.);
      float lip=abs(r-7.5-noise);
      float pearl=abs(r-3.2-.08*sin(6.*a+t));
      float lace=pow(.5+.5*cos(a*20.+r*2.-t),6.);
      float crest=exp(-lip*2.5)+.34*exp(-lip*.63)*(1.+lace);
      float center=exp(-pearl*6.)+.42*exp(-pearl*1.5);
      float wash=.5+.5*sin(3.*r-2.*t+noise*4.);
      vec3 col=vec3(.14,.87,1.)*(crest+.17*wash)+vec3(1.,.74,.22)*(center+.18*exp(-r*.42));
      col+=vec3(1.,.83,.44)*exp(-lip*8.)+vec3(.64,.47,.13)*smoothstep(2.,3.,r)*step(r,3.2);
      float sheet=exp(-abs(r-8.4)*.58)*(.5+.5*sin(4.*r-1.7*t+noise*7.));
      col+=vec3(.19,.81,1.)*sheet+vec3(.92,.68,.18)*exp(-abs(r-10.-noise)*12.);
      float alpha=crest+center+sheet+.12*exp(-abs(r-10.)*1.8)+.17*wash*(1.-smoothstep(5.,11.,r));
      gl_FragColor=vec4(col,min(1.,alpha)*strength);
    }`,
    }),
  )
  mesh.matrixAutoUpdate = false
  mesh.renderOrder = 4
  return mesh
}

// Long, tapered sheets of water around a hollow eye. Positive time turns clockwise.
function spiral(u) {
  const geo = new T.InstancedBufferGeometry()
  const xyz = [],
    idx = []
  for (let i = 0; i <= 320; i++) {
    for (let j of [-1, 1]) xyz.push(i / 320, j, 0)
    const n = i * 2
    if (i < 320) idx.push(n, n + 1, n + 2, n + 2, n + 1, n + 3)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setIndex(idx)
  geo.instanceCount = 30
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader:
        pathGLSL +
        noiseGLSL +
        `
    uniform float time,at;
    varying vec4 v;
    void main(){
      float i=float(gl_InstanceID);
      bool core=i<6.;
      float s=2240.+position.x*410.;
      float d=s-at;
      float f=random01(i+17.);
      float a=6.283185*i/(core?6.:24.)-time*(core?2.7:1.3)-(s-2250.)*(core?.065:.038);
      a+=sin(s*.064+time+f*6.)*(core?.15:.36)+position.y*(core?.49:.09+.13*f);
      float r=core?1.65+.46*f:10.5+f*3.3;
      r+=sin(s*.125+time*2.+i)*(.16+f*.25);
      r*=core?1.+3.*(1.-smoothstep(2240.,2280.,s)):1.;
      v=vec4(position.y,s*.4+i*4.,core?1.:0.,smoothstep(2240.,2256.,s)*(1.-smoothstep(2615.,2650.,s))*smoothstep(-9.,6.,d)*(1.-smoothstep(75.,158.,d)));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(pointOnPath(s,axis(a)*r),1.);
    }`,
      fragmentShader: `
    uniform float time;
    varying vec4 v;
    void main(){
      float line=abs(v.x);
      float flow=.5+.5*cos(v.y-time*11.+sin(v.y*.42)*2.+v.x*2.);
      float foam=pow(flow,8.);
      float rim=exp(-abs(line-.81)*25.);
      vec3 water=mix(vec3(.015,.31,.68),vec3(.09,1.,.88),flow);
      vec3 core=mix(vec3(.015,.016,.11),vec3(.48,.23,1.),flow*.46+rim*.4);
      vec3 c=mix(water+vec3(.5,.82,1.)*(foam*.42+rim*.25),core,v.z);
      gl_FragColor=vec4(c,v.w*(1.-smoothstep(.8,1.,line))*mix(.14+.24*foam+rim*.32,.85,v.z));
    }`,
    }),
  )
  mesh.renderOrder = 2
  mesh.frustumCulled = false
  return mesh
}

function spray(u) {
  return quads(
    u,
    2600,
    pathGLSL +
      noiseGLSL +
      `
   uniform float time,at;
   varying vec2 q; varying float bright;
   void main(){
     float i=float(gl_InstanceID);
     float f=random01(i+6.),b=random01(i+64.);
     float s=at-10.+mod(111.*random01(i+4.)+time*29.,111.);
     float r=2.36+8.*f;
     float a=b*6.283185-time*1.93-s*.022;
     vec2 dir=axis(a);
     vec4 p=modelViewMatrix*vec4(pointOnPath(s,r*dir),1.);
     vec4 h=modelViewMatrix*vec4(pointOnPath(s+.46,r*axis(a-.13)),1.);
     q=position.xy;
     vec2 d=normalize(h.xy-p.xy+vec2(.00001));
     p.xy+=d*q.x*(.13+.5*b)+vec2(-d.y,d.x)*q.y*(.013+.037*f);
     bright=smoothstep(2246.,2268.,s)*(1.-smoothstep(2624.,2650.,s))*(1.-smoothstep(36.,100.,s-at))*smoothstep(1.,6.,-p.z);
     gl_Position=projectionMatrix*p;
   }`,
    `varying vec2 q;varying float bright;
   void main(){gl_FragColor=vec4(.38,1.,.87,bright*(1.-smoothstep(.0,1.,length(q)))*.76);}`,
  )
}

export function abyssStage(u, parent) {
  const whale = createWhale(),
    mount = new T.Group()
  mount.matrixAutoUpdate = false
  mount.add(whale.root)
  const strength = { value: 0 },
    pressure = crest({ ...u, strength }),
    field = spiral(u),
    particles = spray(u)
  parent.add(mount, pressure, field, particles)
  return (g, p, s) => {
    const run = g.abyss?.[p.i]
    mount.visible = !!run && s > 1770 && s < 2280
    field.visible = particles.visible = !!run && s > 2090 && s < 2660
    const target = waveTarget(run, s)
    pressure.visible = !!target
    if (target) {
      const d = target.s - s
      strength.value = smooth(d, -1, 4) * (1 - smooth(d, 87, 114))
      align(target.s, target.x, target.y, pressure.matrix)
      pressure.matrixWorldNeedsUpdate = true
    }
    if (!mount.visible) return
    const rise = smooth(s, 1770, 1930),
      cross = smooth(s, 2060, 2240)
    align(
      s + 66 - 22 * cross,
      -27 + cross * 64,
      -51 + rise * 66 + 7 * smooth(s, 2020, 2150) + 48 * smooth(s, 2180, 2280),
      mount.matrix,
    )
    mount.matrixWorldNeedsUpdate = true
    whale.root.rotation.set(-0.13, 0.65 - 0.58 * cross, 0.16 - 0.32 * cross, 'YZX')
    whale.root.scale.setScalar(1.08)
    // At each launch the flukes sweep through the horizontal plane.
    whale.update((((s - 1900) * Math.PI * 2) / 110 + 2.94) / 1.46)
  }
}
