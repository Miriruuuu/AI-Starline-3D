import { clearance } from './render/circuit/stairway'
import { waveTarget } from './render/circuit/abyss'
import { updateGravityHud } from './render/circuit/gravity'
import { itemColors, itemNames } from './render/arsenal'
import './src/styles/tokens.css'
import './src/styles/menu.css'
import './src/styles/drawers.css'
import './src/styles/hud.css'

import { createApp } from 'vue'
import {
  track,
  setActiveTrack,
  publishedTrack,
  applyMatchLayout,
  squeeze,
  spacing,
  throat,
  frostEnd,
  frame as trackFrame,
  mouseForce,
  names,
  colors,
  wrap,
  length,
  nextGate,
  isOpenSky,
  R,
  clamp,
} from './game'
import { begin, send, connect, input as transmit, sample, reset, metrics } from './session'
import {
  freeCamera,
  loaded,
  draw,
  clearFX,
  trackEvent,
  burst,
  triggerBurstKick,
  setWorld,
  currentWorld,
  triggerCelebration,
  rebuildTrack,
  triggerHeroSwitch,
  setPilotSkin,
  setPilotCraft,
} from './view'
import {
  appStore,
  formatLapTime as fmt,
  getBestLap,
  saveBestLap,
  refreshCatalogFiles,
} from './src/state/appStore'
import { findPilot } from './src/state/pilotCatalog'
import MenuApp from './src/ui/MenuApp.vue'

const $ = (id) => document.getElementById(id)
const keys = new Set()

const isCombat = () => appStore.mode === 'battle'
const isSolo = () => appStore.mode === 'solo'
const scheme = () => (appStore.mouse ? '鼠标' : '键盘')

let focus = 0,
  free = false,
  ready = false,
  latest,
  playback = false,
  recording = '',
  speed = 1,
  activeRules = appStore.rules

let mode = 'menu',
  previous,
  g,
  ctx,
  engine,
  volume,
  tip = '',
  tipStyle = '',
  until = 0,
  time = 0,
  count = 0,
  last = performance.now(),
  lastUI = -1,
  mx = 0,
  my = 0,
  waiting = true,
  fireUntil = -1,
  pendingBoost = false,
  pendingItem = false,
  best = Infinity

const isV2 = () => activeRules >= 2
const V2_CELL = 8400

function lobby() {
  return {
    time: 0,
    shots: [],
    players: names.slice(0, isSolo() ? 1 : 8).map((_, i) => ({
      id: (i + appStore.hero) % 8,
      name: names[(i + appStore.hero) % 8],
      i,
      s: 0,
      x: track.grid[i][0],
      y: track.grid[i][1],
      v: 0,
      vx: 0,
      vy: 0,
      energy: 100,
      fuel: 25200,
      burst: 0,
      perfects: 0,
      laps: [],
      last: 0,
      cd: 0,
      tags: 0,
      bumps: 0,
      shield: 0,
      flinch: 0,
      hit: 0,
    })),
    combat: isCombat(),
  }
}

async function openReplay(file) {
  send('stop')
  reset()
  clearFX()
  freeCamera(false)
  free = false
  focus = 0
  speed = 1
  latest = null
  ready = false
  playback = true
  appStore.overlay = 'none'
  set('watch')
  $('replay').hidden = false
  $('free').innerText = '自由相机'
  $('rate').innerText = '1×'
  recording = file
  begin('open', { file })
}

async function receive(j) {
  if (j.ready) {
    activeRules = j.config?.rules || 1
    syncHudGuide()
    let needRebuild = false
    if (j.track !== track.id) {
      await setActiveTrack(j.track)
      appStore.trackId = track.id
      needRebuild = true
    }
    if (j.gates || j.rails || j.zones) {
      applyMatchLayout(j.gates, j.rails, j.config?.legacySanctum ? j.zones?.map(z=>({...z,legacySanctum:true})) : j.zones)
      needRebuild = true
    }
    if (needRebuild) rebuildTrack()
    ready = true
    return
  }
  if (mode === 'menu' || mode === 'over') return
  latest = j
  if (mode === 'count') g = j
  j.players.forEach((p) => (p.name = names[p.id]))
  j.rank = j.order.map((i) => j.players[i])
  for (const e of j.events) {
    trackEvent(e, j)
    if (!playback && (e.kind === 'mine_blast' || e.kind === 'blast' || e.kind === 'seeker_wall'))
      blastReport(e, j)
    const p = { ...j.players[e.i], s: e.s, x: e.x, y: e.y }
    if (playback) {
      if (['strike', 'contact'].includes(e.kind) && j.tick - e.tick < 43)
        burst(p, e.kind === 'strike', (j.tick - e.tick) / 120)
    } else
      fx(
        e.kind,
        p,
        e.other < 0
          ? e.value
          : isV2() &&
              [
                'gate',
                'burst',
                'ricochet',
                'rail_gate',
                'rail_attach',
                'rail_detach',
                'slingshot',
                'chain',
                'chain_break',
              ].includes(e.kind)
            ? e.other
            : j.players[e.other],
        e.value,
      )
  }
  if (playback) {
    $('seek').max = j.total
    $('seek').value = j.tick
    updateStamp(j)
    $('resume').innerText = j.paused ? '播放' : '暂停'
  }
  if (j.file) {
    g = j
    recording = j.file
    end()
    refreshCatalogFiles()
  }
}

function updateStamp(j) {
  const p = j.players[focus]
  $('stamp').textContent =
    p.name +
    '　' +
    fmt(j.time) +
    ' / ' +
    fmt(j.total / 120) +
    '　' +
    (j.assist ? '辅助' : '标准') +
    '　' +
    p.tags +
    ' 命中'
}

function seek(tick) {
  clearFX()
  reset()
  send('seek', { tick })
}

$('seek').oninput = (e) => seek(+e.target.value)
$('resume').onclick = () => {
  if (!latest) return
  if (latest.tick === latest.total) seek(0)
  send(latest.paused ? 'go' : 'pause')
}
$('single').onclick = () => send('step')
$('rate').onclick = () => {
  speed = speed >= 4 ? 0.25 : speed * 2
  send('speed', { rate: speed })
  $('rate').textContent = speed + '×'
}
$('follow').onclick = () => {
  if (latest) {
    focus = (focus + 1) % latest.players.length
    updateStamp(latest)
  }
}
$('free').onclick = () => {
  free = !free
  freeCamera(free)
  $('free').innerText = free ? '跟随相机' : '自由相机'
}
$('exit').onclick = () => home()

window.starlineMetrics = metrics

function tone(hz, d = 0.19, vol = 0.1) {
  if (!ctx || !appStore.sound) return
  const o = ctx.createOscillator(),
    v = ctx.createGain(),
    now = ctx.currentTime
  o.type = 'triangle'
  o.frequency.value = hz
  o.frequency.exponentialRampToValueAtTime(hz * 0.5, now + d)
  v.gain.value = vol
  v.gain.exponentialRampToValueAtTime(0.001, now + d)
  o.connect(v).connect(ctx.destination)
  o.start()
  o.stop(now + d)
}

function announce(s, d = 1.1, style = '') {
  tip = s
  tipStyle = style
  until = time + d
}

function splash(stroke) {
  if (!ctx || !appStore.sound) return
  const t = ctx.currentTime, d = stroke ? .36 : .72
  const noise = ctx.createBuffer(1, Math.ceil(d * ctx.sampleRate), ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i=0; i<data.length; ++i) data[i] = Math.random()*2-1
  const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain()
  src.buffer = noise
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(stroke ? 1450 : 2700,t)
  filter.frequency.exponentialRampToValueAtTime(120,t+d)
  gain.gain.setValueAtTime(.001,t)
  gain.gain.linearRampToValueAtTime(.42,t+.022)
  gain.gain.exponentialRampToValueAtTime(.001,t+d)
  src.connect(filter).connect(gain).connect(ctx.destination)
  src.start(t)
  tone(stroke ? 86 : 62, d, .16)
}

function burstSound(kind) {
  if (!ctx || !appStore.sound) return
  const now = ctx.currentTime
  const o = ctx.createOscillator(),
    v = ctx.createGain()
  o.type = 'sawtooth'
  const stacked = kind === 2
  o.frequency.setValueAtTime(stacked ? 300 : kind === 1 ? 240 : 185, now)
  o.frequency.exponentialRampToValueAtTime(
    stacked ? 740 : kind === 1 ? 520 : 420,
    now + (stacked ? 0.22 : 0.16),
  )
  v.gain.setValueAtTime(stacked ? 0.11 : 0.085, now)
  v.gain.exponentialRampToValueAtTime(0.001, now + (stacked ? 0.28 : 0.22))
  o.connect(v).connect(ctx.destination)
  o.start()
  o.stop(now + (stacked ? 0.28 : 0.22))
}

let reportUntil = 0
function blastReport(e, j) {
  const victims = j.events.filter(
    (h) => h.value === e.value && (h.kind === 'mine_hit' || h.kind === 'direct' || h.kind === 'impact'),
  )
  const local = j.players[0]
  const dist = Math.abs(wrap(local.s - e.s + length * 0.5) - length * 0.5)
  if (dist < 115 || !e.i) {
    const volume = 0.24 * Math.max(0.16, 1 - dist / 120)
    tone(126, 0.36, volume)
    tone(65, 0.47, volume * 0.8)
  }
  const mine = e.kind === 'mine_blast'
  if (!mine && e.other === 0 && !victims.some((h) => h.other === 0)) announce('避开爆炸', 0.54)
  if (e.i !== 0) return
  const n = victims.length,
    direct = victims.some((h) => h.kind === 'direct')
  const title =
    n >= 4
      ? 'SUPERNOVA'
      : n === 3
        ? 'TRIPLE HIT'
        : n === 2
          ? 'DOUBLE HIT'
          : n
            ? direct
              ? 'DIRECT HIT'
              : 'BLAST HIT'
            : '星导引爆'
  const box = $('salvo')
  box.className = n > 1 ? 'multi' : n ? '' : 'miss'
  box.firstElementChild.textContent = mine ? (n ? '水雷命中' : '水雷引爆') : title
  box.lastElementChild.textContent = n
    ? (n > 1 ? n + ' 人命中' : direct ? '精准命中' : '爆破命中') +
      '  ·  ' +
      victims.map((h) => names[j.players[h.other].id]).join(' / ')
    : mine
      ? '未造成伤害'
      : e.kind === 'seeker_wall'
        ? '撞壁 · 无人波及'
        : '未命中 · ' + names[j.players[e.other].id]
  reportUntil = time + (n > 1 ? 1.65 : n ? 1.25 : 0.8)
  if (n) tone(direct ? 1460 : 970, 0.17, 0.1)
  if (n > 1) tone(1820, 0.28, 0.09)
}
// A pitched-down, filtered growl rises over the wind as the dragon surfaces.
function dragonCall() {
  if (!ctx || !appStore.sound) return
  const now=ctx.currentTime
  const throat=ctx.createBiquadFilter(),level=ctx.createGain()
  throat.type='lowpass'
  throat.frequency.setValueAtTime(180,now)
  throat.frequency.linearRampToValueAtTime(890,now+.36)
  throat.frequency.exponentialRampToValueAtTime(125,now+1.75)
  level.gain.setValueAtTime(0,now)
  level.gain.linearRampToValueAtTime(.075,now+.23)
  level.gain.exponentialRampToValueAtTime(.001,now+1.78)
  throat.connect(level).connect(ctx.destination)
  for(const f of [57,61,83]){
    const source=ctx.createOscillator()
    source.type='sawtooth'
    source.frequency.setValueAtTime(f,now)
    source.frequency.exponentialRampToValueAtTime(f*1.9,now+.36)
    source.frequency.exponentialRampToValueAtTime(f*.57,now+1.72)
    source.connect(throat)
    source.start(now)
    source.stop(now+1.8)
  }
}
function fx(k, p, v, rawValue = 0) {
  if (!p.i) {
    if(k==='drift_tier') tone(460+rawValue*165,.14,.042)
    if(k==='drift_link') {
      const n = latest?.driftChain?.[p.i]
      if (!n) announce('连续换向',.44,'bullseye')
      else if ([2,4,6,8].includes(n)) announce(['','','双轨冰晶','','极紫飘带','','虹彩长尾','','极光风暴'][n],.65,'bullseye')
    }
    if(k==='drift_jet') tone(116+rawValue*34,.32,.088)
    if(k==='wind_lift'){
      tone(480+rawValue*120,.28,.075)
      announce('御风　'+rawValue+' / 3',.55,'bullseye')
    }
    if(k==='wind_pass') announce('掠过风柱',.42)
    if(k==='dragon_call'){
      dragonCall()
      announce('龙腾九霄　·　追随金流',.86,'bullseye')
    }
    if(k==='sun_gate'){
      tone(120,.57,.16)
      announce('穿日　'+Math.round(rawValue*3.6)+' km/h',.86,'bullseye')
    }
    if (k === 'sky_dive') {
      announce(latest.clouds ? '↓ 俯冲　·　自动接浪' : '九天坠落　↓ 下压俯冲',1.25)
      if (ctx && appStore.sound) {
        const t = ctx.currentTime, noise = ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
        const data = noise.getChannelData(0)
        for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
        const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
        src.buffer=noise
        filter.frequency.setValueAtTime(190,t)
        filter.frequency.exponentialRampToValueAtTime(1850,t+2.25)
        gain.gain.setValueAtTime(0,t)
        gain.gain.linearRampToValueAtTime(.19,t+2.2)
        gain.gain.linearRampToValueAtTime(0,t+3)
        src.connect(filter).connect(gain).connect(ctx.destination)
        src.start(t)
      }
    }
    if(k==='sky_pull'){tone(820,.35,.09);announce('完美拉升　·　掠云',.85,'bullseye')}
    if (k === 'cloud_catch') {
      tone(320,.16,.055)
      announce('接浪　·　↓ 压低加速',.72,'bullseye')
    }
    if (k === 'cloud_jump') {
      tone(645,.19,.06)
      announce('踏浪腾空',.46,'bullseye')
    }
    if (k === 'cloud_land') {
      splash(true)
      announce(wrap(p.s)<1310 ? '落地加速　·　下一浪偏右 ↗' : '落地加速',.65,'bullseye')
    }
    if(k==='cloud_sink'){tone(94,.4,.12);announce('陷入云层　·　回中',.6)}
    if (k === 'awaken') {
      tone(106,.68,.16)
      announce('海神苏醒　·　连续蹬水',.65,'bullseye')
    }
    if (k === 'tidal_jet') {
      splash(false)
      tone(74,.68,.18)
      announce((rawValue===30?'极限喷射':'海神喷射')+'　'+Math.round(p.v*3.6)+' km/h',1.05,'bullseye')
    }
    if (k === 'whale') {
      announce('鲸歌同行　·　追上金色浪峰', .85)
      if (ctx && appStore.sound) {
        const t = ctx.currentTime, call = ctx.createOscillator(), gain = ctx.createGain()
        call.frequency.setValueAtTime(156, t)
        call.frequency.exponentialRampToValueAtTime(273, t+.46)
        call.frequency.exponentialRampToValueAtTime(112, t+1.85)
        gain.gain.setValueAtTime(0, t)
        gain.gain.linearRampToValueAtTime(.072, t+.29)
        gain.gain.exponentialRampToValueAtTime(.001, t+1.94)
        call.connect(gain).connect(ctx.destination)
        call.start(t)
        call.stop(t+2)
      }
    }
    if (k === 'surf') {
      splash(true)
      announce((rawValue===2?'完美乘浪':'借浪推进')+'　×'+latest.abyss[0].rides,.65,'bullseye')
    }
    if (k === 'wash') announce('错过浪峰',.48)
    if (k === 'maelstrom') { splash(false);announce('深渊之眼　·　顺时针绕开涡心',1.42) }
    if (k === 'undertow') announce('涡心扰流　·　向外拉',.65)
    if (k === 'spiral') {tone(320+rawValue*80,.15,.09);announce('顺流加速　×'+rawValue,.56,'bullseye')}
    if (k === 'dive' || (k === 'surface' && !latest.poseidon) || k === 'stroke') {
      const run = latest.tide?.[0]?.run || 0
      const msg = k === 'dive' ? '潜航　·　穿过水环蹬水' : k === 'surface' ? '破水而出' :
        run >= 3 ? '超空泡航行　×' + run : run ? '完美蹬水' : '脉冲推进'
      announce(msg, k === 'stroke' ? .54 : .9, 'bullseye')
      splash(k === 'stroke')
    }
    if (k === 'star_bank') announce('星能锁定　'+rawValue+' / 9　·　向左切入', 1.05, 'bullseye')
    if (k === 'rift_ready') tone(1050, .22, .1)
    if (k === 'rift_launch') {
      if (latest.aurora?.[0]?.tier === 3) announce('✦ 超级弹射　522 km/h',1.1,'bullseye')
      tone(540, .32, .14)
      tone(1360, .44, .08)
    }
    if (k === 'rift_overload') tone(74, .38, .2)
    if (k === 'warp_in') {
      tone(480, 0.24, 0.12)
      tone(820, 0.38, 0.08)
    }
    if (k === 'warp_out') {
      tone(260, 0.26, 0.1)
      announce('跃迁结束', 0.45)
    }
    if (k === 'warp_wall') announce('撞壁 · 跃迁中断', 0.72)
    if (k === 'warp_busy') announce('跃迁中 · 道具保留', 0.72)
    if (k === 'mine_drop') {
      tone(255, 0.21, 0.11)
      announce('三枚水雷已布设', 0.64)
    }
    if (k === 'mine_blocked') announce('空间不足 · 水雷保留', 0.68)
  }
  if (k === 'mine_hit' && !v.i) {
    tone(86, 0.22, 0.16)
    announce('触雷 · ' + p.name, 0.74)
  }
  if (k === 'pickup' && !p.i) {
    tone(1160, 0.14, 0.095)
    announce(itemNames[latest.capsules[rawValue].item] + ' · 已装填', 0.64)
  }
  if (k === 'no_lock' && !p.i) announce('暂无可锁定目标 · 星导保留', 0.85)
  if (k === 'launch') {
    if (!p.i) {
      tone(335, 0.21, 0.14)
      announce('星导发射 · ' + v.name, 0.56)
    }
    if (!v.i) tone(714, 0.16, 0.13)
  }
  if (k === 'commit' && !v.i) tone(1020, 0.18, 0.13)
  if ((k === 'impact' || k === 'direct') && !v.i) {
    tone(94, 0.24, 0.2)
    announce(p.name + (k === 'direct' ? ' · 直接命中' : ' · 爆炸波及'), 0.74)
  }
  if (k === 'lost' && !p.i) announce('目标冲线 · 星导解除', 0.64)
  if (k === 'strike' || k === 'contact') {
    burst(p, k === 'strike')
    if (!p.i || !v.i) {
      if (k === 'contact') {
        tone(156, 0.18, 0.14)
        announce('碰撞 · ' + (p.i ? p.name : v.name), 0.44)
      } else if (!p.i) {
        tone(88, 0.26, 0.2)
        announce('被 ' + v.name + ' 击中　◆ 短时保护', 0.72)
      } else {
        tone(1380, 0.15, 0.12)
        announce('命中 ' + p.name, 0.55)
      }
    }
  }
  if (k === 'fire' && !p.i) {
    fireUntil = -1
    tone(530, 0.12, 0.056)
  }
  if (p.i) return
  if (k === 'burst') {
    triggerBurstKick(v === 2)
    burstSound(v)
    if (v === 2) announce('⚡ 超频叠加　414 km/h', 0.85, 'bullseye')
  }
  if (k === 'rail_attach') {
    tone(740, 0.14, 0.08)
    announce('◆ 星弦吸附 · 贴壁加速', 0.7)
  }
  if (k === 'rail_detach') {
    tone(480, 0.1, 0.06)
  }
  if (k === 'ricochet') {
    tone(580, 0.16, 0.13)
    tone(1160, 0.24, 0.11)
    announce('◆ 弹射弧轨 · 反射加速', 0.85, 'bullseye')
  }
  if (k === 'rail_gate') {
    tone(1240, 0.2, 0.08)
    announce('◆ 星弦接门', 0.85, 'bullseye')
  }
  if (k === 'slingshot') {
    triggerBurstKick(false)
    tone(640, 0.14, 0.1)
    tone(1280, 0.24, 0.11)
    announce('⚡ 尾流冲刺　+' + Math.round(rawValue * 3.6) + ' km/h', 0.9, 'bullseye')
  }
  if (k === 'chain') {
    const notes = [523, 587, 659, 784, 880, 1046, 1175]
    const hz = notes[Math.min(notes.length - 1, Math.max(0, v - 1))]
    if (v >= 3) tone(hz, 0.24, v >= 5 ? 0.13 : 0.09)
  }
  if (k === 'hit') {
    tone(105, 0.22, 0.16)
    if (v > 10) announce('撞壁　−' + Math.round(v * 3.6) + ' km/h', 0.55)
  }
  if (k === 'star_core') {
    tone(rawValue>=6 ? 1450 : 1120, .12, .07)
    if (rawValue === 6 && !(latest.aurora && wrap(p.s)>2200)) {
      triggerBurstKick(false)
      announce('✦ 六星连携　星流加速', .84, 'bullseye')
    }
  }
  if (k === 'perfect_dock') {
    triggerBurstKick(false)
    tone(880, .36, .11)
    tone(1760, .48, .08)
    announce('✦ 完美接入　+20% 槽', 1.05, 'bullseye')
  }
  if (k === 'dock') {
    tone(550,.24,.08)
    announce('轨道接入　穹顶重启', .83)
  }
  if (k === 'gate') {
    if (latest?.tide && wrap(p.s) >= 1100 && wrap(p.s) < (latest.poseidon ? 2900 : 1900)) return
    if (latest?.stars && isOpenSky(p.s)) return
    if (isV2()) {
      if (v === 1) {
        tone(1320, 0.22, 0.12)
        tone(1760, 0.28, 0.09)
        announce('◆ 完美穿心', 0.85, 'bullseye')
      } else {
        tone(970, 0.24, 0.09)
        const pct = Math.round(12 + 18 * Math.max(0, 1 - rawValue))
        announce('穿环爆发　+' + pct + '% 槽', 0.75)
      }
    } else {
      tone(970, 0.31)
      announce('穿环加速' + (v >= 1 ? '　能量 +' + Math.round(v) : ''), 0.85)
    }
  }
  if (k === 'lap') {
    tone(1320, 0.53)
    triggerCelebration()
    const lap = p.laps.at(-1)
    announce('第 ' + p.laps.length + ' 圈　' + fmt(lap) + (lap < best ? '　新纪录' : ''), 2.6)
    if (lap < best) {
      best = lap
      saveBestLap(track.id, appStore.mode, appStore.assist, best, activeRules)
    }
  }
}

function resetInput() {
  keys.clear()
  fireUntil = -1
  pendingBoost = false
  pendingItem = false
  waiting = true
  mx = my = 0
}

function syncHudGuide() {
  $('combat').hidden = !isCombat() || isV2()
  $('fuel').hidden = isV2()
  $('cells').hidden = !isV2()
  $('hudSound').innerText = '音效　' + (appStore.sound ? '开' : '关')
  if (isV2()) {
    $('guide').innerText =
      (appStore.mouse ? '鼠标转向　左键爆发' : 'WASD 转向　Shift 爆发') +
      (isCombat() ? (appStore.mouse ? '　右键道具' : '　空格道具') : '') +
      '　 C 切换'
  } else {
    $('guide').innerText =
      (appStore.mouse ? '鼠标转向　左键加速　右键制动' : 'WASD 转向　Shift 加速　空格制动') +
      '　 C 切换' +
      (isCombat() ? '　 V 切换射击' : '')
  }
}

function set(s) {
  mode = s
  resetInput()
  appStore.inMenu = s === 'menu'
  $('hud').hidden = !['play', 'count'].includes(s)
  $('hud').classList.toggle('on-grid', s === 'count')
  $('tools').hidden = s === 'menu' || s === 'over'
  $('panel').hidden = true
  $('pause').hidden = $('hud').hidden
  document.querySelector('canvas').style.cursor = appStore.mouse && s === 'play' ? 'none' : 'default'
}

function home(keepOverlay = false) {
  if (playback && publishedTrack(track.id) !== track.id) {
    location.replace('/?track=' + publishedTrack(track.id))
    return
  }
  send('stop')
  reset()
  latest = null
  ready = false
  focus = 0
  freeCamera(false)
  playback = false
  $('replay').hidden = true
  if (!keepOverlay) appStore.overlay = 'none'
  g = lobby()
  g.rank = g.players
  if (location.search.includes('replay=')) history.replaceState({}, '', '?track=' + track.id)
  activeRules = appStore.rules
  set('menu')
  clearFX()
  syncHudGuide()
  best = getBestLap(track.id, appStore.mode, appStore.assist, activeRules) ?? Infinity
}

function start() {
  if (!ctx) {
    ctx = new AudioContext()
    engine = ctx.createOscillator()
    volume = ctx.createGain()
    volume.gain.value = 0
    engine.type = 'triangle'
    engine.connect(volume).connect(ctx.destination)
    engine.start()
  }
  ctx.resume()
  home()
  activeRules = appStore.rules
  best = getBestLap(track.id, appStore.mode, appStore.assist, activeRules) ?? Infinity
  begin('start', {
    track: track.id,
    mode: appStore.mode,
    hero: appStore.hero,
    bot: appStore.bot,
    assist: appStore.assist,
    laps: appStore.laps,
    rules: appStore.rules,
    ghost: appStore.ghost,
  })
  count = 3
  reportUntil = 0
  until = 0
  set('count')
  tone(620)
}

function panel(title, sub, buttons) {
  $('panel').hidden = false
  $('panel').innerHTML =
    '<small>STARLINE　 /　 ' + currentWorld().en + '</small><h3>' + title + '</h3><p>' + sub + '</p><div></div>'
  for (const [name, fn] of buttons) {
    const b = document.createElement('button')
    b.textContent = name
    b.onclick = fn
    $('panel').lastChild.append(b)
  }
}

function pause() {
  if (mode === 'pause') {
    set(previous)
    if (mode === 'play') {
      reset()
      send('go')
      push()
    }
    return
  }
  if (!['play', 'count'].includes(mode)) return
  send('pause')
  previous = mode
  set('pause')
  panel(
    '暂停飞行',
    (isV2()
      ? 'W / S 上升下降，A / D 左右，Shift 点按爆发冲刺（满 1 格可用，最多 3 格）。<br>鼠标偏离中心转向，左键爆发冲刺，回中停推。<br>穿过加速环触发免费爆发，精准穿心（距圆心 ≤ 25%）奖励更高。'
      : 'W / S 上升下降，A / D 左右，Shift 加速，空格制动。<br>鼠标偏离中心转向，左键加速，右键制动，回中停推。<br>左下圆盘中白点是你，金圈是下一道加速环。<br>松开转向会惯性滑行。金环可跳过，能量会自动恢复。' +
        (isCombat()
          ? '<br>红色管道周期收缩。V 切换自动射击，手动时按住 F。<br>中弹后短时保护。追赶辅助 ' +
            (appStore.assist ? '开' : '关')
          : '')) +
      '<br>按 − / + 调节鼠标灵敏度　' +
      appStore.gain.toFixed(1) +
      '×',
    [
      ['继续', pause],
      [
        '切换为' + (appStore.mouse ? '键盘' : '鼠标'),
        () => {
          toggleScheme()
          pause()
        },
      ],
      ['重新开始', start],
      ['主菜单', () => home()],
    ],
  )
}

function setScheme(useMouse) {
  appStore.mouse = useMouse
  localStorage.scheme = useMouse ? 'mouse' : 'keyboard'
  resetInput()
  syncHudGuide()
  document.querySelector('canvas').style.cursor = appStore.mouse && mode === 'play' ? 'none' : 'default'
}

function toggleScheme() {
  setScheme(!appStore.mouse)
  announce('已切换到' + scheme() + '操控')
}

function setGain(v) {
  appStore.gain = clamp(Math.round(v * 10) / 10, 0.7, 2.5)
  localStorage.setItem('starline.gain', String(appStore.gain))
}

function sensitivity(by) {
  setGain(appStore.gain + by)
  announce('鼠标灵敏度 ' + appStore.gain.toFixed(1) + '×')
  if (mode === 'pause') {
    set(previous)
    pause()
  }
}

function toggleSound() {
  appStore.sound = !appStore.sound
  localStorage.audio = appStore.sound ? 'on' : 'off'
  syncHudGuide()
  tone(660)
}

function end() {
  set('over')
  const p = g.players[0],
    rank = g.rank.indexOf(p) + 1
  panel(
    isSolo() ? '计时完成' : rank === 1 ? '冲线夺冠！' : '第 ' + rank + ' 名',
    '总用时　' +
      fmt(p.done) +
      '　 /　 穿环 ' +
      p.rings +
      ' 次' +
      (isV2()
        ? '（穿心 ' +
          (p.perfects || 0) +
          ' · 弹射 ' +
          (p.ricochets || 0) +
          (isSolo() ? '' : ' · 抽头 ' + (p.slingshots || 0)) +
          ' · 最高连击 ' +
          (p.max_chain || 0) +
          '）'
        : '') +
      '　 /　 撞壁 ' +
      p.hits +
      ' 次<br>' +
      (isCombat() && !isV2()
        ? '命中 ' + p.tags + '　 /　 中弹 ' + p.received + '　 /　 碰撞 ' + p.bumps + '<br>'
        : '') +
      (isCombat() ? '追赶辅助 ' + (g.assist ? '开' : '关') + '　' : '') +
      (g.faults?.length ? '参考 Bot 已降级　' : '') +
      p.laps.map((v, i) => 'L' + (i + 1) + '　' + fmt(v)).join('　　 '),
    [
      ['再飞一场　R', start],
      ['观看回放', () => openReplay(recording)],
      [
        '换' + (appStore.mouse ? '键盘' : '鼠标') + '重试',
        () => {
          toggleScheme()
          start()
        },
      ],
      ['主菜单', () => home()],
    ],
  )
}

function applyWorld(id) {
  const spec = setWorld(id)
  appStore.worldId = spec.id
  const params = new URLSearchParams(location.search)
  params.set('track', track.id)
  if (spec.id === track.world) params.delete('world')
  else params.set('world', spec.id)
  const qs = params.toString()
  history.replaceState({}, '', qs ? '?' + qs : location.pathname)
}

async function applyTrack(trackId) {
  await setActiveTrack(trackId)
  appStore.trackId = track.id
  if (track.world && track.world !== appStore.worldId) {
    applyWorld(track.world)
  } else {
    rebuildTrack()
  }
  if (appStore.mode === 'solo' && appStore.ghost && !appStore.ghost.includes('-' + track.id + '-solo.slr')) {
    appStore.ghost = ''
  }
  best = getBestLap(track.id, appStore.mode, appStore.assist) ?? Infinity
  const params = new URLSearchParams(location.search)
  if (track.id === publishedTrack(null, params.get('world'))) params.delete('track')
  else params.set('track', track.id)
  const qs = params.toString()
  history.replaceState({}, '', qs ? '?' + qs : location.pathname)
}

const uiHandlers = {
  selectMode(m) {
    appStore.mode = m
    best = getBestLap(track.id, appStore.mode, appStore.assist) ?? Infinity
    syncHudGuide()
    if (mode === 'menu') {
      g = lobby()
      g.rank = g.players
    }
  },
  selectPilot(modelId) {
    const pilot = findPilot(modelId)
    appStore.pilotModel = pilot.id
    appStore.hero = pilot.slot
    localStorage.setItem('starline.pilotModel', pilot.id)
    localStorage.setItem('starline.hero', String(pilot.slot))
    void setPilotSkin(pilot.slot, pilot.id)
    setPilotCraft(pilot.slot, appStore.craftId)
    triggerHeroSwitch()
    if (mode === 'menu') {
      g = lobby()
      g.rank = g.players
    }
  },
  selectCraft(craftId) {
    appStore.craftId = craftId
    localStorage.setItem('starline.craft', craftId)
    setPilotCraft(appStore.hero, craftId)
    triggerHeroSwitch()
  },
  selectTrack(trackId) {
    void applyTrack(trackId)
  },
  selectWorld(worldId) {
    const primary = appStore.tracks.find((t) => t.world === worldId)
    if (appStore.overlay === 'none' && primary && primary.id !== track.id) {
      void applyTrack(primary.id)
    } else {
      applyWorld(worldId)
    }
  },
  launch() {
    start()
  },
  openReplay(file) {
    void openReplay(file)
  },
  setScheme(useMouse) {
    setScheme(useMouse)
  },
  setGain(val) {
    setGain(val)
  },
  setAutofire(auto) {
    appStore.automatic = auto
    localStorage.setItem('starline.autofire', String(auto))
  },
  toggleSound() {
    toggleSound()
  },
  resetDefaults() {
    setScheme(true)
    setGain(1.4)
    appStore.automatic = true
    localStorage.setItem('starline.autofire', 'true')
    appStore.assist = true
    localStorage.assist = 'true'
    appStore.bot = false
    appStore.laps = 3
  },
}

createApp(MenuApp, { handlers: uiHandlers }).mount('#app')

$('pause').onclick = pause
$('hudSound').onclick = toggleSound

connect(
  () =>
    loaded
      .then(() => {
        setPilotCraft(appStore.hero, appStore.craftId)
        return setPilotSkin(appStore.hero, appStore.pilotModel)
      })
      .then(() => {
        appStore.ready = true
        if (initialReplay) openReplay(initialReplay)
      }),
  receive,
  (err) =>
    panel('无法载入比赛', String(err).replace(/[<>&]/g, ''), [
      ['返回菜单', () => (location.href = '/?track=' + track.id)],
    ]),
)

addEventListener('keydown', (e) => {
  if (['Space', 'Enter'].includes(e.code) && mode !== 'menu') e.preventDefault()
  if (e.repeat) return
  if (playback) {
    if (e.code === 'Escape') home()
    return
  }
  if (mode === 'menu') {
    if (e.code === 'Escape' && appStore.overlay !== 'none') {
      appStore.overlay = 'none'
      return
    }
    if (e.code === 'Enter' && appStore.ready) {
      e.preventDefault()
      if (appStore.overlay === 'none') appStore.overlay = 'setup'
      else if (appStore.overlay === 'setup') start()
      return
    }
    return
  }
  if (e.code === 'Escape') return pause()
  if (e.code === 'Enter' && mode === 'over' && appStore.ready) return start()
  if (e.code === 'KeyR' && mode === 'over') return start()
  if (e.code === 'KeyC' && mode !== 'pause' && mode !== 'over') return toggleScheme()
  if (e.code === 'KeyV' && isCombat() && !isV2() && mode === 'play') {
    appStore.automatic = !appStore.automatic
    localStorage.setItem('starline.autofire', String(appStore.automatic))
    announce(appStore.automatic ? '自动开火' : '手动射击 · 按住 F')
  }
  if (['Minus', 'NumpadSubtract'].includes(e.code)) return sensitivity(-0.1)
  if (['Equal', 'NumpadAdd'].includes(e.code)) return sensitivity(0.1)
  if (e.code === 'KeyF' && isCombat() && !isV2() && !appStore.automatic && mode === 'play')
    fireUntil = g.time + 0.15
  if (isV2() && mode === 'play') {
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') pendingBoost = true
    if (e.code === 'Space') pendingItem = true
  }
  keys.add(e.code)
})
addEventListener('keyup', (e) => keys.delete(e.code))
addEventListener('contextmenu', (e) => {
  if (e.target && e.target.tagName === 'CANVAS') e.preventDefault()
})
addEventListener('blur', () => {
  resetInput()
  if (mode === 'count' || mode === 'play') pause()
  if (playback) send('pause')
})

function point(e) {
  if (appStore.mouse && ['play', 'count'].includes(mode)) {
    waiting = false
    mx = e.clientX - innerWidth / 2
    my = innerHeight / 2 - e.clientY
  }
}
addEventListener('mousemove', point)
addEventListener('mousedown', (e) => {
  if (e.target.tagName !== 'CANVAS') return
  point(e)
  if (isV2() && mode === 'play') {
    if (e.button === 0) pendingBoost = true
    if (e.button === 2) pendingItem = true
  }
  keys.add('m' + e.button)
})
addEventListener('mouseup', (e) => keys.delete('m' + e.button))

function controls() {
  if (isV2()) {
    const move = appStore.mouse
      ? mouseForce(mx, my, innerHeight, appStore.gain)
      : { x: +keys.has('KeyD') - keys.has('KeyA'), y: +keys.has('KeyW') - keys.has('KeyS') }
    return {
      ...move,
      boost: keys.has('m0') || keys.has('ShiftLeft') || keys.has('ShiftRight') || pendingBoost,
      brake: false,
      fire: keys.has('m2') || keys.has('Space') || pendingItem,
    }
  }
  if (!appStore.mouse)
    return {
      x: +keys.has('KeyD') - keys.has('KeyA'),
      y: +keys.has('KeyW') - keys.has('KeyS'),
      boost: keys.has('ShiftLeft') || keys.has('ShiftRight'),
      brake: keys.has('Space'),
      fire: appStore.automatic || keys.has('KeyF') || g.time < fireUntil,
    }
  return {
    ...mouseForce(mx, my, innerHeight, appStore.gain),
    boost: keys.has('m0'),
    brake: keys.has('m2'),
    fire: appStore.automatic || keys.has('KeyF') || g.time < fireUntil,
  }
}

function push() {
  if (mode !== 'play') return
  transmit(controls())
  pendingBoost = false
  pendingItem = false
}
for (const k of ['mousemove', 'mousedown', 'mouseup', 'keydown', 'keyup']) addEventListener(k, push)

let radarRadius = R
function place(id, x, y) {
  $(id).style.left = 50 + (x / radarRadius) * 50 + '%'
  $(id).style.top = 50 - (y / radarRadius) * 50 + '%'
}

function hud(p) {
  radarRadius = updateGravityHud(g,p,R)
  const along = wrap(p.s), wave=waveTarget(g.abyss?.[p.i],along)
  const slide = g.drift?.[p.i], iceExit = frostEnd()
  $('drift').hidden = !slide || along<400 || (along>=iceExit && !slide.jet) || p.done
  if (!$('drift').hidden) {
    const t = slide.ticks
    const level = t >= 204 ? 3 : t >= 120 ? 2 : t >= 54 ? 1 : 0
    const jetOnly = !t && slide.jet > 0
    const tier = jetOnly ? slide.level : level
    const title = ['蓄能', '霜蓝', '极紫', '虹彩'][tier]
    const combo = g.driftChain?.[p.i] || 0
    const waltz = !!g.driftChain
    const badge = $('driftCombo')
    badge.hidden = !combo
    badge.textContent = (combo >= 8 ? '❄ 极光风暴' : 'DRIFT') + ' ×' + combo
    badge.className = combo >= 6 ? 'spectrum' : combo >= 4 ? 'violet' : ''
    const bend = trackFrame(along + (waltz ? Math.min(24,p.v*.18) : 12)).kx
    const side = bend > 0 ? 1 : -1
    const dir = side > 0 ? '→' : '←'
    const nearEdge = Math.abs(p.x) > 9 && p.x * p.vx > 0
    const swapping = t && slide.direction !== side
    let cue
    if (along < 550) cue = '跟箭头转向'
    else if (along >= iceExit) cue = '出峡喷射'
    else if (nearEdge) cue = (p.x > 0 ? '←' : '→') + ' 反打回正'
    else if (waltz && swapping && level) cue = dir + ' 反打喷射'
    else if (waltz && along >= iceExit-50 && level) cue = '回中冲出冰峡'
    else if (waltz && level === 3 && along > 2710) cue = dir + ' 大回旋 · 保持'
    else if (waltz && level === 3) cue = dir + ' 保持至反弯'
    else if (level === 3) cue = '回中喷射'
    else if (swapping) cue = dir + ' 反打接弯'
    else if (slide.gap > 8 && level) cue = dir + ' 续漂 / 回中喷射'
    else if (t && !slide.gap) cue = dir + ' 保持方向'
    else cue = dir + ' 顺弯起漂'
    $('driftTier').textContent = along < 550 ? '永冻冰峡' : jetOnly ? title + '喷射' : title
    $('driftCue').textContent = cue
    $('drift').style.color = ['#dcfaff','#66edff','#ebb1ff','#ffed9e'][tier]
    $('driftFill').style.width = Math.min(100,jetOnly ? 100*slide.jet/(42+tier*26) : 100*t/204)+'%'
  }
  const vortex=g.abyss && along>=2250 && along<2650
  const gate = wave || nextGate(p.s),
    rank = g.rank,
    lapsTotal = appStore.laps
  $('hud').style.boxShadow = p.flinch
    ? 'inset 0 0 85px rgba(255,31,86,' + p.flinch * 2.6 + ')'
    : p.hit
      ? 'inset 0 0 55px rgba(255,108,38,' + p.hit * 2.4 + ')'
      : ''
  $('target').hidden = !appStore.mouse
  $('target').style.left = innerWidth / 2 + mx + 'px'
  $('target').style.top = innerHeight / 2 - my + 'px'
  $('notice').className = until > time ? tipStyle : ''
  $('notice').innerText =
    mode === 'count'
      ? Math.ceil(count) + '　/　' + scheme() + '操控'
      : until > time
        ? tip
        : appStore.mouse && waiting
          ? '移动鼠标转向'
          : ''
  const slot = g.inventory?.[p.i]
  if (g.clouds && along >= 880 && along < 1020 && !g.skyPull[p.i] && p.v>=108 && !slot?.warp && !g.clouds[p.i].riding) {
    $('notice').innerText = along>=910 && clearance(p,g.time)<=6.7 ? '↑ 拉升有额外加速' : '即将自动接浪'
    $('notice').className='bullseye'
  } else if (!g.clouds && g.skyPull && along >= 855 && along < 1500) {
    const height = clearance(p, g.time)
    if (along < 1080 && !g.skyPull[p.i] && p.v >= 108 && !slot?.warp) {
      $('notice').innerText = along >= 910 && height <= 6.7 ? '↑ 现在拉升！' : '准备拉升'
      $('notice').className = 'bullseye'
    }
    if (height < 0 && along >= 910)
      $('hud').style.boxShadow = 'inset 0 0 175px rgba(213,243,255,.94)'
  }
  $('warpMeter').hidden = !slot?.warp
  if (slot?.warp) {
    $('warpMeter').querySelector('span').textContent = (slot.warp / 120).toFixed(2) + ' s'
    $('warpMeter').querySelector('i').style.width = slot.warp / 1.8 + '%'
  }
  $('seekerSlot').hidden = !slot
  $('salvo').hidden = !slot || time >= reportUntil
  const dots = ['pickupDot', 'pickupDot1', 'pickupDot2']
  for (const id of dots) $(id).hidden = true
  $('threat').hidden = true
  if (slot) {
    const m = g.seekers.find((m) => m.target === p.i)
    if (m) {
      const locked = m.freeze >= 0
      $('threat').hidden = false
      $('threat').classList.toggle('locked', locked)
      $('threat').textContent = locked ? '▲　爆点锁定 · 远离内圈　▲' : '▼　星导追踪中 · 立即变线　▼'
    }
    if (!m) {
      const threat = g.mines.find((n) => {
        const d = wrap(n.s - p.s)
        return (
          n.owner !== p.i &&
          d < Math.max(72, p.v * 0.9) &&
          Math.hypot(n.x - p.x, n.y - p.y) < 4 &&
          g.tick - n.born + (d * 120) / Math.max(1, p.v) >= 54
        )
      })
      if (threat) {
        $('threat').hidden = false
        $('threat').classList.add('locked')
        $('threat').textContent = '◆　前方雷区　' + Math.ceil(wrap(threat.s - p.s)) + ' m　◆'
      }
    }
    const q = g.players[slot.target]
    $('seekerSlot').classList.toggle('loaded', !!slot.item)
    $('itemTitle').textContent = itemNames[slot.item] || '道具槽 · 空'
    const box = $('seekerSlot')
    if (box.dataset.item !== String(slot.item)) {
      box.dataset.item = slot.item
      box.style.color = slot.item ? '#' + itemColors[slot.item].toString(16).padStart(6, '0') : '#c9bcf5'
      const symbol = {
        0: 'M-9 -1H9V1H-9Z M-1 -9H1V9H-1Z',
        1: 'M0 -16 4 -8V6H-4V-8Z M-6 0 -10 6V11L-6 8Z M6 0 10 6V11L6 8Z M-3 9H3L0 17Z',
        4: 'M0 -16 5 0 14 9 0 5 -14 9 -5 0Z M0 7 4 12 0 16 -4 12Z',
        9: 'M-11 -6 0 -15 11 -6V0L0 -8 -11 0Z M-11 6 0 -3 11 6V12L0 4 -11 12Z',
      }
      box.querySelector('svg path:last-child').setAttribute('d', symbol[slot.item])
    }
    if (slot.item) {
      const key = appStore.mouse ? '右键' : '空格'
      $('itemHint').textContent =
        slot.item === 9
          ? slot.warp
            ? '跃迁中 · 已保留'
            : key + '跃迁 · 1.5 s'
          : slot.item === 4
            ? slot.canDrop
              ? key + '布雷 · 3 枚'
              : '暂不可布雷 · 保留'
            : q
              ? (appStore.mouse ? '右键' : '空格') + '发射 · ' + names[q.id] + ' ' + Math.ceil(q.s - p.s) + ' m'
              : '等待前方目标 · 8–220 m'
    } else {
      const c = g.capsules.find((c) => c.s > wrap(p.s)) || g.capsules[0]
      const d = wrap(c.s - p.s)
      const available = p.s + d < length * g.totalLaps
      $('itemHint').textContent = available ? '靠近光环拾取　' + Math.ceil(d) + ' m' : '本圈补给结束'
      if (available && d < 155 && !(g.stars && isOpenSky(p.s))) {
        const k = g.capsules.indexOf(c)
        dots.forEach((id, i) => {
          const pod = g.capsules[k + i]
          if (pod) {
            $(id).hidden = false
            $(id).style.background = '#' + itemColors[pod.item].toString(16).padStart(6, '0')
            place(id, pod.x, pod.y)
          }
        })
      }
    }
  }
  if (time - lastUI < 0.045) return
  lastUI = time
  if (isCombat()) {
    const amount = radarRadius > R ? 0 : squeeze(p.s, g.time)
    $('boundary').style.width = $('boundary').style.height = (1 - amount / R) * 100 + '%'
    $('boundary').hidden = amount < 0.15
    if (!isV2()) {
      const ahead = (((throat - p.s) % spacing) + spacing) % spacing
      const incoming = g.shots.some(
        (b) => b.owner !== p.i && wrap(p.s - b.s) < 44 && Math.hypot(b.x - p.x, b.y - p.y) < 3.1,
      )
      $('combat').innerHTML =
        '<b>' +
        (appStore.automatic ? '自动齐射' : '按 F 射击') +
        '</b>　命中 ' +
        p.tags +
        '　碰撞 ' +
        p.bumps +
        '<div id="reload"><div style="width:' +
        Math.round(100 * clamp(1 - p.cd / 0.91, 0, 1)) +
        '%"></div></div>' +
        (p.shield
          ? '◆ 保护 ' + p.shield.toFixed(1) + ' s'
          : incoming
            ? '⚠ 后方来弹'
            : amount > 0.15
              ? '收缩区 · 半径 ' + (R - amount).toFixed(1) + ' m'
              : '距缩管 ' + Math.max(0, Math.ceil(ahead - 39)) + ' m')
    }
  } else $('boundary').hidden = true
  $('stats').innerHTML =
    '<small>' +
    (isSolo() ? 'TIME TRIAL' : 'POS　' + (rank.indexOf(p) + 1) + ' / 8') +
    '　 LAP ' +
    Math.min(lapsTotal, p.laps.length + 1) +
    ' / ' +
    lapsTotal +
    '</small><br>本圈 ' +
    fmt(g.time - p.last) +
    '　总计 ' +
    fmt(g.time) +
    '<br>最快 ' +
    (isFinite(best) ? fmt(best) : '—') +
    (wave ? '　浪峰 ' : vortex ? (g.poseidon ? '　神殿 ' : '　出水 ') : g.tide && gate.s>=1100 && gate.s<(g.poseidon ? 2900 : 1900) ? '　水环 ' : g.stars && gate.mini ? '　星核 ' : '　金环 ') +
    Math.ceil(vortex ? 2650-along : wrap(gate.s - p.s)) +
    ' m'
  $('ranks').hidden = isSolo()
  if (!isSolo())
    $('ranks').innerHTML = rank
      .map(
        (q, i) =>
          '<div style="color:' +
          (q.i ? '#d2dcee' : '#6dfaff') +
          '">' +
          (i + 1) +
          '　' +
          q.name +
          '<span style="float:right">' +
          (q.done ? '冲线' : q.i ? (q.s > p.s ? '+' : '') + Math.round(q.s - p.s) + 'm' : 'YOU') +
          '</span></div>',
      )
      .join('')
  $('v').innerText = Math.round(p.v * 3.6)
  if (isV2()) {
    const fuel = p.fuel ?? Math.round((p.energy / 100) * V2_CELL * 3)
    const cells = Math.floor(fuel / V2_CELL)
    const bursting = (p.burst || 0) > 0
    const stacked = p.burst_mask === 3
    const box = $('cells')
    box.classList.toggle('bursting', bursting)
    const nodes = box.children
    for (let i = 0; i < 3; i++) {
      const fill = clamp((fuel - i * V2_CELL) / V2_CELL, 0, 1)
      nodes[i].classList.toggle('full', fill >= 1)
      nodes[i].firstChild.style.width = Math.round(fill * 100) + '%'
    }
    $('state').innerText = stacked
      ? '超频叠加　' + ((p.burst || 0) / 120).toFixed(2) + 's'
      : bursting
        ? '爆发冲刺　' + ((p.burst || 0) / 120).toFixed(2) + 's'
        : p.rail_attached
          ? '星弦滑行 · 向上拉离轨'
          : cells > 0
            ? '可点火　◆ ' + cells + ' / 3'
            : '充能中　' + Math.round((fuel / V2_CELL) * 100) + '%'
    if (g.clouds && along >= 350 && along < 1500) {
      const run = g.clouds[p.i]
      const cue = run.airborne ? '腾空　·　自动落地'
        : run.riding ? along<1140 ? '正前方　云浪' : along<1340 ? '右侧　云浪 ↗' : '冲浪　↑ 离云'
        : along<650 ? '登天之路' : along<1000 ? '↓ 俯冲　自动接浪' : '回中接浪'
      $('state').innerText = cue
    } else if(g.skyPull && along>=350 && along<1500){
      const h = clearance(p,g.time), pull=g.skyPull[p.i]
      const cue=along<650?'登天之路':pull<0?'气流托举':pull>0?'完美拉升':along<870?'↓ 下压俯冲':along<1080 && p.v>=108 ? (along>=910 && h<=6.7 ? '↑ 拉升后回中' : '准备拉升'):h<1?'极限掠云':h<4?'贴云疾飞':'↓ 接近云面'
      $('state').innerText=cue+(along<870?'':'　'+h.toFixed(1)+' m')
    }
    if(g.dragon && along>=1420 && along<2350){
      const d=g.dragon[p.i]
      const t=clamp((along-1900)/300,0,1)*Math.PI*2
      const angle=Math.atan2(3.6*Math.sin(t*1.5)-p.y,6.2*Math.sin(t)-p.x)
      const toward='→↗↑↖←↙↓↘'[(Math.round(angle*4/Math.PI)+8)%8]
      $('state').innerText=along<1530?'回中　·　准备御风'
        :along<1900?'御风 '+d.winds+'/3　'+(along<1550?'正中':along<1670?'↖ 左上':along<1800?'↗ 右上':'追龙')
        :along<2200?(d.flow?'乘龙　':toward+' 金流　')+Math.round(d.trail)+' m'
        :'穿日喷射'
    }
    const tideRun = g.poseidon?.[p.i]
    if(tideRun && along>=1100 && along<2900) $('state').innerText='潮汐共鸣　'+tideRun.power+' / 30'
    if(tideRun?.jet) $('state').innerText='海神喷射　'+(tideRun.jet/120).toFixed(2)+'s'
    const star = g.stars?.[p.i]
    if(star?.flow) $('state').innerText = '星流加速　' + (star.flow/120).toFixed(2) + 's'
    if(star?.dock) $('state').innerText = '完美接入　' + (star.dock/120).toFixed(2) + 's'
    const ch = p.chain || 0
    $('chain').hidden = ch <= 0
    if (ch > 0) {
      $('chainVal').innerText = (ch >= 5 ? '✦ ' : '') + 'CHAIN ×' + ch
      $('chainFill').style.width = Math.round(clamp((p.chain_timer || 0) / (g.aurora && star?.flow && wrap(p.s) >= 2435 && wrap(p.s) < 2650 ? 300 : 240), 0, 1) * 100) + '%'
      $('chain').className = ch >= 5 ? 'tier5' : ch >= 3 ? 'tier3' : ''
    }
    const dticks = p.draft_ticks || 0
    $('draft').hidden = dticks <= 0
    if (dticks > 0) {
      const pct = Math.min(100, Math.round((dticks / 72) * 100))
      $('draftFill').style.width = pct + '%'
      $('draft').className = pct >= 65 ? 'ready' : ''
      $('draftVal').innerText = '尾流吸入 · 蓄力 ' + pct + '%'
    }
  } else {
    $('chain').hidden = true
    $('draft').hidden = true
    $('level').style.width = p.energy + '%'
    $('state').innerText =
      (p.brake
        ? '制动'
        : p.charge
          ? '穿环加速'
          : p.boost
            ? '超频推进'
            : p.lock
              ? '回能中'
              : p.catchup > 0.2
                ? '追赶辅助'
                : '自动巡航') +
      '　⚡ ' +
      Math.round(p.energy) +
      '%'
  }
  $('progress').innerHTML = [...g.players]
    .reverse()
    .map(
      (q) =>
        '<b style="left:' +
        (q.s / (length * lapsTotal)) * 100 +
        '%;background:#' +
        colors[q.id].toString(16) +
        ';' +
        (!q.i ? 'outline:2px solid white' : '') +
        '"></b>',
    )
    .join('')
  place('dot', p.x, p.y)
  $('radar').classList.toggle('maelstrom', !!vortex)
  $('ring').hidden=!!vortex || !!g.aurora && wrap(p.s)>=1550 && wrap(p.s)<2110
  if (g.stars && isOpenSky(p.s) && !gate.mini) place('ring', 0, 0)
  else place('ring', gate.x, gate.y)
}

function frame(now) {
  const dt =
    playback && latest?.paused
      ? 0
      : playback
        ? Math.min(0.15, ((now - last) * speed) / 1000)
        : mode === 'pause'
          ? 0
          : Math.min(0.1, (now - last) / 1000)
  last = now
  time += dt
  if ((mode === 'play' || playback) && latest) g = sample(now) || latest
  g.focus = focus
  g.rank = (g.order || g.players.map((p) => p.i)).map((i) => g.players[i])
  const p = g.players[0]
  if (mode === 'count' && ready) {
    const n = Math.ceil(count)
    count -= dt
    if (Math.ceil(count) !== n) tone(count <= 0 ? 1100 : 620)
    if (count <= 0) {
      $('hud').classList.remove('on-grid')
      mode = 'play'
      send('go')
      push()
      document.querySelector('canvas').style.cursor = appStore.mouse ? 'none' : 'default'
    }
  }
  push()
  if (ctx) {
    const wet = g.tide && wrap(p.s) >= 1100 && wrap(p.s) < (g.poseidon ? 2900 : g.abyss ? 2650 : 1900)
    engine.frequency.setTargetAtTime(wet ? 32 + p.v * .56 : 48 + p.v * 1.24, ctx.currentTime, 0.06)
    volume.gain.setTargetAtTime(
      appStore.sound && mode === 'play' ? g.skyPull && wrap(p.s)>650 && wrap(p.s)<720 ? .002 : wet ? .012 : (p.boost ? 0.052 : 0.026) : 0,
      ctx.currentTime,
      0.065,
    )
  }
  if (mode === 'play' || mode === 'count') hud(p)
  const onGrid = mode === 'count' || (mode === 'pause' && previous === 'count')
  draw(g, dt, time, mode === 'menu', appStore.overlay === 'setup', onGrid ? count : 0)
  requestAnimationFrame(frame)
}

const initialReplay = new URLSearchParams(location.search).get('replay')
home()
requestAnimationFrame(frame)
