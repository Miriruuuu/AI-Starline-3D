import { ParticleStage } from './render/crafts/particles'
import { pilotLighting } from './render/crafts/spill'
import { RibbonStage } from './render/crafts/ribbons'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import * as T from 'three'
import { getWorldSpec } from './worlds/registry'
import { createSkin, disposeSkin } from './models/s8/s7_skins.js'
import { createCraft, applyPilotPose, craftForPilot } from './render/crafts/registry'
import {
  squeeze,
  R,
  N,
  nodes,
  frame,
  pos,
  wrap,
  length,
  gates,
  rails,
  TAU,
  colors,
  names,
  clamp,
  track as trackData,
} from './game'
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(66, 1, 0.09, 5600)
const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
document.body.prepend(renderer.domElement)
const orbit = new OrbitControls(cam, renderer.domElement)
orbit.enabled = false
export function freeCamera(on) {
  orbit.enabled = on
  if (on) {
    orbit.target.copy(cam.position).addScaledVector(cam.getWorldDirection(new T.Vector3()), 18)
    orbit.update()
  }
}
function resize() {
  cam.aspect = innerWidth / innerHeight
  cam.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.45))
  renderer.setSize(innerWidth, innerHeight)
}
resize()
addEventListener('resize', resize)
const hemiLight = new T.HemisphereLight(0xfffcff, 0xc5dfff, 1.9)
const keyLight = new T.DirectionalLight(0xffedde, 2.05)
keyLight.position.set(4, 8, 6)
scene.add(hemiLight, keyLight)
const track = new T.Group()
scene.add(track)
const basic = (color, opacity = 1) =>
  new T.MeshBasicMaterial({
    color,
    opacity,
    transparent: opacity < 1,
    depthWrite: opacity === 1,
    side: T.DoubleSide,
  })
function mesh(parent, geometry, mat) {
  const m = new T.Mesh(geometry, mat)
  parent.add(m)
  return m
}
const basis = new T.Matrix4()
function orient(obj, h) {
  obj.quaternion.setFromRotationMatrix(basis.makeBasis(h.r, h.u, h.t.clone().negate()))
}
const ripples = Array.from({ length: 8 }, () => new T.Vector4(0, 0, -10, 0))
let cursor = 0,
  clock = 0
const tubeMat = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  uniforms: {
    time: { value: 0 },
    lapsize: { value: length },
    hit: { value: ripples },
    at: { value: 0 },
    baseTint: { value: new T.Vector3(0.018, 0.085, 0.23) },
    railA: { value: new T.Vector3(0.08, 0.58, 0.96) },
    railB: { value: new T.Vector3(0.04, 1.0, 0.91) },
    opacityBoost: { value: 1.0 },
  },
  vertexShader: `varying vec2 v;varying float depth,pressure;
 attribute vec3 radial;
 attribute float shrink;
 void main(){v=uv;pressure=shrink*.1;vec4 p=modelViewMatrix*vec4(position-shrink*radial,1.);depth=-p.z;gl_Position=projectionMatrix*p;}`,
  fragmentShader: `varying vec2 v;varying float depth,pressure;
 uniform float time,lapsize,at,opacityBoost;uniform vec4 hit[8];
 uniform vec3 baseTint,railA,railB;
 float band(float d,float w){return 1.-smoothstep(w,w+max(fwidth(d),.0001),abs(d));}
 void main(){
 float s=v.x,a=v.y;
 float along=mod(s-at+lapsize*1.5,lapsize)-lapsize*.5;
 float near=1.-smoothstep(45.,155.,depth);
 float visibility=1.-smoothstep(78.,156.,abs(along));
 vec2 surface=vec2(s,a*87.9646);
 vec2 coord=surface/2.3094,cell=vec2(1.,1.7320508);
 vec2 h=mod(coord,cell)-.5*cell,j=mod(coord-.5*cell,cell)-.5*cell;
 vec2 g=dot(h,h)<dot(j,j)?h:j;
 vec2 d=abs(g);
 float edge=band(.5-max(d.x,dot(d,vec2(.5,.8660254))),.006);
 float rails=band((fract(a*8.+.5)-.5)*11.,.052);
 float hoop=band((fract(s/lapsize*72.+.5)-.5)*22.,.054);
 float tick=band((fract(a*48.+.5)-.5)*1.83,.29)*hoop;
 float lane=band((fract(a*8.+.5)-.5)*11.,.35);
 float stepLight=smoothstep(.64,.94,fract(s/lapsize*72.-time*.37));
 float start=band(min(s,lapsize-s),.43);
 vec3 tint=mix(railA,railB,.5+.5*cos(a*25.1327));
 float alert=smoothstep(.04,.47,pressure);
 tint=mix(tint,vec3(1.,.055,.15),alert);
 vec3 c=mix(baseTint,tint,min(1.,edge*.64+rails+hoop+lane*stepLight));
 float alpha=(.036+edge*.17*near+rails*.69+hoop*.35+tick*.48+lane*stepLight*.44)*opacityBoost;
 c=mix(c,vec3(1.,.45,.08),start);alpha+=start;
 float warning=alert*band(fract(s*.15-abs(fract(a*16.)-.5)*.43-time*.34)-.5,.068);
 c=mix(c,vec3(1.,.38,.1),warning);alpha+=warning*.31;
 float strength=0.;
 if(near>0.){
 for(int i=0;i<8;i++){
 vec4 e=hit[i];float age=time-e.z;
 if(age<0.||age>1.)continue;
 vec2 q=abs(surface-g*2.3094-e.xy);
 float r=length(min(q,vec2(lapsize,87.9646)-q));
 strength+=e.w*(1.-age)*(exp(-abs(r-age*22.)*.64)+exp(-r*.18)*.46);
 }}
 c=mix(c,vec3(1.,.19,.045)+edge*.8,min(1.,strength*1.7));
 alpha+=strength;
 gl_FragColor=vec4(c,clamp(alpha,0.,1.)*mix(.027,1.,visibility)*smoothstep(.4,3.,depth));
 #include <colorspace_fragment>
 }`,
})
let worldSpec = getWorldSpec(trackData.world)
let world = null
let celebrationStart = -10
export function triggerCelebration() {
  celebrationStart = clock
}
export function setWorld(id) {
  const nextSpec = getWorldSpec(id)
  if (world && worldSpec.id === nextSpec.id) return worldSpec
  if (world) world.dispose()
  worldSpec = nextSpec
  world = worldSpec.create({ clearRadius: 327 })
  world.root.position.set(0, worldSpec.yOffset, 0)
  world.root.rotation.set(0, worldSpec.rotationY, 0)
  scene.add(world.root)
  const L = worldSpec.lighting
  hemiLight.color.setHex(L.hemiSky)
  hemiLight.groundColor.setHex(L.hemiGround)
  hemiLight.intensity = L.hemiIntensity
  keyLight.color.setHex(L.keyColor)
  keyLight.intensity = L.keyIntensity
  keyLight.position.set(...L.keyPos)
  tubeMat.uniforms.baseTint.value.set(...worldSpec.tube.base)
  tubeMat.uniforms.railA.value.set(...worldSpec.tube.railA)
  tubeMat.uniforms.railB.value.set(...worldSpec.tube.railB)
  tubeMat.uniforms.opacityBoost.value = worldSpec.tube.opacityBoost
  return worldSpec
}
export function currentWorld() {
  return worldSpec
}
setWorld(new URLSearchParams(location.search).get('world') || trackData.world)
const sides = 48
const torus = new T.TorusGeometry(3.85, 0.115, 8, 64)
const glowTorus = new T.TorusGeometry(3.85, 0.38, 8, 64)
const dashTorus = new T.TorusGeometry(4.31, 0.135, 6, 16, 1.12)
const chevronBox = new T.BoxGeometry(1.56, 0.26, 0.17)
let tubeMesh = null
let shrink = null
let gates3 = []
let rails3 = []

function evalRailAngle(rail, f) {
  const keys = rail.keys
  const t = clamp(f, 0, 1)
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i].f) {
      const span = Math.max(1e-6, keys[i].f - keys[i - 1].f)
      return keys[i - 1].a + (keys[i].a - keys[i - 1].a) * ((t - keys[i - 1].f) / span)
    }
  }
  return keys[keys.length - 1].a
}

export function rebuildTrack() {
  if (tubeMesh) {
    track.remove(tubeMesh)
    tubeMesh.geometry.dispose()
    tubeMesh = null
  }
  for (const g of gates3) track.remove(g)
  gates3 = []
  for (const r of rails3) {
    track.remove(r.group)
    r.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose()
      if (o.material) o.material.dispose()
    })
  }
  rails3 = []

  const radial = [],
    vertices = [],
    uv = [],
    indices = []
  for (let i = 0; i <= N; i++)
    for (let j = 0; j <= sides; j++) {
      const a = (j * TAU) / sides,
        k = vertices.length / 3
      vertices.push(...pos(nodes[i % N], R * Math.cos(a), R * Math.sin(a)).toArray())
      radial.push(
        ...pos(nodes[i % N], Math.cos(a), Math.sin(a))
          .sub(nodes[i % N].c)
          .toArray(),
      )
      uv.push((length * i) / N, j / sides)
      if (i < N && j < sides) indices.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1)
    }
  const tube = new T.BufferGeometry()
  tube.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  tube.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shrink = new T.BufferAttribute(new Float32Array(vertices.length / 3), 1).setUsage(T.DynamicDrawUsage)
  tube.setAttribute('shrink', shrink)
  tube.setAttribute('radial', new T.Float32BufferAttribute(radial, 3))
  tube.setIndex(indices)
  tubeMesh = mesh(track, tube, tubeMat)
  tubeMesh.renderOrder = 1
  tubeMat.uniforms.lapsize.value = length

  gates3 = gates.map((g) => {
    const h = frame(g.s),
      root = new T.Group()
    track.add(root)
    root.position.copy(pos(h, g.x, g.y))
    orient(root, h)
    mesh(root, torus, basic(0xffe999))
    mesh(root, glowTorus, basic(0xff9828, 0.19))
    for (let i = 0; i < 4; i++) mesh(root, dashTorus, basic(0xffb139)).rotation.z = (i * TAU) / 4
    for (let i = 0; i < 2; i++) {
      const m = mesh(root, chevronBox, basic(0xffdb69))
      m.position.set(i ? -0.63 : 0.63, 0.08, 0)
      m.rotation.z = i ? 0.55 : -0.55
    }
    return root
  })

  // Build luminous Star-Rail (cyan) & Ricochet Pad (amber-orange) ribbons hugging the inner tube wall
  rails3 = rails.map((rail) => {
    const isPad = rail.kind === 'pad'
    const group = new T.Group()
    track.add(group)
    const segS = Math.max(isPad ? 10 : 18, Math.round((rail.s1 - rail.s0) / 5))
    const segA = 8
    const verts = [],
      idx = [],
      edgeL = [],
      edgeR = []
    const rWall = R - 0.16
    for (let i = 0; i <= segS; i++) {
      const f = i / segS
      const s = rail.s0 + (rail.s1 - rail.s0) * f
      const h = frame(s)
      const centerA = evalRailAngle(rail, f)
      for (let j = 0; j <= segA; j++) {
        const u = j / segA
        const ang = centerA + (u * 2 - 1) * rail.half_angle
        const pt = pos(h, rWall * Math.cos(ang), rWall * Math.sin(ang))
        verts.push(pt.x, pt.y, pt.z)
        if (j === 0) edgeL.push(pt.x, pt.y, pt.z)
        if (j === segA) edgeR.push(pt.x, pt.y, pt.z)
        if (i < segS && j < segA) {
          const k = i * (segA + 1) + j
          idx.push(k, k + 1, k + segA + 1, k + 1, k + segA + 2, k + segA + 1)
        }
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    geo.setIndex(idx)
    const bodyMat = new T.MeshBasicMaterial({
      color: isPad ? 0xff7b29 : 0x3ef5ff,
      transparent: true,
      opacity: isPad ? 0.44 : 0.28,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
    const body = new T.Mesh(geo, bodyMat)
    body.renderOrder = 2
    group.add(body)
    const borderMat = new T.LineBasicMaterial({
      color: isPad ? 0xfff0a6 : 0xffe484,
      transparent: true,
      opacity: isPad ? 0.95 : 0.82,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
    for (const arr of [edgeL, edgeR]) {
      const lg = new T.BufferGeometry()
      lg.setAttribute('position', new T.Float32BufferAttribute(arr, 3))
      const line = new T.Line(lg, borderMat)
      line.renderOrder = 2
      group.add(line)
    }
    return { group, bodyMat, borderMat, isPad }
  })
}
rebuildTrack()
const cube = new T.BoxGeometry()
const PILOT_S8_MODELS = {
  sol: 's8-sol',
  astra: 's8-astra',
  gemini: 's8-gemini',
  opus: 's8-opus',
  deepseek: 's8-deepseek',
  kimi: 's8-kimi',
  doubao: 's8-doubao',
  qwen: 's8-qwen',
}
const PILOT_TARGET_HEIGHT = 2.02

async function buildNormalizedSkin(modelId) {
  const skin = await createSkin(T, null, modelId)
  const { pieces: p, detail } = skin
  p.footA.rotation.x = p.footB.rotation.x = 0
  for (const side of [1, -1]) {
    const arm = side > 0 ? p.armA : p.armB
    if (p.wheelchair) arm.rest(0)
    else {
      arm.rotation.z = side * 0.2
      arm.flex(0.14)
    }
  }
  detail.pose('idle', 0, 1, 0.5, 1)
  skin.mesh.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(skin.mesh)
  const scaleFactor = PILOT_TARGET_HEIGHT / Math.max(0.01, box.max.y - box.min.y)
  skin.mesh.scale.multiplyScalar(scaleFactor)
  skin.mesh.position.y = -box.min.y * scaleFactor
  skin.illuminate = pilotLighting(skin.mesh)
  return skin
}

const particles = new ParticleStage(scene)
const ribbons = new RibbonStage(scene)
const flyers = names.map((name, id) => {
  const root = new T.Group()
  scene.add(root)
  const pilotAnchor = new T.Group()
  root.add(pilotAnchor)
  const craft = createCraft(craftForPilot(id), colors[id])
  root.add(craft.group)
  const label = document.createElement('div')
  document.getElementById('tags').append(label)
  label.innerText = name
  const defaultModelId = PILOT_S8_MODELS[name.toLowerCase()] || 's8-gemini'
  const entry = {
    id,
    skin: null,
    modelId: defaultModelId,
    defaultModelId,
    swapToken: 0,
    ready: null,
    root,
    pilotAnchor,
    craft,
    label,
  }
  entry.ready = buildNormalizedSkin(defaultModelId).then((skin) => {
    if (entry.swapToken === 0) {
      pilotAnchor.add(skin.mesh)
      entry.skin = skin
    } else {
      disposeSkin(skin)
    }
  })
  return entry
})
export const loaded = Promise.all(flyers.map((m) => m.ready))

function swapFlyerCraft(slot, craftId) {
  const entry = flyers[slot]
  if (!entry || entry.craft.spec.id === craftId) return
  entry.craft.dispose()
  const nextCraft = createCraft(craftId, colors[slot])
  entry.root.add(nextCraft.group)
  entry.craft = nextCraft
  particles.clear()
}

export function setPilotCraft(slot, craftId) {
  for (const pilot of flyers) swapFlyerCraft(pilot.id, craftForPilot(pilot.id, slot, craftId))
  previewYawTarget = 0
}

let customSlot = -1
async function swapFlyerSkin(slot, modelId) {
  const entry = flyers[slot]
  if (!entry || entry.modelId === modelId) return
  entry.modelId = modelId
  const token = ++entry.swapToken
  const nextSkin = await buildNormalizedSkin(modelId)
  if (entry.swapToken !== token) {
    disposeSkin(nextSkin)
    return
  }
  if (entry.skin) disposeSkin(entry.skin)
  entry.pilotAnchor.add(nextSkin.mesh)
  entry.skin = nextSkin
}

export async function setPilotSkin(slot, modelId) {
  if (customSlot >= 0 && customSlot !== slot && flyers[customSlot]) {
    const prev = flyers[customSlot]
    if (prev.modelId !== prev.defaultModelId) {
      void swapFlyerSkin(customSlot, prev.defaultModelId)
    }
  }
  customSlot = slot
  await swapFlyerSkin(slot, modelId)
}
let heroSpin = 0
let stageWidth = 0,
  stageHeight = 0
export function setPreviewArea(width, height) {
  stageWidth = width
  stageHeight = height
}
let testingThrust = false,
  previewTilt = 0
const stageFrame = { t: new T.Vector3(), r: new T.Vector3(), u: new T.Vector3(0, 1, 0) }
export function previewThrust(on) {
  if (testingThrust === on) return
  testingThrust = on
  particles.clear()
  ribbons.clear()
}
let previewYaw = 0,
  previewYawTarget = 0,
  previewZoom = 1,
  previewZoomTarget = 1

export function triggerHeroSwitch() {
  heroSpin = 1
}
export function rotatePilotPreview(dx) {
  previewYawTarget += dx * 0.011
}
export function zoomPilotPreview(deltaY) {
  const step = Math.sign(deltaY) * 0.09
  previewZoomTarget = clamp(previewZoomTarget * (1 + step), 0.45, 1.38)
}
export function resetPilotPreview() {
  previewYawTarget = 0
  previewZoomTarget = 1
  previewThrust(false)
  previewTilt = 0
  particles.clear()
}
// Pre-allocated 3D crossed (+) volumetric burst draft ribbons (up to 8 players, 128 samples each)
const MAX_TRAIL_PTS = 128
const trailTint = new T.Color()
const draftRibbons = Array.from({ length: 8 }, () => {
  const geo = new T.BufferGeometry()
  const posArr = new Float32Array(MAX_TRAIL_PTS * 4 * 3)
  const colArr = new Float32Array(MAX_TRAIL_PTS * 4 * 4)
  const idx = []
  for (let i = 0; i < MAX_TRAIL_PTS - 1; i++) {
    const a = i * 4,
      b = (i + 1) * 4
    // Horizontal ribbon (slots 0, 1)
    idx.push(a, a + 1, b, a + 1, b + 1, b)
    // Vertical ribbon (slots 2, 3)
    idx.push(a + 2, a + 3, b + 2, a + 3, b + 3, b + 2)
  }
  geo.setAttribute('position', new T.BufferAttribute(posArr, 3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('color', new T.BufferAttribute(colArr, 4).setUsage(T.DynamicDrawUsage))
  geo.setIndex(idx)
  geo.setDrawRange(0, 0)
  const mat = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 1,
    side: T.DoubleSide,
    depthWrite: false,
  })
  const m = new T.Mesh(geo, mat)
  m.frustumCulled = false
  m.renderOrder = 2
  m.visible = false
  track.add(m)
  return { mesh: m, geo, mat, posArr, colArr }
})

export function clearFX() {
  sparks.length = 0
  for (const dr of draftRibbons) dr.mesh.visible = false
  if (shrink) {
    shrink.array.fill(0)
    shrink.needsUpdate = true
  }
  for (const v of ripples) v.z = -10
  ribbons.clear()
  particles.clear()
  for (const m of flyers) m.craft.reset()
}
export function impact(p, v, age = 0) {
  ripples[cursor++ % 8].set(
    wrap(p.s),
    ((Math.atan2(p.y, p.x) / TAU + 1) % 1) * TAU * R,
    clock - age,
    clamp(v / 15, 0.52, 1.5),
  )
}
const speedLines = new T.InstancedMesh(cube, basic(0x97ecff, 0.4), 64)
const tracer = new T.Object3D()
track.add(speedLines)
speedLines.frustumCulled = false
const shots = new T.InstancedMesh(cube, basic(0xffffff), 64)
const glow = new T.InstancedMesh(cube, basic(0xffffff, 0.37), 64)
const spark = new T.InstancedMesh(new T.OctahedronGeometry(0.139), basic(0xffffff), 384)
for (const m of [shots, glow, spark]) {
  track.add(m)
  m.frustumCulled = false
  m.renderOrder = 3
}
const sparks = []
const white = new T.Color(0xffffff),
  tint = new T.Color()
let burstKickAt = -10,
  burstKickPower = 5.2,
  camRailRoll = 0
export function triggerBurstKick(stacked = false) {
  burstKickAt = clock
  burstKickPower = stacked ? 8.0 : 5.2
}
export function triggerBullseye(p, age = 0) {
  const h = frame(p.s)
  const center = pos(h, p.x, p.y)
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU
    const v = h.r
      .clone()
      .multiplyScalar(Math.cos(a))
      .addScaledVector(h.u, Math.sin(a))
      .multiplyScalar(9.5)
    v.addScaledVector(h.t, p.v * 0.55)
    sparks.push({ center, v, start: clock - age, color: i % 2 ? 0xffe484 : 0xffffff })
  }
}
export function triggerRicochet(p, age = 0) {
  impact(p, 22, age)
  const h = frame(p.s)
  const center = pos(h, p.x, p.y)
  const rad = Math.hypot(p.x, p.y) || 1
  const nx = -p.x / rad,
    ny = -p.y / rad
  for (let i = 0; i < 22; i++) {
    const spread = (i / 21 - 0.5) * 1.9
    const ca = Math.cos(spread),
      sa = Math.sin(spread)
    const dx = nx * ca - ny * sa,
      dy = nx * sa + ny * ca
    const v = h.r
      .clone()
      .multiplyScalar(dx)
      .addScaledVector(h.u, dy)
      .multiplyScalar(8 + Math.random() * 10)
    v.addScaledVector(h.t, p.v * 0.58)
    sparks.push({ center, v, start: clock - age, color: i % 2 === 0 ? 0xff9d3b : 0xffe484 })
  }
}
export function burst(p, hit, age = 0) {
  const h = frame(p.s)
  const center = pos(h, p.x, p.y)
  for (let i = 0; i < 16; i++) {
    const v = h.r
      .clone()
      .multiplyScalar(Math.cos(i * 2.4))
      .addScaledVector(h.u, Math.sin(i * 2.4))
      .multiplyScalar(4 + Math.random() * 10)
    v.addScaledVector(h.t, p.v * 0.62)
    sparks.push({ center, v, start: clock - age, color: hit ? 0xff4858 : 0xffda69 })
  }
}
function fight(g, me) {
  if (g.combat) {
    for (let i = 0; i <= N; i++) {
      const offset = i * (sides + 1)
      shrink.array.fill(squeeze((i * length) / N, g.time), offset, offset + sides + 1)
    }
    shrink.needsUpdate = true
  }
  let n = 0
  for (const b of g.shots) {
    const gap = wrap(b.s - me.s + length / 2) - length / 2
    if (gap < -5 || gap > 140) continue
    const h = frame(b.s)
    tracer.position.copy(pos(h, b.x, b.y))
    orient(tracer, h)
    tracer.scale.set(0.18, 0.18, 3.2)
    tracer.updateMatrix()
    shots.setMatrixAt(n, tracer.matrix)
    const c = b.owner !== me.i ? 0xff395c : 0x38fff3
    shots.setColorAt(n, tint.setHex(c).lerp(white, 0.42))
    tracer.scale.set(0.4, 0.4, 4.1)
    tracer.updateMatrix()
    glow.setMatrixAt(n, tracer.matrix)
    glow.setColorAt(n, tint.setHex(c))
    n++
  }
  for (const m of [shots, glow]) {
    m.count = n
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }
  let j = 0
  for (let i = sparks.length - 1; i >= 0; i--) {
    const e = sparks[i],
      age = clock - e.start
    if (age > 0.36) {
      sparks.splice(i, 1)
      continue
    }
    if (j >= 384) continue
    tracer.position.copy(e.center).addScaledVector(e.v, age)
    tracer.scale.setScalar(1 - age / 0.36)
    tracer.updateMatrix()
    spark.setMatrixAt(j, tracer.matrix)
    spark.setColorAt(j++, tint.setHex(e.color))
  }
  spark.count = j
  spark.instanceMatrix.needsUpdate = true
  if (spark.instanceColor) spark.instanceColor.needsUpdate = true
}
const phantom = new T.Group()
scene.add(phantom)
const halo = mesh(phantom, new T.TorusGeometry(1.36, 0.055, 6, 32), basic(0x60ffff, 0.62))
const body = mesh(phantom, new T.ConeGeometry(0.58, 2, 6), basic(0x60ffff, 0.44))
body.rotation.x = -Math.PI / 2
const tmp = new T.Vector3()
let menuCamX = -1.48
export function draw(g, dt, time, menu, setupOpen = false, countdown = 0) {
  clock = time
  const celAge = time - celebrationStart
  const celebration = celAge >= 0 && celAge < 4 ? { age: celAge, intensity: 1 } : undefined
  world.update({ time, delta: dt, celebration })
  const me = g.players[g.focus || 0],
    h = frame(me.s)
  track.visible = !menu
  if (!menu) fight(g, me)
  tubeMat.uniforms.time.value = time
  tubeMat.uniforms.at.value = wrap(me.s)
  gates3.forEach((o, i) => {
    const d = wrap(gates[i].s - me.s)
    o.visible = d < 128 || d > length - 4
  })
  const preview = menu && setupOpen && testingThrust
  if (cam.view?.enabled) cam.clearViewOffset()
  if (menu) {
    const smooth = Math.min(1, dt * 11)
    previewTilt += ((preview ? 1 : 0) - previewTilt) * smooth
    if (!setupOpen) {
      previewYawTarget = 0
      previewZoomTarget = 1
    }
    previewYaw += (previewYawTarget - previewYaw) * smooth
    previewZoom += (previewZoomTarget - previewZoom) * smooth

    const zoom = setupOpen ? previewZoom * (1 + previewTilt * 0.16) : 1
    const fitted = setupOpen && stageWidth > 0 && stageHeight > 0
    const baseZ =
      6.5 *
      (fitted
        ? Math.max(innerHeight / stageHeight, (0.86 * innerHeight) / stageWidth)
        : Math.max(1, 1.65 / cam.aspect))
    const targetX =
      (fitted
        ? (-(innerWidth - stageWidth) / innerHeight) * baseZ * Math.tan((47 * Math.PI) / 360)
        : setupOpen
          ? -1.96
          : -1.48) * zoom
    menuCamX += (targetX - menuCamX) * smooth
    const focusY = 1.08
    const camY = focusY + (0.64 - focusY + 2.19 * previewTilt) * zoom
    const lookY = focusY + (1.48 - focusY) * zoom
    cam.fov = 47
    if (fitted && stageHeight < innerHeight - 1) {
      cam.setViewOffset(innerWidth, innerHeight, 0, (innerHeight - stageHeight) / 2, innerWidth, innerHeight)
    }
    cam.up.set(0, 1, 0)
    cam.position.set(menuCamX, camY, baseZ * zoom)
    cam.lookAt(menuCamX, lookY, 0)
  } else if (orbit.enabled) {
    orbit.update()
    speedLines.visible = false
  } else {
    const kickAge = clock - burstKickAt
    const fovKick =
      kickAge >= 0 && kickAge < 0.28 ? burstKickPower * (1 - kickAge / 0.28) * (1 - kickAge / 0.28) : 0
    cam.fov = clamp(64 + me.v * 0.126 + fovKick, 64, 86)
    const back = frame(me.s - 8.4),
      look = frame(me.s + 13)
    const targetCamRoll = me.rail_attached ? Math.atan2(me.y, me.x) + Math.PI * 0.5 : 0
    const dCam = ((((targetCamRoll - camRailRoll + Math.PI) % TAU) + TAU) % TAU) - Math.PI
    camRailRoll += dCam * Math.min(1, dt * (me.rail_attached ? 12 : 8.5))
    const cr = Math.cos(camRailRoll),
      sr = Math.sin(camRailRoll)
    cam.up.copy(h.u).multiplyScalar(cr).addScaledVector(h.r, -sr)
    speedLines.visible = me.v > 54
    if (speedLines.visible) {
      const power = clamp((me.v - 54) / 24, 0, 1)
      speedLines.material.opacity = 0.46 * power
      for (let i = 0; i < 64; i++) {
        const theta = i * 2.4,
          d = (i * 13.75 - (me.s % 41) + 41) % 41
        const f = frame(me.s + d)
        const radius = R - 1.02 - (g.combat ? squeeze(me.s + d, g.time) : 0)
        tracer.position.copy(pos(f, Math.cos(theta) * radius, Math.sin(theta) * radius))
        orient(tracer, f)
        tracer.scale.set(0.031, 0.031, (1 + (i % 4)) * power)
        tracer.updateMatrix()
        speedLines.setMatrixAt(i, tracer.matrix)
      }
      speedLines.instanceMatrix.needsUpdate = true
    }
    const x = me.x * 0.89 - sr * 1.85,
      y = me.y * 0.98 + cr * 1.85,
      k = Math.min(1, (R - 1.1 - (g.combat ? squeeze(me.s - 8.4, g.time) : 0)) / Math.hypot(x, y))
    cam.position.copy(pos(back, x * k, y * k))
    const target = pos(look, me.x * 0.8 - sr * 3.35, me.y * 0.95 + cr * 3.35)
    // All eight silhouettes are visible at lights-on. Settle into the original
    // chase camera before the start, without changing the pilot's mouse mapping.
    if (countdown > 0.42 && g.players.length > 1) {
      const wide = T.MathUtils.smoothstep(countdown, 0.42, 2.35)
      cam.position.lerp(tmp.copy(h.c).addScaledVector(h.t, -20.5).addScaledVector(h.u, 1.9), wide)
      target.lerp(tmp.copy(h.c).addScaledVector(h.u, 0.62), wide)
    }
    cam.lookAt(target)
  }
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  if (worldSpec.followSky && world.layers.sky) {
    world.root.updateMatrixWorld(true)
    world.layers.sky.position.copy(cam.position)
    world.root.worldToLocal(world.layers.sky.position)
  }
  for (const r of rails3) {
    if (r.isPad) {
      r.bodyMat.opacity = 0.38 + 0.14 * Math.sin(time * 8)
      r.bodyMat.color.setHex(0xff7b29)
    } else {
      r.bodyMat.opacity = 0.28
      r.bodyMat.color.setHex(0x3ef5ff)
    }
  }
  if (!menu && me) {
    if (me.rail_attached && me.on_rail >= 0 && rails3[me.on_rail]) {
      rails3[me.on_rail].bodyMat.opacity = 0.62
      rails3[me.on_rail].bodyMat.color.setHex(0x98ffff)
    }
    if ((me.grazing || me.rail_attached) && Math.random() < (me.rail_attached ? 0.7 : 0.4)) {
      const gh = frame(me.s)
      const pt = pos(gh, me.x, me.y)
      const sv = gh.t.clone().multiplyScalar(me.v * 0.35)
      sv.addScaledVector(gh.r, (Math.random() - 0.5) * 4)
      sv.addScaledVector(gh.u, (Math.random() - 0.5) * 4)
      sparks.push({ center: pt, v: sv, start: clock, color: me.rail_attached ? 0x64fbff : 0xffd27a })
    }
  }
  for (const dr of draftRibbons) dr.mesh.visible = false
  if (!menu && me && (g.rules || 1) >= 2 && g.players.length > 1) {
    const curTick = g.tick || 0
    for (const q of g.players) {
      if (q.i === me.i || q.done || !q.trail || q.trail.length < 2) continue
      const gap = q.s - me.s
      if (gap < 2 || gap > 105) continue
      const dr = draftRibbons[q.i]
      if (!dr) continue
      const pts = q.trail
      const count = Math.min(pts.length, MAX_TRAIL_PTS)
      const startIdx = pts.length - count
      const activeTarget = me.draft_target === q.i
      const alreadyUsed = me.draft_used && me.draft_used[q.i] === pts[pts.length - 1].seq
      const halfW = activeTarget ? 1.65 : 1.25
      const baseAlpha = alreadyUsed ? 0.05 : activeTarget ? 0.38 : 0.22
      trailTint.setHex(colors[q.id] ?? 0x52f2ff)
      if (activeTarget) trailTint.lerp(white, 0.22)
      let segs = 0
      for (let i = 0; i < count; i++) {
        const pt = pts[startIdx + i]
        const fh = frame(pt.s)
        const center = pos(fh, pt.x, pt.y)
        const age = clamp((curTick - pt.tick) / 240, 0, 1)
        const lifeFade = (1 - age) * (1 - age)
        const tailFade = Math.min(1, i / 4)
        const headFade = Math.min(1, (count - 1 - i) / 2)
        const w = halfW * (0.45 + 0.55 * (1 - age))
        const alpha = baseAlpha * lifeFade * tailFade * headFade
        const base = i * 12
        const cbase = i * 16
        // Horizontal ribbon vertices (0, 1) along fh.r
        dr.posArr[base] = center.x - fh.r.x * w
        dr.posArr[base + 1] = center.y - fh.r.y * w
        dr.posArr[base + 2] = center.z - fh.r.z * w
        dr.posArr[base + 3] = center.x + fh.r.x * w
        dr.posArr[base + 4] = center.y + fh.r.y * w
        dr.posArr[base + 5] = center.z + fh.r.z * w
        // Vertical ribbon vertices (2, 3) along fh.u
        dr.posArr[base + 6] = center.x - fh.u.x * w
        dr.posArr[base + 7] = center.y - fh.u.y * w
        dr.posArr[base + 8] = center.z - fh.u.z * w
        dr.posArr[base + 9] = center.x + fh.u.x * w
        dr.posArr[base + 10] = center.y + fh.u.y * w
        dr.posArr[base + 11] = center.z + fh.u.z * w
        for (let v = 0; v < 4; v++) {
          dr.colArr[cbase + v * 4] = trailTint.r
          dr.colArr[cbase + v * 4 + 1] = trailTint.g
          dr.colArr[cbase + v * 4 + 2] = trailTint.b
          dr.colArr[cbase + v * 4 + 3] = alpha
        }
        if (i > 0) segs++
      }
      if (segs > 0) {
        dr.geo.attributes.position.needsUpdate = true
        dr.geo.attributes.color.needsUpdate = true
        dr.geo.setDrawRange(0, segs * 12)
        dr.mesh.visible = true
      }
    }
  }
  for (const m of flyers) {
    m.root.visible = false
    m.label.hidden = true
  }
  particles.begin(time)
  ribbons.begin()
  for (const p of g.players) {
    if ((menu && (!setupOpen || p.i)) || (p !== me && p.done)) continue
    const delta = wrap(p.s - me.s + length * 0.5) - length * 0.5
    if (!orbit.enabled && p !== me && (delta < -2.8 || delta > 175)) continue
    const m = flyers[p.id],
      { root, pilotAnchor, skin, craft, label } = m
    root.visible = true
    const compression = !menu && g.combat ? squeeze(p.s, g.time) : 0
    const craftCtx = {
      time,
      dt,
      menu: menu && !preview,
      preview,
      heroSpin,
      pilotId: p.id,
      speed: preview ? 73 : p.v || 0,
      vx: preview ? 6 * Math.sin(time * 1.7) : p.vx || 0,
      vy: preview ? 2 * Math.cos(time * 1.3) : p.vy || 0,
      boost: preview || !!p.boost,
      charge: +p.charge || 0,
      brake: !!p.brake,
      flash: !!p.flash,
      flinch: p.flinch || 0,
      bumps: p.bumps || 0,
      squeeze: compression,
      clearance: menu ? R : R - compression - Math.hypot(p.x, p.y),
      combat: !!g.combat,
    }
    craft.update(craftCtx)
    applyPilotPose(craft, skin, pilotAnchor, craftCtx)
    const f = p === me ? h : frame(p.s)
    if (menu) {
      heroSpin = Math.max(0, heroSpin - dt * 3.4)
      const ease = heroSpin * heroSpin
      const baseYaw = craft.spec.previewYaw ?? -0.28
      const basePitch = craft.spec.previewPitch ?? 0
      const yaw =
        baseYaw + previewYaw + 0.08 * Math.sin(time) + ease * Math.PI * 0.9 + previewTilt * (-2.51 - baseYaw)
      const pitch = craft.spec.uprightRace ? 0.035 : (craft.spec.divePitch ?? 1.14)
      const bank = previewTilt * 0.11 * Math.sin(time * 1.7)
      root.position.set(
        0,
        0.18 + 0.09 * Math.sin(time * 2) + ease * 0.24 + previewTilt * (1 - Math.cos(pitch)),
        0,
      )
      // Roll about the flight direction. Preserve normal showcase rotation at rest.
      root.rotation.set(basePitch * (1 - previewTilt), yaw, 0.03 + bank, 'XYZ')
      root.rotateX(previewTilt * pitch)
      stageFrame.t.set(Math.sin(yaw), 0, Math.cos(yaw))
      stageFrame.r.set(Math.cos(yaw), 0, -Math.sin(yaw))
    } else {
      root.position.copy(pos(f, p.x, p.y))
      orient(root, f)
      const targetWallRoll = p.rail_attached ? Math.atan2(p.y, p.x) + Math.PI * 0.5 : 0
      const curRoll = m.railRoll || 0
      const dRoll = ((((targetWallRoll - curRoll + Math.PI) % TAU) + TAU) % TAU) - Math.PI
      m.railRoll = curRoll + dRoll * Math.min(1, dt * 16)
      if (Math.abs(m.railRoll) > 1e-4) root.rotateZ(m.railRoll)
      if (craft.spec.uprightRace) {
        root.rotateZ(-p.vx * 0.024)
        root.rotateY(-p.vx * 0.014)
        root.rotateX(-0.12 + p.vy * 0.014)
        root.rotateY(Math.PI)
        root.position.addScaledVector(f.u, -0.78)
        root.position.addScaledVector(f.t, -0.6)
      } else {
        root.rotateZ(-p.vx * 0.018)
        root.rotateY(-p.vx * 0.012)
        const pitch = craft.spec.divePitch ?? 1.14
        root.rotateX(-pitch + p.vy * 0.013)
        root.rotateY(Math.PI)
        // Local +Z points ahead, +Y runs from feet to head.
        root.position.addScaledVector(f.t, -0.8)
        root.position.addScaledVector(f.u, Math.cos(1.14) - Math.cos(pitch))
      }
      if (p !== me && delta > 2 && delta < 65) {
        tmp.copy(root.position).addScaledVector(f.u, 1.55).project(cam)
        label.textContent = p.name + (p.shield ? ' ◇' : '')
        label.hidden = tmp.z > 1 || tmp.z < 0
        label.style.left = (tmp.x + 1) * 50 + '%'
        label.style.top = (1 - tmp.y) * 50 + '%'
        label.style.color = '#' + colors[p.id].toString(16).padStart(6, '0')
      }
    }
    craft.group.updateWorldMatrix(true, true)
    const distance = cam.position.distanceTo(root.position)
    skin?.illuminate(craft, distance)
    particles.place(craft, craftCtx, preview ? stageFrame : f, distance)
    ribbons.place(craft, craftCtx, preview ? time * 6 : p.s, distance, preview ? stageFrame.t : undefined)
  }
  particles.end()
  ribbons.end()
  phantom.visible = !!g.ghost && !menu
  if (phantom.visible) {
    const [s, x, y] = g.ghost,
      h = frame(s)
    phantom.position.copy(pos(h, x, y))
    orient(phantom, h)
  }
  renderer.render(scene, cam)
}
