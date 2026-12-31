<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { appStore, formatLapTime, getBestLap, parseReplayFile } from '../state/appStore'
import { pilotSeries, allPilots, findPilot } from '../state/pilotCatalog'
import { CRAFT_LIST, getCraftSpec } from '../../render/crafts/registry'
import { WORLD_SPECS, getWorldSpec, type WorldId } from '../../worlds/registry'
import {
  rotatePilotPreview,
  zoomPilotPreview,
  resetPilotPreview,
  previewThrust,
  setPreviewArea,
} from '../../view'
import Icons from './Icons.vue'
import TrackPreview from './TrackPreview.vue'

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'select-pilot', modelId: string): void
  (e: 'select-craft', craftId: string): void
  (e: 'select-track', trackId: string): void
  (e: 'select-world', worldId: WorldId): void
  (e: 'launch'): void
}>()

const MODE_META = {
  battle: { tag: 'BATTLE · 战斗竞速', title: '对局配置' },
  classic: { tag: 'CLASSIC · 经典竞速', title: '对局配置' },
  solo: { tag: 'TIME TRIAL · 极限计时', title: '对局配置' },
} as const

const worldSpec = computed(() => getWorldSpec(appStore.worldId))
const currentPilot = computed(() => findPilot(appStore.pilotModel))
const currentCraft = computed(() => getCraftSpec(appStore.craftId))
const activeSeries = ref(currentPilot.value.seriesIndex)

const visiblePilots = computed(
  () => pilotSeries.find((g) => g.index === activeSeries.value)?.items || pilotSeries[0].items,
)

function choosePilot(modelId: string) {
  const next = findPilot(modelId)
  activeSeries.value = next.seriesIndex
  emit('select-pilot', next.id)
}

function stepPilot(delta: number) {
  const idx = allPilots.findIndex((p) => p.id === appStore.pilotModel)
  const nextIdx = (idx + delta + allPilots.length) % allPilots.length
  choosePilot(allPilots[nextIdx].id)
}

function randomPilot() {
  if (allPilots.length <= 1) return
  let next = allPilots[Math.floor(Math.random() * allPilots.length)]
  if (next.id === appStore.pilotModel) {
    const idx = allPilots.findIndex((p) => p.id === appStore.pilotModel)
    next = allPilots[(idx + 1) % allPilots.length]
  }
  choosePilot(next.id)
}

const soloReplays = computed(() =>
  appStore.files
    .map(parseReplayFile)
    .filter((r) => r.mode === 'solo' && r.trackId === appStore.trackId && r.rules === appStore.rules),
)

const selectedTrack = computed(
  () => appStore.tracks.find((t) => t.id === appStore.trackId) || appStore.tracks[0],
)

function trackBest(trackId: string): string {
  const best = getBestLap(trackId, appStore.mode)
  return best ? `PB ${formatLapTime(best)}` : '尚无纪录'
}

function setAssist(v: boolean) {
  appStore.assist = v
  localStorage.assist = String(v)
}

// Strict isolation between drag-to-rotate and click-to-collapse on the right 3D stage
const dragging = ref(false)
let pointerId: number | null = null
let startX = 0
let startY = 0
let lastX = 0
let lastY = 0
let hasDragged = false

function onStagePointerDown(e: PointerEvent) {
  if (e.button !== 0) return
  pointerId = e.pointerId
  startX = lastX = e.clientX
  startY = lastY = e.clientY
  hasDragged = false
  dragging.value = true
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}

function onStagePointerMove(e: PointerEvent) {
  if (!dragging.value || e.pointerId !== pointerId) return
  const dx = e.clientX - lastX
  const dy = e.clientY - lastY
  lastX = e.clientX
  lastY = e.clientY
  if (!hasDragged && Math.hypot(e.clientX - startX, e.clientY - startY) > 5) {
    hasDragged = true
  }
  if (hasDragged) {
    rotatePilotPreview(dx)
  }
}

function onStagePointerUp(e: PointerEvent) {
  if (!dragging.value || e.pointerId !== pointerId) return
  dragging.value = false
  pointerId = null
  if (!hasDragged) {
    emit('close')
  }
}

function onStagePointerCancel(e: PointerEvent) {
  if (e.pointerId !== pointerId) return
  dragging.value = false
  pointerId = null
}

function onStageWheel(e: WheelEvent) {
  e.preventDefault()
  zoomPilotPreview(e.deltaY)
}

const firing = ref(false)
const held = new Set<string>()
function hold(id: string, on: boolean) {
  if (on) held.add(id)
  else held.delete(id)
  firing.value = held.size > 0
  previewThrust(firing.value)
}
function onThrustKey(e: KeyboardEvent) {
  if (e.key === 'Shift' && !e.repeat) hold(e.code, e.type === 'keydown')
}
function onThrustPointer(e: PointerEvent) {
  if (e.button !== 0) return
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  hold('pointer', true)
}
function releaseAll() {
  held.clear()
  firing.value = false
  previewThrust(false)
}
const stage = ref<HTMLElement>()
const observer = new ResizeObserver(([entry]) => {
  if (entry) setPreviewArea(entry.contentRect.width, entry.contentRect.height)
})
onMounted(() => {
  if (stage.value) observer.observe(stage.value)
  window.addEventListener('keydown', onThrustKey)
  window.addEventListener('keyup', onThrustKey)
  window.addEventListener('blur', releaseAll)
})
onBeforeUnmount(() => {
  observer.disconnect()
  setPreviewArea(0, 0)
  window.removeEventListener('keydown', onThrustKey)
  window.removeEventListener('keyup', onThrustKey)
  window.removeEventListener('blur', releaseAll)
  releaseAll()
  resetPilotPreview()
})
</script>

<template>
  <div id="setupOverlay" class="setup-overlay">
    <section class="setup-console">
      <header class="setup-header">
        <div class="setup-title-group">
          <button type="button" class="btn-back" @click="emit('close')">
            <Icons name="arrow-left" :size="16" />
            <span>返回</span>
          </button>
          <div class="setup-heading">
            <span class="setup-mode-tag">{{ MODE_META[appStore.mode].tag }}</span>
            <h2 class="setup-title">{{ MODE_META[appStore.mode].title }}</h2>
          </div>
        </div>
        <span class="drawer-meta">{{ worldSpec.shortEn }}</span>
      </header>

      <div class="setup-body">
        <!-- 1. Pilot Selection (54 S8 Characters, excluding wheelchair) -->
      <div class="setup-section">
        <div class="section-label">
          <span>01 · PILOT 驾驶选手 · {{ allPilots.length }}</span>
          <div class="pilot-header-actions">
            <span class="pilot-current-name">{{ currentPilot.name }}</span>
            <button type="button" class="pilot-nav-btn" title="上一位" @click="stepPilot(-1)">‹</button>
            <button type="button" class="pilot-nav-btn" title="下一位" @click="stepPilot(1)">›</button>
            <button type="button" class="pilot-nav-btn pilot-rand-btn" title="随机角色" @click="randomPilot">
              随机
            </button>
          </div>
        </div>
        <div class="pilot-series-tabs" role="tablist" aria-label="Character Series">
          <button
            v-for="group in pilotSeries"
            :key="group.index"
            type="button"
            role="tab"
            class="series-tab"
            :class="{ sel: activeSeries === group.index }"
            :data-series="group.shortLabel"
            @click="activeSeries = group.index"
          >
            {{ group.shortLabel }}
          </button>
        </div>
        <div class="pilot-grid" role="radiogroup" aria-label="Pilot Selection">
          <button
            v-for="p in visiblePilots"
            :key="p.id"
            type="button"
            class="pilot-card"
            :class="{ sel: appStore.pilotModel === p.id }"
            :style="{ '--pilot-color': p.color }"
            :data-pilot="p.dataPilot"
            :data-model="p.id"
            :title="p.name"
            @click="choosePilot(p.id)"
          >
            <span class="pilot-swatch" :style="{ background: p.color, boxShadow: `0 0 8px ${p.color}` }" />
            <span class="pilot-card-name">{{ p.name }}</span>
          </button>
        </div>
      </div>

      <!-- 2. Track Selection + Live 2D Route Preview -->
      <div class="setup-section">
        <div class="section-label">
          <span>02 · TRACK 竞速赛道</span>
          <span>{{ selectedTrack?.name }} · {{ ((selectedTrack?.length || 0) / 1000).toFixed(2) }} km</span>
        </div>
        <div class="track-setup-grid">
          <div class="track-cards" role="radiogroup" aria-label="Track Selection">
            <button
              v-for="t in appStore.tracks"
              :key="t.id"
              type="button"
              class="track-card"
              :class="{ sel: appStore.trackId === t.id }"
              :data-track="t.id"
              @click="emit('select-track', t.id)"
            >
              <div class="track-card-top">
                <span class="track-card-title">
                  <span
                    class="track-world-dot"
                    :style="{
                      background: getWorldSpec(t.world).accent,
                      boxShadow: `0 0 8px ${getWorldSpec(t.world).accent}`,
                    }"
                  />
                  <span class="track-card-name">{{ t.name }}</span>
                  <span v-if="t.tag" class="track-card-tag">{{ t.tag }}</span>
                </span>
                <span class="track-card-len">{{ (t.length / 1000).toFixed(2) }} km</span>
              </div>
              <div class="track-card-meta">
                <span>{{ t.id.toUpperCase() }}</span>
                <span>{{ trackBest(t.id) }}</span>
              </div>
            </button>
          </div>
          <div class="track-preview-box">
            <TrackPreview :track-id="appStore.trackId" :accent="worldSpec.accent" />
          </div>
        </div>
      </div>

      <!-- 3. World Scene Selection (Auto-synced on track switch, freely overridable) -->
      <div class="setup-section">
        <div class="section-label">
          <span>03 · WORLD 世界场景 · {{ WORLD_SPECS.length }}</span>
          <span>{{ worldSpec.shortEn }} · {{ worldSpec.name }}</span>
        </div>
        <div class="world-setup-grid" role="radiogroup" aria-label="World Scene Selection">
          <button
            v-for="w in WORLD_SPECS"
            :key="w.id"
            type="button"
            class="world-option"
            :class="{ sel: appStore.worldId === w.id }"
            :style="{ '--world-accent': w.accent }"
            :data-world="w.id"
            role="radio"
            :aria-checked="appStore.worldId === w.id"
            @click="emit('select-world', w.id)"
          >
            <span class="world-option-dot" :style="{ background: w.accent, boxShadow: `0 0 8px ${w.accent}` }" />
            <span class="world-option-en">{{ w.shortEn }}</span>
            <span class="world-option-cn">{{ w.name }}</span>
          </button>
        </div>
      </div>

      <!-- 4. Craft (Dedicated Row) -->
      <div class="setup-section">
        <div class="section-label">
          <span>04 · CRAFT 推进载具 · {{ CRAFT_LIST.length }}</span>
          <span class="craft-tagline">{{ currentCraft.tagline }}</span>
        </div>
        <div class="craft-grid" role="radiogroup" aria-label="Craft Selection">
          <button
            v-for="c in CRAFT_LIST"
            :key="c.id"
            type="button"
            class="craft-option"
            :class="{ sel: appStore.craftId === c.id }"
            :data-craft="c.id"
            :title="c.tagline"
            role="radio"
            :aria-checked="appStore.craftId === c.id"
            @click="emit('select-craft', c.id)"
          >
            <div class="craft-option-top">
              <img class="craft-thumb" :src="'/crafts/' + c.id + '.png'" alt="" />
              <span class="craft-option-name">{{ c.name }}</span>
              <span class="craft-option-cat">{{ c.category }}</span>
            </div>
          </button>
        </div>
      </div>

      <!-- 5. Match Rules (Dedicated Row) -->
      <div class="setup-section">
        <div class="section-label">
          <span>05 · RULES 赛制参数</span>
          <span>{{ appStore.laps }} 圈</span>
        </div>
        <div class="rules-stack">
          <div class="rule-row">
            <span class="rule-label">比赛圈数</span>
            <div class="seg-group">
              <button
                type="button"
                class="seg"
                :class="{ sel: appStore.laps === 3 }"
                @click="appStore.laps = 3"
              >
                3 圈标准
              </button>
              <button
                type="button"
                class="seg"
                :class="{ sel: appStore.laps === 1 }"
                @click="appStore.laps = 1"
              >
                1 圈热身
              </button>
            </div>
          </div>

          <div v-if="appStore.mode === 'battle'" class="rule-row">
            <span class="rule-label">追赶辅助</span>
            <div class="seg-group">
              <button type="button" class="seg" :class="{ sel: appStore.assist }" @click="setAssist(true)">
                娱乐开启
              </button>
              <button type="button" class="seg" :class="{ sel: !appStore.assist }" @click="setAssist(false)">
                标准关闭
              </button>
            </div>
          </div>

          <div v-if="appStore.mode !== 'solo' && appStore.hasBot" class="rule-row">
            <span class="rule-label">外部参考 Bot</span>
            <div class="seg-group">
              <button type="button" class="seg" :class="{ sel: !appStore.bot }" @click="appStore.bot = false">
                关闭
              </button>
              <button type="button" class="seg" :class="{ sel: appStore.bot }" @click="appStore.bot = true">
                开启
              </button>
            </div>
          </div>

          <div v-if="appStore.mode === 'solo'" class="rule-row">
            <span class="rule-label">追逐幽灵</span>
            <select v-model="appStore.ghost" class="ghost-select">
              <option value="">关闭幽灵</option>
              <option v-for="r in soloReplays" :key="r.file" :value="r.file">
                {{ r.dateText }} · {{ r.trackName }}
              </option>
            </select>
          </div>
        </div>
      </div>

      </div>

      <!-- Launch Footer -->
      <footer class="setup-footer">
        <button
          id="launch"
          type="button"
          class="btn-launch"
          :disabled="!appStore.ready"
          @click="emit('launch')"
        >
          <span>◆</span>
          <span>立即出发</span>
        </button>
        <span class="setup-footer-hint">按 Enter 立即出发 · Esc 返回首页</span>
      </footer>
    </section>

    <!-- Open Right 3D Pilot Showcase Stage: drag to rotate 360°, wheel to zoom, clean click to collapse -->
    <div
      id="setupStage"
      ref="stage"
      class="setup-stage"
      :class="{ dragging }"
      @pointerdown="onStagePointerDown"
      @pointermove="onStagePointerMove"
      @pointerup="onStagePointerUp"
      @pointercancel="onStagePointerCancel"
      @wheel.prevent="onStageWheel"
    >
      <div class="stage-controls">
        <button
          type="button"
          class="stage-thrust"
          :aria-pressed="firing"
          @pointerdown.stop="onThrustPointer"
          @pointerup.stop="hold('pointer', false)"
          @lostpointercapture="hold('pointer', false)"
          @pointercancel.stop="hold('pointer', false)"
          @keydown.space.prevent="hold('space', true)"
          @keyup.space.prevent="hold('space', false)"
          @blur="hold('space', false)"
        >
          <kbd>Shift</kbd>{{ firing ? '推进中' : '按住试飞' }}
        </button>
        <span class="stage-inspect-hint">拖拽旋转 360° · 滚轮缩放 · 点击空白收起</span>
      </div>
    </div>
  </div>
</template>
