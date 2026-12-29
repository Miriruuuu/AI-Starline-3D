<script setup lang="ts">
import { appStore, type SettingsTab } from '../state/appStore'
import { WORLD_SPECS, type WorldId } from '../../worlds/registry'
import Icons from './Icons.vue'

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'set-scheme', mouse: boolean): void
  (e: 'set-gain', gain: number): void
  (e: 'set-autofire', auto: boolean): void
  (e: 'toggle-sound'): void
  (e: 'select-world', id: WorldId): void
  (e: 'reset-defaults'): void
}>()

const TABS: { id: SettingsTab; label: string }[] = [
  { id: 'controls', label: '操控与手感' },
  { id: 'rules', label: '默认赛制' },
  { id: 'audio', label: '音画与世界' },
]

function setAssist(v: boolean) {
  appStore.assist = v
  localStorage.assist = String(v)
}
</script>

<template>
  <div id="settingsDrawer" class="glass-drawer">
    <div class="drawer-shell">
      <header class="drawer-topbar">
        <div class="drawer-title-group">
          <button type="button" class="btn-back" @click="emit('close')">
            <Icons name="arrow-left" :size="16" />
            <span>返回</span>
          </button>
          <h2 class="drawer-title">设置</h2>
        </div>
        <button type="button" class="btn-text-link" @click="emit('reset-defaults')">
          <Icons name="rotate" :size="14" />
          <span>恢复默认</span>
        </button>
      </header>

      <div class="settings-body">
        <nav class="settings-nav" aria-label="Settings Categories">
          <button
            v-for="t in TABS"
            :key="t.id"
            type="button"
            class="snav-item"
            :class="{ sel: appStore.settingsTab === t.id }"
            @click="appStore.settingsTab = t.id"
          >
            {{ t.label }}
          </button>
        </nav>

        <main class="settings-panels">
          <!-- Controls & Handling -->
          <section v-if="appStore.settingsTab === 'controls'" class="opt-stack">
            <div class="opt-field">
              <span class="opt-label">操控方式（比赛中按 C 键可随时切换）</span>
              <div class="seg-group">
                <button
                  type="button"
                  class="seg"
                  :class="{ sel: appStore.mouse }"
                  @click="emit('set-scheme', true)"
                >
                  鼠标飞行（推荐）
                </button>
                <button
                  type="button"
                  class="seg"
                  :class="{ sel: !appStore.mouse }"
                  @click="emit('set-scheme', false)"
                >
                  键盘 WASD
                </button>
              </div>
            </div>

            <div class="opt-field">
              <div class="slider-top">
                <span class="opt-label">鼠标转向灵敏度（比赛中按 − / + 实时微调）</span>
                <span id="gainVal" class="mono-val">{{ appStore.gain.toFixed(1) }}×</span>
              </div>
              <input
                type="range"
                class="prism-slider"
                min="0.7"
                max="2.5"
                step="0.1"
                :value="appStore.gain"
                @input="emit('set-gain', Number(($event.target as HTMLInputElement).value))"
              />
            </div>

            <div v-if="appStore.rules === 1" class="opt-field">
              <span class="opt-label">战斗模式默认射击方式（仅 v1 原版，比赛中按 V 切换）</span>
              <div class="seg-group">
                <button
                  type="button"
                  class="seg"
                  :class="{ sel: appStore.automatic }"
                  @click="emit('set-autofire', true)"
                >
                  自动间歇齐射
                </button>
                <button
                  type="button"
                  class="seg"
                  :class="{ sel: !appStore.automatic }"
                  @click="emit('set-autofire', false)"
                >
                  手动按 F 开火
                </button>
              </div>
            </div>

            <div class="opt-field">
              <span class="opt-label">键位速览（当前 v{{ appStore.rules }}）</span>
              <div v-if="appStore.rules >= 2" class="keybind-summary">
                <div class="kb-item">
                  <span>截面转向</span>
                  <span><kbd>鼠标</kbd> / <kbd>WASD</kbd></span>
                </div>
                <div class="kb-item">
                  <span>爆发冲刺</span>
                  <span><kbd>左键</kbd> / <kbd>Shift</kbd></span>
                </div>
                <div class="kb-item">
                  <span>使用道具（Battle）</span>
                  <span><kbd>右键</kbd> / <kbd>Space</kbd></span>
                </div>
                <div class="kb-item">
                  <span>切换操控</span>
                  <span><kbd>C</kbd></span>
                </div>
              </div>
              <div v-else class="keybind-summary">
                <div class="kb-item">
                  <span>截面转向</span>
                  <span><kbd>鼠标</kbd> / <kbd>WASD</kbd></span>
                </div>
                <div class="kb-item">
                  <span>超频推进</span>
                  <span><kbd>左键</kbd> / <kbd>Shift</kbd></span>
                </div>
                <div class="kb-item">
                  <span>姿态制动</span>
                  <span><kbd>右键</kbd> / <kbd>Space</kbd></span>
                </div>
                <div class="kb-item">
                  <span>切换操控 / 射击</span>
                  <span><kbd>C</kbd> / <kbd>V</kbd> / <kbd>F</kbd></span>
                </div>
              </div>
            </div>
          </section>

          <!-- Rules -->
          <section v-else-if="appStore.settingsTab === 'rules'" class="opt-stack">
            <div class="opt-field">
              <span class="opt-label">战斗模式追赶辅助（算法标准赛默认关闭，成绩分榜记录）</span>
              <div class="seg-group">
                <button
                  type="button"
                  class="seg"
                  :class="{ sel: appStore.assist }"
                  @click="setAssist(true)"
                >
                  娱乐开启
                </button>
                <button
                  type="button"
                  class="seg"
                  :class="{ sel: !appStore.assist }"
                  @click="setAssist(false)"
                >
                  标准关闭
                </button>
              </div>
            </div>

            <div v-if="appStore.hasBot" class="opt-field">
              <span class="opt-label">外部参考 Bot（由随包 reference_bot.exe 驾驶 2 号位）</span>
              <div class="seg-group">
                <button
                  type="button"
                  class="seg"
                  :class="{ sel: !appStore.bot }"
                  @click="appStore.bot = false"
                >
                  关闭
                </button>
                <button
                  type="button"
                  class="seg"
                  :class="{ sel: appStore.bot }"
                  @click="appStore.bot = true"
                >
                  开启
                </button>
              </div>
            </div>

            <div class="opt-field">
              <span class="opt-label">默认比赛圈数</span>
              <div class="seg-group">
                <button
                  type="button"
                  class="seg"
                  :class="{ sel: appStore.laps === 3 }"
                  @click="appStore.laps = 3"
                >
                  3 圈标准赛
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
          </section>

          <!-- Audio & World -->
          <section v-else class="opt-stack">
            <div class="opt-field">
              <span class="opt-label">游戏音效</span>
              <div class="seg-group">
                <button
                  type="button"
                  class="seg"
                  :class="{ sel: appStore.sound }"
                  @click="!appStore.sound && emit('toggle-sound')"
                >
                  开启
                </button>
                <button
                  type="button"
                  class="seg"
                  :class="{ sel: !appStore.sound }"
                  @click="appStore.sound && emit('toggle-sound')"
                >
                  静音
                </button>
              </div>
            </div>

            <div class="opt-field">
              <span class="opt-label">当前视觉世界场景</span>
              <div class="seg-group" style="flex-wrap: wrap">
                <button
                  v-for="w in WORLD_SPECS"
                  :key="w.id"
                  type="button"
                  class="seg"
                  :class="{ sel: appStore.worldId === w.id }"
                  @click="emit('select-world', w.id)"
                >
                  {{ w.shortEn }} · {{ w.name }}
                </button>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  </div>
</template>
