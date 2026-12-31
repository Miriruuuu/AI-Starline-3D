// Black-box native-host flight checks. Use only a test directory with its own replays.
// node circuit-flight.mjs http://127.0.0.1:5227 [live|replay|both] [world|all]
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const [url = 'http://127.0.0.1:5227', task = 'both', selected = 'event-horizon'] = process.argv.slice(2)
const dir = fileURLToPath(new URL('../build/circuit-lab/flights/', import.meta.url))
mkdirSync(dir, { recursive: true })
const worlds = ['event-horizon', 'clockwork', 'atlantis', 'celestial', 'frostheim', 'evergreen']
const b = await chromium.launch({ channel: 'chrome' })
try {
  const page = await b.newPage({ viewport: { width: 1600, height: 900 } })
  page.setDefaultTimeout(11000)
  let state, ready
  const errors = [],
    results = []
  const click = (selector) => page.click(selector)
  const wait = (ms) => page.waitForTimeout(ms)
  const shot = (key) => page.screenshot({ path: dir + key + '.jpg', quality: 94 })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (e) => {
    if (e.type() === 'error') {
      errors.push(e.text())
      console.error(e.text().slice(0, 850))
    }
  })
  page.on('websocket', (socket) =>
    socket.on('framereceived', ({ payload }) => {
      const j = JSON.parse(payload)
      if (j.error) {
        errors.push(j.error)
        console.log(j.error)
      } else if (j.ready) ready = j
      else state = j
    }),
  )
  const list = selected === 'all' ? worlds : selected.split(',')
  if (task !== 'replay') {
    await page.goto(url + '/')
    await page.waitForSelector('#start:enabled')
    const { tracks } = await (await page.request.get(url + '/api/list')).json()
    for (const id of list) {
      const ix = worlds.indexOf(id)
      const track = (tracks.find((t) => t.world === id) || tracks[0]).id,
        mode = ['battle', 'classic', 'solo'][ix % 3]
      await click('.world-chip[data-world="' + id + '"]')
      await click('.mode-blade[data-mode="' + mode + '"]')
      await click('#start')
      await click('[data-model="s8-astra"]')
      await click('[data-craft="zero"]')
      await click('[data-track="' + track + '"]')
      await wait(200)
      await click('.world-option[data-world="' + id + '"]')
      await click('#launch')
      await page.mouse.move(800, 450)
      await page.waitForFunction(() => document.querySelector('#notice').innerText.includes('操控'))
      await wait(275)
      await shot(id + '-grid')
      assert.equal(ready.track, track)
      assert.equal(ready.config.mode, mode)
      assert.equal(ready.config.rules, 2)
      assert.equal(state.players.length, mode === 'solo' ? 1 : 8)
      await page.waitForFunction(() => +document.querySelector('#v').innerText > 10)
      await page.mouse.click(800, 450)
      await page.waitForFunction(
        () =>
          document.querySelector('#state').innerText.includes('冲刺') ||
          document.querySelector('#state').innerText.includes('叠加'),
      )
      await wait(265)
      await shot(id + '-boost')
      for (let i = 0; i < 68; i++) {
        await page.mouse.move(800 + Math.sin(i * 0.094) * 115, 450 + Math.sin(i * 0.144) * 63)
        if (i === 32) await page.mouse.click(875, 425)
        await wait(35)
        if (i === 16 || i === 66) await shot(id + '-flight' + i)
      }
      const metrics = await page.evaluate(() => {
        const data = window.starlineMetrics
        const stat = (arr) => {
          const values = arr.slice().sort((a, b) => a - b)
          arr.length = 0
          return [0.5, 0.95, 0.99].map((q) => +values[Math.floor(q * values.length)]?.toFixed(2))
        }
        return { frame: stat(data.frames), ack: stat(data.latencies) }
      })
      results.push({ id, track, mode, tick: state.tick, ...metrics })
      console.log(results.at(-1))
      await page.keyboard.press('Escape')
      await page.getByText('主菜单', { exact: true }).click()
      assert.deepEqual(errors, [])
    }
  }
  if (task !== 'live') {
    for (const [i, id] of list.entries()) {
      const track = ['arc', 'wave', 'chord'][i % 3]
      const mode = i % 2 ? 'classic' : 'battle'
      const file = track + '-' + mode + '-v2.slr'
      await page.goto(url + '/?track=' + track + '&world=' + id + '&replay=' + file)
      await page.waitForFunction(() => +document.querySelector('#seek').max > 500)
      assert.equal(ready.track, track)
      assert.equal(state.players.length, 8)
      const seek = async (tick) => {
        await page.locator('#seek').evaluate((el, val) => {
          el.value = val
          el.dispatchEvent(new Event('input'))
        }, tick)
        await wait(250)
        assert.equal(state.tick, tick)
      }
      for (const tick of [123, 490, 330, 1340, 0, 841]) {
        await seek(tick)
        if ([123, 490, 841].includes(tick)) await shot(id + '-seek' + tick)
      }
      await click('#single')
      await wait(160)
      assert.equal(state.tick, 842)
      await click('#follow')
      await click('#free')
      await page.mouse.move(460, 325)
      await page.mouse.down()
      await page.mouse.move(585, 384, { steps: 7 })
      await page.mouse.up()
      await click('#free')
      await click('#resume')
      await wait(270)
      assert.ok(state.tick > 842)
      await click('#resume')
      await wait(200)
      assert.ok(state.paused)
      await seek(state.total)
      await click('#exit')
      console.log(id, file, 'seek / step / follow / orbit / end OK')
      assert.deepEqual(errors, [])
    }
  }
  if (results.length) writeFileSync(dir + 'stats-' + selected + '.json', JSON.stringify(results, null, 2))
} finally {
  await b.close()
}
