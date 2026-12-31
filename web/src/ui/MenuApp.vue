<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import { appStore, type RaceMode } from '../state/appStore'
import { getWorldSpec, type WorldId } from '../../worlds/registry'
import TitleScreen from './TitleScreen.vue'
import RaceSetupModal from './RaceSetupModal.vue'
import SettingsDrawer from './SettingsDrawer.vue'
import ReplayDrawer from './ReplayDrawer.vue'

export interface UiHandlers {
  selectMode: (mode: RaceMode) => void
  selectPilot: (modelId: string) => void
  selectCraft: (craftId: string) => void
  selectTrack: (trackId: string) => void
  selectWorld: (worldId: WorldId) => void
  launch: () => void
  openReplay: (file: string) => void
  setScheme: (mouse: boolean) => void
  setGain: (gain: number) => void
  setAutofire: (auto: boolean) => void
  toggleSound: () => void
  resetDefaults: () => void
}

const props = defineProps<{ handlers: UiHandlers }>()

const worldSpec = computed(() => getWorldSpec(appStore.worldId))

watchEffect(() => {
  const root = document.documentElement
  root.style.setProperty('--primary', worldSpec.value.accent)
  root.style.setProperty('--primary-glow', worldSpec.value.orbGlow)
})
</script>

<template>
  <template v-if="appStore.inMenu">
    <TitleScreen
      v-if="appStore.overlay === 'none'"
      @select-mode="props.handlers.selectMode"
      @open-setup="appStore.overlay = 'setup'"
      @open-replays="appStore.overlay = 'replays'"
      @open-settings="appStore.overlay = 'settings'"
      @select-world="props.handlers.selectWorld"
      @toggle-sound="props.handlers.toggleSound"
    />

    <Transition name="modal-fade">
      <RaceSetupModal
        v-if="appStore.overlay === 'setup'"
        @close="appStore.overlay = 'none'"
        @select-pilot="props.handlers.selectPilot"
        @select-craft="props.handlers.selectCraft"
        @select-track="props.handlers.selectTrack"
        @select-world="props.handlers.selectWorld"
        @launch="props.handlers.launch"
      />
    </Transition>

    <Transition name="drawer-slide">
      <SettingsDrawer
        v-if="appStore.overlay === 'settings'"
        @close="appStore.overlay = 'none'"
        @set-scheme="props.handlers.setScheme"
        @set-gain="props.handlers.setGain"
        @set-autofire="props.handlers.setAutofire"
        @toggle-sound="props.handlers.toggleSound"
        @select-world="props.handlers.selectWorld"
        @reset-defaults="props.handlers.resetDefaults"
      />
    </Transition>

    <Transition name="drawer-slide">
      <ReplayDrawer
        v-if="appStore.overlay === 'replays'"
        @close="appStore.overlay = 'none'"
        @play-replay="props.handlers.openReplay"
      />
    </Transition>
  </template>
</template>
