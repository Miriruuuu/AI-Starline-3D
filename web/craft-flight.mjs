// Real browser and native host. Use a test working directory, not a user's live race.
// node craft-flight.mjs http://127.0.0.1:5216 filename.slr
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const root = process.argv[2] || 'http://127.0.0.1:5216'
const tape = process.argv[3] || 'reference.slr'
const selected = process.argv[4] || 'seraph-wings'
const out = fileURLToPath(
  new URL('../build/craft-lab/flights/' + encodeURIComponent(selected) + '/', import.meta.url),
)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  page.setDefaultTimeout(12000)
  const errors = []
  let state, ready
  page.on('websocket', (socket) => {
    if (!socket.url().endsWith('/race')) return
    socket.on('framereceived', (packet) => {
      const info = JSON.parse(packet.payload)
      if (info.error) errors.push(info.error)
      else if (info.ready) ready = info
      else state = info
    })
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push([r.url(), r.status()])
  })
  const click = (s) => page.click(s)
  const wait = (ms) => page.waitForTimeout(ms)
  const shot = (name) => page.screenshot({ path: out + name + '.jpg', quality: 94 })
  const check = () => assert.deepEqual(errors, [])
  const go = async (path = '') => {
    await page.goto(root + '/' + path)
    await page.waitForSelector(path.includes('replay=') ? '#replay:not([hidden])' : '#start:enabled')
    check()
  }
  await go()
  await click('#start')
  await click('[data-model="s8-astra"]')
  for (const [width, height] of [
    [1024, 768],
    [1211, 730],
    [1280, 720],
    [1366, 768],
    [1600, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    await wait(100)
    const layout = await page.locator('.setup-console').evaluate((el) => ({
      bottom: el.querySelector('#launch').getBoundingClientRect().bottom,
      overflow: [...el.querySelectorAll('.craft-option-top')]
        .filter((c) => c.scrollWidth > c.clientWidth + 1)
        .map((c) => c.textContent),
      thumbs: [...el.querySelectorAll('.craft-thumb')].filter((i) => i.complete && i.naturalWidth > 0).length,
    }))
    assert.ok(layout.bottom <= height, JSON.stringify({ width, height, layout }))
    assert.deepEqual(layout.overflow, [])
    assert.equal(layout.thumbs, 15)
  }
  const list = await page.locator('.craft-option').evaluateAll((buttons) => buttons.map((b) => b.dataset.craft))
  assert.equal(new Set(list).size, 15)
  const firing = () => page.getAttribute('.stage-thrust', 'aria-pressed')
  for (const id of list) {
    await click('[data-craft="' + id + '"]')
    assert.equal(await page.evaluate(() => localStorage['starline.craft']), id)
    await page.keyboard.down('Shift')
    await wait(400)
    assert.equal(await firing(), 'true')
    if (id === selected) await shot(id)
    await page.keyboard.up('Shift')
    assert.equal(await firing(), 'false')
    check()
  }
  await click('[data-craft="' + selected + '"]')
  await wait(600)
  await shot('hangar')
  const hold = await page.locator('.stage-thrust').boundingBox()
  await page.mouse.move(hold.x + 40, hold.y + 10)
  await page.mouse.down()
  await page.mouse.move(1600, 380)
  assert.equal(await firing(), 'true')
  await page.mouse.up()
  assert.equal(await firing(), 'false')
  await page.mouse.move(1100, 470)
  await page.mouse.down()
  await page.mouse.move(1430, 410, { steps: 12 })
  await page.mouse.up()
  await page.mouse.wheel(0, -120)
  await wait(520)
  await shot('turntable')
  await page.keyboard.press('Escape')
  await go()
  await click('#start')
  assert.equal(await page.getAttribute('.craft-option.sel', 'data-craft'), selected)
  await click('#launch')
  await page.mouse.move(960, 540)
  await wait(470)
  assert.equal(ready.config.hero, 1)
  assert.equal(state.players.length, 8)
  assert.equal(new Set(state.players.map((p) => p.x + ',' + p.y)).size, 8)
  await shot('formation')
  await page.waitForFunction(() => +document.querySelector('#v').innerText > 20)
  await page.mouse.down()
  await page.waitForFunction(() => document.querySelector('#state').innerText.includes('超频'))
  for (let i = 0; i < 90; i++) {
    await page.mouse.move(960 + 80 * Math.sin(i * 0.13), 540 + 55 * Math.sin(i * 0.09))
    await wait(28)
    if (i === 15 || i === 70) await shot('race-' + i)
  }
  await page.mouse.up()
  console.log(
    'live metrics',
    await page.evaluate(() => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      const q = (a) => {
        a = a.slice(10).sort((a, b) => a - b)
        return [a.length, ...[0.5, 0.95, 0.99].map((q) => a[Math.floor(q * a.length)])]
      }
      return {
        gpu: gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
        frames: q(window.starlineMetrics.frames),
        ackToDraw: q(window.starlineMetrics.latencies),
      }
    }),
  )
  await page.keyboard.press('Escape')
  await page.getByText('主菜单', { exact: true }).click()
  check()
  await go('?replay=' + encodeURIComponent(tape))
  await page.waitForFunction(() => Number(document.querySelector('#seek').max) > 1000)
  await click('#resume')
  await page.waitForFunction(() => Number(document.querySelector('#seek').value) > 100)
  await click('#resume')
  await wait(100)
  const paused = state.tick
  await wait(250)
  assert.equal(state.tick, paused)
  for (let i = 0; i < 8; i++) {
    await click('#follow')
    await wait(48)
    if (i === 1 || i === 5) await shot('follow-' + i)
  }
  await click('#free')
  await page.mouse.move(780, 405)
  await page.mouse.down()
  await page.mouse.move(953, 435, { steps: 10 })
  await page.mouse.up()
  await click('#rate')
  for (const tick of [901, 23, 720, 484, 110]) {
    await page.locator('#seek').evaluate((el, tick) => {
      el.value = tick
      el.dispatchEvent(new Event('input'))
    }, tick)
    await wait(150)
    assert.equal(state.tick, tick)
  }
  await click('#single')
  await wait(120)
  assert.equal(state.tick, 111)
  await click('#free')
  await click('#resume')
  await page.waitForFunction(() => Number(document.querySelector('#seek').value) > 325)
  await shot('playback')
  await click('#exit')
  await page.waitForSelector('#start:enabled')
  check()
  console.log('15 thumbnails, preview, hot swap, rotation, zoom, 8-pilot race and replay OK')
} finally {
  await browser.close()
}
