// Vite-only offline capture. The camera hook exists only inside the review browser.
// node craft-showcase.mjs for contact sheets, add encode for a silent 1080p60 movie.
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
const duo = process.argv.includes('--duo')
const dir = fileURLToPath(
  new URL(duo ? '../build/craft-lab/duo/' : '../build/craft-lab/showcase/', import.meta.url),
)
fs.mkdirSync(dir, { recursive: true })
const preview = process.argv[2] !== 'encode'
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
    console.log(m.text().slice(0, 360))
  })
  p.on('pageerror', (e) => {
    console.log(e)
    errors.push(e.message)
  })
  await p.route('**/main.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }))
  await p.route(/\/view\.js(\?.*)?$/, async (r) => {
    const response = await r.fetch()
    const body = (await response.text()).replace(
      'renderer.render(scene, cam)',
      'globalThis.positionCamera?.(cam,worldSpec,world,flyers);renderer.render(scene, cam)',
    )
    if (!body.includes('globalThis.positionCamera')) throw Error('camera hook')
    await r.fulfill({ response, body: body + '\nexport {T,cam,renderer};' })
  })
  await p.goto(process.env.STARLINE_URL || 'http://127.0.0.1:5211/')
  const stream = dir + 'showcase.h264'
  if (!preview) fs.writeFileSync(stream, '')
  await p.exposeFunction('framesOut', (data) => fs.appendFileSync(stream, Buffer.from(data, 'base64')))
  await p.exposeFunction('sampleOut', (idx, data) =>
    fs.writeFileSync(dir + 'sample-' + idx + '.jpg', Buffer.from(data.split(',')[1], 'base64')),
  )
  const encoded = await p.evaluate(
    async ({ preview, duo }) => {
      const v = await import('/view.js'),
        { T } = v,
        game = await import('/game.js')
      const { CRAFT_LIST: list } = await import('/render/crafts/registry.ts')
      const { findPilot } = await import('/src/state/pilotCatalog.ts')
      await v.loaded
      const cast = duo
        ? [
            ['astra', 'event-horizon', '#ffdc83', -0.24, -0.94, 0],
            ['dsbow', 'clockwork', '#ff9767', -0.93, -1.18, 4],
          ]
        : [
            ['astra', 'event-horizon', '#71ffcf', 0.23, -1.92, 0],
            ['solsun', 'frostheim', '#ffd97b', -0.18, 1.84, 3],
            ['kimistar', 'event-horizon', '#ffcb76', -1.05, -1.85, 5],
            ['neon', 'clockwork', '#ff964a', 2.36, -2.11, 4],
            ['dragonastra', 'celestial', '#77ffe8', -1.02, -2.14, 8],
            ['neonclub', 'atlantis', '#8cfdff', -0.96, -1.84, 7],
            ['qwenhat', 'evergreen', '#ffe197', -0.96, -2.11, 0],
            ['gemini', 'frostheim', '#ffba80', -0.86, -1.86, 10],
            ['dsbow', 'atlantis', '#69e7ff', -1.16, -2.17, 3],
            ['astra', 'event-horizon', '#ffdc83', -0.24, -0.94, 0],
            ['dsbow', 'clockwork', '#ff9767', -0.93, -1.18, 4],
            ['dragonastra', 'celestial', '#7cfadd', -0.96, -1.96, 5],
            ['kimistar', 'evergreen', '#ffa6b9', -0.46, -2.03, 3],
            ['neon', 'event-horizon', '#ff994b', -1.12, -1.87, 0],
            ['gemini', 'atlantis', '#9eeaff', -0.52, -1.83, 7],
          ]
      const W = 1920,
        H = 1080,
        fps = 60,
        N = 270
      const img = document.createElement('canvas')
      img.width = W
      img.height = H
      const pen = img.getContext('2d', { alpha: false })
      const sheet = document.createElement('canvas')
      sheet.width = 1440
      sheet.height = duo ? 540 : 810
      const thumb = sheet.getContext('2d')
      const gl = v.renderer.domElement
      const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
      let encoder,
        frame = 0,
        chunks = [],
        failed,
        bytes = 0,
        outputs = 0
      const flush = async () => {
        if (!chunks.length) return
        const batch = chunks.splice(0)
        const buffer = await new Promise((resolve) => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result.split(',')[1])
          reader.readAsDataURL(new Blob(batch))
        })
        await window.framesOut(buffer)
      }
      if (!preview) {
        encoder = new VideoEncoder({
          output: (c) => {
            const data = new Uint8Array(c.byteLength)
            c.copyTo(data)
            chunks.push(data)
            bytes += c.byteLength
            outputs++
          },
          error: (e) => {
            failed = e.message
          },
        })
        encoder.configure({
          codec: 'avc1.64002a',
          width: W,
          height: H,
          framerate: fps,
          bitrate: 22000000,
          latencyMode: 'quality',
          avc: { format: 'annexb' },
        })
      }
      await document.fonts.ready
      for (let j = 0; j < cast.length; j++) {
        const [model, world, highlight, yaw, angle, index] = cast[j],
          pilot = findPilot('s8-' + model)
        const spec = list[duo ? j + 9 : j]
        const id = pilot.slot
        await v.setPilotSkin(id, pilot.id)
        v.setPilotCraft(id, spec.id)
        v.setWorld(world)
        v.clearFX()
        v.resetPilotPreview()
        const gate = game.gates[index]
        const me = { id, i: 0, x: 0, y: 0, s: 0, v: 0, vx: 0, vy: 0, boost: false, charge: 0, flinch: 0 }
        const g = { time: 0, shots: [], players: [me] }
        let u = 0,
          menu = true,
          t = 0
        const center = new T.Vector3()
        globalThis.positionCamera = (cam, worldSpec, active, flyers) => {
          cam.aspect = W / H
          if (menu) {
            const root = flyers[id].root
            root.rotation.set(
              (spec.previewPitch || 0) + 0.023,
              yaw + (u - 0.5) * (j === 3 ? 1.79 : 0.76),
              0.014,
            )
            const cy = [4, 5, 7, 11, 13].includes(j) ? 1.152 : j === 12 ? 1.62 : j === 14 ? 0.97 : 1.274
            cam.position.set(
              -0.18,
              1.17 + 0.31 * u,
              (j === 14 ? 7.06 : [4, 5, 7, 11, 12].includes(j) ? 6.38 : 5.53) - 0.42 * u,
            )
            center.set(j === 4 || j === 7 ? -0.41 : -0.22, cy, 0)
            cam.up.set(0, 1, 0)
            cam.fov = 38
          } else {
            const f = game.frame(me.s)
            const skip = t < 1.05 ? ease(t / 1.05) : 1
            const turn = ease((t - 0.18) / 2.46)
            const angleNow = angle * (1 - turn) + 0.12 * Math.sin(t * 2.7)
            const d = (j === 0 || j === 1 || j >= 11 ? 6.19 : 5.67) + 0.83 * turn
            const h = j === 7 ? 0.201 : j === 2 || j === 8 ? 0.41 : 0.482
            center.copy(game.pos(f, me.x, me.y + h))
            cam.position
              .copy(center)
              .addScaledVector(f.r, Math.sin(angleNow) * d)
              .addScaledVector(f.t, -Math.cos(angleNow) * d)
              .addScaledVector(f.u, 1.38 + 0.4 * Math.cos(t * 2.11))
            cam.up.copy(f.u)
            center.addScaledVector(f.t, 0.24 + 0.31 * skip)
            cam.fov = 38 + 8.8 * turn
          }
          cam.lookAt(center)
          cam.updateProjectionMatrix()
          cam.updateMatrixWorld()
          if (worldSpec.followSky && active.layers.sky) {
            active.layers.sky.position.copy(cam.position)
            active.root.worldToLocal(active.layers.sky.position)
          }
        }
        for (let n = -18; n < N; n++) {
          if (preview && n > 0 && n % 2 === 1) continue
          const scale = preview ? 2 : 1
          const secs = n / fps
          menu = n < 96
          t = secs - 1.6
          u = ease((secs + 0.22) / 2.06)
          g.time = j * 5 + secs + 2
          if (menu) {
            me.v = 0
            me.s = 0
            me.x = me.y = 0
            me.vx = me.vy = 0
            me.boost = false
          } else {
            const dt = t - 1.39
            me.s = gate.s + dt * 67 + dt * dt * 6.2
            me.v = 67 + dt * 12.4
            me.x = gate.x * 0.79 + Math.sin(dt * 2.51) * 2.35
            me.y = gate.y * 0.8 + Math.sin(dt * 2.28) * 1.15
            me.vx = Math.cos(dt * 2.51) * 5.89
            me.vy = Math.cos(dt * 2.28) * 2.62
            me.boost = t > 0.34 && t < 2.38
            me.charge = dt < 0 ? 0 : Math.max(0, 0.84 - dt)
            if (spec.id === 'cart-404') me.flinch = t < 0.41 ? 0 : Math.max(0, 0.73 - t)
          }
          v.draw(g, (n < 0 ? 1 : scale) / fps, g.time, menu, menu)
          if (n < 0) continue
          pen.drawImage(gl, 0, 0)
          function grad(x, y, z, w, alpha) {
            const g = pen.createLinearGradient(x, y, z, w)
            g.addColorStop(0, 'rgba(3,8,24,' + alpha + ')')
            g.addColorStop(1, 'rgba(3,8,24,0)')
            pen.fillStyle = g
            pen.fillRect(0, 0, W, H)
          }
          grad(0, H, 0, H - 314, 0.89)
          grad(0, 0, 0, 186, 0.68)
          function text(s, x, y, font, spacing, color = '#f7fcff', right = false) {
            pen.font = font
            pen.letterSpacing = spacing + 'px'
            pen.fillStyle = color
            pen.textAlign = right ? 'right' : 'left'
            pen.fillText(s, x, y)
          }
          const font = ' "Segoe UI", "Microsoft YaHei", sans-serif',
            mono = ' Consolas, monospace'
          pen.save()
          pen.fillStyle = highlight
          pen.transform(1, 0, -0.32, 1, 0, 0)
          pen.fillRect(105, 63, 11, 31)
          pen.fillRect(122, 63, 5, 31)
          pen.restore()
          text('STARLINE', 129, 93, 'italic 800 40px' + font, 6)
          text('星轨竞速   /   载具展示', 434, 90, '600 24px' + font, 4, '#c4d3e4')
          text(
            String(j + 1).padStart(2, '0') + '   /   ' + String(cast.length).padStart(2, '0'),
            W - 87,
            93,
            'bold 28px' + mono,
            3,
            highlight,
            true,
          )
          const slide = 1 - ease(n / 22)
          const x = 86 - slide * 40
          pen.globalAlpha = 1 - slide * 0.94
          text(spec.code, x, 883, 'bold 29px' + mono, 6, highlight)
          text(spec.name, x - 4, 976, '800 78px' + font, 4)
          text(spec.tagline, W - 87, 966, '600 29px' + font, 2, '#e6f2fc', true)
          pen.globalAlpha = 1
          for (let k = 0; k < cast.length; k++) {
            const left = 86 + (k * 1761) / cast.length
            pen.fillStyle = k === j ? highlight : 'rgba(212,240,255,.29)'
            pen.fillRect(left, 1012, 1761 / cast.length - 15, k === j ? 5 : 2)
          }
          if ((j === 0 && n < 18) || (j === cast.length - 1 && n >= N - 25)) {
            pen.fillStyle = 'rgba(3,7,18,' + (j === 0 ? 1 - ease(n / 18) : ease((n - N + 25) / 24)) + ')'
            pen.fillRect(0, 0, W, H)
          }
          const ix = (duo || j === 9 || j === 10 ? [56, 130, 192] : [56, 158, 218]).indexOf(n)
          if (ix >= 0) {
            thumb.drawImage(img, ix * 480, (j % 3) * 270, 480, 270)
            if ((j % 3 === 2 || j === cast.length - 1) && ix === 2)
              await window.sampleOut(Math.floor(j / 3), sheet.toDataURL('image/jpeg', 0.93))
          }
          if (encoder) {
            if (failed) throw Error(failed)
            if (encoder.encodeQueueSize > 8)
              await new Promise((resolve) => encoder.addEventListener('dequeue', resolve, { once: true }))
            const vf = new VideoFrame(img, {
              timestamp: Math.round((frame * 1e6) / fps),
              duration: Math.round(1e6 / fps),
            })
            encoder.encode(vf, { keyFrame: n === 0 || n === 96 })
            frame++
            vf.close()
            if (chunks.length > 90) await flush()
          }
        }
        console.log(spec.id, frame, outputs)
      }
      if (encoder) {
        await encoder.flush()
        await flush()
        encoder.close()
        if (outputs !== frame || failed) throw Error(failed || 'lost frames')
        console.log('Encoded bytes', bytes)
        return bytes
      }
    },
    { preview, duo },
  )
  if (!preview && encoded !== fs.statSync(stream).size) throw Error('incomplete stream')
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await browser.close()
}
if (!preview) {
  const movie = dir + 'STARLINE-Crafts.mp4'
  execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-f',
      'h264',
      '-r',
      '60',
      '-i',
      dir + 'showcase.h264',
      '-an',
      '-c:v',
      'copy',
      '-movflags',
      '+faststart',
      movie,
    ],
    { windowsHide: true },
  )
  const frames = execFileSync(
    'ffprobe',
    ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', movie],
    { windowsHide: true, encoding: 'utf8' },
  )
  if (Number(frames) !== (duo ? 540 : 4050)) throw Error('Unexpected frame count ' + frames)
  console.log(movie)
}
