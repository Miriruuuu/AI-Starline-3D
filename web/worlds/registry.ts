import * as T from 'three'
import type { WorldFrame, WorldOptions } from './core/world'
import { createHorizon } from './event-horizon'
import { createClockwork } from './clockwork'
import { createAtlantis } from './atlantis'
import { createCelestial } from './celestial'
import { createFrostheim } from './frostheim'
import { createEvergreen } from './evergreen'

export type WorldId =
  | 'event-horizon'
  | 'clockwork'
  | 'atlantis'
  | 'celestial'
  | 'frostheim'
  | 'evergreen'

export interface WorldInstance {
  root: T.Group
  layers: Record<string, T.Object3D>
  update: (frame: WorldFrame) => void
  dispose: () => void
}

export interface WorldLighting {
  hemiSky: number
  hemiGround: number
  hemiIntensity: number
  keyColor: number
  keyIntensity: number
  keyPos: [number, number, number]
}

export interface TubeStyle {
  base: [number, number, number]
  railA: [number, number, number]
  railB: [number, number, number]
  opacityBoost: number
}

export interface WorldSpec {
  id: WorldId
  index: string
  en: string
  shortEn: string
  name: string
  accent: string
  orbGlow: string
  followSky: boolean
  yOffset: number
  rotationY: number
  lighting: WorldLighting
  tube: TubeStyle
  create: (options?: WorldOptions) => WorldInstance
}

export const WORLD_SPECS: readonly WorldSpec[] = [
  {
    id: 'event-horizon',
    index: '01',
    en: 'EVENT HORIZON',
    shortEn: 'HORIZON',
    name: '黑洞事件视界',
    accent: '#68f6ff',
    orbGlow: '#7b6bff',
    followSky: true,
    yOffset: 0,
    rotationY: 0,
    lighting: {
      hemiSky: 0xfffcff,
      hemiGround: 0xc5dfff,
      hemiIntensity: 1.9,
      keyColor: 0xffedde,
      keyIntensity: 2.05,
      keyPos: [4, 8, 6],
    },
    tube: {
      base: [0.018, 0.085, 0.23],
      railA: [0.08, 0.58, 0.96],
      railB: [0.04, 1.0, 0.91],
      opacityBoost: 1.0,
    },
    create: createHorizon,
  },
  {
    id: 'clockwork',
    index: '02',
    en: 'CLOCKWORK EMPIRE',
    shortEn: 'CLOCKWORK',
    name: '蒸汽机械帝国',
    accent: '#ffbe6b',
    orbGlow: '#ff7b38',
    followSky: true,
    yOffset: -115,
    rotationY: 0,
    lighting: {
      hemiSky: 0xffe8cc,
      hemiGround: 0x766c90,
      hemiIntensity: 1.85,
      keyColor: 0xffd2a4,
      keyIntensity: 2.15,
      keyPos: [-6, 10, 8],
    },
    tube: {
      base: [0.045, 0.045, 0.13],
      railA: [0.06, 0.72, 0.98],
      railB: [1.0, 0.84, 0.36],
      opacityBoost: 1.24,
    },
    create: createClockwork,
  },
  {
    id: 'atlantis',
    index: '03',
    en: 'ATLANTIS ABYSS',
    shortEn: 'ATLANTIS',
    name: '深海亚特兰蒂斯',
    accent: '#3bf7e2',
    orbGlow: '#00c4ff',
    followSky: false,
    yOffset: -115,
    rotationY: 0,
    lighting: {
      hemiSky: 0xc2ffff,
      hemiGround: 0x2f5a7a,
      hemiIntensity: 1.88,
      keyColor: 0xe6fffa,
      keyIntensity: 2.0,
      keyPos: [-4, 10, 6],
    },
    tube: {
      base: [0.008, 0.075, 0.16],
      railA: [0.08, 0.86, 0.96],
      railB: [0.35, 1.0, 0.82],
      opacityBoost: 1.06,
    },
    create: createAtlantis,
  },
  {
    id: 'celestial',
    index: '04',
    en: 'CELESTIAL PALACE',
    shortEn: 'CELESTIAL',
    name: '东方云海天宫',
    accent: '#ffd778',
    orbGlow: '#ff9b42',
    followSky: false,
    yOffset: -65,
    rotationY: 0.29,
    lighting: {
      hemiSky: 0xfff2d6,
      hemiGround: 0x688ea3,
      hemiIntensity: 1.85,
      keyColor: 0xffe2a8,
      keyIntensity: 2.15,
      keyPos: [-6, 10, 7],
    },
    tube: {
      base: [0.03, 0.09, 0.18],
      railA: [0.04, 0.56, 0.84],
      railB: [0.08, 0.86, 0.78],
      opacityBoost: 1.34,
    },
    create: createCelestial,
  },
  {
    id: 'frostheim',
    index: '05',
    en: 'FROSTHEIM',
    shortEn: 'FROSTHEIM',
    name: '极光冰封王国',
    accent: '#6df3ff',
    orbGlow: '#3bffb8',
    followSky: true,
    yOffset: -115,
    rotationY: 0,
    lighting: {
      hemiSky: 0xd6f0ff,
      hemiGround: 0x7375ab,
      hemiIntensity: 1.92,
      keyColor: 0xdcf1ff,
      keyIntensity: 2.1,
      keyPos: [-5, 10, 6],
    },
    tube: {
      base: [0.015, 0.06, 0.18],
      railA: [0.14, 0.78, 1.0],
      railB: [0.22, 1.0, 0.86],
      opacityBoost: 1.08,
    },
    create: createFrostheim,
  },
  {
    id: 'evergreen',
    index: '06',
    en: 'EVERGREEN',
    shortEn: 'EVERGREEN',
    name: '精灵永恒之森',
    accent: '#5effb8',
    orbGlow: '#2fd88c',
    followSky: true,
    yOffset: -115,
    rotationY: 0.22,
    lighting: {
      hemiSky: 0xe6fce8,
      hemiGround: 0x5c828f,
      hemiIntensity: 1.9,
      keyColor: 0xffe3b3,
      keyIntensity: 2.1,
      keyPos: [-5, 10, 6],
    },
    tube: {
      base: [0.012, 0.08, 0.12],
      railA: [0.1, 0.84, 0.72],
      railB: [0.42, 1.0, 0.84],
      opacityBoost: 1.14,
    },
    create: createEvergreen,
  },
] as const

const byId = new Map<string, WorldSpec>(WORLD_SPECS.map((w) => [w.id, w]))

export function isWorldId(id: string | null | undefined): id is WorldId {
  return !!id && byId.has(id)
}

export function getWorldSpec(id: string | null | undefined): WorldSpec {
  return (id && byId.get(id)) || WORLD_SPECS[0]
}
