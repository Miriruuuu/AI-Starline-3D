import { series as rawSeries } from '../../models/s8/cast-models.mjs'
import { names, colors } from '../../game'

export interface PilotOption {
  id: string
  key: string
  name: string
  seriesIndex: number
  slot: number
  color: string
  dataPilot: string
}

export interface PilotSeriesGroup {
  index: number
  label: string
  shortLabel: string
  items: PilotOption[]
}

const EXCLUDED_MODEL_IDS = new Set(['s8-ernie'])

const SHORT_LABELS: Record<string, string> = {
  'S8 · 接龙系列': '接龙',
  'S8 · 星月系列': '星月',
  'S8 · 白龙系列': '白龙',
  'S8 · 剧场系列': '剧场',
  'S8 · 群像系列': '群像',
  'S8 · 鲸与兔系列': '鲸兔',
  'S8 · 特别系列': '特别',
}

// Default 8 race slots: 0=Sol, 1=Astra, 2=Gemini, 3=Opus, 4=DeepSeek, 5=Kimi, 6=Doubao, 7=Qwen
const BASE_SLOT_BY_KEY: Record<string, number> = {
  sol: 0,
  astra: 1,
  gemini: 2,
  opus: 3,
  deepseek: 4,
  kimi: 5,
  doubao: 6,
  qwen: 7,
}

function inferSlot(key: string): number {
  if (key in BASE_SLOT_BY_KEY) return BASE_SLOT_BY_KEY[key]
  if (key.includes('sol') || key.includes('dragon') || key.includes('mistral')) return 0
  if (key.includes('astra') || key.includes('terra') || key.includes('longcat')) return 1
  if (key.includes('gemini') || key.includes('neon') || key.includes('helium') || key.includes('luna')) return 2
  if (key.includes('opus') || key.includes('sonnet') || key.includes('haiku') || key.includes('fable') || key.includes('minimax') || key.includes('xiaochun')) return 3
  if (key.includes('ds') || key.includes('deepseek') || key.includes('ling') || key.includes('xing') || key.includes('muse')) return 4
  if (key.includes('kimi') || key.includes('mimo') || key.includes('grok')) return 5
  if (key.includes('doubao') || key.includes('seed') || key.includes('glm') || key.includes('step')) return 6
  return 7
}

function hexColor(slot: number): string {
  return '#' + colors[slot].toString(16).padStart(6, '0')
}

export const pilotSeries: PilotSeriesGroup[] = rawSeries
  .map((group, index) => {
    const items: PilotOption[] = group.items
      .filter((item) => !EXCLUDED_MODEL_IDS.has(item.id))
      .map((item) => {
        const slot = inferSlot(item.key)
        const baseName = item.key in BASE_SLOT_BY_KEY ? names[BASE_SLOT_BY_KEY[item.key]] : item.key
        return {
          id: item.id,
          key: item.key,
          name: item.name,
          seriesIndex: index,
          slot,
          color: hexColor(slot),
          dataPilot: baseName,
        }
      })
    return {
      index,
      label: group.label,
      shortLabel: SHORT_LABELS[group.label] || group.label.replace(/^S8\s*·\s*/, '').slice(0, 2),
      items,
    }
  })
  .filter((g) => g.items.length > 0)

export const allPilots: PilotOption[] = pilotSeries.flatMap((g) => g.items)

export function findPilot(id: string | null | undefined): PilotOption {
  return allPilots.find((p) => p.id === id) || allPilots.find((p) => p.id === 's8-sol') || allPilots[0]
}

export function defaultPilotForSlot(slot: number): PilotOption {
  const key = names[slot]?.toLowerCase() || 'sol'
  return findPilot('s8-' + key)
}
