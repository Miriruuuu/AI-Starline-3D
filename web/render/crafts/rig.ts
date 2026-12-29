import * as T from 'three'
import type { PilotSkin, CraftSpec, CraftUpdateContext } from './poses'
import { Hull, joint, paintShader, sat, type V } from './workshop'

export const shapes = {
  spark: 0,
  feather: 1,
  star: 2,
  bubble: 3,
  mist: 4,
  chip: 5,
  petal: 6,
  ember: 7,
  scroll: 8,
}
export const strokes = { silk: 0, jet: 1, ink: 2, rail: 3, wind: 4, bolt: 5, magic: 6, veil: 7 }
export type Flare = { anchor: T.Object3D; color: number; size: number; alpha: number; star: number }
export type Source = {
  anchor: T.Object3D
  kind: number
  color: number
  rate: number
  size: number
  life: number
  spread: number
  drift: number
  carry: number
  burst: number
  debt: number
}
export type Tail = {
  anchor: T.Object3D
  kind: number
  color: number
  width: number
  alpha: number
  length: number
  axis: T.Vector3
}

// The only state kept between frames is visual. No time or position is written back to the race.
export class Rig {
  group = new T.Group()
  surface = paintShader()
  flares: Flare[] = []
  sources: Source[] = []
  tails: Tail[] = []
  reflectors: { anchor: T.Object3D; color: number; radius: number; strength: number }[] = []
  power = 0
  pulse = 0
  gate = 0
  recoil = 0
  contact = 0
  discontinuity = true
  private previousBumps = 0
  flow = 0
  bank = 0
  climb = 0
  fold = 0
  phase = 0
  release = false
  ignite = false
  passed = false
  private engaged = false
  private previousCharge = 0
  private previousMenu: boolean | undefined
  private lastTime = -1
  animate: (ctx: CraftUpdateContext) => void = () => {}
  applyPilotTransform: (anchor: T.Group, ctx: CraftUpdateContext, skin: PilotSkin) => void = () => {}
  constructor(
    public spec: CraftSpec,
    public accent: number,
  ) {
    this.group.name = spec.id
  }
  part() {
    return new Hull(this.surface)
  }
  mark(parent: T.Object3D, p: V) {
    return joint(parent, ...p)
  }
  spill(parent: T.Object3D, p: V, color: number, radius: number, strength: number) {
    const src = { anchor: this.mark(parent, p), color, radius, strength }
    this.reflectors.push(src)
    return src
  }
  shine(anchor: T.Object3D, color: number, size: number, alpha: number, star = 0) {
    const mark = { anchor, color, size, alpha, star }
    this.flares.push(mark)
    return mark
  }
  dust(
    anchor: T.Object3D,
    shape: keyof typeof shapes,
    color: number,
    rate: number,
    size: number,
    life = 0.58,
    spread = 0.9,
    drift = 0.1,
    carry = 0.8,
  ) {
    const source = {
      anchor,
      kind: shapes[shape],
      color,
      rate,
      size,
      life,
      spread,
      drift,
      carry,
      burst: 0,
      debt: 0,
    }
    this.sources.push(source)
    return source
  }
  ribbon(
    anchor: T.Object3D,
    style: keyof typeof strokes,
    color: number,
    width: number,
    length: number,
    alpha = 0.8,
    axis: V = [1, 0, 0],
  ) {
    const tail = {
      anchor,
      kind: strokes[style],
      color,
      width,
      length,
      alpha,
      axis: new T.Vector3(...axis).normalize(),
    }
    this.tails.push(tail)
    return tail
  }
  reset() {
    this.previousMenu = undefined
    this.lastTime = -1
    for (const s of this.sources) s.debt = s.burst = 0
  }
  update(ctx: CraftUpdateContext) {
    const { dt, time, menu, speed, charge, boost, brake, squeeze, vx, vy } = ctx
    const stage = menu || ctx.preview
    const cut = stage !== this.previousMenu || time < this.lastTime || time - this.lastTime > 0.22
    this.discontinuity = cut
    const bumps = ctx.bumps ?? 0
    this.contact = cut
      ? 0
      : bumps > this.previousBumps
        ? 0.32
        : Math.max(0, this.contact - (time - this.lastTime))
    this.previousBumps = bumps
    const on = !menu && !brake && (boost || charge > 0)
    this.ignite = !cut && on && !this.engaged
    this.release = !cut && !on && this.engaged
    this.passed = !cut && charge > this.previousCharge + 0.2
    this.engaged = on
    this.previousCharge = charge
    this.previousMenu = stage
    this.lastTime = time
    const damp = (a: number, b: number, hz: number) => (cut ? b : b + (a - b) * Math.exp(-dt * hz))
    this.power = damp(this.power, on ? 1 : 0, on ? 17 : 10)
    this.flow = menu ? 0 : sat(speed / 78)
    this.bank = damp(this.bank, menu ? 0 : Math.tanh(vx / 10), 15)
    this.climb = damp(this.climb, menu ? 0 : Math.tanh(vy / 10), 12)
    const fold = Math.max(sat(squeeze / 9), sat((2.74 - ctx.clearance) / 1.48))
    this.fold = damp(this.fold, menu ? 0 : fold, fold > this.fold ? 18 : 8)
    this.gate = sat((charge - 0.4) / 0.44)
    this.pulse = this.passed || this.ignite ? 1 : cut ? 0 : this.pulse * Math.exp(-dt * 5.8)
    this.recoil = this.release ? 1 : cut ? 0 : this.recoil * Math.exp(-dt * 5)
    this.phase = cut
      ? time * 2 + ctx.pilotId * 0.73
      : this.phase + dt * (2.05 + 2.8 * this.flow + 2.1 * this.power)
    const u = this.surface.uniforms
    u.uTime.value = time
    u.uPower.value = this.power
    u.uFlash.value = Math.max(this.pulse, this.gate)
    u.uSweep.value = -Math.log(Math.max(0.002, this.pulse)) * 0.84 - 0.14
    u.uImpact.value = sat(ctx.flinch * 6)
    this.animate(ctx)
  }
  dispose() {
    this.group.removeFromParent()
    const materials = new Set<T.Material>([this.surface])
    this.group.traverse((m) => {
      if (m instanceof T.Mesh) {
        m.geometry.dispose()
        if (Array.isArray(m.material)) m.material.forEach((t) => materials.add(t))
        else materials.add(m.material)
      }
    })
    materials.forEach((m) => m.dispose())
  }
}
