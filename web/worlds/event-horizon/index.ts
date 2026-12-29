import * as T from 'three'
import { disposeTree, type WorldOptions, type WorldFrame } from '../core/world'
import { createSky } from './sky'
import { createStation, fleet, satellites, tau } from './station'
import { createPlanet, rocks, giant } from './planet'
export { createStation }

export function createHorizon({ seed = 4217, clearRadius = 55, signal }: WorldOptions = {}) {
  signal?.throwIfAborted()
  const root = new T.Group()
  root.name = 'Event Horizon'
  const probes = satellites()
  const sky = createSky(),
    ships = fleet(),
    stations = new T.Group(),
    planets = new T.Group(),
    debris = new T.Group()
  const station = createStation()
  station.root.position.set(-62, 43, -132)
  station.root.rotation.set(-0.24, 0.69, -0.43)
  stations.add(station.root)
  const twins = [1, -1].map((s) => {
    const m = station.root.clone()
    m.position.set(s * 138, 39, 61)
    m.rotation.set(-0.19, -s * 1.38, s * 0.48)
    m.scale.setScalar(0.85)
    stations.add(m)
    return m
  })
  const planet = createPlanet(seed)
  planet.root.position.set(190, 64, -159)
  planet.root.scale.setScalar(46)
  planets.add(planet.root)
  const outer = giant(),
    rear = outer.root
  rear.position.set(-112, 93, 304)
  rear.scale.setScalar(71)

  planets.add(rear)
  const rubble = rocks(seed + 1, 640, 177, 238, 4.2)
  rubble.position.y = 23
  rubble.rotation.z = 0.091
  debris.add(rubble)
  const layers = { sky: sky.root, stations, planets, debris, ships: ships.root, probes: probes.root }
  root.add(...Object.values(layers))
  root.scale.setScalar(Math.max(1, clearRadius / 55))
  function update({ time, celebration }: WorldFrame) {
    const age = celebration?.age ?? -1,
      intensity = celebration?.intensity ?? 1
    sky.uniforms.seconds.value = time
    sky.uniforms.burst.value = age >= 0 && age < 4 ? Math.sin((age * Math.PI) / 4) ** 4 * intensity : 0
    station.update(time, age, intensity)
    twins.forEach((m) =>
      m.children.forEach((part, i) => part.quaternion.copy(station.root.children[i].quaternion)),
    )
    planet.update(time)
    outer.update(time)
    rubble.rotation.y = (time * tau) / 280
    ships.update(time)
    probes.update(time)
  }
  update({ time: 0, delta: 0 })
  return { root, layers, update, lens: sky.uniforms.lens, dispose: () => disposeTree(root) }
}
