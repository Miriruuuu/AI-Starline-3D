import * as T from 'three'
import { N, R, length, nodes, squeeze, wrap, isNoSqueezeZone, openSkyRange } from '../../game'

// All moving parts read the same cross sections as the field. The only upload per
// racing frame is one float per track sample in Battle, never a second squeeze model.
export function trackAtlas() {
  const coords = new Float32Array((N + 1) * 12)
  for (let i = 0; i <= N; i++) {
    const h = nodes[i % N]
    h.c.toArray(coords, i * 4)
    h.r.toArray(coords, (i + N + 1) * 4)
    h.u.toArray(coords, (i + 2 * (N + 1)) * 4)
  }
  const frames = new T.DataTexture(coords, N + 1, 3, T.RGBAFormat, T.FloatType)
  frames.needsUpdate = true
  const values = new Float32Array(N + 1)
  const shrink = new T.DataTexture(values, N + 1, 1, T.RedFormat, T.FloatType)
  shrink.needsUpdate = true
  const openRange = openSkyRange()
  const openSky = { value: new T.Vector2(openRange[0], openRange[1]) }
  let last = -1
  return {
    uniforms: {
      lapsize: { value: length },
      radius: { value: R },
      pathAtlas: { value: frames },
      wallAtlas: { value: shrink },
      openSky,
    },
    update(game) {
      const [s0, s1] = openSkyRange()
      openSky.value.set(s0, s1)
      const active = game.combat || (game.rules ?? 1) >= 2
      const time = active ? game.time : -1
      if (time === last) return
      last = time
      if (time < 0) values.fill(0)
      else
        for (let i = 0; i <= N; i++) {
          const s = (length * i) / N
          values[i] = isNoSqueezeZone(s) ? 0 : squeeze(s, time)
        }
      shrink.needsUpdate = true
    },
    dispose() {
      frames.dispose()
      shrink.dispose()
    },
  }
}

export const wallGLSL = /* glsl */ `
  uniform float lapsize, radius;
  uniform sampler2D wallAtlas;
  float sampleIndex(float s){
    return fract(s/lapsize)*float(textureSize(wallAtlas,0).x-1);
  }
  float squeezeAt(float s){
    float u=sampleIndex(s);
    int n=int(u);
    return mix(texelFetch(wallAtlas,ivec2(n,0),0).r,texelFetch(wallAtlas,ivec2(n+1,0),0).r,fract(u));
  }
`

export const pathGLSL = /* glsl */ `
  ${wallGLSL}
  uniform sampler2D pathAtlas;
  vec3 frameAt(float u, int row){
    int n=int(u);
    return mix(texelFetch(pathAtlas,ivec2(n,row),0).xyz,texelFetch(pathAtlas,ivec2(n+1,row),0).xyz,fract(u));
  }
  vec3 pointOnPath(float s,vec2 offset){
    float u=sampleIndex(s);
    return frameAt(u,0)+normalize(frameAt(u,1))*offset.x+normalize(frameAt(u,2))*offset.y;
  }
`

// A second copy of the indices (not the vertices) lets the draw range straddle
// the lap seam without submitting the unseen kilometres or opening a second pass.
export function visibleStrip(geo, indices, back = 200, ahead = 200) {
  const perSlice = indices.length / N
  const Index = geo.attributes.position.count > 65535 ? Uint32Array : Uint16Array
  const pair = new Index(indices.length * 2)
  pair.set(indices)
  pair.set(indices, indices.length)
  geo.setIndex(new T.BufferAttribute(pair, 1))
  const count = Math.min(N, Math.ceil(((back + ahead) * N) / length) + 2) * perSlice
  return (s) => {
    const first = Math.floor((wrap(s - back) * N) / length)
    geo.setDrawRange(first * perSlice, count)
  }
}

export function disposeTree(group) {
  group.removeFromParent()
  const geometries = new Set(),
    materials = new Set()
  group.traverse((o) => {
    if (o.geometry) geometries.add(o.geometry)
    if (o.material) materials.add(o.material)
    if (o.isInstancedMesh) o.dispose()
  })
  for (const g of geometries) g.dispose()
  for (const m of materials) m.dispose()
}
