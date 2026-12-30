// Vite-only visual regression and resource tests. Scripted cases never join a race.
// node circuit-check.mjs sheet|bench|cycle world[,world]|all case[,case] name width
import { chromium } from 'playwright-core'
import { writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const [
  task = 'sheet',
  which = 'event-horizon',
  cases = 'bend,collar,boost,gate,throat,launch',
  name = 'review',
  size = '1280',
] = process.argv.slice(2)
const dir = fileURLToPath(new URL('../build/circuit-lab/frames/', import.meta.url))
mkdirSync(dir, { recursive: true })
const width = Number(size),
  height = Math.round((width * 9) / 16)
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({ viewport: { width, height } })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  p.on('console', (e) => {
    if (e.type() === 'error') {
      errors.push(e.text())
      console.error(e.text().slice(0, 2000))
    }
  })
  await p.route('**/main.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }))
  await p.route(/\/view\.js(\?.*)?$/, async (r) => {
    const res = await r.fetch()
    await r.fulfill({ response: res, body: (await res.text()) + '\nexport {T,cam,renderer,track,scene};' })
  })
  await p.goto(process.env.STARLINE_URL || 'http://127.0.0.1:5211/')
  await p.exposeFunction('saveFrame', (file, url) =>
    writeFileSync(dir + file + '.jpg', Buffer.from(url.split(',')[1], 'base64')),
  )
  const data = await p.evaluate(
    async ({ which, cases, task, name }) => {
      const v = await import('/view.js'),
        game = await import('/game.js')
      const { WORLD_SPECS } = await import('/worlds/registry.ts')
      await v.loaded
      const worlds = which === 'all' ? WORLD_SPECS.map((w) => w.id) : which.split(',')
      const canvas = v.renderer.domElement,
        gl = v.renderer.getContext()
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ''
      const results = []
      const inputs = cases.split(',')
      const sheet = document.createElement('canvas'),
        pen = sheet.getContext('2d')
      const cols = Math.min(inputs.length, 3),
        rows = Math.ceil(inputs.length / cols)
      sheet.width = cols * 512
      sheet.height = rows * 288 * worlds.length
      const getPilot = (i, s, x, y, speed) => ({
        id: (i + 1) % 8,
        name: game.names[(i + 1) % 8],
        i,
        s,
        x,
        y,
        v: speed,
        vx: 0,
        vy: 0,
        hit: 0,
        done: 0,
        boost: false,
        charge: 0,
        burst: 0,
        burst_mask: 0,
        draft_target: -1,
        draft_ticks: 0,
        draft_used: [],
        trail: [],
        laps: [],
        on_rail: -1,
      })
      async function prepare(key) {
        const track = ['rail', 'riding', 'pad', 'bounce', 'choke', 'roll'].includes(key)
          ? 'chord'
          : key === 'wave'
            ? 'wave'
            : 'arc'
        if (track !== game.track.id) {
          await game.setActiveTrack(track)
          v.rebuildTrack()
        }
        v.clearFX()
        const gate = game.gates[0]
        let s = 230,
          x = 2.5,
          y = -0.75,
          speed = 69,
          combat = false,
          count = 0,
          t = 3.5,
          many = false
        switch (key) {
          case 'collar':
            s = (game.length * 7.44) / 20 - 13
            x = 0
            y = 0
            break
          case 'straight':
            s = 74
            x = 0
            y = 1
            break
          case 'alert':
            combat = true
            s = game.throat + game.spacing - 70
            x = 0
            y = 0
            break
          case 'throat':
            combat = true
            s = game.throat + game.spacing - 25
            x = 0
            y = 0
            break
          case 'inside':
            combat = true
            s = game.throat + game.spacing + 5
            x = 0
            y = 0
            break
          case 'launch':
            s = 0
            t = 0
            speed = 0
            many = true
            count = 2.7
            break
          case 'count':
            s = 0
            t = 0
            speed = 0
            many = true
            count = 0.54
            combat = true
            break
          case 'solo':
            s = 0
            x = 0
            y = 0
            t = 0
            speed = 0
            count = 1.5
            break
          case 'go':
            s = 2
            t = 0.23
            speed = 17
            many = true
            break
          case 'pack':
            s = 515
            speed = 89
            many = true
            break
          case 'gate':
            s = gate.s - 12
            x = gate.x * 0.69
            y = gate.y * 0.69
            break
          case 'perfect':
            s = gate.s + 2
            x = gate.x
            y = gate.y
            speed = 100
            break
          case 'sector':
            s = game.length * 0.25 - 32
            break
          case 'finish':
            s = game.length - 42
            x = -0.7
            break
          case 'lap':
            s = game.length + 3
            x = 0
            y = 0
            speed = 100
            break
          case 'boost':
            s = 255
            speed = 100
            break
          case 'full':
            s = 660
            speed = 115
            break
          case 'graze':
            s = 360
            x = 11.8
            y = 2
            speed = 84
            break
          case 'hit':
            s = 360
            x = 11.8
            y = 3
            speed = 58
            break
          case 'draft':
            s = 415
            speed = 75
            many = true
            break
          case 'pull':
            s = 415
            speed = 75
            many = true
            break
          case 'rail':
            s = game.rails[0].s0 - 30
            break
          case 'riding':
            s = game.rails[0].s0 + 31
            x = 12.45
            y = -2.79
            speed = 85
            break
          case 'roll':
            s = game.rails[0].s1 - 35
            x = 4.45
            y = 11.95
            speed = 85
            break
          case 'pad':
            s = game.rails[1].s0 - 23
            break
          case 'bounce':
            s = game.rails[1].s0 + 12
            x = 11.7
            y = -3
            speed = 98
            break
          case 'choke':
            s = game.throat + game.spacing - 51
            combat = true
            break
        }
        const players = [getPilot(0, s, x, y, speed)],
          me = players[0]
        if (many) {
          players.length = 0
          game.track.grid.forEach(([u, v], i) =>
            players.push(i ? getPilot(i, s + (speed > 20 ? i * 5 : 0), u, v, speed) : me),
          )
          me.x = 0
          me.y = 0
        }
        if (key === 'pull' || key === 'draft') {
          for (let i = 1; i < 5; i++) {
            const q = players[i]
            q.s = s + i * 9 + 10
            q.trail = Array.from({ length: 49 }, (_, j) => ({
              seq: 1,
              tick: 420 - 96 + j * 2,
              s: q.s - 72 + 1.5 * j,
              x: q.x * Math.min(1, Math.max(0, (q.s - s - 72 + 1.5 * j) / (q.s - s))) + (i - 1) * 1.6,
              y: q.y * Math.sin(j * 0.045) * 0.9,
            }))
            if (i === 1) {
              q.trail.forEach((pt) => (pt.y = 0))
            }
          }
          if (key === 'pull') {
            me.draft_target = 1
            me.draft_seq = 1
            me.draft_ticks = 51
          }
        }
        if (['riding', 'roll'].includes(key)) {
          me.rail_attached = true
          me.on_rail = 0
        }
        if (key === 'graze') me.grazing = true
        if (speed >= 98) {
          me.boost = true
          me.burst = 86
          me.burst_mask = key === 'full' ? 3 : 1
        }
        if (key === 'lap') me.laps = [20]
        const g = { players, shots: [], time: t, tick: Math.round(t * 120), combat, rules: 2, focus: 0 }
        const render = (dt) => v.draw(g, dt, 6 + g.time, false, false, count)
        for (let i = 0; i < 5; i++) render(0.07)
        function event(kind, age, other = -1, value = 10) {
          const ev = {
            kind,
            i: 0,
            seq: 1,
            s: me.s - speed * age,
            x: me.x,
            y: me.y,
            tick: g.tick - Math.round(age * 120),
            value,
            other,
          }
          v.trackEvent?.(ev, g)
        }
        if (key === 'hit') event('hit', 0.06, -1, 16)
        if (key === 'boost' || key === 'full') event('burst', 0.085, key === 'full' ? 2 : 0)
        if (key === 'bounce') event('ricochet', 0.05, 1, 21)
        if (key === 'perfect') event('gate', 0.02, 1, 0.05)
        if (key === 'lap') event('lap', 0.03)
        render(0)
        return { render, g }
      }
      function info() {
        const { render, memory, programs } = v.renderer.info
        return { calls: render.calls, tri: render.triangles, ...memory, programs: programs.length }
      }
      for (let rep = 0; rep < (task === 'cycle' ? 4 : 1); rep++) {
        for (const [w, id] of worlds.entries()) {
          v.setWorld(id)
          for (const [i, key] of inputs.entries()) {
            const { render, g } = await prepare(key)
            const entry = { id, key, ...info() }
            if (task === 'bench') {
              const samples = []
              const N = 120
              for (let k = -25; k < N; k++) {
                const start = performance.now()
                g.time += 1 / 60
                g.tick += 2
                for (const player of g.players) player.s += player.v / 60
                render(1 / 60)
                gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
                if (k >= 0) samples.push(performance.now() - start)
              }
              samples.sort((a, b) => a - b)
              entry.ms = [samples[60], samples[114], samples[119]].map((x) => +x.toFixed(2))
            } else if (task !== 'cycle') {
              pen.drawImage(canvas, (i % cols) * 512, (w * rows + Math.floor(i / cols)) * 288, 512, 288)
              await window.saveFrame(name + '-' + id + '-' + key, canvas.toDataURL('image/jpeg', 0.95))
            }
            results.push(entry)
            if (gl.getError() !== gl.NO_ERROR) throw Error('WebGL error: ' + id + key)
          }
        }
      }
      if (task === 'sheet') await window.saveFrame(name, sheet.toDataURL('image/jpeg', 0.94))
      return { results, gpu }
    },
    { which, cases, task, name },
  )
  writeFileSync(dir + name + '.json', JSON.stringify(data, null, 2))
  console.log(data.gpu)
  if (task === 'cycle') {
    const stride = data.results.length / 4
    for (const i of [0, 1, 2, 3]) console.log(data.results[(i + 1) * stride - 1])
    for (let i = stride * 2; i < data.results.length; i++) {
      for (const metric of ['geometries', 'textures', 'programs'])
        assert.equal(data.results[i][metric], data.results[i - stride][metric], metric + ' drift')
    }
  } else if (task === 'bench') console.table(data.results)
  else console.log('Cases', data.results.length, data.results[0])
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
