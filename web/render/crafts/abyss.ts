import * as T from 'three'
import { Rig } from './rig'
import { joint, lit, TAU } from './workshop'
import { seat } from './fitting'
import type { CraftSpec } from './poses'
export const ABYSS_SPEC: CraftSpec = {
  id: 'abyss',
  code: 'ABYSS',
  name: '深海梦境',
  category: '幻海',
  tagline: '星核脉动 · 流光触须随波舒展',
  pose: 'cloud_ride',
  uprightRace: true,
  previewYaw: -0.42,
  previewPitch: 0.088,
}

// Polar mesh with a fluted lip. Keep only one transparent layer on each side of the core.
function bell(parent: T.Group, rig: Rig) {
  const p: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const count = 96,
    rows = 20
  for (let i = 0; i <= count; i++)
    for (let j = 0; j <= rows; j++) {
      const a = (TAU * i) / count,
        t = j / rows,
        b = t * 1.77,
        r = 0.929 * Math.sin(b) * (1 + 0.032 * Math.cos(12 * a) * t * t)
      p.push(Math.cos(a) * r, 0.678 * Math.cos(b) + 0.05 * t ** 5 * Math.cos(12 * a), Math.sin(a) * r)
      uv.push(i / count, t)
      if (i * j) {
        const k = i * (rows + 1) + j,
          l = k - rows - 1
        indices.push(k, l, k - 1, l, l - 1, k - 1)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    forceSinglePass: true,
    transparent: true,
    depthWrite: false,
    uniforms: rig.surface.uniforms,
    vertexShader: `varying vec2 st;varying float rim;
 void main(){
 vec4 v=modelViewMatrix*vec4(position,1.);
 st=uv;
 rim=1.-abs(dot(normalize(v.xyz),normalize(normalMatrix*normal)));
 gl_Position=projectionMatrix*v;
 }`,
    fragmentShader: `varying vec2 st;varying float rim; uniform float uPower,uTime,uFlash;
 void main(){
 float a=st.x*75.39822,t=st.y;
 float v=a+.13*sin(13.*t-uTime*2.);
 float rib=pow(.5+.5*cos(v),25.)*smoothstep(.14,.62,t);
 float wave=.5+.5*cos(t*12.-uTime*3.9);
 float edge=smoothstep(.89,.99,t);
 float spot=length(vec2(fract(st.x*24.)-.5,(t-.83)*6.));
 float seeds=1.-smoothstep(.089,.15,spot);
 vec3 col=mix(vec3(.038,.057,.51),vec3(.04,.85,1.),wave*.57+.29*rim);
 col+=vec3(.47,.27,.83)*(rib+.58*rim+uFlash*.36)+vec3(.95,.34,.74)*edge;
 col+=vec3(.57,.78,1.)*(seeds+pow(wave,14.)*.35+uPower*.13);
 gl_FragColor=vec4(col,clamp(.27+.23*rim+.3*rib+.6*edge+.42*seeds,.2,.94));
 #include <colorspace_fragment>
 }`,
  })
  const mesh = new T.Mesh(g, mat)
  mesh.renderOrder = 3
  parent.add(mesh)
}
// All 18 filaments share one mesh. The shader bends each cross-section on its own wave.
function filaments(parent: T.Group, rig: Rig) {
  const geo = new T.BufferGeometry(),
    arr: number[] = [],
    idx: number[] = [],
    rest: number[] = []
  for (let i = 0; i < 18; i++)
    for (let j = 0; j <= 28; j++)
      for (let k = 0; k <= 5; k++) {
        const n = arr.length / 3
        arr.push(i, j / 28, k / 5)
        const a = (i * TAU) / 18,
          t = j / 28
        rest.push(
          0.68 * Math.cos(a),
          -0.074 - t * (0.76 + 0.19 * Math.cos(i * 13) + (i % 3 ? 0 : 0.41)),
          0.68 * Math.sin(a) - 0.39 * t,
        )
        if (j * k) idx.push(n, n - 6, n - 1, n - 6, n - 7, n - 1)
      }
  geo.setAttribute('position', new T.Float32BufferAttribute(rest, 3))
  geo.setAttribute('filament', new T.Float32BufferAttribute(arr, 3))
  geo.setIndex(idx)
  const drift = { value: 0 },
    bank = { value: 0 },
    radius = { value: 1 },
    beat = { value: 0 }
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...rig.surface.uniforms, drift, bank, radius, beat },
    vertexShader: `attribute vec3 filament;uniform float drift,bank,radius,beat,uPower;
 varying float t,angle,side;
 void main(){
 float i=filament.x;t=filament.y;side=filament.z;angle=i*.34906585;
 float c=side*6.283185,thick=1.-step(.5,mod(i,3.));
 float sway=sin(t*9.-beat*1.4+angle*3.);
 float r=(.014+.035*thick)*(1.-.84*t)*(1.+.22*sway);
 float reach=.76+.19*cos(i*13.)+.41*thick;
 vec3 q=vec3(cos(angle),0.,sin(angle))*(.68*radius+.13*sway*t);
 q.y=-.074-t*reach*(1.-.72*drift)+.078*t*cos(t*8.-beat+i);
 q.x+=t*(.21*sin(t*7.-beat+angle*2.)*(1.-.71*uPower)+bank*.53);
 q.z-=t*(.39+1.09*drift+.73*uPower)*reach;
 q+=r*vec3(cos(c),-sin(c)*drift,sin(c)*(1.-drift));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
 }`,
    fragmentShader: `varying float t,angle,side;uniform float uTime,uPower;
 void main(){
 float flash=pow(.5+.5*cos(t*16.-uTime*6.+angle*2.),8.);
 vec3 c=mix(vec3(.105,.31,.94),vec3(.86,.095,.61),.5+.5*sin(angle*3.+t*5.));
 c*=.68+.32*cos(side*6.283);
 c+=vec3(.32,.67,.79)*(flash+.45*t+.16*uPower);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
  })
  const strands = new T.Mesh(geo, mat)
  // Include full extension at maximum thrust in the culling volume.
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, -0.55, -1.2), 3.4)
  parent.add(strands)
  return (r: number) => {
    drift.value = 0.68 * rig.flow + 0.29 * rig.power
    bank.value = rig.bank
    radius.value = r
    beat.value = rig.phase
  }
}
export function createAbyssCraft(accent: number) {
  const rig = new Rig(ABYSS_SPEC, accent),
    body = joint(rig.group, 0, 0.473, 0),
    cap = joint(body)
  bell(cap, rig)
  const pulse = filaments(body, rig)
  const core = rig.part()
  core.gem(lit(0xffc3f9), [0, 0, 0], [0.211, 0.277, 0.211])
  for (const s of [-1, 1]) {
    core.star(lit(0xff76ce), [0, 0, s * 0.107], 0.34, 6, 0.55)
    core.ring(lit(0xaaffff), [0, 0, s * 0.137], 0.266, 0.022)
    core.gem(lit(accent), [0, 0, s * 0.196], [0.131, 0.168, 0.094])
  }
  const nucleus = core.mount(body, 0, 0.189, 0)
  rig.shine(nucleus, 0xff78ef, 0.98, 0.66, 1.24)
  const halo = rig.part()
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12
    halo.bulb(
      [0x7e48c8, lit(0xff90ea, 0.83), lit(0x95ffff)],
      [0.831 * Math.cos(a), -0.108, 0.831 * Math.sin(a)],
      [0.138, 0.104, 0.138],
      8,
      4,
    )
    halo.gem(
      lit(0xb0fcff),
      [0.498 * Math.cos(a), 0.25 + 0.069 * Math.sin(a * 3), 0.498 * Math.sin(a)],
      [0.036, 0.05, 0.036],
    )
  }
  halo.mount(cap)
  const wakes = [-1, 1].map((s) => {
    const point = rig.mark(cap, [s * 0.659, -0.124, -0.49])
    rig.shine(point, 0x45eaff, 0.37, 0.67)
    rig.spill(cap, [s * 0.392, 0.5, 0], s === 1 ? 0x3fefff : 0xf266fc, 1.24, 1.09)
    return {
      glow: rig.ribbon(point, 'veil', s === 1 ? 0x56eafa : 0xe970ff, 0.144, 5, 0.42),
      bubbles: rig.dust(point, 'bubble', 0xb372ff, 6, 0.092, 1.1, 1, 0.26, 0.67),
    }
  })
  const motes = rig.dust(nucleus, 'star', 0x56ffff, 4, 0.074, 0.79, 1.44, 0.11, 0.76)
  rig.animate = ({ menu }) => {
    const { phase, power, bank, gate, fold } = rig
    const beat = Math.sin(phase * 1.33)
    body.position.y = 0.473 + beat * 0.058
    const r = 1 + 0.074 * beat - 0.144 * power - 0.154 * fold
    cap.scale.set(r, 1 - 0.097 * beat + 0.085 * power, r)
    nucleus.rotation.set(0.19 * beat, 0.43 * bank, phase * 0.57)
    nucleus.scale.setScalar(0.94 + 0.14 * beat + 0.22 * gate)
    pulse(r)
    for (const { glow, bubbles } of wakes) {
      glow.width = 0.093 + 0.088 * power + 0.034 * beat
      bubbles.rate = menu ? 1.36 : 6 + 11 * power
      if (rig.passed) bubbles.burst = 7
    }
    motes.rate = menu ? 1 : 5 + 11 * power
  }
  rig.applyPilotTransform = (anchor, ctx, skin) => {
    seat(
      anchor,
      skin,
      [0.123, body.position.y + 0.52 * cap.scale.y + 0.122, 0.56 * cap.scale.z],
      0.283,
      0.062 + 0.109 * rig.power,
    )
    skin.pieces.head.rotation.y = ctx.menu ? 0.069 : -0.27
  }
  return rig
}
