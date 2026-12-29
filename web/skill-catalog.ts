export interface SkillCardInfo {
  id: string
  zh: string
  en: string
  stamina: number
  cd: number
  desc: string
  color: string
  emoji: string
  iconUrl: string
}

export const SKILL_CATALOG: Record<string, SkillCardInfo> = {
  doom_cannon: {
    id: 'doom_cannon',
    zh: '毁灭重炮',
    en: 'DOOM CANNON',
    stamina: 0,
    cd: 15,
    desc: '下一次挑射/头球球速×160%，3s内无损恒速火球',
    color: '#f97316',
    emoji: '🔥',
    iconUrl: '/icons/skills/doom_cannon.png',
  },
  blink: {
    id: 'blink',
    zh: '量子闪现',
    en: 'QUANTUM BLINK',
    stamina: 60,
    cd: 13,
    desc: '瞬间向指定方向量子传送并留下残影',
    color: '#38bdf8',
    emoji: '⚡',
    iconUrl: '/icons/skills/blink.png',
  },
  spring_jump: {
    id: 'spring_jump',
    zh: '弹簧巨跃',
    en: 'SPRING JUMP',
    stamina: 20,
    cd: 6,
    desc: '原地或空中二段超级弹跳，可直达穹顶',
    color: '#34d399',
    emoji: '🚀',
    iconUrl: '/icons/skills/spring_jump.png',
  },
  bull_charge: {
    id: 'bull_charge',
    zh: '蛮牛冲撞',
    en: 'BULL CHARGE',
    stamina: 20,
    cd: 13,
    desc: '地面30m/s高速冲撞，震飞路径球员并135%力度平射',
    color: '#f59e0b',
    emoji: '🐂',
    iconUrl: '/icons/skills/bull_charge.png',
  },
  sky_launch: {
    id: 'sky_launch',
    zh: '苍穹飞射',
    en: 'SKY LAUNCH',
    stamina: 0,
    cd: 15,
    desc: '下一次踢球垂直90°冲天爆射，球速×200%且1.5s保底',
    color: '#60a5fa',
    emoji: '☄️',
    iconUrl: '/icons/skills/sky_launch.png',
  },
  curve_shot: {
    id: 'curve_shot',
    zh: '飓风香蕉球',
    en: 'HURRICANE CURVE',
    stamina: 0,
    cd: 13,
    desc: '赋予球极强侧旋弧线，绕过门将与人墙直挂死角',
    color: '#a78bfa',
    emoji: '🌀',
    iconUrl: '/icons/skills/curve_shot.png',
  },
  stasis_freeze: {
    id: 'stasis_freeze',
    zh: '时空冻结',
    en: 'STASIS FREEZE',
    stamina: 0,
    cd: 17,
    desc: '8m内非超速球进入0.25s时间缓滞，结束后恢复原速',
    color: '#22d3ee',
    emoji: '❄️',
    iconUrl: '/icons/skills/stasis_freeze.png',
  },
  grapple_hook: {
    id: 'grapple_hook',
    zh: '能量钩索',
    en: 'GRAPPLE HOOK',
    stamina: 35,
    cd: 10,
    desc: '钩住穹顶外墙高速飞跃半场，途中撞球触发满力抽射',
    color: '#7dd3fc',
    emoji: '🪝',
    iconUrl: '/icons/skills/grapple_hook.png',
  },
  gravity_walk: {
    id: 'gravity_walk',
    zh: '引力步伐',
    en: 'GRAVITY WALK',
    stamina: 45,
    cd: 13,
    desc: '可走上穹顶并获500%极速，踢出的球将附着穹顶滑行',
    color: '#c084fc',
    emoji: '🌌',
    iconUrl: '/icons/skills/gravity_walk.png',
  },
  repel_wave: {
    id: 'repel_wave',
    zh: '斥力震荡',
    en: 'REPEL WAVE',
    stamina: 25,
    cd: 13,
    desc: '下次踢球释放3m半圆震荡波推开周边对手，球速×120%',
    color: '#2dd4bf',
    emoji: '💥',
    iconUrl: '/icons/skills/repel_wave.png',
  },
  blaze_pass: {
    id: 'blaze_pass',
    zh: '烈火回传',
    en: 'BLAZE PASS',
    stamina: 15,
    cd: 14,
    desc: '不可阻挡300%高速火球直传最近队友，撞开沿途对手',
    color: '#fb923c',
    emoji: '🔥',
    iconUrl: '/icons/skills/blaze_pass.png',
  },
  low_gravity: {
    id: 'low_gravity',
    zh: '重力操控',
    en: 'LOW GRAVITY',
    stamina: 0,
    cd: 14,
    desc: '重置球速并使球在5s内进入低重力浮空慢落状态',
    color: '#818cf8',
    emoji: '🪐',
    iconUrl: '/icons/skills/low_gravity.png',
  },
}

export interface AvatarBadgeStyle {
  bg: string
  ring: string
  glyph: string
  imgUrl: string
}

const AVATAR_STYLES: Record<string, { bg: string; ring: string; glyph: string }> = {
  deepseek: { bg: 'linear-gradient(135deg,#0284c7,#1d4ed8)', ring: '#38bdf8', glyph: 'DS' },
  muse: { bg: 'linear-gradient(135deg,#2563eb,#60a5fa)', ring: '#93c5fd', glyph: 'MS' },
  sol: { bg: 'linear-gradient(135deg,#d97706,#ea580c)', ring: '#fbbf24', glyph: 'SL' },
  astra: { bg: 'linear-gradient(135deg,#7c3aed,#db2777)', ring: '#f472b6', glyph: 'AS' },
  minimax: { bg: 'linear-gradient(135deg,#e11d48,#f43f5e)', ring: '#fb7185', glyph: 'M4' },
  gemini: { bg: 'linear-gradient(135deg,#7c3aed,#06b6d4)', ring: '#a855f7', glyph: 'NE' },
  gemini_hydrogen: { bg: 'linear-gradient(135deg,#0369a1,#0891b2)', ring: '#67e8f9', glyph: 'H2' },
  doubao: { bg: 'linear-gradient(135deg,#16a34a,#22c55e)', ring: '#4ade80', glyph: 'SD' },
  hy4: { bg: 'linear-gradient(135deg,#0f766e,#14b8a6)', ring: '#2dd4bf', glyph: 'H4' },
  qwen: { bg: 'linear-gradient(135deg,#4f46e5,#7c3aed)', ring: '#818cf8', glyph: 'QW' },
  bench_rookie: { bg: 'linear-gradient(135deg,#475569,#94a3b8)', ring: '#38bdf8', glyph: 'RK' },
  bench_tactical: { bg: 'linear-gradient(135deg,#1e3a5f,#2c5282)', ring: '#2dd4bf', glyph: 'TC' },
  bench_master: { bg: 'linear-gradient(135deg,#312e81,#6d28d9)', ring: '#c084fc', glyph: 'MS' },
  bench_gm: { bg: 'linear-gradient(135deg,#18181b,#92400e)', ring: '#facc15', glyph: 'GM' },
}

export function getAvatarBadge(avatar: string, name: string, team: number): AvatarBadgeStyle {
  const key = (avatar || '').toLowerCase()
  const hit = AVATAR_STYLES[key]
  const fallbackGlyph = (name || 'AI').replace(/[^A-Za-z0-9\u4e00-\u9fa5]/g, '').slice(0, 2).toUpperCase() || 'AI'
  return {
    bg: hit?.bg ?? (team === 0 ? 'linear-gradient(135deg,#0369a1,#1e3a8a)' : 'linear-gradient(135deg,#9f1239,#881337)'),
    ring: hit?.ring ?? (team === 0 ? '#38bdf8' : '#fb7185'),
    glyph: hit?.glyph ?? fallbackGlyph,
    imgUrl: `/icons/avatars/${key || 'default'}.png`,
  }
}

/**
 * Shorten verbose entity names for side roster cards & 3D floating nameplates.
 * e.g. "Gemini4-Hydrogen-GK" -> "Hydrogen", "Gpt6.3-Astra-ST" -> "Astra",
 *      "Deepseek-flash-1017-LW" -> "DeepSeek", "Muse-Spark-1.3-RW" -> "Muse".
 */
export function shortPlayerName(rawName: string): string {
  const base = (rawName || '').trim().replace(/-(GKL|GKR|GK|ST|LW|RW|DF|FW|MF|P\d+)$/i, '')
  if (!base) return 'AI'
  const low = base.toLowerCase()
  if (low.includes('hydrogen')) return 'Hydrogen'
  if (low.includes('neon')) return 'Neon'
  if (low.includes('astra')) return 'Astra'
  if (low.includes('sol')) return 'Sol'
  if (low.includes('qwen')) return 'Qwen'
  if (low.includes('minimax')) return 'Minimax'
  if (low.includes('muse')) return 'Muse'
  if (low.includes('deepseek')) return 'DeepSeek'
  if (low.includes('seed')) return low.includes('2.1') ? 'Seed2.1' : 'Seed2.2'
  if (low === 'hy4') return 'Hy4'
  if (low === 'bench-gm' || low === 'gm') return 'Bench-GM'
  const stripped = base.replace(/^(?:gpt[\d.]*|gemini[\d.]*|claude[\d.]*|llama[\d.]*|qwen[\d.]*)-/i, '')
  return stripped || base
}
