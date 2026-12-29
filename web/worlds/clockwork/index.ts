import * as T from 'three'
import { disposeTree, type WorldFrame, type WorldOptions } from '../core/world'
import { createClock } from './clock'
import { district } from './city'
import { fleet, railway, viaduct } from './transit'
import { sunset, vapor } from './sky'
import { metal } from './metal'
import { Architecture } from '../core/architecture'
export { createClock }

export function createClockwork({ seed = 1886, clearRadius = 55, signal }: WorldOptions = {}) {
  signal?.throwIfAborted()
  const root = new T.Group(),
    time = { value: 0 }
  root.name = 'Clockwork Empire'
  const city = district(seed),
    mat = metal(),
    track = viaduct(new Architecture(), mat)
  const trains = railway(mat),
    ships = fleet(mat),
    steam = vapor(city.vents, time)
  const clock = createClock(mat)
  clock.root.position.z = -145
  clock.root.position.y = 54
  const clocks = new T.Group()
  const reverse = clock.root.clone()
  reverse.position.z = 145
  reverse.rotation.y = Math.PI
  clocks.add(clock.root, reverse)
  const layers = {
    city: city.root,
    clocks,
    track,
    trains: trains.root,
    ships: ships.root,
    steam: steam.root,
    sky: sunset(time),
  }
  root.add(...Object.values(layers))
  root.scale.setScalar(Math.max(1, clearRadius / 55))
  for (const group of [city.root, track])
    group.traverse((n) => {
      if (n instanceof T.InstancedMesh) n.material = mat
    })
  function update(frame: WorldFrame) {
    root.updateWorldMatrix(true, false)
    mat.uniforms.ground.value.set(root.matrixWorld.elements[13], root.matrixWorld.getMaxScaleOnAxis())
    const t = (time.value = frame.time),
      age = frame.celebration?.age ?? -1
    clock.update(t, age)
    reverse.children.forEach((m, i) => {
      const source = clock.root.children[i]
      m.position.copy(source.position)
      m.quaternion.copy(source.quaternion)
    })
    trains.update(t)
    ships.update(t)
    steam.update(t, age, trains.root.visible, clocks.visible, city.root.visible)
  }
  update({ time: 0, delta: 0 })
  return { root, layers, engine: trains.engine, update, dispose: () => disposeTree(root) }
}
