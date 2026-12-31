import { isRiftTrack, celestialEnd } from './game'
import { reduced, warpEcho } from './render/arsenal'
import { createSeekerStage } from './render/seeker'
import { ParticleStage } from './render/crafts/particles'
import { createCircuit } from './render/circuit/index'
import { pilotLighting } from './render/crafts/spill'
import { RibbonStage } from './render/crafts/ribbons'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import * as T from 'three'
import { getWorldSpec } from './worlds/registry'
import { createSkin, disposeSkin } from './models/s8/s7_skins.js'
import { createCraft, applyPilotPose, craftForPilot } from './render/crafts/registry'
import { zoneOf, squeeze, R, frame, pos, wrap, length, TAU, colors, names, clamp, track as trackData } from './game'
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
const echo = warpEcho(track)
const seekerStage = createSeekerStage(track)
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
let clock = 0,
  circuit = null
let worldSpec = getWorldSpec(trackData.world)
let world = null
export function trackEvent(e, state) {
  circuit?.note(e, state)
  seekerStage.note(e)
}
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
  if (circuit) {
    circuit.dispose()
    circuit = createCircuit(track, worldSpec)
  }
  return worldSpec
}
export function currentWorld() {
  return worldSpec
}
setWorld(new URLSearchParams(location.search).get('world') || trackData.world)
export function rebuildTrack() {
  circuit?.dispose()
  circuit = createCircuit(track, worldSpec)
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
export function clearFX() {
  sparks.length = 0
  circuit?.clear()
  seekerStage.clear()
  camRailRoll = 0
  burstKickAt = -10
  for (const m of flyers) m.railRoll = 0
  ribbons.clear()
  particles.clear()
  for (const m of flyers) m.craft.reset()
}
const tracer = new T.Object3D()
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
  // Let the clock's lanterns take over as the canopy shuts out daylight.
  const zone = zoneOf('center-axle')
  const local = wrap(me.s)
  const interior = !menu && zone?.id === 'sanctum-v1' && !zone.legacySanctum
    ? T.MathUtils.smoothstep(local, zone.s1-200, zone.s1-179) * (1-T.MathUtils.smoothstep(local, zone.s1-15, zone.s1+6))
    : 0
  hemiLight.intensity = worldSpec.lighting.hemiIntensity * (1-.52*interior)
  keyLight.intensity = worldSpec.lighting.keyIntensity * (1-.68*interior)
  track.visible = !menu
  if (!menu) fight(g, me)
  if (!menu) seekerStage.update(g, me, orbit.enabled)
  if (!menu) circuit.update(g, me, countdown, dt, orbit.enabled)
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
  } else {
    const kickAge = clock - burstKickAt
    const fovKick =
      kickAge >= 0 && kickAge < 0.28 ? burstKickPower * (1 - kickAge / 0.28) * (1 - kickAge / 0.28) : 0
    const warp = g.inventory?.[me.i]?.warp || 0
    const lift = warp && !reduced.matches ? 6 * Math.min(1, (180 - warp) / 18, warp / 24) : 0
    const rift = isRiftTrack() && zoneOf('open-sky')
    const along = rift ? wrap(me.s) - rift.s0 : 0
    const remaining = rift ? rift.s1 - wrap(me.s) : 0
    const open = T.MathUtils.smoothstep(along, 0, 56) * T.MathUtils.smoothstep(remaining, 60, 152)
    const reveal = reduced.matches ? 0 : open
    const trail = 8.4 + reveal * 2.2
    // Use the clearance behind the pilot, including the 55 m re-entry funnel.
    const space = along > trail && remaining > 0 ? rift.param * T.MathUtils.smoothstep(remaining + trail, 0, 55) : 0
    const sling = g.rift?.[me.i]?.flight || 0
    const kick = reduced.matches ? 0 : 7 * Math.min(1, ((g.aurora?.[me.i]?.duration ?? 144) - sling) / 15, sling / 48)
    const stroke = g.tide && wrap(me.s) >= 1100 && wrap(me.s) < (g.poseidon ? 2900 : g.abyss ? 2650 : 1900) && !reduced.matches ? 4 * T.MathUtils.smoothstep(me.v, 64, 130) : 0
    const flight = g.skyPull && !reduced.matches ? T.MathUtils.smoothstep(wrap(me.s),625,700)*(1-T.MathUtils.smoothstep(wrap(me.s),1450,1540)) : 0
    const jet = g.poseidon?.[me.i]?.jet || g.drift?.[me.i]?.jet || 0
    const sunlight = g.dragon && !reduced.matches ? 5*T.MathUtils.smoothstep(wrap(me.s),2170,2200)*(1-T.MathUtils.smoothstep(wrap(me.s),2280,2350)):0
    const surge = reduced.matches ? 0 : 6*T.MathUtils.smoothstep(jet,0,40)
    cam.fov = clamp(64 + sunlight + flight * 4 + surge + stroke + kick + 4 * reveal + me.v * 0.126 + fovKick + lift, 64, 90)
    const back = frame(me.s - trail),
      look = frame(me.s + 13)
    const targetCamRoll = me.rail_attached ? Math.atan2(me.y, me.x) + Math.PI * 0.5 : reduced.matches ? 0 : -(g.drift?.[me.i]?.yaw || 0)*.13
    const dCam = ((((targetCamRoll - camRailRoll + Math.PI) % TAU) + TAU) % TAU) - Math.PI
    camRailRoll += dCam * (g.paused && !dt ? 1 : Math.min(1, dt * (me.rail_attached ? 12 : 8.5)))
    const cr = Math.cos(camRailRoll),
      sr = Math.sin(camRailRoll)
    cam.up.copy(h.u).multiplyScalar(cr).addScaledVector(h.r, -sr)
    const x = me.x * 0.89 - sr * 1.85,
      y = me.y * 0.98 + cr * 1.85,
      k = Math.min(1, (R - 1.1 + space - (!space && g.combat ? squeeze(me.s - trail, g.time) : 0)) / Math.hypot(x, y))
    cam.position.copy(pos(back, x * k, y * k))
    const target = pos(look, me.x * 0.8 - sr * 3.35, me.y * 0.95 + cr * 3.35)
    if (flight) {
      const air = g.clouds?.[me.i]?.airborne ? T.MathUtils.smoothstep(me.y,-2,2) * (1-T.MathUtils.smoothstep(me.vy,4,19)) : 0
      target.addScaledVector(h.u,-flight*(2.45+air*3.6))
    }
    if (g.poseidon && !reduced.matches) {
      const s = wrap(me.s)
      const approach = T.MathUtils.smoothstep(s,2670,2770)*(1-T.MathUtils.smoothstep(s,2820,2900))
      target.addScaledVector(h.u,-1.9*approach)
    }
    // All eight silhouettes are visible at lights-on. Settle into the original
    // chase camera before the start, without changing the pilot's mouse mapping.
    if (countdown > 0.42) {
      const wide = T.MathUtils.smoothstep(countdown, 0.42, 1.95)
      const gridBack = Math.max(27.8, 22 / cam.aspect)
      cam.position.lerp(tmp.copy(h.c).addScaledVector(h.t, -gridBack).addScaledVector(h.u, 1.15), wide)
      target.lerp(tmp.copy(h.c).addScaledVector(h.u, 0.42), wide)
    }
    cam.lookAt(target)
  }
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  if (worldSpec.id === 'celestial') {
    world.layers.clouds.position.y = celestialEnd() ? -14 : 0
    // Let the distant dragon dip behind the cloud deck during its close pass.
    if (g.dragon) {
      const s = wrap(me.s)
      const hide = T.MathUtils.smoothstep(s, 1430, 1650) * (1 - T.MathUtils.smoothstep(s, 2310, 2520))
      world.layers.dragon.position.y -= 112 * hide
    }
  }
  if (worldSpec.followSky && world.layers.sky) {
    world.root.updateMatrixWorld(true)
    world.layers.sky.position.copy(cam.position)
    world.root.worldToLocal(world.layers.sky.position)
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
      boost: preview || !!g.drift?.[p.i]?.jet || !!g.dragon?.[p.i]?.lift || !!g.dragon?.[p.i]?.flow || (g.dragon && wrap(p.s)>=2200 && wrap(p.s)<2350) || g.skyPull?.[p.i] > 0 || !!g.poseidon?.[p.i]?.jet || !!g.stars?.[p.i]?.dock || !!g.stars?.[p.i]?.flow || !!g.rift?.[p.i]?.flight || !!p.boost || !!g.inventory?.[p.i]?.warp,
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
      m.railRoll = curRoll + dRoll * (g.paused && !dt ? 1 : Math.min(1, dt * 16))
      if (Math.abs(m.railRoll) > 1e-4) root.rotateZ(m.railRoll)
      const swim = g.tide && wrap(p.s) >= 1100 && wrap(p.s) < (g.poseidon ? 2900 : g.abyss ? 2650 : 1900)
      if (g.skyPull && wrap(p.s)>650 && wrap(p.s)<1050)
        root.rotateX(-.18*T.MathUtils.smoothstep(p.v,85,135)*(1-T.MathUtils.smoothstep(wrap(p.s),940,1050)))
      if (swim) root.rotateX(-.13 * T.MathUtils.smoothstep(p.v, 60, 130))
      const yaw = g.drift?.[p.i]?.yaw
      if (yaw) {
        root.rotateY(-yaw)
        root.rotateZ(-yaw*.72)
      }
      const riding = g.clouds?.[p.i]
      if (riding?.riding || riding?.airborne) {
        root.rotateZ(-p.vx * .013)
        // Limit the pitch change on touchdown while preserving the normal flight pose.
        root.rotateX((clamp(p.vy,-12,14)-p.vy)*.013)
      }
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
        const item = g.inventory?.[me.i]
        const nearPickup = item && !item.item && g.capsules.some((c) => wrap(c.s - me.s) < 52)
        label.style.opacity = nearPickup || (item?.target >= 0 && item.target !== p.i) ? '0.34' : '1'
        label.style.left = (tmp.x + 1) * 50 + '%'
        label.style.top = (1 - tmp.y) * 50 + '%'
        label.style.color = '#' + colors[p.id].toString(16).padStart(6, '0')
      }
    }
    craft.group.updateWorldMatrix(true, true)
    const distance = cam.position.distanceTo(root.position)
    skin?.illuminate(craft, distance)
    if (!preview && g.tide && wrap(p.s) >= 1100 && wrap(p.s) < (g.poseidon ? 2900 : g.abyss ? 2650 : 1900)) continue
    particles.place(craft, craftCtx, preview ? stageFrame : f, distance)
    ribbons.place(craft, craftCtx, preview ? time * 6 : p.s, distance, preview ? stageFrame.t : undefined)
  }
  echo(!menu && !orbit.enabled && g.inventory?.[me.i]?.warp ? flyers[me.id].root : null, me)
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
