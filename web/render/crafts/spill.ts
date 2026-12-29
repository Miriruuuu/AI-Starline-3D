import * as T from 'three'
import type { Rig } from './rig'

// Two small pools of reflected light, evaluated only on the matching S8 avatar.
// No world lights, extra passes, or material variants per craft / per pilot.
export function pilotLighting(root: T.Object3D) {
  const lampA = { value: new T.Vector4(0, 0, 0, 1) }
  const lampB = { value: new T.Vector4(0, 0, 0, 1) }
  const glowA = { value: new T.Color(0) }
  const glowB = { value: new T.Color(0) }
  const seen = new Set<T.Material>()
  root.traverse((node) => {
    if (!(node instanceof T.Mesh) || node.name === 'speech:expression') return
    for (const m of Array.isArray(node.material) ? node.material : [node.material]) {
      if (!(m instanceof T.MeshStandardMaterial) || seen.has(m)) continue
      seen.add(m)
      // Preserve the S8 pixel atlas patch and its own program cache key.
      const original = m.onBeforeCompile
      const key = m.customProgramCacheKey()
      m.customProgramCacheKey = () => key + '|pilot-light-1'
      m.onBeforeCompile = (shader, renderer) => {
        original.call(m, shader, renderer)
        Object.assign(shader.uniforms, { lampA, lampB, glowA, glowB })
        shader.vertexShader =
          /* glsl */ `
          uniform vec4 lampA,lampB;
          uniform vec3 glowA,glowB;
          varying vec3 vSpill;
          float falloff(vec4 lamp,vec3 pos,vec3 N) {
            vec3 ray=(viewMatrix*vec4(lamp.xyz,1.)).xyz-pos;
            float d=max(.00001,dot(ray,ray));
            float fade=max(0.,1.-d*lamp.w);
            return fade*fade*(.14+.86*max(0.,dot(N,ray)*inversesqrt(d)));
          }
        ` +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            `#include <project_vertex>
          vec3 clothN=normalize(transformedNormal);
          vSpill=glowA*falloff(lampA,mvPosition.xyz,clothN)+glowB*falloff(lampB,mvPosition.xyz,clothN);
        `,
          )
        shader.fragmentShader =
          'varying vec3 vSpill;\n' +
          shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
            outgoingLight+=vSpill*(.138+.72*diffuseColor.rgb);
            #include <opaque_fragment>`,
          )
      }
    }
  })
  const lamps = [lampA, lampB],
    colors = [glowA, glowB]
  return (rig: Rig, distance: number) => {
    for (let i = 0; i < 2; i++) {
      const src = rig.reflectors[i],
        color = colors[i].value
      if (!src || distance > 48) {
        color.setHex(0)
        continue
      }
      const p = src.anchor.matrixWorld.elements
      lamps[i].value.set(p[12], p[13], p[14], 1 / (src.radius * src.radius))
      color
        .setHex(src.color)
        .multiplyScalar(src.strength * (0.36 + 0.54 * rig.power + 0.55 * rig.gate + 0.24 * rig.pulse))
    }
  }
}
