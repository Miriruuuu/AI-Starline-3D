import type * as THREE from 'three'
import type { Rig } from './rig'

export type CraftPoseId =
  | 'saddle'
  | 'parasol'
  | 'prone_fly'
  | 'wing_glide'
  | 'broom_sit'
  | 'board_surf'
  | 'cloud_ride'
  | 'glider_prone'

export interface CraftUpdateContext {
  time: number
  dt: number
  menu: boolean
  preview: boolean
  heroSpin: number
  pilotId: number
  speed: number
  vx: number
  vy: number
  boost: boolean
  charge: number
  brake: boolean
  flash: boolean
  flinch: number
  bumps?: number
  squeeze: number
  clearance: number
  combat: boolean
}

export interface CraftSpec {
  id: string
  code: string
  name: string
  category: string
  tagline: string
  pose: CraftPoseId
  uprightRace?: boolean
  divePitch?: number
  previewYaw?: number
  previewPitch?: number
}

export type CraftInstance = Rig

interface S8Arm extends THREE.Group {
  upperLength: number
  foreLength: number
  flex(angle: number): void
  rest(angle: number): void
}
export interface PilotSkin {
  mesh: THREE.Group
  pieces: {
    head: THREE.Group
    body: THREE.Group
    armA: S8Arm
    armB: S8Arm
    footA: THREE.Group
    footB: THREE.Group
    kneeA: THREE.Group
    kneeB: THREE.Group
    skirt?: THREE.Group
    wheelchair?: THREE.Group
    hairback: THREE.Group
  }
  detail: {
    blink: number
    voice: number
    look: number
    lookY: number
    pose(feel: string, k: number, side: number, beat: number, accent: number): void
    hair(time: number, id: number): void
    contact(): void
  }
}

// S8's face pass also solves knees and pleats. Finish that pass BEFORE fitting
// feet to the deck and hands to the moving grips, then resolve hair contact last.
export function applyPilotPose(rig: Rig, skin: PilotSkin | null, anchor: THREE.Group, ctx: CraftUpdateContext) {
  if (!skin) return
  const { pieces: p, detail } = skin
  const { time, menu, pilotId, heroSpin, flinch, brake } = ctx
  const { phase, bank, climb, power, flow, pulse, gate } = rig
  const pose = rig.spec.pose
  const fish = rig.spec.id === 'turbo-fish',
    board = rig.spec.id === 'hoverboard'
  const seated = pose === 'broom_sit' || pose === 'cloud_ride'
  const t = phase + pilotId * 0.15,
    sway = Math.sin(t),
    kick = Math.sin(t * 1.42)
  const hit = Math.min(1, flinch * 7)
  const cycle = (time + pilotId * 1.13) % 3.8
  detail.blink = cycle < 0.14 ? Math.sin((cycle / 0.14) * Math.PI) : 0
  detail.voice = 0
  detail.look = menu ? 0.21 * Math.sin(time * 0.95) : bank * 0.77
  detail.lookY = menu ? 0 : 0.09 + 0.08 * climb
  anchor.position.set(0, 0, 0)
  anchor.rotation.set(0, 0, 0, 'XYZ')
  p.body.rotation.set(0, 0, 0)
  p.skirt?.scale.set(1, 1, 1)
  p.head.rotation.set(
    menu ? 0.023 * Math.sin(t * 0.66) : -0.057 - hit * 0.11,
    menu ? 0.08 * Math.sin(t * 0.59) : -bank * 0.24,
    menu ? 0.023 * Math.cos(t * 0.57) : -0.117 * bank,
  )
  let face = menu ? 'happy' : 'focused',
    intensity = menu ? 0.27 : 0.79
  if (fish) {
    face = menu ? 'smug' : 'speechless'
    intensity = menu ? 0.47 : 0.63
  }
  if (pose === 'cloud_ride') {
    face = 'happy'
    intensity = menu ? 0.34 : 0.53
  }
  if (pose === 'board_surf' && menu) {
    face = 'smug'
    intensity = 0.5
  }
  if (pose === 'glider_prone' && menu) {
    face = 'wink'
    intensity = 0.55
  }
  if (pose === 'prone_fly' || pose === 'wing_glide') {
    if (!menu) p.head.rotation.x = -(pose === 'prone_fly' ? 0.59 : 0.48) - flow * 0.075 + 0.065 * climb
  }
  if (pose === 'glider_prone' && !menu) p.head.rotation.x = -0.894 - 0.064 * power
  if (seated) p.body.rotation.set(0.019 + 0.095 * power - 0.119 * hit, -0.187, 0.045 * bank)
  if (pose === 'board_surf' && !board) p.body.rotation.set(0.037 + 0.078 * power, -0.235, 0.047 * bank)
  for (const side of [1, -1]) {
    const right = side === 1,
      arm = right ? p.armA : p.armB,
      leg = right ? p.footA : p.footB
    const poseArm = (pitch: number, roll: number, elbow: number, yaw = 0) => {
      arm.rotation.set(pitch, yaw, side * roll)
      arm.flex(elbow)
    }
    leg.rotation.set(0, 0, 0, 'XYZ')
    if (pose === 'saddle') {
      leg.rotation.set(-0.85, 0, side * 0.59, 'ZXY')
      poseArm(-0.6, 0.16, 0.53)
    } else if (pose === 'parasol') {
      leg.rotation.set((menu ? 0.11 : 0.46 + power * 0.47) + side * 0.15 + 0.09 * kick, 0, side * 0.105)
      poseArm(right ? -1.86 : 0.21 + power * 0.56, right ? 0.25 : 0.54 + 0.09 * sway, 0.29)
    } else if (pose === 'broom_sit') {
      leg.rotation.set(-1.32 + 0.072 * side * kick + (right ? 0 : 0.071), 0, side * 0.043)
      if (right) {
        if (menu) poseArm(fish ? -0.18 : 0.062, 0.36 + 0.061 * sway, fish ? 0.54 : 0.28)
        else poseArm(0.06 + power * 0.42, 0.53 + 0.19 * power + 0.18 * bank, 0.29)
      } else poseArm(-0.65, 0.16, 0.42)
    } else if (pose === 'cloud_ride') {
      leg.rotation.set(-1.25 + 0.108 * side * sway, 0, side * 0.081)
      poseArm(-0.16, 0.54 + 0.089 * side * kick + 0.24 * power, 0.24)
    } else if (pose === 'board_surf') {
      if (board) {
        const reach = menu ? 0.58 : 0.83 + 0.244 * power
        poseArm(right ? 0.43 : -0.32, reach - side * bank * 0.34 + 0.064 * kick, 0.342 + 0.094 * bank)
      } else if (right) {
        poseArm(0.24 + 0.37 * power, 0.24 + 0.23 * flow, 0.275)
      } else {
        poseArm(menu ? -0.19 : -0.37, 0.435 + 0.308 * flow, 0.34 - 0.093 * power)
      }
    } else if (pose === 'glider_prone') {
      if (menu && right) poseArm(-0.62, 0.79 + 0.037 * kick, 1.94, -0.35)
      else poseArm(-0.25, 0.72 + 0.046 * sway, 0.23)
    } else if (pose === 'wing_glide') {
      leg.rotation.set(0.116 + side * 0.066 * kick, 0, side * 0.062)
      poseArm(
        menu ? -0.09 : 0.176 + 0.313 * power,
        (menu ? 0.384 : 0.687 - 0.356 * power) + 0.042 * sway,
        0.138,
      )
    } else {
      leg.rotation.set(menu ? side * 0.043 * sway : 0.183 + side * 0.042 * kick, 0, side * 0.038)
      poseArm(menu ? 0.04 : 0.31 + 0.172 * power, (menu ? 0.237 : 0.421 - 0.128 * power) + 0.031 * sway, 0.187)
    }
    if (p.wheelchair) arm.rest(0)
  }
  if (menu ? heroSpin > 0.12 : pulse > 0.37 || gate > 0.18 || power > 0.67) {
    face = 'sparkle'
    intensity = 0.93
  } else if (!menu && brake) {
    face = 'focused'
    intensity = 1
  }
  if (hit) {
    face = 'shocked'
    intensity = 1
  }
  detail.pose(face, intensity, 1, 0.55, 1)
  if (pose === 'saddle') {
    p.kneeA.rotation.x = p.kneeB.rotation.x = 1.12
    if (p.skirt) p.skirt.scale.set(1.21, 1, 1.27)
  }
  if (pose === 'parasol') {
    p.kneeA.rotation.x = 0.46 + 0.14 * kick
    p.kneeB.rotation.x = 0.19 - 0.12 * kick
  }
  rig.applyPilotTransform(anchor, ctx, skin)
  if (seated) {
    // Independent lower-leg swing without twisting the skirt or lifting the seat.
    p.kneeA.rotation.x += 0.087 * Math.sin(t - 0.5) + flow * 0.17
    p.kneeB.rotation.x -= 0.103 * Math.sin(t + 0.7) - flow * 0.124
  }
  detail.hair(time + phase * 0.27, pilotId)
  if (!menu) {
    p.hairback.rotation.x += 0.145 * flow + 0.096 * power
    p.hairback.rotation.z += bank * 0.095
  }
  detail.contact()
}
