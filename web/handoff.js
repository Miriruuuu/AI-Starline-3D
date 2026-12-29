import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
const page=await b.newPage()
const base=process.argv[2]||'http://127.0.0.1:5212'
let state
page.on('websocket',w=>w.on('framereceived',e=>state=JSON.parse(e.payload)))
await page.goto(base+'/?track=trial&replay=trial.slr')
await page.waitForFunction(()=>document.querySelector('#seek').max>1000)
await page.locator('#seek').evaluate(el=>{el.value=105;el.dispatchEvent(new Event('input'))})
await page.waitForTimeout(300)
assert.equal(state.tick,105)
assert.ok(state.events.find(e=>e.kind==='strike'&&e.tick===105))
await page.click('#exit')
await page.click('#plus')
await page.click('#control')
await page.reload()
await page.waitForSelector('#start:enabled')
assert.match(await page.innerText('#gain'),/1.5/)
assert.match(await page.innerText('#control'),/键盘/)
await page.locator('#library button').first().click()
await page.waitForSelector('#preview[open]')
console.log('Replay strike, preview and settings OK')
}finally{await b.close()}
