import * as T from 'three'
import { Rig } from './rig'
import { metal, lit, blend, mirror, joint, TAU, type Hull } from './workshop'
import { exhaust } from './plume'
import type { CraftSpec } from './poses'

export const STARWING_SPEC: CraftSpec = {
  id: 'starwing-mk1',
  code: 'STARWING',
  name: '星翼 MK-I',
  category: '科幻',
  tagline: '折叠式光刃 · 双联离子推进',
  pose: 'prone_fly',
  divePitch: 0.885,
  previewYaw: -0.29,
}
const ceramic = metal(0xebf3fc, 0.35),
  steel = metal(0x536887),
  hull = metal(0x223255, 0.69)
const night = 0x0d162f,
  trim = metal(0xffad48, 0.64)

function spar(h: Hull, tint: number) {
  // A rigid leading spar, two shear plates and a floating lower knife.
  h.plate(
    night,
    [
      [0, 0.045],
      [0.18, 0.205],
      [0.57, 0.24],
      [1.56, 0.88],
      [1.28, 0.49],
      [0.49, -0.006],
      [0.28, -0.068],
      [0.035, -0.14],
    ],
    0,
    0.129,
  )
  h.plate(
    hull,
    [
      [0, 0.029],
      [0.12, 0.198],
      [0.54, 0.184],
      [1.526, 0.84],
      [1.163, 0.465],
      [0.452, 0.027],
      [0.14, -0.067],
    ],
    0,
    0.153,
    'xy',
    steel,
  )
  h.plate(
    ceramic,
    [
      [0.053, 0.076],
      [0.19, 0.216],
      [0.54, 0.229],
      [0.879, 0.438],
      [0.704, 0.261],
      [0.479, 0.136],
      [0.315, 0.137],
      [0.235, 0.076],
    ],
    0,
    0.168,
    'xy',
    steel,
  )
  h.plate(
    steel,
    [
      [0.704, 0.261],
      [0.945, 0.469],
      [1.54, 0.859],
      [1.359, 0.688],
    ],
    0,
    0.165,
  )
  h.plate(
    lit(tint),
    [
      [0.429, 0.048],
      [0.556, 0.14],
      [0.657, 0.171],
      [1.61, 0.899],
      [1.303, 0.584],
      [0.56, 0.047],
    ],
    0,
    0.174,
  )
  h.plate(
    lit(0xf6ffff),
    [
      [0.86, 0.311],
      [1.442, 0.741],
      [1.237, 0.543],
    ],
    0,
    0.181,
  )
  h.plate(
    steel,
    [
      [0.166, -0.077],
      [0.47, -0.039],
      [1.344, 0.431],
      [1.064, 0.2],
      [0.406, -0.192],
      [0.147, -0.224],
    ],
    0,
    0.094,
    'xy',
    night,
  )
  h.plate(
    lit(tint, 0.82),
    [
      [0.33, -0.105],
      [0.522, -0.065],
      [1.417, 0.48],
      [1.143, 0.226],
      [0.535, -0.114],
    ],
    0,
    0.107,
  )
  h.plate(
    hull,
    [
      [0.018, -0.173],
      [0.235, -0.158],
      [0.597, -0.239],
      [1.001, -0.071],
      [0.777, -0.281],
      [0.347, -0.366],
      [0.15, -0.32],
    ],
    0,
    0.086,
    'xy',
    steel,
  )
  h.plate(
    ceramic,
    [
      [0.1, -0.216],
      [0.274, -0.2],
      [0.552, -0.274],
      [0.862, -0.158],
      [0.644, -0.302],
      [0.389, -0.328],
    ],
    0,
    0.103,
  )
  h.plate(
    lit(tint),
    [
      [0.31, -0.363],
      [0.646, -0.311],
      [1.064, -0.102],
      [0.757, -0.317],
      [0.487, -0.398],
    ],
    0,
    0.083,
  )
  for (const f of [-1, 1]) {
    h.plate(
      night,
      [
        [0.13, 0.059],
        [0.195, 0.135],
        [0.28, 0.135],
        [0.211, 0.055],
      ],
      f * 0.091,
      0.009,
    )
    for (let i = 0; i < 3; i++)
      h.box(i === 0 ? trim : night, [0.32 + i * 0.052, 0.178, f * 0.091], [0.022, 0.062, 0.015], [0, 0, -0.59])
    h.box(trim, [0.464, -0.287, f * 0.062], [0.062, 0.03, 0.016], [0, 0, -0.19])
    h.tube(night, [0.114, -0.056, 0], [0.114, -0.056, f * 0.097], 0.079, 0.079, 8)
    h.tube(steel, [0.114, -0.056, f * 0.1], [0.114, -0.056, f * 0.117], 0.061, 0.056, 8)
    h.ring(lit(tint), [0.114, -0.056, f * 0.12], 0.041, 0.015, 'xy', 12)
  }
}

// Translucent energy between the solid blades, animated in wing space.
function lightSail(rig: Rig, parent: T.Object3D, tint: number) {
  const g = new T.BufferGeometry()
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [0.22, -0.02, 0, 1.527, 0.797, 0, 1.056, 0.184, 0, 0.43, -0.162, 0, 0.8, -0.266, 0, 0.12, -0.3, 0],
      3,
    ),
  )
  g.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4, 0, 3, 5, 5, 3, 4])
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { ...rig.surface.uniforms, hue: { value: new T.Color(tint) } },
    vertexShader: `varying vec2 p;
    void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p;uniform vec3 hue;uniform float uTime,uPower,uFlash;
    void main(){
      float cell=fract((p.x-.54*p.y)*12.);
      float scan=pow(max(0.,cos(p.x*6.-uTime*5.)),9.);
      float a=.15+uPower*.29+uFlash*.2+.19*scan+step(.89,cell)*.13;
      gl_FragColor=vec4(hue+vec3(.12*scan),a);
      #include <colorspace_fragment>
    }`,
  })
  const sail = new T.Mesh(g, m)
  sail.renderOrder = 3
  parent.add(sail)
}

export function createStarwingCraft(accent: number) {
  const rig = new Rig(STARWING_SPEC, accent),
    tint = blend(accent, 0x77d7ff, 0.16)
  const base = rig.part()
  base.plate(
    night,
    [
      [-0.497, 0.081],
      [-0.364, 0.213],
      [0, 0.317],
      [0.364, 0.213],
      [0.497, 0.081],
      [0.406, -0.13],
      [0, -0.346],
      [-0.406, -0.13],
    ],
    0,
    0.218,
    'xy',
    steel,
  )
  base.plate(
    hull,
    [
      [-0.393, 0.024],
      [-0.293, 0.148],
      [0, 0.241],
      [0.293, 0.148],
      [0.393, 0.024],
      [0, -0.259],
    ],
    -0.102,
    0.083,
  )
  for (const s of [-1, 1]) {
    base.box(ceramic, [s * 0.24, -0.09, -0.164], [0.104, 0.338, 0.057], [0, 0, -s * 0.39])
    base.box(lit(tint), [s * 0.305, 0.091, -0.16], [0.085, 0.053, 0.038])
    base.tube(steel, [s * 0.199, 0, -0.12], [s * 0.492, 0.08, -0.105], 0.064)
  }
  base.tube(night, [0, 0, -0.116], [0, 0, -0.208], 0.222, 0.193, 12)
  base.ring(steel, [0, 0, -0.212], 0.18, 0.026, 'xy', 12)
  base.gem(lit(tint, 1.18), [0, 0, -0.22], [0.091, 0.142, 0.055])
  base.gem(lit(0xf4ffff), [0, 0, -0.268], [0.037, 0.064, 0.021])
  const spine = base.mount(rig.group, 0, 1.058, -0.344)
  const dial = rig.part()
  for (let i = 0; i < 4; i++) dial.ring(lit(tint), [0, 0, 0], 0.151, 0.017, 'xy', 6, (TAU * i) / 4, 1.15)
  const rotor = dial.mount(spine, 0, 0, -0.227)
  const light = rig.shine(rig.mark(spine, [0, 0, -0.301]), accent, 0.42, 0.39, 0.95)
  const wings = [-1, 1].map((s) => {
    const pod = mirror(spine, s, 0.366, 0, -0.055)
    const h = rig.part()
    h.plate(
      hull,
      [
        [-0.154, 0.15],
        [-0.092, 0.316],
        [0.09, 0.316],
        [0.159, 0.192],
        [0.14, -0.144],
        [0.061, -0.28],
        [-0.119, -0.214],
      ],
      0,
      0.314,
      'xy',
      steel,
    )
    h.plate(
      ceramic,
      [
        [-0.149, 0.174],
        [-0.064, 0.289],
        [0.081, 0.289],
        [0.147, 0.174],
        [0.112, 0.074],
        [-0.147, 0.111],
      ],
      0,
      0.339,
      'xy',
      steel,
    )
    for (let i = 0; i < 3; i++)
      h.box(i === 1 ? lit(tint) : night, [0, 0.142 + i * 0.048, -0.176], [0.18 - i * 0.023, 0.021, 0.023])
    h.box(night, [0.014, -0.018, -0.179], [0.187, 0.18, 0.058])
    h.box(lit(tint), [0.014, -0.029, -0.214], [0.127, 0.093, 0.018])
    h.box(trim, [0.014, -0.149, -0.153], [0.203, 0.041, 0.041])
    h.tube(steel, [0, -0.178, 0], [0, -0.295, 0], 0.129, 0.149, 8)
    h.tube(night, [0, -0.229, 0], [0, -0.317, 0], 0.152, 0.141, 8)
    h.tube(lit(tint), [0, -0.254, 0], [0, -0.278, 0], 0.16, 0.157, 8)
    h.mount(pod)
    const engine = exhaust(rig, pod, [0, -0.302, 0], 0.126, tint, blend(accent, 0xffffff, 0.23))
    rig.spill(pod, [0, -0.379, -0.082], accent, 1.1, 1.31)
    const jet = rig.ribbon(engine.pivot, 'jet', tint, 0.108, 5)
    const blade = joint(pod, 0.09, 0.063, 0)
    const wing = rig.part()
    spar(wing, tint)
    wing.mount(blade)
    lightSail(rig, blade, tint)
    const tip = rig.mark(blade, [1.59, 0.878, 0])
    const wake = rig.ribbon(tip, 'veil', accent, 0.113, 4, 0.68, [0, 1, 0])
    const shine = rig.shine(tip, accent, 0.25, 0.47, 1.2)
    const chips = rig.dust(rig.mark(blade, [1.31, 0.384, 0]), 'chip', tint, 5, 0.068, 0.38, 0.88, 0.1, 0.76)
    const ion = rig.dust(engine.pivot, 'spark', 0xd0faff, 10, 0.062, 0.32, 0.61, 0.21, 0.82)
    return { s, blade, engine, jet, wake, shine, chips, ion }
  })
  rig.animate = ({ menu, time, flash }) => {
    const { power, phase, gate, pulse, bank, fold, flow } = rig
    rotor.rotation.z = phase * 1.21
    light.alpha = 0.34 + power * 0.29 + 0.21 * gate + (flash ? 0.21 : 0)
    for (const w of wings) {
      const yaw = w.s * bank
      w.blade.rotation.order = 'XYZ'
      w.blade.rotation.set(
        menu ? 0 : -0.79,
        0.19 + fold * 0.72 + 0.17 * power + 0.13 * yaw + 0.035 * Math.sin(phase),
        0.022 * Math.sin(phase * 0.87) - 0.16 * power + 0.19 * pulse - 0.16 * fold - 0.08 * yaw,
      )
      w.blade.scale.x = 1 + 0.05 * gate - 0.19 * fold
      w.engine.pivot.rotation.x = menu ? -1.52 : -1.07 - 0.12 * flow
      w.engine.update(
        time,
        power,
        menu ? 0.29 : 0.36 + 0.25 * flow + 0.83 * power + 0.28 * gate,
        1 + 0.24 * power - 0.13 * yaw,
      )
      w.jet.width = 0.072 + 0.055 * power + 0.026 * gate
      w.jet.length = 3.4 + 2.6 * power
      w.wake.alpha = 0.35 + 0.43 * power
      w.wake.length = 2.3 + 2.5 * power
      w.shine.alpha = 0.25 + 0.32 * power + 0.27 * pulse
      w.chips.rate = menu ? 1.1 : 4 + 19 * power
      w.ion.rate = menu ? 1.1 : 12 + 17 * power
      if (rig.ignite || rig.passed) w.chips.burst = 6
    }
  }
  rig.applyPilotTransform = (_anchor, _ctx, skin) => {
    spine.position.y = skin.mesh.position.y + skin.pieces.armA.position.y * skin.mesh.scale.y - 0.343
  }
  return rig
}
