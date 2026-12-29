<script setup lang="ts">
import { computed } from 'vue'
import { appStore, parseReplayFile } from '../state/appStore'
import Icons from './Icons.vue'

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'play-replay', file: string): void
}>()

const items = computed(() => appStore.files.map(parseReplayFile))
</script>

<template>
  <div id="replayDrawer" class="glass-drawer">
    <div class="drawer-shell">
      <header class="drawer-topbar">
        <div class="drawer-title-group">
          <button type="button" class="btn-back" @click="emit('close')">
            <Icons name="arrow-left" :size="16" />
            <span>返回</span>
          </button>
          <h2 class="drawer-title">回放列表</h2>
        </div>
        <span class="drawer-meta">共 {{ items.length }} 场本地 .slr 录像</span>
      </header>

      <div class="replay-list-body">
        <div v-if="items.length === 0" class="replay-empty">
          尚未生成比赛录像。完成任意一场比赛后将自动保存在本地 replays 目录。
        </div>

        <div v-else class="replay-list">
          <div v-for="item in items" :key="item.file" class="replay-row">
            <span class="replay-mode-pill" :class="item.mode">
              {{ item.modeLabel }} · v{{ item.rules }}
            </span>
            <span class="replay-track-name">{{ item.trackName }}</span>
            <span class="replay-meta">{{ item.dateText }} · {{ item.file }}</span>
            <div class="replay-row-actions">
              <button
                type="button"
                class="btn-replay-play"
                @click="emit('play-replay', item.file)"
              >
                <Icons name="play" :size="13" />
                <span>播放</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
