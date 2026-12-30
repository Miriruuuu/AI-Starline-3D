<script setup lang="ts">
import { computed } from 'vue'
import { appStore, formatLapTime, getBestLap, type RaceMode } from '../state/appStore'
import { WORLD_SPECS, getWorldSpec, type WorldId } from '../../worlds/registry'
import { findPilot } from '../state/pilotCatalog'
import Icons from './Icons.vue'

const emit = defineEmits<{
  (e: 'select-mode', mode: RaceMode): void
  (e: 'open-setup'): void
  (e: 'open-replays'): void
  (e: 'open-settings'): void
  (e: 'select-world', id: WorldId): void
  (e: 'toggle-sound'): void
}>()

const MODES: { id: RaceMode; en: string; cn: string; desc: string }[] = [
  { id: 'battle', en: 'BATTLE', cn: '战斗竞速', desc: '周期缩管抢位 · 前向齐射博弈 · 率先冲线' },
  { id: 'classic', en: 'CLASSIC', cn: '经典竞速', desc: '八人纯粹星轨竞速 · 穿环控能 · 立体走线对决' },
  { id: 'solo', en: 'TIME TRIAL', cn: '极限计时', desc: '单人刷新最快圈速 · 追逐历史幽灵轨迹' },
]

const worldSpec = computed(() => getWorldSpec(appStore.worldId))
const currentTrack = computed(
  () => appStore.tracks.find((t) => t.id === appStore.trackId) || appStore.tracks[0],
)
const pilotName = computed(() => findPilot(appStore.pilotModel).name)

const profileText = computed(() => {
  const ctrl = appStore.mouse ? `鼠标 ${appStore.gain.toFixed(1)}×` : '键盘操控'
  const trackName = currentTrack.value?.name || '引力弧线'
  const rule = appStore.mode === 'battle' ? (appStore.assist ? ' · 辅助开' : ' · 标准赛') : ''
  return `v${appStore.rules} · ${ctrl} · ${trackName} · ${pilotName.value}${rule}`
})

function modePB(mode: RaceMode): string | null {
  const best = getBestLap(appStore.trackId, mode)
  return best ? formatLapTime(best) : null
}
</script>

<template>
  <div id="menu" class="title-screen">
    <!-- Top-Right ALL-CAPS 6-World Orb Switcher & Audio Toggle -->
    <div class="stage-top-right">
      <div class="world-switcher" role="radiogroup" aria-label="World Theme">
        <button
          v-for="w in WORLD_SPECS"
          :key="w.id"
          type="button"
          class="world-chip"
          :class="{ sel: appStore.worldId === w.id }"
          :data-world="w.id"
          @click="emit('select-world', w.id)"
        >
          <span
            class="world-orb"
            :style="{ background: w.accent, boxShadow: `0 0 10px ${w.orbGlow}` }"
          />
          <span>{{ w.shortEn }}</span>
        </button>
      </div>

      <button
        id="sound"
        type="button"
        class="dock-btn"
        :class="{ muted: !appStore.sound }"
        :title="appStore.sound ? '静音' : '开启音效'"
        @click="emit('toggle-sound')"
      >
        <Icons :name="appStore.sound ? 'volume-on' : 'volume-off'" :size="17" />
      </button>
    </div>

    <!-- Left Frameless Console Rail -->
    <aside class="title-rail">
      <header class="brand-lockup">
        <div id="worldBadge" class="brand-eyebrow">
          {{ worldSpec.index }}　/　{{ worldSpec.en }}　　{{ worldSpec.name }}
        </div>
        <h1 class="brand-title">STARLINE</h1>
        <div class="brand-sub-row">
          <span class="brand-cn">星轨竞速</span>
        </div>
        <div class="brand-rule" />
      </header>

      <nav class="mode-list" aria-label="Game Modes">
        <button
          v-for="m in MODES"
          :key="m.id"
          type="button"
          class="mode-blade"
          :class="{ sel: appStore.mode === m.id }"
          :data-mode="m.id"
          @click="emit('select-mode', m.id)"
          @dblclick="
            emit('select-mode', m.id);
            emit('open-setup')
          "
        >
          <span class="reticle-slot">
            <span class="blade-reticle" />
          </span>
          <span class="blade-body">
            <span class="blade-name-row">
              <span class="blade-name">{{ m.en }}</span>
              <span class="blade-cn">{{ m.cn }}</span>
              <span v-if="modePB(m.id)" class="pb-badge">
                <Icons name="trophy" :size="13" />
                <span>PB {{ modePB(m.id) }}</span>
              </span>
            </span>
            <span class="blade-desc">{{ m.id==='battle' && appStore.rules===2 ? '周期缩管抢位 · 星导追击与闪避 · 率先冲线' : m.desc }}</span>
          </span>
        </button>
      </nav>

      <div class="title-actions">
        <div class="title-primary-row">
          <button
            id="start"
            type="button"
            class="btn-console-play"
            :disabled="!appStore.ready"
            @click="emit('open-setup')"
          >
            <span class="play-diamond">◆</span>
            <span>START</span>
          </button>

          <button type="button" class="btn-replay-link" @click="emit('open-replays')">
            <Icons name="film" :size="15" />
            <span>回放列表{{ appStore.files.length ? ` (${appStore.files.length})` : '' }}</span>
          </button>
        </div>

        <div class="title-sub-actions">
          <button type="button" class="btn-text-link" @click="emit('open-settings')">
            <Icons name="sliders" :size="15" />
            <span>设置</span>
          </button>
        </div>
      </div>
    </aside>

    <!-- Bottom-Right Quiet Profile Summary -->
    <div class="stage-bottom-right">
      <button type="button" class="profile-chip" title="点击调整操控与规则设置" @click="emit('open-settings')">
        {{ profileText }}
      </button>
    </div>
  </div>
</template>
