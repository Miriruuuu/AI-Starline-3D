import * as T from 'three'
import { TAU, R, length, clamp, wrap, isOpenSky, squeeze } from '../../game'

// The host also sends the last second of events on seek. Keep immutable facts
// and derive ages from race time so pause, single-step and focus changes work.
const kinds = new Set([
  'hit',
  'seeker_wall',
  'blast',
  'gate',
  'star_core',
  'perfect_dock',
  'dock',
  'burst',
  'ricochet',
  'rail_attach',
  'rail_detach',
  'slingshot',
  'lap',
  'finish',
])
export function circuitSignals() {
  const events = []
  const hit = Array.from({ length: 8 }, () => new T.Vector4())
  const shock = new T.Vector4(),
    wall = new T.Vector4(),
    pace = new T.Vector4()
  const uniforms = {
    hit: { value: hit },
    hits: { value: 0 },
    shock: { value: shock },
    wall: { value: wall },
    pace: { value: pace },
    time: { value: 0 },
    at: { value: 0 },
    lapAge: { value: 99 },
    launch: { value: -1 },
  }
  let afterFinish = 0,
    v1Start = -10,
    v1Active = false,
    prevId = -1
  function clear() {
    events.length = 0
    afterFinish = 0
    v1Start = -10
    v1Active = false
    prevId = -1
  }
  function note(e, j) {
    if (!kinds.has(e.kind)) return
    const pilot = j.players[e.i]
    if (!pilot) return
    events.push({
      ...e,
      when: e.tick / 120,
      speed: pilot.v,
      angle: Math.atan2(e.y, e.x),
      perfect: e.kind === 'gate' && j.rules >= 2 && e.other === 1,
    })
  }
  function update(g, p, countdown, dt) {
    afterFinish = g.file ? afterFinish + dt : 0
    const now = g.time + afterFinish
    while (events.length && events[0].when < now - 1) events.shift()
    const s = wrap(p.s),
      rad = Math.hypot(p.x, p.y)
    const wallDistance = R - (g.combat ? squeeze(s, now) : 0) - 1.24 - rad
    const contact = g.rift && isOpenSky(s) ? 0 : 1 - T.MathUtils.smoothstep(wallDistance, 0.06, 3.4)
    const angle = Math.atan2(p.y, p.x)
    const drift = rad > 0.01 ? (p.x * p.vy - p.y * p.vx) / (rad * rad) : 0
    wall.set(angle, contact, drift, p.rail_attached ? 1 : 0)
    const speed = T.MathUtils.smoothstep(p.v, 46, 115)
    pace.set(speed, p.burst_mask === 3 ? 1 : 0, p.boost ? 1 : 0, p.v)
    uniforms.at.value = s
    uniforms.time.value = countdown > 0 ? -countdown : now
    uniforms.launch.value = countdown > 0 ? -countdown : now
    uniforms.lapAge.value = 99
    shock.set(0, 99, 0, 0)
    if (g.rules === 1) {
      if (prevId !== p.i) v1Active = !!p.boost
      if (p.boost && !v1Active) v1Start = now
      if (now - v1Start < 0.7) shock.set(wrap(s - (now - v1Start) * p.v), now - v1Start, 0.62, 0)
      v1Active = !!p.boost
    }
    prevId = p.i
    let count = 0
    for (let i = events.length - 1; i >= 0; i--) {
      const e = events[i],
        age = Math.max(0, now - e.when)
      if (e.i === p.i) {
        if (e.kind === 'lap') uniforms.lapAge.value = age
        const ignition = e.kind === 'burst' || e.kind === 'slingshot' || (e.kind === 'gate' && g.rules === 1)
        if (ignition && shock.y > age && age < 0.7) {
          const stacked = e.kind === 'burst' && e.other === 2
          shock.set(
            wrap(e.s),
            age,
            stacked ? 1.25 : e.kind === 'slingshot' ? 0.76 : 1,
            stacked ? 2 : e.kind === 'gate' || e.other === 1 ? 1 : 0,
          )
        }
      }
      if (
        count >= hit.length ||
        age >= 0.86 ||
        !(e.kind === 'blast' || e.kind === 'hit' || e.kind === 'seeker_wall' || e.kind === 'ricochet')
      )
        continue
      const ds = wrap(e.s - s + length / 2) - length / 2
      if (Math.abs(ds) > 125) continue
      if (e.kind === 'blast') {
        const radius = R - squeeze(e.s, e.when)
        const travel = Math.max(0, radius - Math.hypot(e.x, e.y)) / 46
        if (age < travel) continue
        for (let j = 0; j < 4 && count < hit.length; j++)
          hit[count++].set(
            wrap(e.s),
            wrapAngle((e.angle + (j * TAU) / 4) % TAU) * R,
            age - travel,
            j === 0 ? 1.38 : 0.56,
          )
        continue
      }
      const force =
        e.kind === 'seeker_wall' ? 1.65 : e.kind === 'ricochet' ? -1.1 : clamp(e.value / 14, 0.36, 1.4)
      hit[count++].set(wrap(e.s), wrapAngle(e.angle) * R, age, force * (e.i === p.i ? 1 : 0.68))
    }
    uniforms.hits.value = count
  }
  return { uniforms, events, update, note, clear }
}
function wrapAngle(a) {
  return a < 0 ? a + TAU : a
}
