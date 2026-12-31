// Run against the built native host. Optional archived recording for a playback smoke test.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const url = process.argv[2] || 'http://127.0.0.1:5210'
const { tracks, archived } = await (await fetch(url + '/api/list')).json()
const ids = tracks.map(t => t.id)
assert.equal(new Set(tracks.map(t => t.world)).size, ids.length)
assert.ok(archived.every(t => !ids.includes(t.id)))
const b = await chromium.launch({ channel: 'chrome' })
try {
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.setDefaultTimeout(12000)
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if(m.type()==='error') errors.push(m.text()) })
  const selected = async id => page.locator('.track-card.sel[data-track="'+id+'"]').waitFor()
  await page.goto(url)
  await page.click('#start:enabled')
  assert.deepEqual(await page.locator('[data-track]').evaluateAll(list=>list.map(el=>el.dataset.track)),ids)
  await selected(ids[0])
  for (const t of tracks) {
    await page.click('[data-track="'+t.id+'"]')
    await selected(t.id)
    await page.locator('.world-option.sel[data-world="'+t.world+'"]').waitFor()
  }
  await page.click('.world-option[data-world="frostheim"]')
  await selected(ids.at(-1))
  await page.reload()
  await page.click('#start:enabled')
  await selected(ids.at(-1))
  await page.locator('.world-option.sel[data-world="frostheim"]').waitFor()
  await page.goto(url+'/?track=frostheim-drift')
  await page.click('#start:enabled')
  await selected('frostheim-waltz')
  await page.goto(url+'/?track=atlantis-abyss')
  await page.click('#start:enabled')
  await selected('atlantis-poseidon')
  await page.goto(url+'/')
  await page.click('.world-chip[data-world="celestial"]')
  await page.click('#start:enabled')
  await selected('celestial-dragon')
  if(process.argv[3]){
    await page.goto(url+'/?track=celestial-stairway&replay='+encodeURIComponent(process.argv[3]))
    await page.waitForFunction(()=>+document.querySelector('#seek').max>500)
    await page.click('#exit')
    await page.click('#start:enabled')
    await selected('celestial-dragon')
  }
  assert.deepEqual(errors,[])
  console.log('OK',ids,archived.length,'archived')
} finally {await b.close()}
