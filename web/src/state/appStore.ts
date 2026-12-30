import { reactive } from 'vue'
import { catalog, track, LAPS, clamp } from '../../game'
import { isWorldId, type WorldId } from '../../worlds/registry'
import { defaultPilotForSlot, findPilot } from './pilotCatalog'
import { getCraftSpec } from '../../render/crafts/registry'

export type RaceMode = 'battle' | 'classic' | 'solo'
export type RulesVersion = 1 | 2
export type MenuOverlay = 'none' | 'setup' | 'settings' | 'replays'
export type SettingsTab = 'controls' | 'rules' | 'audio'

export interface TrackSummary {
  id: string
  name: string
  world: string
  length: number
  modes: RaceMode[]
}

const params = new URLSearchParams(location.search)
const urlWorld = params.get('world')
const savedHero = clamp(Number(localStorage.getItem('starline.hero')) || 0, 0, 7)
const savedPilot = findPilot(localStorage.getItem('starline.pilotModel') || defaultPilotForSlot(savedHero).id)

export const appStore = reactive({
  inMenu: true,
  ready: false,
  overlay: 'none' as MenuOverlay,
  settingsTab: 'controls' as SettingsTab,

  mode: (track.modes.includes('battle')
    ? 'battle'
    : track.modes.includes('classic')
      ? 'classic'
      : 'solo') as RaceMode,
  hero: savedPilot.slot,
  pilotModel: savedPilot.id,
  trackId: track.id as string,
  worldId: (isWorldId(urlWorld) ? urlWorld : isWorldId(track.world) ? track.world : 'event-horizon') as WorldId,
  craftId: getCraftSpec(localStorage.getItem('starline.craft')).id,

  laps: LAPS,
  rules: (localStorage.getItem('starline.rules') === '1' ? 1 : 2) as RulesVersion,
  assist: localStorage.assist !== 'false',
  bot: false,
  ghost: '',

  mouse: localStorage.scheme !== 'keyboard',
  gain: clamp(Number(localStorage.getItem('starline.gain')) || 1.4, 0.7, 2.5),
  automatic: localStorage.getItem('starline.autofire') !== 'false',
  sound: localStorage.audio !== 'off',

  tracks: catalog.tracks as TrackSummary[],
  hasBot: Boolean(catalog.bot),
  files: [...(catalog.files as string[])],
  pbVersion: 0,
})

export function formatLapTime(v: number): string {
  const cs = Math.round(v * 100)
  return Math.floor(cs / 6000) + ':' + ((cs % 6000) / 100).toFixed(2).padStart(5, '0')
}

export function getRecordKey(
  trackId: string,
  mode: RaceMode,
  assist: boolean,
  rules: RulesVersion = appStore.rules,
): string {
  const parts =
    rules >= 2
      ? [
          'starline.best',
          mode === 'battle' ? 'v2-arsenal1' : 'v2',
          trackId,
          mode,
          mode === 'battle' && assist ? 'assist' : 'standard',
        ]
      : ['starline.best', trackId, mode, mode === 'battle' && assist ? 'assist' : 'standard']
  return parts.join('.')
}

export function getBestLap(
  trackId: string,
  mode: RaceMode,
  assist = appStore.assist,
  rules: RulesVersion = appStore.rules,
): number | null {
  void appStore.pbVersion
  const raw = Number(localStorage.getItem(getRecordKey(trackId, mode, assist, rules)))
  return Number.isFinite(raw) && raw > 0 ? raw : null
}

export function saveBestLap(
  trackId: string,
  mode: RaceMode,
  assist: boolean,
  lap: number,
  rules: RulesVersion = appStore.rules,
) {
  localStorage.setItem(getRecordKey(trackId, mode, assist, rules), String(lap))
  appStore.pbVersion++
}

export async function refreshCatalogFiles() {
  const data = await (await fetch('/api/list')).json()
  appStore.files = data.files || []
}

export interface ParsedReplay {
  file: string
  timestamp: number | null
  dateText: string
  trackId: string
  trackName: string
  mode: string
  modeLabel: string
  rules: RulesVersion
}

const MODE_LABELS: Record<string, string> = {
  battle: 'BATTLE',
  classic: 'CLASSIC',
  solo: 'TIME TRIAL',
}

export function parseReplayFile(file: string): ParsedReplay {
  const stem = file.replace(/\.slr$/i, '')
  const m = stem.match(/^(\d{13})-\d+-([a-z0-9_-]+)-(battle|classic|solo)(-v2)?$/i)
  if (m) {
    const ts = Number(m[1])
    const d = new Date(ts)
    const pad = (n: number) => String(n).padStart(2, '0')
    const trackMeta = appStore.tracks.find((t) => t.id === m[2])
    return {
      file,
      timestamp: ts,
      dateText: `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`,
      trackId: m[2],
      trackName: trackMeta?.name || m[2],
      mode: m[3].toLowerCase(),
      modeLabel: MODE_LABELS[m[3].toLowerCase()] || m[3].toUpperCase(),
      rules: m[4] ? 2 : 1,
    }
  }
  return {
    file,
    timestamp: null,
    dateText: '预设录像',
    trackId: 'arc',
    trackName: stem,
    mode: 'battle',
    modeLabel: 'REPLAY',
    rules: stem.endsWith('-v2') ? 2 : 1,
  }
}
