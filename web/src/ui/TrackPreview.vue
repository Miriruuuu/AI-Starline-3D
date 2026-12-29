<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { fetchTrackData } from '../../game'

const props = defineProps<{
  trackId: string
  accent?: string
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)

async function renderPreview() {
  const canvas = canvasRef.value
  if (!canvas) return
  const data = await fetchTrackData(props.trackId)
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const w = canvas.width
  const h = canvas.height
  ctx.clearRect(0, 0, w, h)

  const xs = data.nodes.map((n: any) => n.c.x)
  const ys = data.nodes.map((n: any) => n.c.y)
  const zs = data.nodes.map((n: any) => n.c.z)
  const maxSpan = Math.max(
    Math.max(...xs) - Math.min(...xs),
    Math.max(...zs) - Math.min(...zs),
    1,
  )
  const scaleXZ = (w - 46) / maxSpan
  const scaleY = (h * 0.34) / Math.max(Math.max(...ys) - Math.min(...ys), 40)

  const cx = w * 0.54
  const views: { axis: 'z' | 'y'; cy: number; label: string; sy: number }[] = [
    { axis: 'z', cy: h * 0.34, label: '俯视', sy: scaleXZ * 0.42 },
    { axis: 'y', cy: h * 0.8, label: '侧视', sy: -scaleY * 0.78 },
  ]

  for (const v of views) {
    ctx.beginPath()
    for (let i = 0; i < data.nodes.length; i++) {
      const c = data.nodes[i].c
      const px = cx + c.x * scaleXZ * 0.42
      const py = v.cy + c[v.axis] * v.sy
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.strokeStyle = props.accent || '#68f6ff'
    ctx.lineWidth = 2.4
    ctx.stroke()

    for (const gate of data.gates) {
      const idx = Math.floor((gate.s / data.length) * data.nodes.length) % data.nodes.length
      const c = data.nodes[idx].c
      const px = cx + c.x * scaleXZ * 0.42
      const py = v.cy + c[v.axis] * v.sy
      ctx.fillStyle = '#ffd76a'
      ctx.beginPath()
      ctx.arc(px, py, 2.7, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.fillStyle = 'rgba(210, 236, 255, 0.72)'
    ctx.font = '600 12px "Microsoft YaHei", sans-serif'
    ctx.fillText(v.label, 8, v.cy + 4)
  }
}

onMounted(renderPreview)
watch(() => [props.trackId, props.accent], renderPreview)
</script>

<template>
  <canvas ref="canvasRef" class="track-preview-canvas" width="440" height="312" />
</template>
