import { buildEmitter, buildStars } from './field-effects'
import * as THREE from 'three'
import {
  buildVoxelPartGeometry,
  mapVoxelToThree,
  type VoxCharacterData,
} from './voxel-mesh'
import type { PlayerMeta, PlayerTuple } from '../types/replay'
import { createSoftShadowTexture } from './energy-ball'
import { shortPlayerName } from '../skill-catalog'

let sharedBlobTexture: THREE.CanvasTexture | null = null
function getBlobTexture(): THREE.CanvasTexture {
  if (!sharedBlobTexture) sharedBlobTexture = createSoftShadowTexture()
  return sharedBlobTexture
}

export interface PlayerAnimOverlay {
  /** Sky-drop entrance ticks since landing (<0 = falling from sky, >=0 = squash/bounce/ready) */
  introU?: number
  /** Ready crouch envelope 0..1 at end of entrance */
  readyCrouch?: number
  /** Opening show skill-showcase elapsed seconds (>=0 when this team is in the spotlight) */
  showcaseSec?: number
  /** Primary equipped skill code for tailored intro showcase pose & aura color */
  showcaseSkill?: string
  /** Optional dance/acrobatics override during Opening Show ('thomas' = headspin, 'shuffle' = victory shuffle) */
  showcasePoseOverride?: 'thomas' | 'shuffle'
  /** Optional target facing angle so showcased players turn toward the dolly camera */
  showcaseFaceAngle?: number
  /** True when pulse-blaster field mod is active so players show a crisp gun-ready arm */
  showcaseBlaster?: boolean
  /** Goal / Victory celebration elapsed seconds (ported from meow-ai-arena spose.py) */
  celebrateSec?: number
  celebrateStyle?: number // 0..6 (0=jump, 1=airplane, 2=fist pump, 3=knee slide, 4=backflip, 5=thomas headspin, 6=shuffle dance)
  /** Optional target facing angle so the celebrating scorer smoothly turns to face the victory camera */
  celebrateFaceAngle?: number
  /** Conceding / Losing stunned O_O shock elapsed seconds (ported from AI-Mage-3D mage-rig.ts) */
  shockedSec?: number
  /** Optional style override for upset/shock animation: 0=flail, 1=kneel despair, 2=slump sigh, 3=flat collapse, 4=tantrum stomp, 5=crouch facepalm */
  shockedStyle?: number
  /** Optional target facing angle so an own-goal culprit smoothly turns to face the closeup camera */
  shockedFaceAngle?: number
}

// Reuse immutable CPU geometry between avatars and subsequent replays.
// Weak keys follow the lifetime of the parsed voxel data.
const partsCache = new WeakMap<object,ReturnType<typeof buildVoxelPartGeometry>>()
const voxCache = new Map<string, Promise<VoxCharacterData | null>>()
let sharedSlipstreamTex: THREE.CanvasTexture | null = null

function getSlipstreamTexture(): THREE.CanvasTexture {
  if (sharedSlipstreamTex) return sharedSlipstreamTex
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 32
  const g = c.getContext('2d')!
  // Horizontal gradient: bright leading core on the right (+X near player) fading smoothly to 0 on the left (-X tail)
  const hGrad = g.createLinearGradient(0, 0, 128, 0)
  hGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)')
  hGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.35)')
  hGrad.addColorStop(0.78, 'rgba(255, 255, 255, 0.95)')
  hGrad.addColorStop(0.94, 'rgba(255, 255, 255, 0.72)')
  hGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)')
  g.fillStyle = hGrad
  g.fillRect(0, 0, 128, 32)
  // Vertical soft feathering so ribbon edges never look like hard geometric triangles
  g.globalCompositeOperation = 'destination-in'
  const vGrad = g.createLinearGradient(0, 0, 0, 32)
  vGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)')
  vGrad.addColorStop(0.28, 'rgba(255, 255, 255, 0.92)')
  vGrad.addColorStop(0.5, 'rgba(255, 255, 255, 1.0)')
  vGrad.addColorStop(0.72, 'rgba(255, 255, 255, 0.92)')
  vGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)')
  g.fillStyle = vGrad
  g.fillRect(0, 0, 128, 32)
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.ClampToEdgeWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  sharedSlipstreamTex = tex
  return tex
}

async function loadVoxJson(avatar: string): Promise<VoxCharacterData | null> {
  const key = avatar || 'gemini'
  if (!voxCache.has(key)) {
    voxCache.set(
      key,
      fetch(`/vox/${key}.json`)
        .then((r) => (r.ok ? (r.json() as Promise<VoxCharacterData>) : null))
        .catch(() => null),
    )
  }
  return voxCache.get(key)!
}

interface NameStaminaTag {
  sprite: THREE.Sprite
  updateStamina: (stamina: number) => void
}

function createNameStaminaTag(name: string, team: number): NameStaminaTag {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 84
  const ctx = canvas.getContext('2d')!

  const bg = team === 0 ? 'rgba(14, 116, 144, 0.86)' : 'rgba(190, 18, 60, 0.86)'
  const border = team === 0 ? '#38bdf8' : '#fb7185'

  const drawBase = () => {
    ctx.clearRect(0, 0, 256, 84)
    ctx.fillStyle = bg
    ctx.strokeStyle = border
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.roundRect(14, 6, 228, 42, 13)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#ffffff'
    let fontSize = 25
    ctx.font = `bold ${fontSize}px system-ui, -apple-system, sans-serif`
    while (fontSize > 16 && ctx.measureText(name).width > 206) {
      fontSize -= 1
      ctx.font = `bold ${fontSize}px system-ui, -apple-system, sans-serif`
    }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(name, 128, 28)
  }

  drawBase()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })
  const sprite = new THREE.Sprite(mat)
  sprite.scale.set(3.2, 1.05, 1)
  sprite.position.set(0, 2.72, 0)
  sprite.renderOrder = 10

  let lastBucket = -1
  const updateStamina = (stamina: number) => {
    const clamped = Math.max(0, Math.min(100, stamina))
    const bucket = Math.round(clamped)
    if (bucket === lastBucket) return
    lastBucket = bucket

    // Redraw only the clean horizontal stamina bar below the name pill
    ctx.clearRect(0, 52, 256, 32)
    const barX = 24
    const barY = 56
    const barW = 208
    const barH = 14

    // Dark track background
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)'
    ctx.strokeStyle = clamped < 20 ? 'rgba(248, 113, 113, 0.95)' : 'rgba(148, 163, 184, 0.55)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(barX, barY, barW, barH, 7)
    ctx.fill()
    ctx.stroke()

    // Filled stamina bar
    const fillW = Math.max(0, (barW - 4) * (clamped / 100))
    if (fillW > 1) {
      ctx.fillStyle = clamped < 20 ? '#ef4444' : clamped < 45 ? '#f59e0b' : '#34d399'
      ctx.beginPath()
      ctx.roundRect(barX + 2, barY + 2, fillW, barH - 4, 5)
      ctx.fill()
    }

    // 20% Kick threshold notch marker
    const notchX = barX + 2 + (barW - 4) * 0.2
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)'
    ctx.fillRect(notchX - 1, barY + 1, 2, barH - 2)

    tex.needsUpdate = true
  }

  updateStamina(100)
  return { sprite, updateStamina }
}

export class SoccerPlayerRig {
  readonly root = new THREE.Group()
  private readonly bodyPivot = new THREE.Group()
  private readonly parts: Record<string, THREE.Group> = {}
  private readonly groundRing: THREE.Mesh
  readonly nameStaminaTag: NameStaminaTag
  private readonly dashStreamGroup: THREE.Group
  private readonly dashRibbons: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; baseLen: number; phase: number }[] = []
  private readonly doomAura: THREE.Mesh
  private readonly bullCone: THREE.Group
  private readonly bullHorns: THREE.Group
  private readonly gravityRings: THREE.Group
  private readonly skyDiveCone: THREE.Group
  private readonly bodyMeshes: THREE.Mesh[] = []
  private readonly teamColor: number
  private readonly teamColorObj: THREE.Color
  private readonly rimUniform = { value: new THREE.Color(0x000000) }
  private readonly contactBlob: THREE.Mesh
  private walkPhase = 0
  private smoothFacing = 0
  private facingInitialized = false

  /** Shortest signed angular delta (b - a) in [-PI, PI]. */
  private static wrapAngleDelta(a: number, b: number): number {
    return Math.atan2(Math.sin(b - a), Math.cos(b - a))
  }

  resetFacing() {
    this.facingInitialized = false
  }

  getVisualFacing(): number {
    return this.smoothFacing
  }

  readonly ready: Promise<void>
  private readonly ghosts: {group: THREE.Group; mat: THREE.MeshBasicMaterial}[] = []

  releaseGhosts() {
    for (const ghost of this.ghosts) ghost.mat.dispose()
    this.ghosts.length=0
  }

  shotAge = Infinity
  kickAge = Infinity
  starAge = Infinity
  private spark?: ReturnType<typeof buildEmitter>
  private stars?: ReturnType<typeof buildStars>

  resetActions() {
    this.shotAge = this.kickAge = this.starAge = Infinity
  }

  constructor(readonly meta: PlayerMeta, onReady: () => void, slotIndex = 0, private mods = new Set<string>()) {
    if (mods.has('kungfu')) this.stars = buildStars(this.root)
    this.teamColor = meta.team === 0 ? 0x38bdf8 : 0xfb7185
    this.teamColorObj = new THREE.Color(this.teamColor)
    this.setRim(0.42)

    this.root.add(this.bodyPivot)

    // Soft radial contact shadow under feet: anchors characters to the turf (shrinks/fades with height)
    const blobGeo = new THREE.PlaneGeometry(1.9, 1.9)
    blobGeo.rotateX(-Math.PI / 2)
    this.contactBlob = new THREE.Mesh(
      blobGeo,
      new THREE.MeshBasicMaterial({
        map: getBlobTexture(),
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
      }),
    )
    this.contactBlob.position.y = 0.02
    this.contactBlob.renderOrder = 1
    this.root.add(this.contactBlob)

    const ringGeo = new THREE.RingGeometry(0.56, 0.78, 28)
    ringGeo.rotateX(-Math.PI / 2)
    const ringMat = new THREE.MeshBasicMaterial({
      color: this.teamColor,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    this.groundRing = new THREE.Mesh(ringGeo, ringMat)
    this.groundRing.position.y = 0.04
    this.root.add(this.groundRing)

    // Multi-ribbon glowing slipstream streaks (replaces the old solid cone)
    this.dashStreamGroup = new THREE.Group()
    this.dashStreamGroup.visible = false
    const streamTex = getSlipstreamTexture()
    const streamAccent = this.meta.team === 0 ? 0x7dd3fc : 0xfda4af
    const ribbonSpecs: { y: number; z: number; len: number; w: number; rotX: number; color: number; phase: number }[] = [
      { y: 1.15, z: -0.58, len: 2.35, w: 0.24, rotX: 0.32, color: streamAccent, phase: 0.0 },
      { y: 1.15, z: 0.58, len: 2.35, w: 0.24, rotX: -0.32, color: streamAccent, phase: 1.7 },
      { y: 1.48, z: 0.0, len: 2.1, w: 0.20, rotX: Math.PI * 0.5, color: 0xffffff, phase: 3.1 },
      { y: 0.58, z: 0.0, len: 2.55, w: 0.28, rotX: Math.PI * 0.5, color: this.teamColor, phase: 4.5 },
    ]
    for (const sp of ribbonSpecs) {
      const geo = new THREE.PlaneGeometry(sp.len, sp.w)
      // Anchor pivot at leading edge (+X) so scaling X stretches cleanly backward (-X)
      geo.translate(-sp.len * 0.5, 0, 0)
      const mat = new THREE.MeshBasicMaterial({
        color: sp.color,
        map: streamTex,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
      const mesh = new THREE.Mesh(geo, mat)
      mesh.position.set(-0.22, sp.y, sp.z)
      mesh.rotation.x = sp.rotX
      this.dashStreamGroup.add(mesh)
      this.dashRibbons.push({ mesh, mat, baseLen: sp.len, phase: sp.phase })
    }
    this.bodyPivot.add(this.dashStreamGroup)

    // Doom Cannon 1s buff crimson-gold aura ring around body
    const doomGeo = new THREE.TorusGeometry(0.95, 0.08, 8, 28)
    doomGeo.rotateX(Math.PI / 2)
    this.doomAura = new THREE.Mesh(
      doomGeo,
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      }),
    )
    this.doomAura.position.y = 1.05
    this.doomAura.visible = false
    this.bodyPivot.add(this.doomAura)

    // Bull Charge blazing double-layered ramming shield + fiery bull horns!
    this.bullCone = new THREE.Group()
    const bullOuterGeo = new THREE.ConeGeometry(1.08, 1.85, 16, 1, true)
    bullOuterGeo.rotateZ(-Math.PI / 2)
    const bullOuter = new THREE.Mesh(
      bullOuterGeo,
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.56,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    )
    bullOuter.position.set(1.1, 0.95, 0)
    const bullInnerGeo = new THREE.ConeGeometry(0.68, 1.35, 14, 1, true)
    bullInnerGeo.rotateZ(-Math.PI / 2)
    const bullInner = new THREE.Mesh(
      bullInnerGeo,
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    )
    bullInner.position.set(1.28, 0.95, 0)
    this.bullCone.add(bullOuter, bullInner)
    this.bullCone.visible = false
    this.bodyPivot.add(this.bullCone)

    // Iconic glowing curved bull horns perched above forehead during Bull Charge!
    this.bullHorns = new THREE.Group()
    const hornGeo = new THREE.ConeGeometry(0.14, 0.78, 8)
    const hornMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    for (const side of [-1, 1]) {
      const hornWrap = new THREE.Group()
      const base = new THREE.Mesh(hornGeo, hornMat)
      base.position.set(0.18, 0.24, 0)
      base.rotation.set(0, 0, -0.58)
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.45, 7), hornMat)
      tip.position.set(0.46, 0.44, 0)
      tip.rotation.set(0, 0, -1.15)
      hornWrap.add(base, tip)
      hornWrap.position.set(0.22, 1.72, side * 0.42)
      hornWrap.rotation.y = -side * 0.25
      this.bullHorns.add(hornWrap)
    }
    this.bullHorns.visible = false
    this.bodyPivot.add(this.bullHorns)

    // Gravity Walk: twin violet anti-gravity boots/halo rings beneath feet!
    this.gravityRings = new THREE.Group()
    const gRingGeo = new THREE.TorusGeometry(0.85, 0.06, 8, 28)
    gRingGeo.rotateX(Math.PI / 2)
    const gRingMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const rLow = new THREE.Mesh(gRingGeo, gRingMat)
    rLow.position.y = 0.12
    const rMid = new THREE.Mesh(gRingGeo, gRingMat)
    rMid.position.y = 0.65
    rMid.scale.setScalar(1.18)
    this.gravityRings.add(rLow, rMid)
    this.gravityRings.visible = false
    this.bodyPivot.add(this.gravityRings)

    // Sky-Dive Pounce violet-gold meteor cone wrapping the diving player!
    this.skyDiveCone = new THREE.Group()
    const diveOuterGeo = new THREE.ConeGeometry(1.15, 2.3, 16, 1, true)
    diveOuterGeo.rotateZ(-Math.PI / 2)
    const diveOuter = new THREE.Mesh(
      diveOuterGeo,
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    )
    diveOuter.position.set(0.85, 0.95, 0)
    const diveInnerGeo = new THREE.ConeGeometry(0.72, 1.65, 14, 1, true)
    diveInnerGeo.rotateZ(-Math.PI / 2)
    const diveInner = new THREE.Mesh(
      diveInnerGeo,
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.68,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    )
    diveInner.position.set(1.05, 0.95, 0)
    this.skyDiveCone.add(diveOuter, diveInner)
    this.skyDiveCone.visible = false
    this.bodyPivot.add(this.skyDiveCone)

    const tagLabel = slotIndex > 0 ? `P${slotIndex} ${shortPlayerName(meta.name)}` : shortPlayerName(meta.name)
    this.nameStaminaTag = createNameStaminaTag(tagLabel, meta.team)
    this.root.add(this.nameStaminaTag.sprite)

    this.ready = this.initVoxelModel(meta.avatar).then(onReady)
  }

  /** Team-coloured Fresnel rim strength (kept well below the 1.05 Bloom threshold). */
  private setRim(k: number) {
    this.rimUniform.value.copy(this.teamColorObj).multiplyScalar(k)
  }

  private setFace(mode: 'open' | 'happy' | 'tight' | 'fierce' | 'shock') {
    const resolved =
      mode === 'shock' && !this.parts.face_shock
        ? 'tight'
        : mode === 'fierce' && !this.parts.face_fierce
          ? 'open'
          : mode
    if (this.parts.face_open) this.parts.face_open.visible = resolved === 'open'
    if (this.parts.face_happy) this.parts.face_happy.visible = resolved === 'happy'
    if (this.parts.face_tight) this.parts.face_tight.visible = resolved === 'tight'
    if (this.parts.face_fierce) this.parts.face_fierce.visible = resolved === 'fierce'
    if (this.parts.face_shock) this.parts.face_shock.visible = resolved === 'shock'
  }

  private async initVoxelModel(avatar: string) {
    const data = await loadVoxJson(avatar)
    if (!data) {
      const fallback = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.45, 0.7, 6, 12),
        new THREE.MeshStandardMaterial({ color: this.teamColor, roughness: 0.45 }),
      )
      fallback.position.y = 0.85
      fallback.castShadow = true
      this.bodyPivot.add(fallback)
      return
    }

    const unit = data.unit || 0.07
    const scale = (data.scale ?? 1.0) * (unit >= 0.065 ? 1.55 : 1.38)
    const voxRoot = new THREE.Group()
    voxRoot.scale.setScalar(scale)

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.62,
      metalness: 0.05,
    })
    // Fresnel team-colour rim light: makes every silhouette pop off the dark night turf
    const rimUniform = this.rimUniform
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uRimColor = rimUniform
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uRimColor;')
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          {
            vec3 rimV = normalize(vViewPosition);
            float rimF = 1.0 - clamp(dot(normal, rimV), 0.0, 1.0);
            rimF = rimF * rimF * rimF;
            vec3 roofDir = mat3(viewMatrix) * normalize(vec3(-.45, .82, -.35));
            float topLight = max(0., dot(normal, roofDir));
            totalEmissiveRadiance += vec3(.28,.39,.52) * rimF * topLight;
            // Slightly favour upper-facing surfaces so feet don't glow against turf
            totalEmissiveRadiance += uRimColor * rimF * (0.65 + 0.35 * clamp(normal.y + 0.5, 0.0, 1.0));
          }`,
        )
    }
    mat.customProgramCacheKey = () => 'voxel-rim-v2'
    const outlineMat = new THREE.MeshBasicMaterial({
      color: 0x241a30,
      side: THREE.BackSide,
    })

    const basePivots: Record<string, THREE.Vector3> = {}

    for (const [partName, partData] of Object.entries(data.parts)) {
      let built = partsCache.get(partData)
      if (!built) {
        built = buildVoxelPartGeometry(partData, unit, 0.014)
        partsCache.set(partData, built)
      }
      const partGroup = new THREE.Group()
      const [px, py, pz] = mapVoxelToThree(
        partData.pivot[0] * unit,
        partData.pivot[1] * unit,
        partData.pivot[2] * unit,
      )
      const pv = new THREE.Vector3(px, py, pz)
      basePivots[partName] = pv
      partGroup.position.copy(pv)

      const mesh = new THREE.Mesh(built.geom, mat)
      mesh.castShadow = true
      mesh.receiveShadow = true
      partGroup.add(mesh)
      if (!partName.startsWith('face_')) {
        this.bodyMeshes.push(mesh)
      }

      if (built.outline) {
        const outMesh = new THREE.Mesh(built.outline, outlineMat)
        partGroup.add(outMesh)
      }

      this.parts[partName] = partGroup
      voxRoot.add(partGroup)
    }

    // Parent hair & all 5 face sets cleanly under `head` so head tilts/nods move them together!
    const head = this.parts.head
    if (head && basePivots.head) {
      const headWorld = basePivots.head
      for (const sub of ['hairback', 'tailL', 'tailR', 'face_open', 'face_happy', 'face_tight', 'face_fierce', 'face_shock']) {
        const g = this.parts[sub]
        if (!g) continue
        g.position.copy(basePivots[sub]).sub(headWorld)
        head.add(g)
      }
    }

    this.setFace('open')
    if (this.mods.has('blaster') && this.parts.armB) {
      this.spark = buildEmitter(this.parts.armB,unit,this.teamColor)
    }
    this.bodyPivot.add(voxRoot)
  }

  /**
   * Captures a lightweight glowing silhouette afterimage of the player's current voxel pose
   * (shares BufferGeometries with zero copy; optionally shifted to an interpolated world position).
   */
  createAfterimage(
    colorHex: number,
    opacity: number,
    worldOffset?: THREE.Vector3,
  ): { group: THREE.Group; mat: THREE.MeshBasicMaterial; release: () => void } | null {
    if (this.bodyMeshes.length === 0) return null
    this.root.updateWorldMatrix(true, true)

    const cached = this.ghosts.pop()
    const mat = cached?.mat ?? new THREE.MeshBasicMaterial({
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    })
    mat.color.setHex(colorHex)
    mat.opacity = opacity
    const group = cached?.group ?? new THREE.Group()
    group.position.set(0,0,0)
    if (worldOffset) group.position.copy(worldOffset)
    for (let i=0; i<this.bodyMeshes.length; i++) {
      const src=this.bodyMeshes[i]
      let ghost=group.children[i]
      if (!ghost) {
        ghost=new THREE.Mesh(src.geometry,mat)
        ghost.renderOrder=5
        group.add(ghost)
      }
      ghost.visible=src.visible
      src.matrixWorld.decompose(ghost.position,ghost.quaternion,ghost.scale)
    }
    const release = () => {
      if (this.ghosts.length < 12) this.ghosts.push({group,mat})
      else mat.dispose()
    }
    return {group,mat,release}
  }

  updateFromFrame(
    curr: PlayerTuple,
    next: PlayerTuple | undefined,
    alpha: number,
    currTick: number,
    dt: number,
    overlay?: PlayerAnimOverlay,
  ) {
    const lerp = (a: number, b: number) => a + (b - a) * alpha
    const x = next ? lerp(curr[0], next[0]) : curr[0]
    const y = next ? lerp(curr[1], next[1]) : curr[1]
    const z = next ? lerp(curr[2], next[2]) : curr[2]
    const vx = curr[3]
    const vy = curr[4]
    const rawFacing = next
      ? curr[6] + SoccerPlayerRig.wrapAngleDelta(curr[6], next[6]) * alpha
      : curr[6]
    const dashTicks = curr[7]
    const kickKind = curr[8]
    const lastKickTick = curr[9]
    const doomBuff = curr[10] ?? 0
    const bullTicks = curr[11] ?? 0
    const stunnedTicks = curr[12] ?? 0
    const skyBuff = curr[13] ?? 0
    const curveBuff = curr[14] ?? 0
    const grappleState = curr[15] ?? 0
    const gravWalkTicks = curr[19] ?? 0
    const snx = curr[20] ?? 0
    const sny = curr[21] ?? 0
    const snz = curr[22] ?? 1
    const isSkyDive = (curr[23] ?? 0) > 0
    const stamina = curr[24] ?? 100
    const staNext = next?.[24] ?? stamina
    const staInterp = stamina + (staNext - stamina) * alpha
    this.nameStaminaTag.updateStamina(staInterp)

    // Smooth visual facing: eliminates 0-frame 180° instant snaps & idle jitter from bots
    if (!this.facingInitialized || dt <= 0 || overlay?.introU !== undefined) {
      this.smoothFacing = rawFacing
      this.facingInitialized = true
    } else if (overlay?.celebrateSec === undefined && overlay?.shockedSec === undefined) {
      const hSpeed = Math.hypot(vx, vy)
      const kickRecent = currTick - lastKickTick >= 0 && currTick - lastKickTick <= 5
      const activeBurst = dashTicks > 0 || bullTicks > 0 || grappleState === 2 || kickRecent
      const delta = SoccerPlayerRig.wrapAngleDelta(this.smoothFacing, rawFacing)
      const absDelta = Math.abs(delta)
      // Suppress micro-twitching when nearly stationary; smoothly cap angular velocity otherwise
      if (hSpeed >= 0.75 || activeBurst || absDelta > 0.28) {
        const effDt = Math.min(0.08, dt)
        const maxTurnRate = activeBurst ? 16.0 : hSpeed < 0.75 ? 5.5 : 11.5
        const dampRate = activeBurst ? 15.0 : hSpeed < 0.75 ? 4.5 : 10.5
        const desiredStep = delta * (1 - Math.exp(-dampRate * effDt))
        const maxStep = maxTurnRate * effDt
        const clampedStep = Math.max(-maxStep, Math.min(maxStep, desiredStep))
        this.smoothFacing = Math.atan2(
          Math.sin(this.smoothFacing + clampedStep),
          Math.cos(this.smoothFacing + clampedStep),
        )
      }
    }
    const facing = this.smoothFacing

    this.root.position.set(x, 0, -y)

    // Contact shadow follows the body height; hidden while running on dome walls/ceiling
    const onWallNow = (curr[19] ?? 0) > 0 && (curr[22] ?? 1) < 0.85
    const blobZ = overlay?.celebrateSec !== undefined
      ? Math.max(0, z - overlay.celebrateSec * 18.0)
      : overlay?.shockedSec !== undefined
        ? Math.max(0, z - overlay.shockedSec * overlay.shockedSec * 16.0)
        : overlay?.introU !== undefined && overlay.introU < 0
          ? -overlay.introU * 1.45
          : z
    this.contactBlob.visible = !onWallNow
    this.contactBlob.scale.setScalar(Math.max(0.35, 1.0 - blobZ * 0.11))
    ;(this.contactBlob.material as THREE.MeshBasicMaterial).opacity = 0.6 * Math.max(0.12, 1.0 - blobZ * 0.09)
    this.setRim(overlay?.celebrateSec !== undefined ? 0.62 : 0.42)

    if (this.stars) {
      this.stars.visible = this.starAge < .94
      if (this.stars.visible) {
        this.stars.position.y = z+2.45+.1*Math.sin(this.starAge*13)
        this.stars.rotation.y = this.starAge*8
        this.stars.scale.setScalar(Math.min(1,(.94-this.starAge)*6))
      }
    }
    if (this.spark) this.spark.visible = false
    this.doomAura.visible = false
    this.bullCone.visible = false
    this.bullHorns.visible = false
    this.gravityRings.visible = false
    this.skyDiveCone.visible = false

    const legA = this.parts.footA ?? this.parts.legA
    const legB = this.parts.footB ?? this.parts.legB
    const armA = this.parts.armA
    const armB = this.parts.armB
    const head = this.parts.head
    const ringMat = this.groundRing.material as THREE.MeshBasicMaterial
    this.dashStreamGroup.visible = false

    // Reset default transforms
    this.root.visible = true
    this.bodyPivot.scale.set(1, 1, 1)
    this.bodyPivot.rotation.set(0, facing, 0)
    if (armA) armA.rotation.set(0, 0, 0)
    if (armB) armB.rotation.set(0, 0, 0)
    if (legA) legA.rotation.set(0, 0, 0)
    if (legB) legB.rotation.set(0, 0, 0)
    if (head) head.rotation.set(0, 0, 0)

    // ==================== 1. Sky-Drop Kickoff / Reset Entrance (AI-Mage-3D style!) ====================
    if (overlay?.introU !== undefined) {
      const u = overlay.introU
      if (u < -9) {
        this.root.visible = false
        return
      }
      if (u < 0) {
        // Falling from sky!
        const dropY = -u * 1.45
        this.bodyPivot.position.set(0, dropY, 0)
        this.bodyPivot.scale.set(0.90, 1.24, 0.90)
        const gFade = Math.max(0, Math.min(1, 1 + u / 7.0))
        this.groundRing.visible = gFade > 0.02
        this.groundRing.scale.setScalar(0.35 + 0.65 * gFade)
        ringMat.opacity = gFade * 0.9
        if (armA) { armA.rotation.z = 2.25; armA.rotation.x = -0.35 }
        if (armB) { armB.rotation.z = 2.25; armB.rotation.x = 0.35 }
        if (legA) legA.rotation.z = 0.35
        if (legB) legB.rotation.z = -0.35
        this.setFace('open')
      } else {
        // Elastic squash-and-stretch landing bounce -> skill showcase pose -> ready crouch!
        const q = Math.exp(-u / 2.4) * Math.cos(u * 1.25)
        let sy = 1.0 - 0.38 * q
        let sx = 1.0 + 0.28 * q
        if (overlay.readyCrouch && overlay.readyCrouch > 0) {
          const b = overlay.readyCrouch
          sy *= 1.0 - 0.12 * b
          sx *= 1.0 + 0.06 * b
        }
        const sSec = overlay.showcaseSec
        if (sSec !== undefined && sSec >= 0) {
          if (overlay.showcaseFaceAngle !== undefined) {
            const dFace = SoccerPlayerRig.wrapAngleDelta(this.smoothFacing, overlay.showcaseFaceAngle)
            const step = dFace * (1 - Math.exp(-9.0 * Math.min(0.08, Math.max(0.016, dt || 0.016))))
            this.smoothFacing = Math.atan2(
              Math.sin(this.smoothFacing + step),
              Math.cos(this.smoothFacing + step),
            )
          }
          const sFace = this.smoothFacing
          const sk = overlay.showcaseSkill ?? ''
          const env = Math.min(1, sSec / 0.22) * Math.max(0, Math.min(1, (1.85 - sSec) / 0.25))
          const pulse = Math.sin(sSec * 7.5)

          if (overlay.showcaseBlaster) {
            // Blaster Mode Exclusive Gun-Fu Showcase!
            const styleA = (this.meta.slot % 2) === 0
            if (styleA) {
              // Style A: 360° Airborne Spin + Mid-Air 3-Shot Sweep (跳起来转一圈顺便向周围射几发!)
              const spinStart = 0.14
              const spinDur = 0.78
              if (sSec < spinStart) {
                const c = sSec / spinStart
                this.bodyPivot.position.set(0, -0.14 * c, 0)
                this.bodyPivot.rotation.set(0, sFace - 0.3 * c, -0.16 * c)
                this.bodyPivot.scale.set(sx * (1 + 0.18 * c), sy * (1 - 0.22 * c), sx * (1 + 0.18 * c))
                if (armA) { armA.rotation.z = 0.8; armA.rotation.x = -0.6 }
                if (armB) { armB.rotation.z = 1.45; armB.rotation.x = 0.1 }
              } else if (sSec < spinStart + spinDur) {
                const uSpin = (sSec - spinStart) / spinDur
                const arc = Math.sin(uSpin * Math.PI)
                const easeSpin = uSpin < 0.5 ? 2 * uSpin * uSpin : 1 - Math.pow(-2 * uSpin + 2, 2) / 2
                // Subtle recoil kick on each of the 3 mid-air shots (0.28, 0.50, 0.72)
                let recoil = 0
                for (const st of [0.28, 0.50, 0.72]) {
                  const dtShot = sSec - st
                  if (dtShot >= 0 && dtShot < 0.14) recoil = Math.max(recoil, (1 - dtShot / 0.14) * 0.42)
                }
                this.bodyPivot.position.set(0, arc * 1.42 * env, 0)
                this.bodyPivot.rotation.set(0.12 * arc, sFace + easeSpin * Math.PI * 2, 0.1 * arc)
                this.bodyPivot.scale.set(sx * (1 - 0.06 * arc), sy * (1 + 0.12 * arc), sx * (1 - 0.06 * arc))
                if (armA) { armA.rotation.z = 1.75; armA.rotation.x = -1.1 }
                if (armB) { armB.rotation.z = 1.58 + recoil; armB.rotation.x = 0.06 }
                if (legA) legA.rotation.z = 0.52 * arc
                if (legB) legB.rotation.z = -0.44 * arc
                if (head) head.rotation.z = 0.18
              } else {
                const landSec = sSec - (spinStart + spinDur)
                const bounce = Math.exp(-landSec * 9.0) * Math.cos(landSec * 22.0)
                this.bodyPivot.position.set(0, 0, 0)
                this.bodyPivot.rotation.set(0, sFace + 0.14 * env, 0.06 * env)
                this.bodyPivot.scale.set(sx * (1 + 0.18 * bounce), sy * (1 - 0.22 * bounce), sx * (1 + 0.18 * bounce))
                if (armA) { armA.rotation.z = 0.65 * env; armA.rotation.x = -0.5 }
                if (armB) { armB.rotation.z = 1.62 * env; armB.rotation.x = 0.1 }
                if (legA) legA.rotation.z = 0.22 * env
                if (legB) legB.rotation.z = -0.22 * env
                if (head) head.rotation.z = 0.16 * env
              }
            } else {
              // Style B: Heroic Skyward Burst Fire (朝空中狂射几发!)
              let recoil = 0
              for (const st of [0.24, 0.48, 0.72]) {
                const dtShot = sSec - st
                if (dtShot >= 0 && dtShot < 0.15) recoil = Math.max(recoil, (1 - dtShot / 0.15))
              }
              const sway = Math.sin(sSec * 6.5) * 0.12
              this.bodyPivot.position.set(0, -0.08 * env - 0.06 * recoil, 0)
              this.bodyPivot.rotation.set(0, sFace + sway, -0.14 * env - 0.12 * recoil)
              this.bodyPivot.scale.set(sx * (1 + 0.08 * recoil), sy * (1 - 0.1 * recoil), sx * (1 + 0.08 * recoil))
              if (armA) { armA.rotation.z = (0.75 + 0.35 * recoil) * env; armA.rotation.x = -0.75 }
              if (armB) { armB.rotation.z = 2.75 - 0.32 * recoil; armB.rotation.x = 0.18 * Math.sin(sSec * 14.0) }
              if (legA) legA.rotation.z = -0.32 * env
              if (legB) legB.rotation.z = 0.28 * env
              if (head) head.rotation.z = 0.32 * env
            }
            this.groundRing.visible = true
            this.groundRing.scale.setScalar(Math.max(0.65, 1.0 - this.bodyPivot.position.y * 0.15))
            ringMat.opacity = 0.85
            this.setFace('happy')
            return
          }

          if (overlay.showcasePoseOverride === 'thomas') {
            // Opening Show: Inverted Thomas Flare / Headspin (倒立托马斯旋转!)
            const flipIn = 0.22
            const spinEnd = 1.28
            const flipOut = 1.52
            if (sSec < flipIn) {
              const u = sSec / flipIn
              const ease = u * u * (3 - 2 * u)
              this.bodyPivot.position.set(0, ease * 1.48 * env, 0)
              this.bodyPivot.rotation.set(0, sFace + ease * 0.8, ease * Math.PI)
              if (armA) { armA.rotation.z = 2.4 * ease; armA.rotation.x = -0.65 * ease }
              if (armB) { armB.rotation.z = 2.4 * ease; armB.rotation.x = 0.65 * ease }
              if (legA) { legA.rotation.x = -0.75 * ease; legA.rotation.z = 0.35 * ease }
              if (legB) { legB.rotation.x = 0.75 * ease; legB.rotation.z = -0.35 * ease }
            } else if (sSec < spinEnd) {
              const tSpin = sSec - flipIn
              const flare = Math.sin(tSpin * 12.5)
              const bob = Math.abs(Math.sin(tSpin * 6.5)) * 0.1
              this.bodyPivot.position.set(0, (1.46 + bob) * env, 0)
              this.bodyPivot.rotation.set(0.08 * flare, sFace + 0.8 + tSpin * 12.0, Math.PI)
              this.bodyPivot.scale.set(sx, sy, sx)
              if (armA) { armA.rotation.z = 2.65; armA.rotation.x = -0.75 }
              if (armB) { armB.rotation.z = 2.65; armB.rotation.x = 0.75 }
              if (legA) { legA.rotation.x = -0.88; legA.rotation.z = 0.52 * flare }
              if (legB) { legB.rotation.x = 0.88; legB.rotation.z = -0.52 * flare }
              if (head) head.rotation.set(0, 0, -0.1)
            } else if (sSec < flipOut) {
              const u = (sSec - spinEnd) / (flipOut - spinEnd)
              const ease = u * u * (3 - 2 * u)
              this.bodyPivot.position.set(0, (1 - ease) * 1.46 * env + Math.sin(u * Math.PI) * 0.35, 0)
              this.bodyPivot.rotation.set(0, sFace, Math.PI * (1 - ease))
              if (armA) { armA.rotation.z = 2.7; armA.rotation.x = -0.45 }
              if (armB) { armB.rotation.z = 2.7; armB.rotation.x = 0.45 }
              if (legA) { legA.rotation.x = -0.88 * (1 - ease); legA.rotation.z = 0.2 * ease }
              if (legB) { legB.rotation.x = 0.88 * (1 - ease); legB.rotation.z = -0.2 * ease }
            } else {
              const landSec = sSec - flipOut
              const bounce = Math.exp(-landSec * 9.0) * Math.cos(landSec * 22.0)
              this.bodyPivot.position.set(0, 0, 0)
              this.bodyPivot.rotation.set(0, sFace, 0.08 * env)
              this.bodyPivot.scale.set(sx * (1 + 0.2 * bounce), sy * (1 - 0.24 * bounce), sx * (1 + 0.2 * bounce))
              if (armA) { armA.rotation.z = 2.8 * env; armA.rotation.x = -0.4 }
              if (armB) { armB.rotation.z = 2.8 * env; armB.rotation.x = 0.4 }
              if (legA) legA.rotation.z = 0.18 * env
              if (legB) legB.rotation.z = -0.18 * env
            }
            this.groundRing.visible = true
            this.groundRing.scale.setScalar(Math.max(0.65, 1.0 - this.bodyPivot.position.y * 0.12))
            ringMat.opacity = 0.88
            this.setFace('happy')
            return
          }

          if (overlay.showcasePoseOverride === 'shuffle') {
            // Opening Show: Victory Shuffle Dance (胜利搓步舞!)
            const beat = Math.sin(sSec * 11.5)
            const halfBeat = Math.sin(sSec * 5.75)
            const hop = Math.abs(beat) * 0.22 * env
            this.bodyPivot.position.set(halfBeat * 0.18 * env, hop, 0)
            this.bodyPivot.rotation.set(halfBeat * 0.16 * env, sFace + halfBeat * 0.48 * env, 0.08 * env)
            this.bodyPivot.scale.set(sx * (1 - 0.04 * Math.abs(beat)), sy * (1 + 0.06 * Math.abs(beat)), sx * (1 - 0.04 * Math.abs(beat)))
            const leftUp = halfBeat >= 0 ? 1 : 0
            if (armA) {
              armA.rotation.z = (leftUp ? 2.82 : 1.05) * env + beat * 0.22
              armA.rotation.x = leftUp ? -0.35 : -0.85
            }
            if (armB) {
              armB.rotation.z = (leftUp ? 1.05 : 2.82) * env - beat * 0.22
              armB.rotation.x = leftUp ? 0.85 : 0.35
            }
            if (legA) { legA.rotation.z = 0.72 * beat * env; legA.rotation.x = -0.18 * Math.abs(beat) }
            if (legB) { legB.rotation.z = -0.72 * beat * env; legB.rotation.x = 0.18 * Math.abs(beat) }
            if (head) head.rotation.set(halfBeat * 0.18, -halfBeat * 0.22, 0.22 * env)
            this.groundRing.visible = true
            this.groundRing.scale.setScalar(0.95 + 0.1 * Math.abs(beat))
            ringMat.opacity = 0.88
            this.setFace('happy')
            return
          }

          if (sk === 'spring_jump' || sk === 'sky_launch') {
            // Signature 360° Acrobatic Backflip (沿用弹簧跳/庆祝后空翻) + landing salute!
            const crouchT = 0.16
            const flipDur = 0.78
            if (sSec < crouchT) {
              const c = sSec / crouchT
              this.bodyPivot.position.set(0, -0.14 * c, 0)
              this.bodyPivot.rotation.set(0, sFace, -0.22 * c)
              this.bodyPivot.scale.set(sx * (1 + 0.22 * c), sy * (1 - 0.28 * c), sx * (1 + 0.22 * c))
              if (armA) { armA.rotation.z = -0.6 * c; armA.rotation.x = -0.35 }
              if (armB) { armB.rotation.z = -0.6 * c; armB.rotation.x = 0.35 }
              if (legA) legA.rotation.z = -0.45 * c
              if (legB) legB.rotation.z = -0.45 * c
            } else if (sSec < crouchT + flipDur) {
              const fU = (sSec - crouchT) / flipDur
              const arc = Math.sin(fU * Math.PI)
              const flipY = arc * 1.75 * env
              const flipRot = fU * Math.PI * 2
              this.bodyPivot.position.set(0, flipY, 0)
              this.bodyPivot.rotation.set(0, sFace, flipRot)
              this.bodyPivot.scale.set(sx * (1 - 0.08 * arc), sy * (1 + 0.14 * arc), sx * (1 - 0.08 * arc))
              if (armA) { armA.rotation.z = 2.65; armA.rotation.x = -0.55 }
              if (armB) { armB.rotation.z = 2.65; armB.rotation.x = 0.55 }
              if (legA) legA.rotation.z = 0.95 * arc
              if (legB) legB.rotation.z = 0.95 * arc
              if (head) head.rotation.z = 0.25
            } else {
              const landSec = sSec - (crouchT + flipDur)
              const bounce = Math.exp(-landSec * 8.0) * Math.cos(landSec * 22.0)
              this.bodyPivot.position.set(0, Math.max(0, 0.16 * Math.abs(Math.sin(landSec * 6.0))) * env, 0)
              this.bodyPivot.rotation.set(0, sFace, 0.08 * env)
              this.bodyPivot.scale.set(sx * (1 + 0.22 * bounce), sy * (1 - 0.26 * bounce), sx * (1 + 0.22 * bounce))
              if (armA) { armA.rotation.z = 2.88 * env; armA.rotation.x = -0.45 }
              if (armB) { armB.rotation.z = 2.88 * env; armB.rotation.x = 0.45 }
              if (legA) legA.rotation.z = 0.16 * env
              if (legB) legB.rotation.z = -0.16 * env
              if (head) head.rotation.z = 0.22 * env
            }
          } else if (sk === 'blink' || sk === 'curve_shot') {
            // High 360° Airborne Spin Jump (跳起来转一圈!) + confident camera pose!
            const spinStart = 0.14
            const spinDur = 0.76
            if (sSec < spinStart) {
              const c = sSec / spinStart
              this.bodyPivot.position.set(0, -0.12 * c, 0)
              this.bodyPivot.rotation.set(0, sFace - 0.35 * c, -0.15 * c)
              this.bodyPivot.scale.set(sx * (1 + 0.18 * c), sy * (1 - 0.22 * c), sx * (1 + 0.18 * c))
              if (armA) { armA.rotation.z = 0.7; armA.rotation.x = -0.8 }
              if (armB) { armB.rotation.z = 0.7; armB.rotation.x = 0.8 }
            } else if (sSec < spinStart + spinDur) {
              const uSpin = (sSec - spinStart) / spinDur
              const arc = Math.sin(uSpin * Math.PI)
              // Smooth ease-in-out full 360° Y-axis twirl
              const easeSpin = uSpin < 0.5 ? 2 * uSpin * uSpin : 1 - Math.pow(-2 * uSpin + 2, 2) / 2
              this.bodyPivot.position.set(0, arc * 1.42 * env, 0)
              this.bodyPivot.rotation.set(0.14 * arc, sFace + easeSpin * Math.PI * 2, 0.12 * arc)
              this.bodyPivot.scale.set(sx * (1 - 0.08 * arc), sy * (1 + 0.15 * arc), sx * (1 - 0.08 * arc))
              if (armA) { armA.rotation.z = 1.85; armA.rotation.x = -1.25 }
              if (armB) { armB.rotation.z = 1.85; armB.rotation.x = 1.25 }
              if (legA) legA.rotation.z = 0.55 * arc
              if (legB) legB.rotation.z = -0.45 * arc
              if (head) head.rotation.z = 0.2
            } else {
              const landSec = sSec - (spinStart + spinDur)
              const bounce = Math.exp(-landSec * 9.0) * Math.cos(landSec * 24.0)
              this.bodyPivot.position.set(0, 0, 0)
              this.bodyPivot.rotation.set(0, sFace + 0.16 * env, 0.08 * env)
              this.bodyPivot.scale.set(sx * (1 + 0.2 * bounce), sy * (1 - 0.24 * bounce), sx * (1 + 0.2 * bounce))
              if (armA) { armA.rotation.z = 2.68 * env; armA.rotation.x = -0.25 }
              if (armB) { armB.rotation.z = 0.65 * env; armB.rotation.x = 0.75 }
              if (legA) legA.rotation.z = 0.24 * env
              if (legB) legB.rotation.z = -0.24 * env
              if (head) head.rotation.z = 0.22 * env
            }
          } else if (sk === 'gravity_walk' || sk === 'low_gravity') {
            // Dramatic high-altitude anti-gravity levitation + full 360° slow cosmic spin!
            const lift = THREE.MathUtils.smoothstep(sSec, 0.0, 0.35)
            const hoverY = (1.12 * lift + 0.22 * Math.sin(sSec * 5.2)) * env
            const spinAngle = THREE.MathUtils.smoothstep(sSec, 0.12, 1.35) * Math.PI * 2
            this.bodyPivot.position.set(0, hoverY, 0)
            this.bodyPivot.rotation.set(0.16 * Math.sin(sSec * 4.0), sFace + spinAngle, -0.18 * lift * env)
            this.bodyPivot.scale.set(sx, sy * (1 + 0.08 * lift), sx)
            if (armA) { armA.rotation.z = 2.1 + 0.28 * pulse; armA.rotation.x = -1.15 }
            if (armB) { armB.rotation.z = 2.1 - 0.28 * pulse; armB.rotation.x = 1.15 }
            if (legA) legA.rotation.z = 0.42 * lift * env
            if (legB) legB.rotation.z = -0.28 * lift * env
            if (head) head.rotation.z = 0.26 * env
          } else if (sk === 'doom_cannon' || sk === 'bull_charge' || sk === 'blaze_pass') {
            // Explosive power hop + heavy slam stomp + double uppercut!
            const slamStart = 0.24
            const slamDur = 0.56
            if (sSec < slamStart) {
              const c = sSec / slamStart
              this.bodyPivot.position.set(0, -0.18 * c, 0)
              this.bodyPivot.rotation.set(0, sFace, -0.3 * c)
              this.bodyPivot.scale.set(sx * (1 + 0.24 * c), sy * (1 - 0.28 * c), sx * (1 + 0.24 * c))
              if (armA) { armA.rotation.z = 1.2 * c; armA.rotation.x = 0.55 * c }
              if (armB) { armB.rotation.z = 1.2 * c; armB.rotation.x = -0.55 * c }
              if (legA) legA.rotation.z = -0.5 * c
              if (legB) legB.rotation.z = 0.45 * c
            } else if (sSec < slamStart + slamDur) {
              const uHop = (sSec - slamStart) / slamDur
              const arc = Math.sin(uHop * Math.PI)
              this.bodyPivot.position.set(0, arc * 1.05 * env, 0)
              this.bodyPivot.rotation.set(0, sFace, (0.28 * arc - 0.1) * env)
              this.bodyPivot.scale.set(sx * (1 - 0.1 * arc), sy * (1 + 0.18 * arc), sx * (1 - 0.1 * arc))
              if (armA) { armA.rotation.z = 2.95 * env; armA.rotation.x = -0.5 }
              if (armB) { armB.rotation.z = 2.95 * env; armB.rotation.x = 0.5 }
              if (legA) legA.rotation.z = 0.55 * arc
              if (legB) legB.rotation.z = -0.45 * arc
              if (head) head.rotation.z = 0.3 * arc
            } else {
              const post = sSec - (slamStart + slamDur)
              const stomp = Math.exp(-post * 7.5) * Math.cos(post * 20.0)
              const pump = 0.5 + 0.5 * Math.sin(post * 12.0)
              this.bodyPivot.position.set(0, -0.06 * env, 0)
              this.bodyPivot.rotation.set(0, sFace, -0.18 * env)
              this.bodyPivot.scale.set(sx * (1 + 0.28 * stomp), sy * (1 - 0.32 * stomp), sx * (1 + 0.28 * stomp))
              if (armA) { armA.rotation.z = (2.15 + 0.75 * pump) * env; armA.rotation.x = -0.45 }
              if (armB) { armB.rotation.z = (1.35 + 0.55 * (1 - pump)) * env; armB.rotation.x = 0.45 }
              if (legA) legA.rotation.z = -0.42 * env
              if (legB) legB.rotation.z = 0.36 * env
              if (head) head.rotation.z = 0.18 * env
            }
          } else if (sk === 'stasis_freeze' || sk === 'repel_wave') {
            // Gather inward & tremble -> shockwave levitation burst with wide arms!
            const burst = THREE.MathUtils.smoothstep(sSec, 0.28, 0.62)
            const waveArc = Math.sin(Math.min(Math.PI, Math.max(0, (sSec - 0.26) * 3.1)))
            const jitter = (1 - burst) * Math.sin(sSec * 42.0) * 0.08
            this.bodyPivot.position.set(jitter, waveArc * 0.88 * env, 0)
            this.bodyPivot.rotation.set(0, sFace + (1 - burst) * 0.6 * env + burst * Math.PI * 2, 0.14 * waveArc)
            this.bodyPivot.scale.set(sx * (1 + 0.12 * waveArc), sy * (1 + 0.1 * waveArc), sx * (1 + 0.12 * waveArc))
            if (armA) { armA.rotation.z = (0.9 + 1.55 * burst) * env; armA.rotation.x = -(0.15 + 1.25 * burst) }
            if (armB) { armB.rotation.z = (0.9 + 1.55 * burst) * env; armB.rotation.x = 0.15 + 1.25 * burst }
            if (legA) legA.rotation.z = 0.42 * waveArc
            if (legB) legB.rotation.z = -0.42 * waveArc
            if (head) head.rotation.z = 0.28 * burst
          } else {
            // Grapple Hook / default: dramatic spinning leap + skyward hook-cast salute!
            const uLeap = THREE.MathUtils.clamp((sSec - 0.1) / 0.72, 0, 1)
            const arc = Math.sin(uLeap * Math.PI)
            const spin = uLeap * Math.PI * 2
            const wave = Math.sin(sSec * 10.5) * 0.42
            this.bodyPivot.position.set(0, (arc * 1.22 + (1 - arc) * Math.abs(Math.sin(sSec * 5.0)) * 0.18) * env, 0)
            this.bodyPivot.rotation.set(0.1 * arc, sFace + spin, 0.12 * env)
            this.bodyPivot.scale.set(sx * (1 - 0.06 * arc), sy * (1 + 0.12 * arc), sx * (1 - 0.06 * arc))
            if (armA) { armA.rotation.z = (2.75 + wave) * env; armA.rotation.x = -0.35 }
            if (armB) { armB.rotation.z = (1.25 + 0.6 * arc) * env; armB.rotation.x = 0.65 }
            if (legA) legA.rotation.z = 0.48 * arc + 0.2 * (1 - arc)
            if (legB) legB.rotation.z = -0.42 * arc - 0.18 * (1 - arc)
            if (head) head.rotation.z = 0.24 * env
          }
          this.groundRing.visible = true
          this.groundRing.scale.setScalar(Math.max(0.6, 1.0 - this.bodyPivot.position.y * 0.14))
          ringMat.opacity = 0.85
          this.setFace('happy')
          return
        }

        this.bodyPivot.position.set(0, 0, 0)
        this.bodyPivot.scale.set(sx, sy, sx)
        this.groundRing.visible = true
        this.groundRing.scale.setScalar(1.0 + 0.2 * Math.max(0, q))
        ringMat.opacity = 0.85
        this.setFace(u < 8 ? 'happy' : 'open')
      }
      return
    }

    // ==================== 2. Goal / Victory Celebration (meow-ai-arena spose.py!) ====================
    if (overlay?.celebrateSec !== undefined) {
      const sec = overlay.celebrateSec
      if (overlay.celebrateFaceAngle !== undefined) {
        const dFace = SoccerPlayerRig.wrapAngleDelta(this.smoothFacing, overlay.celebrateFaceAngle)
        const step = dFace * (1 - Math.exp(-8.5 * Math.min(0.08, Math.max(0.016, dt || 0.016))))
        this.smoothFacing = Math.atan2(
          Math.sin(this.smoothFacing + step),
          Math.cos(this.smoothFacing + step),
        )
      }
      const cFace = this.smoothFacing
      const style = (overlay.celebrateStyle ?? this.meta.slot) % 7
      const j = Math.abs(Math.sin(sec * 5.2))
      // Drop rapidly onto turf so celebrating players don't hover in midair!
      const baseZ = Math.max(0, z - sec * 18.0)
      this.setFace('happy')

      if (style === 1) {
        // Style 1: Outstretched-arms airplane glide!
        const sway = Math.sin(sec * 3.0)
        this.bodyPivot.position.set(0, baseZ + 0.12 * j, 0)
        this.bodyPivot.rotation.set(0.14 * sway, cFace + 0.15 * sway, -0.14)
        if (armA) { armA.rotation.z = 1.35; armA.rotation.x = -1.35 }
        if (armB) { armB.rotation.z = 1.35; armB.rotation.x = 1.35 }
        if (legA) legA.rotation.z = 0.22
        if (legB) legB.rotation.z = -0.22
        if (head) head.rotation.z = 0.20
      } else if (style === 2) {
        // Style 2: Triumphant fist-pump!
        const pump = 0.5 + 0.5 * Math.sin(sec * 10.0)
        this.bodyPivot.position.set(0, baseZ + 0.22 * j, 0)
        this.bodyPivot.rotation.set(0, cFace, 0.08)
        if (armA) { armA.rotation.z = 2.45 + 0.45 * pump; armA.rotation.x = -0.35 }
        if (armB) { armB.rotation.z = 0.35; armB.rotation.x = 0.25 }
        if (legA) legA.rotation.z = 0.28 * j
        if (legB) legB.rotation.z = -0.18 * j
        if (head) head.rotation.z = 0.22
      } else if (style === 3) {
        // Style 3: Classic Football Knee-Slide (经典滑跪双臂展开)!
        const settle = Math.min(1, sec * 2.6)
        this.bodyPivot.position.set(0, baseZ - 0.16 * settle, 0)
        this.bodyPivot.rotation.set(0, cFace, 0.28 * settle)
        if (armA) { armA.rotation.z = 1.85; armA.rotation.x = -1.25 }
        if (armB) { armB.rotation.z = 1.85; armB.rotation.x = 1.25 }
        if (legA) legA.rotation.z = -1.15 * settle
        if (legB) legB.rotation.z = -1.05 * settle
        if (head) head.rotation.set(0, 0, 0.26 * settle)
      } else if (style === 4) {
        // Style 4: Acrobatic Backflip + Spin Salute (后空翻炫舞)!
        const flipPhase = sec % 1.35
        const isFlipping = flipPhase < 0.72
        const fU = flipPhase / 0.72
        const flipY = isFlipping ? Math.sin(fU * Math.PI) * 1.35 : 0.12 * j
        const flipRot = isFlipping ? fU * Math.PI * 2 : 0
        this.bodyPivot.position.set(0, baseZ + flipY, 0)
        this.bodyPivot.rotation.set(0, cFace + (isFlipping ? 0 : Math.sin(sec * 4.5) * 0.35), flipRot)
        if (armA) { armA.rotation.z = isFlipping ? 2.4 : 2.75; armA.rotation.x = -0.55 }
        if (armB) { armB.rotation.z = isFlipping ? 2.4 : 2.75; armB.rotation.x = 0.55 }
        if (legA) legA.rotation.z = isFlipping ? 0.85 : 0.18
        if (legB) legB.rotation.z = isFlipping ? 0.85 : -0.18
        if (head) head.rotation.z = 0.2
      } else if (style === 5) {
        // Style 5: Inverted Thomas Flare / Headspin (倒立托马斯旋转)!
        const flipU = Math.min(1, sec / 0.24)
        const ease = flipU * flipU * (3 - 2 * flipU)
        const flare = Math.sin(sec * 12.5)
        const bob = Math.abs(Math.sin(sec * 6.5)) * 0.09
        this.bodyPivot.position.set(0, baseZ + (1.46 + bob) * ease, 0)
        this.bodyPivot.rotation.set(0.08 * flare * ease, cFace + sec * 11.8, Math.PI * ease)
        if (armA) { armA.rotation.z = 2.65; armA.rotation.x = -0.75 }
        if (armB) { armB.rotation.z = 2.65; armB.rotation.x = 0.75 }
        if (legA) { legA.rotation.x = -0.88 * ease; legA.rotation.z = 0.52 * flare }
        if (legB) { legB.rotation.x = 0.88 * ease; legB.rotation.z = -0.52 * flare }
        if (head) head.rotation.set(0, 0, -0.1)
      } else if (style === 6) {
        // Style 6: Victory Shuffle Dance (胜利搓步舞)!
        const beat = Math.sin(sec * 11.5)
        const halfBeat = Math.sin(sec * 5.75)
        const hop = Math.abs(beat) * 0.22
        this.bodyPivot.position.set(halfBeat * 0.16, baseZ + hop, 0)
        this.bodyPivot.rotation.set(halfBeat * 0.16, cFace + halfBeat * 0.46, 0.08)
        this.bodyPivot.scale.set(1 - 0.04 * Math.abs(beat), 1 + 0.06 * Math.abs(beat), 1 - 0.04 * Math.abs(beat))
        const leftUp = halfBeat >= 0 ? 1 : 0
        if (armA) {
          armA.rotation.z = (leftUp ? 2.82 : 1.05) + beat * 0.22
          armA.rotation.x = leftUp ? -0.35 : -0.85
        }
        if (armB) {
          armB.rotation.z = (leftUp ? 1.05 : 2.82) - beat * 0.22
          armB.rotation.x = leftUp ? 0.85 : 0.35
        }
        if (legA) { legA.rotation.z = 0.72 * beat; legA.rotation.x = -0.18 * Math.abs(beat) }
        if (legB) { legB.rotation.z = -0.72 * beat; legB.rotation.x = 0.18 * Math.abs(beat) }
        if (head) head.rotation.set(halfBeat * 0.18, -halfBeat * 0.22, 0.22)
      } else {
        // Style 0: Both hands raised high joyful jump!
        this.bodyPivot.position.set(0, baseZ + 0.52 * j, 0)
        this.bodyPivot.scale.set(1 - 0.05 * j, 1 + 0.08 * j, 1 - 0.05 * j)
        this.bodyPivot.rotation.set(0, cFace, 0.06)
        if (armA) { armA.rotation.z = 2.85; armA.rotation.x = -(0.38 + 0.22 * j) }
        if (armB) { armB.rotation.z = 2.85; armB.rotation.x = 0.38 + 0.22 * j }
        if (legA) legA.rotation.z = 0.32 * j
        if (legB) legB.rotation.z = -0.32 * j
        if (head) head.rotation.set(0.12 * Math.sin(sec * 6.0), 0, 0.24)
      }

      this.groundRing.visible = true
      this.groundRing.scale.setScalar(Math.max(0.6, 1.0 - (this.bodyPivot.position.y) * 0.14))
      ringMat.opacity = 0.9
      return
    }

    // ==================== 3. Conceding / Losing Multi-Style Upset & Shock Animations ====================
    if (overlay?.shockedSec !== undefined) {
      const sec = overlay.shockedSec
      if (overlay.shockedFaceAngle !== undefined) {
        const dFace = SoccerPlayerRig.wrapAngleDelta(this.smoothFacing, overlay.shockedFaceAngle)
        const step = dFace * (1 - Math.exp(-8.5 * Math.min(0.08, Math.max(0.016, dt || 0.016))))
        this.smoothFacing = Math.atan2(
          Math.sin(this.smoothFacing + step),
          Math.cos(this.smoothFacing + step),
        )
      }
      const sFace = this.smoothFacing
      const upsetStyle = (overlay.shockedStyle ?? this.meta.id) % 6
      this.setFace('shock')

      const fallZ = Math.max(0, z - sec * sec * 16.0)
      if (upsetStyle === 1) {
        // Style 1: Hands-on-head kneeling despair (抱头跪地崩溃)!
        const kneel = Math.min(1, sec * 2.2)
        this.bodyPivot.position.set(0, Math.max(-0.18 * kneel, fallZ - 0.18 * kneel), 0)
        this.bodyPivot.rotation.set(0, sFace, -0.24 * kneel)
        if (armA) { armA.rotation.z = 2.65; armA.rotation.x = 0.48 }
        if (armB) { armB.rotation.z = 2.65; armB.rotation.x = -0.48 }
        if (legA) legA.rotation.z = -1.1 * kneel
        if (legB) legB.rotation.z = -1.1 * kneel
        if (head) head.rotation.set(0, Math.sin(sec * 6.5) * 0.28, -0.22)
      } else if (upsetStyle === 2) {
        // Style 2: Slumped sigh & exasperated shrug (垂头丧气摊手)!
        const sigh = Math.sin(sec * 3.2)
        this.bodyPivot.position.set(0, fallZ, 0)
        this.bodyPivot.rotation.set(0, sFace, -0.28 + sigh * 0.05)
        if (armA) { armA.rotation.z = 1.05 + sigh * 0.14; armA.rotation.x = -0.95 }
        if (armB) { armB.rotation.z = 1.05 + sigh * 0.14; armB.rotation.x = 0.95 }
        if (legA) legA.rotation.z = 0.12
        if (legB) legB.rotation.z = -0.12
        if (head) head.rotation.set(0, Math.sin(sec * 3.8) * 0.22, -0.38)
      } else if (upsetStyle === 3) {
        // Style 3: Side-Lying Defeated Collapse on Turf (侧躺摆烂，正面/侧面面向镜头展示生无可恋 O_O 表情)!
        const dropU = Math.min(1, sec / 0.34)
        const ease = dropU * dropU * (3 - 2 * dropU)
        const post = Math.max(0, sec - 0.34)
        const thud = post < 0.35 ? Math.exp(-post * 12.0) * Math.abs(Math.sin(post * 18.0)) * 0.10 : 0
        // Roll sideways around local X (perpendicular to facing) so the whole body & O_O face stay clearly visible to camera!
        this.bodyPivot.position.set(0, fallZ + 0.24 * ease + thud, 0)
        this.bodyPivot.rotation.set((Math.PI * 0.48) * ease, sFace - 0.18 * ease, -0.06 * ease)
        if (armA) { armA.rotation.z = 1.65 * ease; armA.rotation.x = -0.35 * ease }
        if (armB) { armB.rotation.z = 0.72 * ease; armB.rotation.x = 0.65 * ease }
        if (legA) { legA.rotation.z = -0.38 * ease; legA.rotation.x = -0.14 * ease }
        if (legB) { legB.rotation.z = -0.58 * ease; legB.rotation.x = 0.18 * ease }
        if (head) head.rotation.set(-0.18 * ease, 0.22 * ease, 0.08 * ease)
      } else if (upsetStyle === 4) {
        // Style 4: Furious Tantrum Stomping in Place (气急败坏原地跺脚)!
        const stomp = Math.sin(sec * 16.5)
        this.bodyPivot.position.set(0, fallZ + Math.abs(stomp) * 0.18, 0)
        this.bodyPivot.rotation.set(stomp * 0.18, sFace, -0.22)
        if (armA) { armA.rotation.z = 1.45 + 0.85 * stomp; armA.rotation.x = -0.45 }
        if (armB) { armB.rotation.z = 1.45 - 0.85 * stomp; armB.rotation.x = 0.45 }
        if (legA) legA.rotation.z = 0.72 * stomp
        if (legB) legB.rotation.z = -0.72 * stomp
        if (head) head.rotation.set(0, Math.sin(sec * 14.0) * 0.25, -0.18)
      } else if (upsetStyle === 5) {
        // Style 5: Crouched Facepalm Curl-Up (蹲地捂脸缩成一团)!
        const curl = Math.min(1, sec * 2.8)
        const shiver = Math.sin(sec * 15.0) * 0.05 * curl
        this.bodyPivot.position.set(0, Math.max(-0.34 * curl, fallZ - 0.34 * curl), 0)
        this.bodyPivot.scale.set(1 + 0.06 * curl, 1 - 0.12 * curl, 1 + 0.06 * curl)
        this.bodyPivot.rotation.set(shiver, sFace, -0.46 * curl)
        if (armA) { armA.rotation.z = 2.28 * curl; armA.rotation.x = 0.56 * curl }
        if (armB) { armB.rotation.z = 2.28 * curl; armB.rotation.x = -0.56 * curl }
        if (legA) legA.rotation.z = -1.26 * curl
        if (legB) legB.rotation.z = -1.26 * curl
        if (head) head.rotation.set(shiver * 1.4, 0, -0.44 * curl)
      } else {
        // Style 0: Classic AI-Mage-3D knocked-back flail ("傻眼")
        this.bodyPivot.position.set(0, fallZ, 0)
        this.bodyPivot.rotation.set(Math.sin(sec * 16.0) * 0.18, sFace, 0.36)
        const flail = Math.sin(sec * 18.0) * 0.45
        if (armA) { armA.rotation.z = 2.15 + flail; armA.rotation.x = -0.85 }
        if (armB) { armB.rotation.z = 2.15 - flail; armB.rotation.x = 0.85 }
        if (legA) legA.rotation.z = 0.42 * Math.sin(sec * 15.0)
        if (legB) legB.rotation.z = -0.42 * Math.sin(sec * 15.0)
        if (head) head.rotation.set(Math.sin(sec * 12.0) * 0.14, 0, 0.18)
      }

      this.groundRing.visible = true
      this.groundRing.scale.setScalar(Math.max(0.55, 1.0 - Math.max(0, fallZ) * 0.1))
      ringMat.opacity = 0.72
      return
    }

    // ==================== 4. Normal Gameplay + Skill States (Stunned / Bull Charge / Doom Buff) ====================
    if (stunnedTicks > 0) {
      // Knocked laterally by Bull Charge -> O_O shocked flail!
      this.setFace('shock')
      this.bodyPivot.position.set(0, z, 0)
      const stSec = currTick * 0.05
      this.bodyPivot.rotation.set(Math.sin(stSec * 18.0) * 0.22, facing, 0.42)
      const flail = Math.sin(stSec * 20.0) * 0.48
      if (armA) { armA.rotation.z = 2.2 + flail; armA.rotation.x = -0.85 }
      if (armB) { armB.rotation.z = 2.2 - flail; armB.rotation.x = 0.85 }
      if (legA) legA.rotation.z = 0.45 * Math.sin(stSec * 16.0)
      if (legB) legB.rotation.z = -0.45 * Math.sin(stSec * 16.0)
      this.groundRing.visible = true
      this.groundRing.scale.setScalar(Math.max(0.55, 1.0 - z * 0.1))
      ringMat.opacity = 0.72
      return
    }

    this.setFace('open')
    this.bodyPivot.position.set(0, z, 0)
    this.groundRing.visible = true
    this.groundRing.scale.setScalar(Math.max(0.55, 1.0 - z * 0.1))
    ringMat.opacity = 0.85

    // Skill buff aura ring (Doom = molten orange, Sky Launch = cyan starlight, Curve = emerald hurricane)
    if (doomBuff > 0 || skyBuff > 0 || curveBuff > 0) {
      this.doomAura.visible = true
      const auraMat = this.doomAura.material as THREE.MeshBasicMaterial
      auraMat.color.setHex(doomBuff > 0 ? 0xf97316 : skyBuff > 0 ? 0x38bdf8 : 0x34d399)
      this.doomAura.rotation.z = currTick * 0.35
      this.doomAura.scale.setScalar(0.95 + 0.14 * Math.sin(currTick * 0.8))
    }

    // Gravity Walk twin violet anti-gravity rings + Sky-Dive Pounce meteor cone!
    const isGravWalk = gravWalkTicks > 0
    if (isGravWalk || isSkyDive) {
      this.gravityRings.visible = true
      this.gravityRings.rotation.y = currTick * 0.45
      const pulse = 0.94 + 0.12 * Math.sin(currTick * 1.2)
      this.gravityRings.scale.setScalar(isSkyDive ? pulse * 1.15 : pulse)
    }
    if (isSkyDive) {
      this.skyDiveCone.visible = true
      this.skyDiveCone.scale.set(1.0 + Math.sin(currTick * 1.8) * 0.14, 1, 1)
    }

    // Bull Charge ramming shield + glowing bull horns
    const isBull = bullTicks > 0
    if (isBull) {
      this.bullCone.visible = true
      this.bullCone.scale.set(1.0 + Math.sin(currTick * 1.6) * 0.14, 1, 1)
      this.bullHorns.visible = true
      this.bullHorns.scale.setScalar(1.0 + Math.sin(currTick * 1.8) * 0.08)
    }

    const speed = Math.hypot(vx, vy)
    const speed3d = Math.hypot(vx, vy, curr[5])
    const onDomeWall = isGravWalk && snz < 0.85
    const inAir = !onDomeWall && z > 0.08
    if ((!inAir || onDomeWall) && speed3d > 0.35) {
      this.walkPhase += dt * (4.5 + speed3d * (onDomeWall ? 0.85 : 1.15))
    }

    const isGrapplePull = grappleState === 2
    const isDashing = dashTicks > 0 || isBull || isGrapplePull || onDomeWall
    if (isDashing || doomBuff > 0 || skyBuff > 0 || curveBuff > 0 || isGravWalk) this.setRim(0.7)
    this.dashStreamGroup.visible = isDashing
    if (isDashing) {
      const speedFactor = Math.min(1.35, Math.max(0.75, speed3d / 18))
      for (const r of this.dashRibbons) {
        const wave = Math.sin(currTick * 0.95 + r.phase)
        r.mesh.scale.set(speedFactor * (0.92 + wave * 0.24), 0.9 + Math.abs(wave) * 0.22, 1)
        r.mat.opacity = 0.56 + 0.28 * (0.5 + 0.5 * wave)
      }
    }

    const kickAge = currTick + alpha - lastKickTick
    const kickAnim = kickAge >= 0 && kickAge <= 6 ? 1.0 - kickAge / 6.0 : 0.0

    // Expressive gameplay faces: `><` (tight) on ANY kick, `fierce` on dash/bull/doom/grapple/grav, natural `open` otherwise!
    if (kickAnim > 0) {
      this.setFace('tight')
    } else if (isDashing || doomBuff > 0 || skyBuff > 0 || curveBuff > 0 || isGravWalk) {
      this.setFace('fierce')
    } else {
      this.setFace('open')
    }

    let pitchLean = (isGrapplePull || isSkyDive) ? -0.78 : isBull ? -0.52 : isDashing ? -0.34 : Math.min(0.18, speed * 0.018) * -1.0
    // Peak on the first visible contact frame, then ease into follow-through.
    const strike = kickAnim > 0 ? Math.sin(kickAnim * Math.PI * 0.60) : 0
    if (kickAnim > 0) {
      if (kickKind === 4) {
        pitchLean = -0.82 * strike
      } else if (kickKind === 2) {
        pitchLean = 0.25 * kickAnim
      }
    }
    if (onDomeWall) {
      // Align player's local +Y up axis strictly to dome inward surface normal (90° wall run & 180° ceiling run!)
      const upVec = new THREE.Vector3(snx, snz, -sny).normalize()
      const alignQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), upVec)
      const localEuler = new THREE.Euler(0, facing, pitchLean)
      const localQ = new THREE.Quaternion().setFromEuler(localEuler)
      this.bodyPivot.quaternion.copy(alignQ).multiply(localQ)
    } else {
      this.bodyPivot.rotation.set(0, facing, pitchLean)
    }

    const stride = inAir ? 0.55 : Math.sin(this.walkPhase) * Math.min(0.95, speed * 0.13)
    const isSpringFlip = inAir && z > 3.2 && curr[5] > 2.2
    if (isSpringFlip && !onDomeWall) {
      // Aerial spring-jump somersault tuck!
      this.bodyPivot.rotation.z = -(currTick * 0.42)
    }
    if (legA) {
      legA.rotation.z = isGrapplePull ? -0.65 : isSpringFlip ? 0.85 : (kickAnim > 0 && kickKind !== 4 ? 1.48 * strike : stride)
    }
    if (legB) {
      legB.rotation.z = isGrapplePull ? -0.35 : isSpringFlip ? 0.85 : (kickAnim > 0 && kickKind !== 4 ? -0.52 * strike : -stride)
    }
    if (armA) {
      if (isBull) { armA.rotation.z = -1.25; armA.rotation.x = -0.35 }
      else if (isGrapplePull) { armA.rotation.z = 2.45; armA.rotation.x = -0.15 }
      else if (doomBuff > 0 || skyBuff > 0 || curveBuff > 0) { armA.rotation.z = 1.35 + Math.sin(currTick * 0.5) * 0.2; armA.rotation.x = -0.65 }
      else { armA.rotation.z = inAir ? 1.05 : -stride * 0.9 }
    }
    if (armB) {
      if (isBull) { armB.rotation.z = -1.25; armB.rotation.x = 0.35 }
      else if (isGrapplePull) { armB.rotation.z = -1.15; armB.rotation.x = 0.25 }
      else if (doomBuff > 0 || skyBuff > 0 || curveBuff > 0) { armB.rotation.z = 1.35 + Math.sin(currTick * 0.5) * 0.2; armB.rotation.x = 0.65 }
      else { armB.rotation.z = inAir ? 1.05 : stride * 0.9 }
    }
    if (this.mods.has('low_grav') && z>.12) {
      this.rimUniform.value.setHex(this.meta.team ? 0xbc83ff : 0x6ffaff).multiplyScalar(.95)
    }
    if (armB && this.spark && !isGrapplePull && !isBull) {
      // Natural running arm swing when not firing; snap up to aim & recoil only during firing window!
      const aimWindow = 0.34
      if (this.shotAge < aimWindow) {
        const recoil = Math.max(0, 1 - this.shotAge / 0.16)
        const blend = this.shotAge < 0.16
          ? 1.0
          : THREE.MathUtils.smoothstep(1 - (this.shotAge - 0.16) / (aimWindow - 0.16), 0, 1)
        const baseZ = armB.rotation.z
        const baseX = armB.rotation.x
        const aimZ = 1.43 + recoil * recoil * 0.56
        armB.rotation.set(
          THREE.MathUtils.lerp(baseX, -0.12, blend),
          0,
          THREE.MathUtils.lerp(baseZ, aimZ, blend),
        )
        const flashOn = this.shotAge < 0.11
        this.spark.visible = flashOn
        if (flashOn) {
          const fScale = 0.72 + recoil * 0.58
          this.spark.scale.set(fScale * 1.15, fScale, fScale)
          this.spark.rotation.x = currTick * 1.7 + this.meta.id * 2.1
        }
      } else {
        this.spark.visible = false
      }
    }
    if (this.kickAge<.25) {
      const extension = Math.sin(Math.PI*(.28+.72*this.kickAge/.25))
      if (legA) legA.rotation.z = 1.82*extension
      if (legB) legB.rotation.z = -.72*extension
      if (armA) armA.rotation.z = -1.14*extension
      this.bodyPivot.rotateZ(.23*extension)
    }
    if (head && kickAnim > 0 && kickKind === 4) {
      head.rotation.z = -0.35 * strike
    } else if (head && isBull) {
      head.rotation.z = -0.32
    }
  }
}
