import * as T from 'three'
import { disposeTree, type WorldFrame, type WorldOptions } from '../core/world'
import { uniforms, groveMaterial } from './grove'
import { twilight, wilderness, fireflies, butterflies, shafts } from './glade'
import { village } from './village'
import { createWorldTree } from './tree'
export { createWorldTree }

export function createEvergreen({ seed = 603, clearRadius = 55, signal }: WorldOptions = {}) {
  signal?.throwIfAborted()
  const root = new T.Group(),
    u = uniforms(),
    mat = groveMaterial(u)
  root.name = 'Evergreen'
  const tree = createWorldTree(seed)
  tree.root.position.set(158 * Math.sin(0.22), 0, -158 * Math.cos(0.22))
  tree.root.rotation.y = -0.22
  const town = village(seed + 1, mat)
  const layers = {
    sky: twilight(u),
    shafts: shafts(u),
    forest: wilderness(seed + 2, mat),
    tree: tree.root,
    village: town.root,
    plants: town.plants,
    fireflies: fireflies(u, seed + 3),
    butterflies: butterflies(u, seed + 4),
  }
  root.add(...Object.values(layers))
  root.scale.setScalar(Math.max(1, clearRadius / 55))
  function update({ time, celebration }: WorldFrame) {
    root.updateWorldMatrix(true, false)
    u.origin.value.setFromMatrixPosition(root.matrixWorld)
    u.scale.value = root.matrixWorld.getMaxScaleOnAxis()
    u.time.value = time
    u.age.value = celebration?.age ?? -1
    u.power.value = celebration?.intensity ?? 1
    tree.update(time, u.age.value, u.power.value)
  }
  update({ time: 0, delta: 0 })
  return { root, layers, update, dispose: () => disposeTree(root) }
}
