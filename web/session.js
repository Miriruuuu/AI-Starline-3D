let session = 0,
  seq = 0,
  lastInput = '',
  lastEvent = 0,
  a,
  b,
  arrival = 0,
  opened = false
const ws = new WebSocket('ws://' + location.host + '/race')
const pending = new Map()
export const metrics = { frames: [], latencies: [] }
let previous
export function send(op, data = {}) {
  if (ws.readyState === 1) ws.send(JSON.stringify({ ...data, op, session }))
}
export function begin(op, data) {
  session++
  seq = lastEvent = 0
  a = b = null
  lastInput = ''
  pending.clear()
  send(op, data)
}
export function input(cmd) {
  const key = JSON.stringify(cmd)
  if (key === lastInput) return
  lastInput = key
  pending.set(++seq, performance.now())
  send('input', { ...cmd, seq })
}
export function reset() {
  pending.clear()
  lastInput = ''
  a = b = null
  lastEvent = 0
}
export function connect(ready, frame, error) {
  ws.onopen = () => {
    opened = true
    ready()
  }
  if (ws.readyState === 1 && !opened) ready()
  ws.onclose = () => error('本机连接已断开，请重新启动服务并刷新页面')
  ws.onmessage = ({ data }) => {
    const j = JSON.parse(data)
    if (j.session !== session) return
    if (j.error) return error(j.error)
    if (j.ready) return frame(j)
    arrival = performance.now()
    a = b
    b = j
    j.events = j.events.filter((e) => e.seq > lastEvent)
    if (j.events.length) lastEvent = j.events.at(-1).seq
    frame(j)
  }
}
export function sample(now) {
  if (!b) return
  if (previous && now - previous < 500 && metrics.frames.length < 60000) metrics.frames.push(now - previous)
  previous = now
  for (const [s, t] of pending)
    if (s <= b.ack) {
      metrics.latencies.push(performance.now() - t)
      pending.delete(s)
    }
  if (!a || b.paused || b.file || a.tick >= b.tick) return b
  const f = Math.min(1, Math.max(0, (performance.now() - arrival) * 0.06 * (b.rate || 1) + 0.35))
  const players = b.players.map((p, i) => {
    const v = { ...p },
      q = a.players[i]
    for (const k of ['x', 'y', 's', 'v', 'vx', 'vy']) v[k] = q[k] + (p[k] - q[k]) * f
    return v
  })
  const seekers = b.seekers?.map((m) => {
    const prev = a.seekers?.find((q) => q.id === m.id)
    if (!prev) return m
    const v = { ...m }
    for (const k of ['s', 'x', 'y']) v[k] = prev[k] + (m[k] - prev[k]) * f
    return v
  })
  return { ...b, players, seekers, time: a.time + (b.time - a.time) * f }
}
