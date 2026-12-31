import { Vector3 } from 'three'

export const names = ['Sol', 'Astra', 'Gemini', 'Opus', 'DeepSeek', 'Kimi', 'Doubao', 'Qwen']
export const colors = [0xffdf67, 0x42ffbc, 0xcb99ff, 0xff6389, 0x559bff, 0xffa158, 0xff80eb, 0x69fbff]

const { PI, cos, sin, hypot, max, min, floor, abs } = Math
export const TAU = 2 * PI
export const LAPS = new URLSearchParams(location.search).has('practice') ? 1 : 3

export const catalog = await (await fetch('/api/list')).json()

export const defaultTrack = catalog.tracks[0].id
export const allTracks = [...catalog.tracks, ...(catalog.archived || [])]
export function publishedTrack(id, world) {
  const match = allTracks.find((t) => t.id === id)
  return catalog.tracks.find((t) => t.id === id)?.id ??
    catalog.tracks.find((t) => t.world === (match?.world || world))?.id ?? defaultTrack
}
const trackCache = new Map()
function hydrateTrack(raw) {
  for (const n of raw.nodes) {
    for (const key of ['c', 'r', 't', 'u']) {
      if (!(n[key] instanceof Vector3)) n[key] = new Vector3().copy(n[key])
    }
  }
  return raw
}

export async function fetchTrackData(id) {
  const safeId = allTracks.some((t) => t.id === id) ? id : defaultTrack
  if (trackCache.has(safeId)) return trackCache.get(safeId)
  const data = hydrateTrack(await (await fetch('/api/track/' + safeId)).json())
  trackCache.set(safeId, data)
  return data
}

const params = new URLSearchParams(location.search)
const requested = params.get('track')
const initialId = params.has('replay') && requested ? requested : publishedTrack(requested, params.get('world'))
export let track = await fetchTrackData(initialId)
export let nodes = track.nodes
export let length = track.length
export let gates = track.gates
export let rails = track.rails || []
export let zones = track.zones || []
export let R = track.radius
export let N = track.samples
export let spacing = length / track.bands
export let throat = length * track.offset

export async function setActiveTrack(id) {
  const next = await fetchTrackData(id)
  track = next
  nodes = track.nodes
  length = track.length
  gates = track.gates
  rails = track.rails || []
  zones = track.zones || []
  R = track.radius
  N = track.samples
  spacing = length / track.bands
  throat = length * track.offset
  return track
}

export function applyMatchLayout(nextGates, nextRails, nextZones) {
  if (Array.isArray(nextGates) && nextGates.length) gates = nextGates
  if (Array.isArray(nextRails)) rails = nextRails
  if (Array.isArray(nextZones)) zones = nextZones
}

export function isRiftTrack() {
  return track.id === 'horizon-rift' || track.id === 'horizon-aurora'
}

export function openSkyRange() {
  const z = zones.find((item) => item.kind === 'open-sky')
  return z ? [z.s0, z.s1] : [-1, -1]
}

export function isOpenSky(s) {
  const [s0, s1] = openSkyRange()
  if (s1 <= s0) return false
  const w = wrap(s)
  return w >= s0 && w <= s1
}

export function zoneOf(kind) {
  return zones.find((item) => item.kind === kind) || null
}

export function frostEnd() {
  return zoneOf('ice-barrier')?.s1 || 0
}

export function celestialEnd(){
  return track.id === 'celestial-dragon' ? 2350 : track.id === 'celestial-stairway' ? 1500 : 0
}

export function isNoSqueezeZone(s) {
  if (!zones.length) return false
  const w = wrap(s)
  return zones.some((z) => (z.kind === 'open-sky' || z.kind === 'center-axle' || z.kind === 'ice-barrier' || z.id === 'dragon-v1' || z.id === 'stairway-v1' || z.id === 'tide-v1') && w >= z.s0 && w <= z.s1)
}

export const clamp = (x, a, b) => max(a, min(b, x))
export const wrap = (s) => ((s % length) + length) % length

export function frame(s) {
  const n = (wrap(s) * N) / length
  const i = floor(n) % N
  const a = nodes[i]
  const b = nodes[(i + 1) % N]
  const k = n - floor(n)
  const lerp = (key) => a[key].clone().lerp(b[key], k)
  return {
    c: lerp('c'),
    r: lerp('r').normalize(),
    u: lerp('u').normalize(),
    t: lerp('t').normalize(),
    kx: a.kx + (b.kx - a.kx) * k,
    ky: a.ky + (b.ky - a.ky) * k,
  }
}

export function pos(h, x = 0, y = 0) {
  return h.c.clone().addScaledVector(h.r, x).addScaledVector(h.u, y)
}

export function nextGate(s) {
  const v = wrap(s)
  return gates.find((g) => g.s > v) || gates[0]
}

// A flat throat with smooth shoulders between every other pair of gold gates.
// The renderer samples this same function for each longitudinal mesh slice.
export function squeeze(s, time) {
  if ((frostEnd() || track.id === 'clockwork-sanctum' || celestialEnd() || track.id === 'atlantis-tide' || track.id === 'atlantis-abyss' || track.id === 'atlantis-poseidon') && isNoSqueezeZone(s)) return 0
  const band = Math.round((s - throat) / spacing)
  const d = abs(s - throat - band * spacing)
  const f = clamp((39 - d) / 25, 0, 1)
  return (
    f * f * (3 - 2 * f) * (track.depth + track.pulse * cos(time * track.frequency + (band * TAU) / 3 - 2.95))
  )
}

export function mouseForce(x, y, height, gain = 1.4) {
  const d = hypot(x, y)
  const magnitude = clamp(((d / height - 0.024) * gain) / 0.24, 0, 1)
  return { x: (x * magnitude) / (d || 1), y: (y * magnitude) / (d || 1) }
}
