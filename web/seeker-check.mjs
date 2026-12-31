// Use the three-item host and the arena's seed-zero three-lap recording.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
const url = process.argv[2] || 'http://127.0.0.1:5210'
const b = await chromium.launch({ channel: 'chrome' })
try {
  const page = await b.newPage({ viewport: { width: 1280, height: 720 } })
  page.setDefaultTimeout(12000)
  const errors = [],
    events = []
  let state, gates
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text().slice(0, 1100))
      errors.push(m.text())
    }
  })
  page.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  page.on('websocket', (s) =>
    s.on('framereceived', ({ payload }) => {
      const j = JSON.parse(payload)
      if (j.ready) gates = j.gates
      if (j.error) errors.push(j.error)
      if (j.players) {
        state = j
        events.push(...j.events)
      }
    }),
  )
  const shot = (name) =>
    page.screenshot({
      path: fileURLToPath(new URL('../build-items/' + name + '.jpg', import.meta.url)),
      quality: 92,
    })
  const wait = (t) => page.waitForTimeout(t)
  const seek = async (tick) => {
    await page.locator('#seek').evaluate((el, v) => {
      el.value = v
      el.dispatchEvent(new Event('input'))
    }, tick)
    await wait(275)
    assert.equal(state.tick, tick)
  }
  await page.goto(url + '/?world=event-horizon&track=arc&replay=arsenal-arc-v2.slr')
  await page.waitForFunction(() => +document.querySelector('#seek').max > 500)
  for (const t of [693, 727, 751, 910, 1700, 1780, 1849, 1878, 1907, 2455]) {
    await seek(t)
    await shot('seek' + t)
  }
  await seek(1800)
  for (let i = 0; i < 2; i++) await page.click('#follow')
  await wait(200)
  await shot('warn')
  assert.deepEqual(errors, [])
  if (process.argv[3] === 'worlds') {
    for (const world of ['event-horizon', 'celestial', 'atlantis', 'clockwork', 'evergreen', 'frostheim']) {
      await page.goto(url + '/?world=' + world + '&track=arc&replay=arsenal-arc-v2.slr')
      await page.waitForFunction(() => +document.querySelector('#seek').max > 500)
      await seek(731)
      await shot(world + '-pod')
      await seek(2455)
      assert.ok(state.seekers.some((m) => m.owner === 0))
      await shot(world + '-fire')
      await seek(1780)
      assert.ok(state.inventory[0].warp > 0)
      await shot(world + '-warp')
      await seek(1878)
      assert.ok(state.mines.length)
      await seek(1907)
      await shot(world + '-blast')
      await seek(0)
      assert.equal(state.seekers.length, 0)
      console.log(world, 'OK')
    }
    assert.deepEqual(errors, [])
  } else if (process.argv[3] !== 'replay') {
    await page.goto(url + '/?world=event-horizon&track=horizon-aurora')
    await page.click('#start:enabled')
    await page.click('[data-track="horizon-aurora"]')
    await page.click('#launch')
    await page.mouse.move(640, 360)
    await page.waitForSelector('#seekerSlot:visible')
    events.length = 0
    const start = Date.now()
    let report = false
    const defend = process.argv[3] === 'defend'
    const both=process.argv[3]==='items'
    const played=k=>events.some(e=>e.i===0&&e.kind===k)
    let fired = false,
      pick = false,
      alert = false
    while (Date.now() - start < 35000 && state?.inventory) {
      const p = state.players[0],
        slot = state.inventory[0]
      if (defend && !p.burst && p.fuel >= 8400 && !p.prev_boost) await page.keyboard.press('Shift')
      const desired = !played('warp_in')?9:4
      const next=state.capsules.find(c=>c.item===desired&&c.s>p.s&&c.s-p.s<125)
      const c = (both && next) || (defend && gates?.find((c) => c.s > p.s && c.s - p.s < 86)) || { x: 0, y: 0 }
      const mx = (c.x - p.x) * 13 - p.vx * 4,
        my = (c.y - p.y) * 13 - p.vy * 4
      const d = Math.hypot(mx, my) || 1,
        gain = 17 + Math.min(1, d / 48) * 119
      await page.mouse.move(640 + (mx / d) * gain, 360 - (my / d) * gain)
      if (!pick && p.s > 110) {
        await shot('live')
        pick = true
      }
      if (!alert && state.seekers.some((m) => !m.target && m.freeze >= 0)) {
        await shot('danger')
        console.log('Warning', await page.locator('#threat').textContent())
        alert = true
      }
      if (slot.item === 9 && !slot.warp) {
        await page.mouse.down({ button: 'right' })
        await page.mouse.up({ button: 'right' })
        await wait(220)
        await shot('jump')
      }
      if (slot.item === 4 && slot.canDrop) {
        await page.keyboard.press('Space')
        await wait(120)
        await shot('drop')
      }
      if (slot.target >= 0 && !fired) {
        await shot('armed')
        if (defend) await page.keyboard.press('Space')
        else {
          await page.mouse.down({ button: 'right' })
          await page.mouse.up({ button: 'right' })
        }
        await wait(145)
        await shot('fired')
        fired = events.some((e) => !e.i && e.kind === 'launch')
      }
      if (fired && !report && (await page.isVisible('#salvo'))) {
        console.log('Salvo', await page.locator('#salvo').innerText())
        await shot('result')
        report = true
      }
      if (both ? played('mine_drop')&&played('warp_in') : defend ? alert : fired && report) break
      await wait(16)
    }
    console.log(
      'Live: ',
      events
        .filter(
          (e) =>
            !e.i &&
            ['launch', 'pickup', 'no_lock', 'mine_drop', 'warp_in', 'warp_out', 'warp_wall'].includes(e.kind),
        )
        .map((e) => [e.tick, e.kind]),
      'targeted',
      alert,
    )
    assert.ok(both ? played('mine_drop')&&played('warp_in') : defend ? alert : fired && report)
    assert.deepEqual(errors, [])
  }
} finally {
  await b.close()
}
