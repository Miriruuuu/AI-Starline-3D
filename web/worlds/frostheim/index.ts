import * as T from 'three'
import { disposeTree, type WorldFrame, type WorldOptions } from '../core/world'
import { createIceDragon } from './dragon'
import { kingdom } from './kingdom'
import { winterUniforms, sky, snowfall, frostMaterial } from './winter'

export { createIceDragon }

export function createFrostheim({ seed = 1221, clearRadius = 55, signal }: WorldOptions = {}) {
  signal?.throwIfAborted()
  const root = new T.Group()
  root.name = 'Frostheim'
  const u = winterUniforms(),
    city = kingdom(seed, frostMaterial(u)),
    dragon = createIceDragon()
  city.root.add(city.runes)
  const layers = {
    sky: sky(u),
    peaks: city.peaks,
    castle: city.root,
    dragon: dragon.root,
    snow: snowfall(u, seed + 1),
  }
  root.add(...Object.values(layers))
  root.scale.setScalar(Math.max(1, clearRadius / 55))
  function update({ time, celebration }: WorldFrame) {
    root.updateWorldMatrix(true, false)
    u.origin.value.setFromMatrixPosition(root.matrixWorld)
    u.scale.value = root.matrixWorld.getMaxScaleOnAxis()
    u.time.value = time
    const age = (u.age.value = celebration?.age ?? -1)
    u.pulse.value =
      age >= 0 && age < 4 ? Math.sin((Math.PI * age) / 4) ** 2 * (celebration?.intensity ?? 1) : 0
    u.strength.value = celebration?.intensity ?? 1
    city.update(age, u.strength.value)
    const a = (time * Math.PI) / 24 - 0.28
    dragon.root.position.set(89 * Math.sin(a), 47 + 8 * Math.cos(a * 3), -89 * Math.cos(a))
    dragon.root.rotation.y = -a
    dragon.update(time)
  }
  update({ time: 0, delta: 0 })
  return { root, layers, aurora: u.aurora, update, dispose: () => disposeTree(root) }
}
