import * as T from 'three'
import { TAU, R, frame } from '../../game'
import { Foundry, align, polar } from './foundry'
import { wheelGeometry } from './sanctum'

const bays = 8,
  pitch = 25,
  shell = 26
const brass = 0xb67130,
  edge = 0xffcd70,
  iron = 0x27202d,
  teal = 0x4cdbee
const quarter = TAU / 4

// Sweep an opaque case along the transported race frame. UVs are bay number
// and quadrant, so the lamp pools stay attached to the metal on bends.
function lining(start, uniforms) {
  const points = [],
    uv = [],
    indices = []
  const sides = 96,
    slices = bays * 8
  for (let i = 0; i <= slices; i++) {
    const { c, r, u } = frame(start + (i * pitch) / 8)
    for (let j = 0; j <= sides; j++) {
      const a = (j * TAU) / sides
      const p = c
        .clone()
        .addScaledVector(r, shell * Math.cos(a))
        .addScaledVector(u, shell * Math.sin(a))
      const n = points.length / 3
      points.push(p.x, p.y, p.z)
      uv.push((j * 4) / sides, i / 8)
      if (i < slices && j < sides) indices.push(n, n + 1, n + sides + 1, n + 1, n + sides + 2, n + sides + 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const mat = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: /* glsl */ `
 varying vec2 bay;
 varying vec3 eye;
 void main(){
 bay=uv;
 vec4 p=modelViewMatrix*vec4(position,1.);
 eye=-p.xyz;
 gl_Position=projectionMatrix*p;
 }`,
    fragmentShader: /* glsl */ `
 varying vec2 bay;
 varying vec3 eye;
 uniform float time;
 float ridge(float d,float w){
 return 1.-smoothstep(w,w+max(.01,fwidth(d)),abs(d));
 }
 void main(){
 vec2 q=fract(bay)-.5;
 vec2 m=q*vec2(40.84,25.);
 float d=length(m);
 float t=mod(floor(bay.x),2.);
 vec3 lamp=mix(vec3(1.,.42,.10),vec3(.07,.51,.69),t);
 float flicker=.95+.05*sin(time*2.8+floor(bay.y)*2.7);
 float lit=flicker*26./(17.+dot(m,m));
 vec2 panel=abs(fract(bay*vec2(8.,4.))-.5);
 float seam=max(panel.x,panel.y);
 float grain=.5+.5*sin(bay.x*418.+sin(bay.y*62.));
 float glint=pow(1.-abs(dot(normalize(eye),normalize(cross(dFdx(eye),dFdy(eye))))),3.);
 vec3 dark=mix(vec3(.009,.014,.029),vec3(.034,.046,.064),grain*.24+glint*.68);
 dark*=1.-.72*smoothstep(.468,.5,seam);
 dark+=vec3(.07,.051,.036)*ridge(seam-.442,.003)*.26;
 vec3 metal=dark+lamp*lit*(.57+grain*.11);
 // Turned recesses behind the escapement wheels.
 float r=length(vec2((.5-abs(q.x))*40.84,m.y));
 float chase=ridge(r-10.,.09)+.4*ridge(r-9.5,.18)+.28*ridge(r-7.,.08);
 metal*=.47+.53*smoothstep(8.,10.,r);
 metal+=vec3(.43,.18,.042)*chase;
 metal+=lamp*(.27*ridge(d-3.8,.1)+.14*ridge(d-4.3,.05));
 gl_FragColor=vec4(metal,1.);
 #include <colorspace_fragment>
 }`,
  })
  return new T.Mesh(geo, mat)
}

function support() {
  const f = new Foundry()
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12
    f.arc(a, 0.522, 20.9, 5.4, 0, 1.35, iron)
    f.arc(a, 0.48, 21.22, 1.02, 0.8, 0.44, brass)
    f.arc(a, 0.502, 22.38, 0.16, 0.78, 0.26, edge)
    f.arc(a, 0.37, 23.1, 1.74, 0.77, 0.28, 0x704226)
    f.arc(a, 0.052, 19.95, 5.63, 0, 2.24, brass)
    f.arc(a, 0.024, 20.48, 4.84, 1.2, 0.15, edge)
    for (const side of [-1, 1]) f.arc(a + side * 0.18, 0.017, 21.48, 0.44, 1.1, 0.19, edge)
  }
  f.arc(0, TAU, 20.15, 0.84, 0, 1.54, brass)
  f.arc(0, TAU, 20.09, 0.2, 0.89, 0.24, edge)
  return f.geometry()
}

function portal() {
  const f = new Foundry()
  f.arc(0, TAU, R + 0.04, 9.4, 0, 1.05, iron)
  for (const r of [17.15, 18.36, 22.7, 25.55]) f.arc(0, TAU, r, 0.31, 0, 1.82, brass)
  for (let i = 0; i < 48; i++) {
    const a = (i * TAU) / 48
    f.arc(a, 0.093, 18.97, 3.23, 0, 1.51, brass, [0, 0, 0], 0.055)
    f.arc(a, 0.039, 19.34, 2.43, 0, 1.61, iron, [0, 0, 0], 0.044)
    f.arc(a, 0.093, 17.66, 0.27, 0, 1.62, 0xffde8a, [0, 0, 1])
    if (i % 4 === 0) f.arc(a, 0.08, 22.92, 2.35, 0, 2.12, edge)
  }
  return f.geometry()
}

// Longitudinal pipes and caged gas lamps, seen from inside the barrel.
function fixtures() {
  const f = new Foundry()
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) * quarter,
      cool = i % 2
    for (const sign of [-1, 1]) {
      for (const [offset, radius, width, paint] of [
        [0.151, 22.7, 0.035, brass],
        [0.21, 23.4, 0.016, edge],
        [0.241, 23.65, 0.021, brass],
      ]) {
        const b = a + sign * offset
        f.arc(b, width, radius, 0.67, 0, 25.8, paint)
        for (const z of [-8, 0, 8]) f.arc(b, width + 0.021, radius - 0.14, 1, z, 0.64, iron)
      }
    }
    f.arc(a, 0.21, 22.1, 3.75, 0, 8.3, iron)
    f.arc(a, 0.143, 21.78, 1.89, 0, 7.6, brass)
    f.arc(a, 0.099, 21.47, 0.81, 0, 6.91, iron)
    f.arc(a, 0.058, 21.18, 0.72, 0, 6.46, cool ? teal : 0xffb83e, [0, 0, 1.24])
    f.arc(a, 0.023, 21.08, 0.43, 0, 6.2, cool ? 0xbaffff : 0xfff3bd, [0, 0, 1.6])
    for (const z of [-3.4, -1.7, 1.7, 3.4]) f.arc(a, 0.134, 20.98, 2.36, z, 0.23, brass)
    for (const z of [-4.2, 4.2]) f.arc(a, 0.146, 21, 3.15, z, 0.61, edge)
  }
  return f.geometry()
}

function aureoles(uniforms) {
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: /* glsl */ `
 varying vec2 v;
 varying vec3 tint;
 void main(){
 v=uv*2.-1.;
 tint=instanceColor;
 vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
 p.xy+=position.xy*10.;
 gl_Position=projectionMatrix*p;
 }`,
    fragmentShader: /* glsl */ `
 varying vec2 v;
 varying vec3 tint;
 void main(){
 float d=dot(v,v);
 gl_FragColor=vec4(tint,.47*exp(-d*5.)+.37*exp(-d*32.));
 #include <colorspace_fragment>
 }`,
  })
  const halo = new T.InstancedMesh(new T.PlaneGeometry(), material, bays * 4)
  halo.renderOrder = 2
  return halo
}

// The metal gets its diffuse and polished reflections from the four sconces
// in its own bay. Only the nearest lights need real Three lights for the pilots.
function patina(sources) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    uniforms: { lamps: { value: sources } },
    vertexShader: /* glsl */ `
 attribute vec3 control;
 attribute float bayIndex;
 uniform vec3 lamps[32];
 varying vec3 vEye,vMetal,vRay,vLight;
 varying float emissive;
 void main(){
 vec4 p=instanceMatrix*vec4(position,1.);
 vec4 eye=modelViewMatrix*p;
 float best=1.e6;
 for(int i=0;i<4;i++){
 vec3 ray=lamps[int(bayIndex)*4+i]-p.xyz;
 float d=dot(ray,ray);
 if(d<best){
 best=d;
 vRay=mat3(modelViewMatrix)*ray;
 vLight=i==0||i==2?vec3(1.,.54,.19):vec3(.24,.73,1.);
 }
 }
 vMetal=color;
 vEye=-eye.xyz;
 emissive=control.z;
 gl_Position=projectionMatrix*eye;
 }`,
    fragmentShader: /* glsl */ `
 varying vec3 vEye,vMetal,vRay,vLight;
 varying float emissive;
 void main(){
 vec3 n=normalize(cross(dFdx(vEye),dFdy(vEye)));
 vec3 e=normalize(vEye),l=normalize(vRay);
 float fresnel=pow(1.-clamp(dot(n,e),0.,1.),3.);
 float falloff=100./(70.+dot(vRay,vRay));
 float diffuse=max(0.,dot(l,n));
 float spec=pow(max(0.,dot(normalize(l+e),n)),18.);
 vec3 metal=vMetal*(vec3(.107,.132,.195)+vLight*falloff*(.4+1.5*diffuse));
 metal+=falloff*vLight*(spec*.85+.17*fresnel)+fresnel*vMetal*.18;
 gl_FragColor=vec4(mix(metal,vMetal*1.25,min(1.,emissive)),1.);
 #include <colorspace_fragment>
 }`,
  })
}
export function clockCase(parent, material, zone) {
  const group = new T.Group()
  group.name = 'Midnight • clock case'
  parent.add(group)
  const start = zone.s1 - bays * pitch
  const lightsAt = []
  const bronze = patina(lightsAt)
  const part = (geo, count, bay = (i) => i) => {
    const mesh = new T.InstancedMesh(geo, bronze, count)
    geo.setAttribute(
      'bayIndex',
      new T.InstancedBufferAttribute(
        Float32Array.from({ length: count }, (_, i) => bay(i)),
        1,
      ),
    )
    mesh.frustumCulled = false
    group.add(mesh)
    return mesh
  }
  const gates = part(portal(), 2, (i) => i * (bays - 1)),
    ribs = part(support(), bays - 1),
    lamps = part(fixtures(), bays)
  gates.setMatrixAt(0, align(start))
  gates.setMatrixAt(1, align(zone.s1))
  const halos = aureoles(material.uniforms)
  group.add(halos, lining(start, material.uniforms))
  const drives = [],
    sources = []
  for (let i = 0; i < bays; i++) {
    const s = start + (i + 0.5) * pitch
    if (i) ribs.setMatrixAt(i - 1, align(s - pitch * 0.5))
    lamps.setMatrixAt(i, align(s))
    for (let j = 0; j < 4; j++) {
      const a = j * quarter
      const [x, y] = polar(a + quarter * 0.5, 20.58)
      sources.push(align(s, x, y))
      lightsAt.push(new T.Vector3().setFromMatrixPosition(sources.at(-1)))
      halos.setMatrixAt(4 * i + j, sources.at(-1))
      halos.setColorAt(4 * i + j, new T.Color(j % 2 ? 0x389abb : 0xff942d))
      // Face inwards, tangential to the wall. Meshed satellite turns in reverse.
      const base = align(s)
        .multiply(new T.Matrix4().makeRotationZ(a))
        .multiply(new T.Matrix4().makeTranslation(23.35, 0, 0))
        .multiply(new T.Matrix4().makeRotationY(-Math.PI / 2))
      const sign = (j + i) % 2 ? 1 : -1
      drives.push({ base: base.clone().scale(new T.Vector3(2.48, 2.48, 1.8)), rate: sign * 0.51, s })
      const small = base.clone().multiply(new T.Matrix4().makeTranslation(6.75, sign * 8.25, 0))
      drives.push({ base: small.scale(new T.Vector3(0.93, 0.93, 1.25)), rate: -sign * 1.36, s })
    }
  }
  const wheels = part(wheelGeometry(), drives.length, (i) => Math.floor(i / 8))
  const pose = new T.Matrix4(),
    spin = new T.Matrix4()
  // Keep the number of lights fixed. Cross-fade adjacent fixtures as the pilot passes.
  const lights = [new T.PointLight(0xffac50, 0, 44, 2), new T.PointLight(0x5ed9ff, 0, 44, 2)]
  parent.add(...lights)
  const smooth = T.MathUtils.smoothstep
  return (s, time) => {
    const d = s - start
    group.visible = d > -280 && d < 245
    const inside = smooth(d, -5, 15) * (1 - smooth(d, 185, 205))
    for (let i = 0; i < 2; i++) {
      const light = lights[i]
      light.intensity = 0
      if (!inside) continue
      const index = Math.round((d / pitch - 0.5 - i) / 2) * 2 + i
      if (index < 0 || index >= bays) continue
      const gap = d - (index + 0.5) * pitch
      light.position.setFromMatrixPosition(sources[4 * index + i])
      light.intensity = inside * (1 - smooth(Math.abs(gap), 1, pitch)) * 325
    }
    if (!group.visible) return
    let n = 0
    for (const drive of drives) {
      if (drive.s - s < -28 || drive.s - s > 165) continue
      wheels.geometry.attributes.bayIndex.setX(n, Math.floor((drive.s - start) / pitch))
      wheels.setMatrixAt(n++, pose.multiplyMatrices(drive.base, spin.makeRotationZ(time * drive.rate)))
    }
    wheels.count = n
    if (n) wheels.geometry.attributes.bayIndex.needsUpdate = wheels.instanceMatrix.needsUpdate = true
  }
}
