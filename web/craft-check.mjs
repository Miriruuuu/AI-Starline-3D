// Deterministic art review on a running Vite instance. No socket, save or input events.
// node craft-check.mjs sheet [all|1,2] [menu,side,back,boost,...] [name] [model] [world]
import { chromium } from 'playwright-core'
import { writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
const dir = fileURLToPath(new URL('../build/craft-lab/', import.meta.url))
mkdirSync(dir, { recursive: true })
const [
  task = 'sheet',
  ids = 'all',
  poses = 'menu,side,back,boost',
  name = 'review',
  model = 's8-astra',
  world = 'event-horizon',
] = process.argv.slice(2)
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await b.newPage({ viewport: { width: 1600, height: 1000 } })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) console.error(m.text().slice(0, 1500))
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/main.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }))
  // Expose inspection handles only in this test process.
  await page.route(/\/view\.js(\?.*)?$/, async (r) => {
    const response = await r.fetch()
    await r.fulfill({
      response,
      body:
        (await response.text()) + '\nexport {T,scene,cam,renderer,flyers,swapFlyerCraft,particles,ribbons};',
    })
  })
  await page.goto(process.env.STARLINE_URL || 'http://127.0.0.1:5211/')
  await page.evaluate(
    async ({ world, model }) => {
      const v = await import('/view.js')
      const { CRAFT_LIST: list } = await import('/render/crafts/registry.ts')
      const game = await import('/game.js')
      await v.loaded
      v.setWorld(world)
      await v.setPilotSkin(1, model)
      const me = { id: 1, i: 0, s: 60, v: 68, vx: 2, vy: 0, x: 0, y: 0, boost: true }
      const g = { players: [me], shots: [], time: 3 }
      const c = v.renderer.domElement
      function pose(id, key) {
        const angle = { menu: 0, side: 1.57, back: 3.14, other: -1.57, quarter: 2.36, three: -0.75, trial: 0 }
        const menu = Object.hasOwn(angle, key)
        const spec = list[id - 1]
        const gate = key === 'gate'
        const bend = key === 'left' || key === 'right'
        const boost = !menu && !['idle', 'coast', 'stop'].includes(key)
        v.setPilotCraft(1, spec.id)
        v.clearFX()
        v.resetPilotPreview()
        if (key === 'trial') v.previewThrust(true)
        v.rotatePilotPreview((angle[key] || 0) / 0.011)
        g.combat = key === 'tight'
        Object.assign(me, {
          v: menu || key === 'idle' ? 0 : boost ? 68 : 49,
          vx: bend ? (key === 'left' ? -14 : 14) : menu ? 0 : 2,
          vy: bend ? 5 : 0,
          brake: key === 'stop',
          flinch: key === 'hit' ? 0.13 : 0,
        })
        const frames = key === 'trial' ? 42 : menu ? 10 : 21
        for (let k = 0; k < frames; k++) {
          me.s = (g.combat ? game.throat : 62) + ((k + 1 - frames) * me.v) / 60
          me.boost = boost && k >= 4
          me.charge = gate && k >= 13 ? 0.84 - (k - 13) / 60 : 0
          g.time = 3 + (k + 1 - frames) / 60
          v.draw(g, k === 0 ? 0.1 : 1 / 60, g.time, menu, menu)
        }
        if (['profile', 'nose', 'port', 'tail'].includes(key)) {
          const f = game.frame(me.s),
            target = f.c.clone().addScaledVector(f.u, 0.34)
          const angle = { profile: 1.57, nose: 0.52, port: -1.57, tail: 2.52 }[key]
          v.cam.position
            .copy(target)
            .addScaledVector(f.r, Math.sin(angle) * 6.52)
            .addScaledVector(f.t, Math.cos(angle) * 6.52)
            .addScaledVector(f.u, 0.84)
          v.cam.fov = 47
          v.cam.lookAt(target)
          v.cam.updateProjectionMatrix()
          v.renderer.render(v.scene, v.cam)
          return 'orbit'
        }
        return menu
      }
      globalThis.lab = { v, list, game, me, g, c, pose }
    },
    { model, world },
  )
  async function save(file, data) {
    writeFileSync(dir + file + '.jpg', Buffer.from(data.split(',')[1], 'base64'))
  }
  if (task === 'sheet' || task === 'full') {
    const variants = poses.split(',')
    const indexes =
      ids === 'all' ? await page.evaluate(() => lab.list.map((_, i) => i + 1)) : ids.split(',').map(Number)
    const tiles = indexes.flatMap((id) => variants.map((key) => [id, key]))
    const cols = variants.length === 1 ? Math.min(3, indexes.length) : variants.length
    const size = Number(process.env.TILE || 395)
    const data = await page.evaluate(
      ({ tiles, cols, size, task }) => {
        const { c, pose } = lab
        const o = document.createElement('canvas'),
          ctx = o.getContext('2d')
        o.width = task === 'full' ? c.width : cols * size
        o.height = task === 'full' ? c.height : Math.ceil(tiles.length / cols) * size
        for (const [i, [id, key]] of tiles.entries()) {
          const menu = pose(id, key)
          const w = menu ? 852 : 424
          if (task === 'full') ctx.drawImage(c, 0, 0)
          else
            ctx.drawImage(
              c,
              (menu === 'orbit' ? 800 : menu ? 1146 : 800) - w / 2,
              (menu === 'orbit' ? 500 : menu ? 542 : 664) - w / 2,
              w,
              w,
              (i % cols) * size,
              Math.floor(i / cols) * size,
              size,
              size,
            )
        }
        return o.toDataURL('image/jpeg', 0.96)
      },
      { tiles, cols, size, task },
    )
    await save(name, data)
  }
  if (task === 'icons') {
    const icons = await page.evaluate(async () => {
      const {
        v: { T },
        list,
      } = lab
      const { createCraft } = await import('/render/crafts/registry.ts')
      const stage = new T.Scene()
      const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
      renderer.setSize(216, 128)
      const angles = [
        [3.25, 0.1],
        [3.24, 0.24],
        [-1.23, 0.33],
        [2.76, 0.15],
        [-1.16, 0.6],
        [-1.04, 0.43],
        [-1.18, 0.24],
        [-0.91, 0.57],
        [-1.28, 0.14],
        [-0.19, 0.08],
        [-0.96, 0.28],
        [-1.1, 0.19],
        [-0.35, 0.44],
        [-1.14, 0.22],
        [-0.36, 0.14],
      ]
      const icons = []
      for (const [i, s] of list.entries()) {
        const rig = createCraft(s.id, 0x5af7ff)
        stage.add(rig.group)
        rig.update({
          menu: true,
          dt: 0.016,
          time: 1.2,
          pilotId: 1,
          speed: 0,
          charge: 0,
          flinch: 0,
          vx: 0,
          vy: 0,
        })
        const [y, x] = angles[i]
        rig.group.rotation.set(x, y, i === 4 || i === 5 ? 0.19 : 0)
        const box = new T.Box3().setFromObject(rig.group, true)
        const center = box.getCenter(new T.Vector3()),
          size = box.getSize(new T.Vector3())
        const r = 216 / 128,
          d = 0.53 * Math.max(size.x / r, size.y)
        const camera = new T.OrthographicCamera(-d * r, d * r, d, -d, 0.1, 20)
        camera.position.copy(center)
        camera.position.z += 8
        renderer.render(stage, camera)
        icons.push([s.id, renderer.domElement.toDataURL()])
        rig.dispose()
      }
      renderer.dispose()
      return icons
    })
    const out = fileURLToPath(new URL('./public/crafts/', import.meta.url))
    mkdirSync(out, { recursive: true })
    for (const [id, data] of icons) writeFileSync(out + id + '.png', Buffer.from(data.split(',')[1], 'base64'))
  }
  if (task === 'bench') {
    const metrics = await page.evaluate(
      async ({ ids, poses }) => {
        const { v, list, game, me, g, c } = lab
        const gl = c.getContext('webgl2')
        g.combat = true
        g.players = Array.from({ length: 8 }, (_, i) => ({
          ...me,
          i,
          id: i,
          x: ((i % 4) - 1.5) * 1.72,
          y: i < 4 ? -1.6 : 1.6,
          name: game.names[i],
        }))
        const choices = ids === 'all' ? [2, 1, 3, 4, 5, 6, 7, 9] : ids.split(',').map(Number)
        g.players.forEach((p, i) => v.swapFlyerCraft(i, list[choices[i % choices.length] - 1].id))
        const counters = [],
          times = []
        let previous
        for (let n = 0; n < Number(poses); n++) {
          const now = await new Promise(requestAnimationFrame)
          g.time = 3 + n / 60
          for (const p of g.players) {
            p.s = 48 + n * 0.98 + p.i * 0.91
            p.boost = n % 90 < 68
            p.charge = Math.max(0, 0.84 - (n % 120) / 60)
            p.vx = 6 * Math.sin(n * 0.06 + p.i)
          }
          v.draw(g, 1 / 60, g.time, false, false)
          if (n > 24) {
            times.push(now - previous)
            counters.push({ ...v.renderer.info.render })
          }
          previous = now
        }
        const stat = (a) => {
          a.sort((a, b) => a - b)
          return [0.5, 0.95, 0.99].map((q) => a[Math.floor(q * a.length)])
        }
        return {
          gpu: gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
          samples: times.length,
          frameMs: stat(times),
          calls: stat(counters.map((c) => c.calls)),
          triangles: stat(counters.map((c) => c.triangles)),
          memory: v.renderer.info.memory,
        }
      },
      { ids, poses },
    )
    console.log(JSON.stringify(metrics))
    writeFileSync(dir + name + '.json', JSON.stringify(metrics, null, 2))
  }
  if (task === 'sweep') {
    await page.setViewportSize({ width: 820, height: 500 })
    const report = await page.evaluate(async () => {
      const { v, list, g, me } = lab,
        { T } = v
      const { allPilots } = await import('/src/state/pilotCatalog.ts')
      const { craftForPilot } = await import('/render/crafts/registry.ts')
      const check = (x, why) => {
        if (!x) throw Error(why)
      }
      for (let slot = 0; slot < 8; slot++)
        for (const s of list) {
          const all = Array.from({ length: 8 }, (_, id) => craftForPilot(id, slot, s.id))
          check(new Set(all).size === 8 && all[slot] === s.id, 'duplicate grid')
        }
      let samples = 0,
        stages = 0,
        maxGap = 0,
        maxMotion = 0,
        maxGrip = 0
      const cycles = [],
        worst = {},
        jetStats = {}
      const { renderer, flyers, particles, ribbons } = v
      const gl = renderer.getContext()
      let time = 1
      function frame(menu) {
        time += 1 / 45
        g.time = time
        const state = JSON.stringify(g)
        v.draw(g, 1 / 45, time, menu, menu)
        check(JSON.stringify(g) === state, 'race mutation')
        check(gl.getError() === gl.NO_ERROR, 'GL error')
        stages++
      }
      const pilot = flyers[1]
      const world = new T.Vector3(),
        socket = new T.Vector3(),
        b = new T.Vector3()
      const inspect = () => {
        const craft = pilot.craft,
          skin = pilot.skin
        const desc = skin.key + '/' + craft.spec.id
        pilot.root.traverse((o) => {
          check(o.matrixWorld.elements.every(Number.isFinite), desc + ' invalid transform')
        })
        let index = 0
        for (const t of craft.tails) {
          const trace = ribbons.traces.get(t)
          if (!trace || trace.count < 2) continue
          socket.setFromMatrixPosition(t.anchor.matrixWorld)
          world.fromBufferAttribute(ribbons.pos, index)
          world.lerp(b.fromBufferAttribute(ribbons.pos, index + 1), 0.5)
          maxGap = Math.max(maxGap, world.distanceTo(socket))
          check(maxGap < 0.0001, desc + ' detached trail ' + maxGap)
          for (let j = 0; j < trace.count; j++) {
            index += 2
            if ((me.s - trace.data[j].s) / t.length >= 1 || (time - trace.data[j].age) / 0.4 >= 1) break
          }
        }
        check(index === ribbons.vertex, desc + ' ribbon ranges')
        const coord = particles.sparks.motion
        for (let i = 0; i < particles.sparks.g.instanceCount; i++) {
          const speed = world.fromBufferAttribute(coord, i).length()
          check(Number.isFinite(speed) && speed < 160, desc + ' particle speed')
          maxMotion = Math.max(maxMotion, speed)
        }
        const { pieces: p } = skin
        if (
          craft.spec.pose === 'broom_sit' ||
          craft.spec.id === 'paper-glider' ||
          ['cart-404', 'zero', 'jade-long', 'sakura'].includes(craft.spec.id)
        ) {
          const local = new T.Matrix4().copy(craft.group.children[0].matrixWorld).invert()
          const targets =
            craft.spec.id === 'sakura'
              ? [['A', [0, 0, 0]]]
              : craft.spec.id === 'zero'
                ? [
                    ['A', [0.304, 0.979, 0.354]],
                    ['B', [-0.304, 0.979, 0.354]],
                  ]
                : craft.spec.id === 'jade-long'
                  ? [
                      ['A', [0.242, 0.556, 0.283]],
                      ['B', [-0.242, 0.556, 0.283]],
                    ]
                  : craft.spec.id === 'cart-404'
                    ? [
                        ['A', [0.257, 1.16, 0.27]],
                        ['B', [-0.257, 1.16, 0.27]],
                      ]
                    : craft.spec.pose === 'broom_sit'
                      ? [['B', craft.spec.id === 'turbo-fish' ? [0.12, 0.627, 0.41] : [0.098, 0.296, 0.41]]]
                      : [
                          ['A', [0.18, 0.148, 0.538]],
                          ['B', [-0.18, 0.148, 0.538]],
                        ]
          for (const [side, target] of targets) {
            const arm = p['arm' + side],
              elbow = p['elbow' + side]
            const error = world
              .set(0, (-arm.foreLength * 5.14) / 6, 0)
              .applyMatrix4(elbow.matrixWorld)
              .applyMatrix4(local)
              .distanceTo(socket.set(...target))
            maxGrip = Math.max(maxGrip, error)
            check(error < 0.002, desc + ' detached hand ' + error)
            if (!worst[craft.spec.id] || error > worst[craft.spec.id].error)
              worst[craft.spec.id] = { pilot: skin.key, error }
          }
        }
        samples++
      }
      for (const { id } of allPilots) {
        await v.setPilotSkin(1, id)
        for (const [i, s] of list.entries()) {
          v.setPilotCraft(1, s.id)
          v.clearFX()
          Object.assign(me, { s: 51, boost: false, charge: 0, v: 0, vy: 0, vx: 0 })
          frame(true)
          check(!ribbons.mesh.visible, 'ribbon in idle')
          if (i >= 11) inspect()
          Object.assign(me, { s: 54, v: 71, vx: 12, vy: -9 })
          frame(false)
          me.boost = true
          me.s += 1.5
          frame(false)
          check(pilot.craft.ignite, s.id + ' ignition not detected')
          me.charge = 0.84
          me.s += 1.5
          frame(false)
          check(pilot.craft.passed, s.id + ' missed ring')
          inspect()
          if (s.id === 'cart-404') {
            me.bumps = 1
            frame(false)
            check(pilot.craft.contact > 0.31, 'missed cart collision')
            me.bumps = 0
          }
          if (i >= 11) {
            for (let j = 0; j < 10; j++) {
              me.s += 1.5
              me.charge -= 1 / 45
              frame(false)
            }
            inspect()
          }
          check(particles.sparks.g.instanceCount > 0, 'no dust ' + s.id)
          jetStats[s.id] = particles.sparks.g.instanceCount
          if (i === 8) {
            me.s += 1.5
            me.boost = false
            me.charge = 0
            frame(false)
            check(pilot.craft.release, 'no thrust release')
          }
        }
      }
      await v.setPilotSkin(1, 's8-astra')
      for (const s of list) {
        v.setPilotCraft(1, s.id)
        v.clearFX()
        Object.assign(me, { s: 18, x: 12.74, y: 0, v: 49, boost: false, charge: 0 })
        frame(false)
        check(pilot.craft.fold > 0.98, s.id + ' did not react to wall')
        const phase = pilot.craft.phase
        v.draw(g, 0, time, false, false)
        check(phase === pilot.craft.phase, s.id + ' moved on pause')
        me.x = 0
      }
      for (let n = 0; n < 6; n++) {
        for (const s of list) {
          v.setPilotCraft(1, s.id)
          frame(true)
        }
        cycles.push({ ...renderer.info.memory, programs: renderer.info.programs.length })
      }
      check(
        cycles.slice(-4).every((c) => JSON.stringify(c) === JSON.stringify(cycles.at(-1))),
        'resource growth',
      )
      v.clearFX()
      check(!particles.sparks.g.instanceCount, 'stale particles')
      frame(false)
      check(!ribbons.mesh.visible, 'trail after seek')
      return { samples, stages, maxGap, maxMotion, maxGrip, worst, cycles, jetStats }
    })
    console.log(JSON.stringify(report))
    writeFileSync(dir + name + '.json', JSON.stringify(report, null, 2))
  }
  assert.deepEqual(errors, [])
  console.log(task, name, 'ok')
} finally {
  await b.close()
}
