import { lacquer, motes } from './worlds'
import { lanes } from './lanes'
import * as T from 'three'
import { N, R, length, nodes, TAU } from '../../game'
import { horizonField, horizonHardware } from '../horizon-track'
import { circuitSignals } from './signals'
import { trackAtlas, visibleStrip, disposeTree } from './path'
import { streams } from './flow'
import { irises } from './iris'
import { starGates } from './gates'
import { raceWorks } from './race'

function buildWall(uniforms) {
  const sides = 64
  const xyz = [],
    radial = [],
    st = [],
    indices = []
  for (let i = 0; i <= N; i++) {
    const h = nodes[i % N]
    for (let j = 0; j <= sides; j++) {
      const a = (j * TAU) / sides,
        c = Math.cos(a),
        s = Math.sin(a)
      const k = xyz.length / 3
      const x = h.r.x * c + h.u.x * s,
        y = h.r.y * c + h.u.y * s,
        z = h.r.z * c + h.u.z * s
      xyz.push(h.c.x + x * R, h.c.y + y * R, h.c.z + z * R)
      radial.push(x, y, z)
      st.push((length * i) / N, j / sides)
      if (i < N && j < sides) indices.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('radial', new T.Float32BufferAttribute(radial, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(st, 2))
  const update = visibleStrip(geo, indices)
  const mesh = new T.Mesh(geo, horizonField(uniforms))
  mesh.renderOrder = 1
  return {
    mesh,
    update,
    dispose() {
      geo.dispose()
      mesh.material.dispose()
    },
  }
}

export function createCircuit(parent, spec) {
  const group = new T.Group()
  group.name = 'Celestial Circuit'
  parent.add(group)
  const atlas = trackAtlas(),
    signals = circuitSignals()
  const uniforms = { ...signals.uniforms, ...atlas.uniforms, ...lacquer(spec) }
  const field = buildWall(uniforms)
  const hardware = horizonHardware(uniforms, spec)
  const flow = streams(uniforms),
    iris = irises(uniforms)
  const works = raceWorks(uniforms, spec)
  const gates = starGates(uniforms)
  const corridors = lanes(uniforms)
  group.add(
    motes(uniforms),
    corridors.group,
    gates.group,
    field.mesh,
    hardware.group,
    flow,
    iris.mesh,
    works.group,
  )
  return {
    note: signals.note,
    clear: signals.clear,
    update(g, me, countdown, dt, free) {
      atlas.update(g)
      signals.update(g, me, countdown, dt)
      field.update(me.s)
      hardware.update(g)
      flow.visible = !free && !me.done && countdown <= 0
      iris.update(g, me)
      works.update(g, me, free)
      gates.update(g, me, signals.events)
      corridors.update(g, me, signals.events)
    },
    dispose() {
      group.removeFromParent()
      works.dispose()
      hardware.dispose()
      field.mesh.removeFromParent()
      field.dispose()
      disposeTree(group)
      atlas.dispose()
    },
  }
}
