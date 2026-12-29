import { fauna, plankton } from './fauna'
import * as T from 'three'
import { disposeTree, type WorldFrame, type WorldOptions } from '../core/world'
import { sea, waterUniforms } from './water'
import { buildReef } from './reef'
import { createWhale } from './whale'

export { createWhale } from './whale'

export function createAtlantis({seed=731,clearRadius=55,signal}: WorldOptions = {}) {
  signal?.throwIfAborted()
  const root = new T.Group()
  root.name = 'Atlantis'
  const water = waterUniforms()
  const whale = createWhale()
  const layers = {
    water: sea(water),
    temple: buildReef(seed,water),
    whale: whale.root,
    fauna: fauna(water,seed),
    particles: plankton(water,seed),
  }
  root.add(...Object.values(layers))
  root.scale.setScalar(Math.max(1,clearRadius/55))
  function update({time, celebration}: WorldFrame) {
    root.updateWorldMatrix(true, false)
    water.origin.value.setFromMatrixPosition(root.matrixWorld)
    water.scale.value = root.matrixWorld.getMaxScaleOnAxis()
    water.clock.value = time
    water.wave.value = celebration?.age ?? -1
    water.boost.value = celebration?.intensity ?? 0
    water.tint.value.setHex(celebration?.color ?? 0x63ffe4)
    const a = time*Math.PI/36 - .77
    whale.root.position.set(78*Math.sin(a),51+7*Math.cos(2*a),-78*Math.cos(a))
    whale.root.rotation.set(.1*Math.sin(a*2),-a,-.16*Math.sin(a*2),'YZX')
    whale.update(time)
  }
  update({time:0,delta:0})
  return { root, layers, update, dispose() { disposeTree(root) } }
}
