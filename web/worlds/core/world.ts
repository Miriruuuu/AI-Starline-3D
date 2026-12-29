import * as T from 'three'

export interface WorldOptions {
  seed?: number
  clearRadius?: number
  signal?: AbortSignal
}

export interface WorldFrame {
  time: number
  delta: number
  celebration?: { age: number; intensity: number; color?: number }
}

export function randomStream(seed: number) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
}

// All resources in an instance are local, including geometry shared by siblings.
export function disposeTree(root: T.Object3D) {
  root.removeFromParent()
  const resources = new Set<T.Material | T.BufferGeometry | T.Texture>()
  root.traverse(node => {
    if (node instanceof T.InstancedMesh) node.dispose()
    if (!(node instanceof T.Mesh || node instanceof T.Points || node instanceof T.Line)) return
    resources.add(node.geometry)
    for (const m of [node.material].flat()) {
      resources.add(m)
      for (const value of Object.values(m)) if (value instanceof T.Texture) resources.add(value)
      if (m instanceof T.ShaderMaterial) {
        for (const u of Object.values(m.uniforms)) if (u.value instanceof T.Texture) resources.add(u.value)
      }
    }
  })
  resources.forEach(r => r.dispose())
  root.clear()
}
