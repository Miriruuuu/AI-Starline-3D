import { Race, nodes, gates, length, TAU } from '../../demo/STARLINE/game.js'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
const save = (path, obj) => fs.writeFileSync(path, JSON.stringify(obj))
const files = ['game.js', 'view.js', 'main.js', 'package-lock.json', 'index.html']
save(
  'docs/reference/manifest.json',
  Object.fromEntries(
    files.map((f) => [
      f,
      createHash('sha256')
        .update(fs.readFileSync('../demo/STARLINE/' + f))
        .digest('hex'),
    ]),
  ),
)
save('assets/tracks/archive/arc.frames', { length, nodes })
for (const id of ['arc', 'wave']) {
  const points = Array.from({ length: 96 }, (_, i) => {
    const a = (TAU * i) / 96,
      { sin, cos } = Math
    return id === 'arc'
      ? [
          222 * cos(a) + 23 * sin(3 * a) ** 2 + 21 * sin(2 * a),
          46 * sin(2 * a) + 24 * sin(4 * a) - 19 * sin(a),
          -241 * sin(a) - 17 * sin(3 * a),
        ]
      : [215 * cos(a) + 31 * sin(4 * a), 81 * sin(3 * a) + 23 * sin(5 * a), -217 * sin(a) + 19 * cos(4 * a)]
  })
  const track = {
    id,
    name: id === 'arc' ? '引力弧线' : '潮汐折返',
    version: 1,
    world: 'event-horizon',
    radius: 14,
    samples: 1200,
    bands: 6,
    depth: 8.7,
    pulse: 1.65,
    frequency: 2.34,
    offset: 0.025,
    modes: ['solo', 'classic', 'battle'],
    planes: [0.25, 0.5, 0.75, 1],
    grid: Array.from({ length: 8 }, (_, i) =>
      i ? [8 * Math.cos((TAU * (i - 1)) / 7), 8 * Math.sin((TAU * (i - 1)) / 7)] : [0, 0],
    ),
    gates: gates.map(({ x, y, s }) => [s / length, x, y]),
    points,
  }
  fs.writeFileSync('assets/tracks/archive/' + id + '.json', JSON.stringify(track, null, 2))
}
let rows = []
for (let i = 0; i < 6; i++) {
  const race = new Race(undefined, 0, i !== 5, i === 5)
  for (let t = 0; t < 3600; t++) {
    let a = [
      {},
      { x: t < 130 ? 0.6 : -0.6, brake: t > 130 },
      { y: 0.42, boost: true },
      { x: 1, boost: true },
      {},
      { fire: true, boost: true },
    ][i]
    if (i === 4) {
      race.time += 1 / 120
      const p = race.players[0]
      race.bot(p)
      race.time -= 1 / 120
      a = { x: p.dx, y: p.dy, boost: p.boost, brake: p.brake }
    }
    race.step(1 / 120, a)
    const p = race.players[0]
    rows.push(
      [
        i,
        a.x || 0,
        a.y || 0,
        +!!a.boost,
        +!!a.brake,
        +!!a.fire,
        p.s,
        p.x,
        p.y,
        p.v,
        p.energy,
        p.hits,
        p.rings,
        p.bumps,
        p.received,
      ].join(' '),
    )
  }
}
fs.writeFileSync('tests/reference.txt', rows.join('\n'))
const g = new Race(undefined, 0, false, true)
let begin = performance.now()
while (!g.rank.every((p) => p.done)) g.step(1 / 120, {}, true)
save('docs/reference/battle.json', { elapsed: performance.now() - begin, rank: g.rank })
