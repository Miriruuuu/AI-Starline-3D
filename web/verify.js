import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const base = process.argv[2] || 'http://127.0.0.1:5210'
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } })
  const errors = []
  p.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  let ready, latest
  p.on('websocket', (ws) =>
    ws.on('framereceived', (e) => {
      const j = JSON.parse(e.payload)
      if (j.ready) ready = j
      else latest = j
      if (j.error) console.error(j.error)
    }),
  )
  const go = async (path) => {
    await p.goto(base + path)
    await p.waitForSelector('#start:enabled', { state: 'attached' })
  }
  const click = (s) => p.click('#' + s)
  await go('/?replay=reference.slr')
  await p.waitForFunction(() => document.querySelector('#seek').max > 1000)
  await click('resume')
  await p.waitForFunction(() => document.querySelector('#seek').value > 40)
  await click('resume')
  await click('follow')
  await click('free')
  await click('rate')
  await p.locator('#seek').evaluate((el) => {
    el.value = 1432
    el.dispatchEvent(new Event('input'))
  })
  await p.waitForFunction(() => document.querySelector('#stamp').innerText.includes('0:11.93'))
  await click('single')
  await p.waitForTimeout(200)
  assert.equal(latest.tick, 1433)
  await click('free')
  await click('exit')
  await p.locator('#external button').click()
  await click('start')
  await p.waitForFunction(() => Number(document.querySelector('#v').innerText) > 40)
  console.log('external', ready.roster[1])
  assert.equal(ready.roster[1].pilot, 'reference_bot.exe')
  console.log(
    await p.evaluate(() => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    }),
  )
  for (let i = 0; i < 150; i++) {
    await p.mouse.move(960 + Math.sin(i / 9) * 90, 540 + 60 * Math.cos(i / 8))
    await p.waitForTimeout(36)
  }
  console.log(
    await p.evaluate(() =>
      Object.fromEntries(
        Object.entries(window.starlineMetrics).map(([k, a]) => {
          a = a.slice(5).sort((x, y) => x - y)
          return [
            k,
            [
              a.length,
              ...[0.5, 0.95, 0.99].map((q) => a[Math.floor(a.length * q)]),
              a.filter((x) => x > 50).length,
            ],
          ]
        }),
      ),
    ),
  )
  await go('/?track=wave&practice')
  await click('mode')
  await click('mode')
  await click('start')
  await p.mouse.move(960, 540)
  await p.mouse.down()
  await p.waitForSelector('#panel button', { timeout: 95000 })
  await p.mouse.up()
  assert.ok(latest.file, JSON.stringify(latest).slice(0, 120))
  console.log(latest.file)
  const file = latest.file
  await go('/?track=wave')
  await click('mode')
  await click('mode')
  await p.selectOption('#ghostList select', file)
  await click('start')
  await p.waitForFunction(() => Number(document.querySelector('#v').innerText) > 50)
  assert.ok(latest.ghost)
  console.log('ghost', latest.ghost)
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
