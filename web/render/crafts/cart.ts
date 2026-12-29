import * as T from 'three'
import { Rig } from './rig'
import { joint, lit, metal, TAU, type Hull, type V } from './workshop'
import { seat, grip } from './fitting'
import { exhaust } from './plume'
import type { CraftSpec } from './poses'

export const CART_SPEC: CraftSpec = {
  id: 'cart-404',
  code: 'CART-404',
  name: '极速购物车',
  category: '整活',
  pose: 'cloud_ride',
  uprightRace: true,
  tagline: '双涡轮特卖 · 穿环自动打小票',
  previewYaw: -0.87,
  previewPitch: 0.23,
}
const red = 0xe62c37,
  dark = 0x19273e,
  steel = metal(0xc6d8e8, 0.65),
  alloy = metal(0x5f7797, 0.77),
  yellow = 0xffc23c
const white = 0xfff7e6,
  tire = 0x202337
// Pixel price plates on both sides and the tail.
function number(h: Hull, s: number, y: number, z: number) {
  const place = (x: number, v: number, depth: number): V =>
    s ? [s * (0.697 + depth), y + v, z - x * s] : [-x, y + v, z - depth]
  const box = (x: number, v: number, d: number, w: number, b: number, color: number) =>
    h.box(color, place(x, v, d), s ? [0.024, b, w] : [w, b, 0.024])
  box(0, 0, 0, 0.59, 0.262, red)
  box(0, -0.114, 0.009, 0.59, 0.027, yellow)
  for (let j = 0; j < 3; j++) {
    const pattern = j === 1 ? '111101101101111' : '101101111001001'
    for (let i = 0; i < 15; i++)
      if (pattern[i] === '1')
        box(
          (j - 1) * 0.149 + ((i % 3) - 1) * 0.039,
          0.011 + (2 - Math.floor(i / 3)) * 0.038,
          0.019,
          0.04,
          0.039,
          white,
        )
  }
}
function basket(h: Hull) {
  h.box(dark, [0, 0.485, 0.075], [1.27, 0.074, 1.71])
  h.box(red, [0, 0.541, 0.075], [1.29, 0.053, 1.73])
  h.box(0x983142, [0, 0.678, -0.105], [0.69, 0.25, 0.76])
  h.box(red, [0, 0.795, -0.105], [0.75, 0.075, 0.76])
  for (const s of [-1, 1]) {
    const x = s * 0.674
    h.wire(
      steel,
      [
        [x, 1.267, -0.979],
        [x, 1.16, -0.777],
        [x, 1.16, 1.056],
        [x * 0.92, 0.55, 0.925],
        [x * 0.92, 0.55, -0.755],
        [x, 1.16, -0.777],
      ],
      0.033,
    )
    h.tube(red, [x, 1.16, -0.777], [x, 1.16, 1.056], 0.046)
    for (let i = 1; i < 13; i++) {
      const t = i / 13
      h.tube(steel, [x * 0.92, 0.55, -0.755 + 1.68 * t], [x, 1.16, -0.777 + 1.833 * t], 0.013, 0.013, 5)
    }
    for (let i = 1; i <= 3; i++) {
      const t = i / 4,
        u = x * (0.92 + 0.08 * t),
        y = 0.55 + 0.61 * t
      h.tube(steel, [u, y, -0.755 - 0.022 * t], [u, y, 0.925 + 0.131 * t], 0.014, 0.014, 6)
    }
    number(h, s, 0.96, 0.53)
    h.wire(
      alloy,
      [
        [s * 0.53, 0.531, -0.56],
        [s * 0.53, 0.293, -0.754],
        [s * 0.53, 0.293, 0.78],
        [s * 0.53, 0.533, 0.62],
      ],
      0.045,
    )
    for (const z of [-0.7, 0.745]) {
      h.tube(steel, [s * 0.53, 0.304, z], [s * 0.53, 0.208, z], 0.065)
      for (const f of [-1, 1]) h.box(alloy, [s * 0.53 + f * 0.084, 0.182, z], [0.028, 0.172, 0.082])
    }
    for (const z of [-0.78, 1.056]) h.box(red, [x, 1.159, z], [0.126, 0.122, 0.127])
  }
  for (const s of [-1, 1]) {
    const end = s < 0 ? -0.777 : 1.056,
      base = s < 0 ? -0.755 : 0.925
    h.tube(red, [-0.68, 1.16, end], [0.68, 1.16, end], 0.045)
    for (let i = -5; i <= 5; i++)
      h.tube(steel, [i * 0.103, 0.55, base], [i * 0.112, 1.16, end], 0.014, 0.014, 5)
    for (let i = 1; i <= 3; i++) {
      const t = i / 4,
        y = 0.55 + 0.61 * t,
        z = base + (end - base) * t
      h.tube(steel, [-0.62 - 0.054 * t, y, z], [0.62 + 0.054 * t, y, z], 0.015, 0.015, 6)
    }
  }
  h.tube(steel, [-0.69, 1.267, -0.979], [0.69, 1.267, -0.979], 0.046)
  h.tube(red, [-0.544, 1.267, -0.979], [0.544, 1.267, -0.979], 0.064)
  h.tube(steel, [-0.675, 1.16, 0.27], [0.675, 1.16, 0.27], 0.032)
  h.tube(dark, [0.464, 1.015, 0.71], [0.464, 1.11, 0.71], 0.126, 0.131)
  h.tube(yellow, [0.464, 1.106, 0.71], [0.464, 1.13, 0.71], 0.133)
  h.box(dark, [0.574, 1.062, 0.71], [0.173, 0.068, 0.107])
  for (const s of [-1, 1]) h.tube(yellow, [s * 0.135, 1.16, 0.27], [s * 0.395, 1.16, 0.27], 0.044)
  number(h, 0, 0.992, -0.813)
  h.box(dark, [0, 0.689, -0.842], [0.55, 0.244, 0.235])
  h.box(alloy, [0, 0.714, -0.965], [0.49, 0.155, 0.018])
  h.box(0x100d22, [0, 0.713, -0.98], [0.37, 0.065, 0.021])
  h.box(lit(0x55ff9c), [0.215, 0.731, -0.979], [0.035, 0.045, 0.013])
}
function groceries(rig: Rig, parent: T.Group) {
  return ['bag', 'bread', 'melon', 'cola'].map((item, i) => {
    const h = rig.part()
    if (item === 'bag') {
      h.box(0xff9736, [0, 0, 0], [0.32, 0.556, 0.194])
      for (const s of [-1, 1]) {
        h.box(red, [0, s * 0.278, 0], [0.355, 0.069, 0.211])
        for (let k = -4; k <= 4; k++) h.box(0xff6543, [0.037 * k, s * 0.29, 0], [0.014, 0.052, 0.22])
        h.gem(0xffed9a, [0, 0.014, s * 0.101], [0.155, 0.146, 0.025])
        h.star(red, [0, 0.008, s * 0.131], 0.117, 5, 0.49)
      }
    } else if (item === 'bread') {
      h.tube(0xe38b3b, [0, -0.35, 0], [0, 0.35, 0], 0.098, 0.119)
      for (const s of [-1, 1]) h.bulb(0xf8a44a, [0, s * 0.35, 0], [0.115, 0.15, 0.115])
      for (let k = -2; k <= 2; k++) h.box(0xffde87, [0, 0.131 * k, 0.105], [0.163, 0.048, 0.029], [0, 0, 0.39])
    } else if (item === 'melon') {
      const p = (a: number, b: number): V => [
        0.241 * Math.cos(a) * Math.cos(b),
        0.235 * Math.sin(b),
        0.241 * Math.sin(a) * Math.cos(b),
      ]
      for (let j = 0; j < 20; j++)
        for (let k = -4; k < 4; k++) {
          const a = (TAU * j) / 20,
            b = (TAU * (j + 1)) / 20,
            c = (k * Math.PI) / 8,
            d = ((k + 1) * Math.PI) / 8
          h.quad(j % 2 ? 0x287544 : 0x8dc83f, p(a, c), p(a, d), p(b, d), p(b, c))
        }
      h.wire(
        0x496023,
        [
          [0, 0.23, 0],
          [0, 0.272, 0],
          [0.049, 0.29, 0],
        ],
        0.015,
      )
    } else {
      h.tube(red, [0, -0.17, 0], [0, 0.17, 0], 0.106, 0.106, 14)
      for (const s of [-1, 1]) h.tube(steel, [0, s * 0.17, 0], [0, s * 0.201, 0], 0.108, 0.091, 14)
      h.ring(dark, [0, 0.204, 0], 0.034, 0.018, 'xz', 10)
      h.star(white, [0, 0, 0.109], 0.09)
      h.box(white, [0, -0.103, 0.105], [0.111, 0.018, 0.013])
    }
    const pos: V[] = [
      [-0.48, 1.16, 0.076],
      [0.48, 1.17, -0.107],
      [-0.337, 0.811, 0.752],
      [0.464, 1.22, 0.71],
    ]
    return { mesh: h.mount(parent, ...pos[i]), base: pos[i] }
  })
}
// A single flexible strip. Print rows move at the same speed as the paper feeds out.
function printer(parent: T.Group) {
  const feed = { value: 0 },
    time = { value: 0 }
  const sheet = new T.Mesh(
    new T.PlaneGeometry(1, 1, 1, 36),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { feed, time },
      vertexShader: `varying vec2 p;uniform float feed,time;
 void main(){
 float t=uv.y,d=t*feed;
 p=vec2(uv.x,d-time*2.4);
 vec3 q=vec3(position.x*.302+.17*t*sin(d*5.-time*10.),-.13*d+.21*t*sin(d*7.-time*14.)+.075*t*cos(uv.x*3.+time*11.),-d);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
 }`,
      fragmentShader: `varying vec2 p;
 void main(){
 vec2 q=vec2(p.x,fract(p.y*1.4));
 float row=floor(q.y*15.);
 vec3 c=vec3(1.,.97,.86);
 if(q.x>.09 && q.x<.91){
 if(row<3.){if(fract(sin(floor(q.x*49.)*15.13)*156.71)>.43)c=vec3(.04);}
 else if(row==13.)c=vec3(.9,.05,.07);
 else if(row<12. && fract(q.y*15.)<.43 && (q.x<.29+.31*fract(row*.37)||q.x>.73))c=vec3(.16);
 }
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  sheet.position.set(0, 0.712, -0.994)
  sheet.frustumCulled = false
  parent.add(sheet)
  return (clock: number, amount: number) => {
    time.value = clock
    feed.value = amount * 2.34
    sheet.visible = amount > 0.02
  }
}

export function createCartCraft(accent: number) {
  const rig = new Rig(CART_SPEC, accent),
    body = joint(rig.group),
    h = rig.part()
  basket(h)
  const wheels: T.Mesh[] = []
  const jets = [-1, 1].map((s) => {
    for (const z of [-0.7, 0.745]) {
      const w = rig.part()
      w.tube(tire, [-0.069, 0, 0], [0.069, 0, 0], 0.145, 0.145, 14)
      for (const f of [-1, 1]) {
        w.tube(red, [f * 0.07, 0, 0], [f * 0.076, 0, 0], 0.104, 0.104, 12)
        w.box(white, [f * 0.081, 0, 0], [0.012, 0.17, 0.034])
        w.tube(steel, [f * 0.083, 0, 0], [f * 0.108, 0, 0], 0.042)
      }
      wheels.push(w.mount(body, s * 0.53, 0.137, z))
    }
    const x = s * 0.814,
      y = 0.647
    h.box(alloy, [s * 0.664, y, -0.456], [0.188, 0.38, 0.69])
    for (const [a, b, r, k, c] of [
      [0.107, -0.034, 0.19, 0.26, steel],
      [-0.034, -0.704, 0.26, 0.264, red],
      [-0.705, -0.94, 0.27, 0.223, alloy],
      [-0.94, -1.096, 0.221, 0.243, dark],
    ] as const)
      h.tube(c, [x, y, a], [x, y, b], r, k, 16)
    for (const z of [-0.13, -0.66, -0.82])
      h.tube(z === -0.66 ? yellow : steel, [x, y, z], [x, y, z - 0.056], 0.274, 0.274, 16)
    h.tube(dark, [x, y, 0.11], [x, y, 0.12], 0.161, 0.161, 14)
    h.tube(steel, [x, y, 0.12], [x, y, 0.194], 0.067, 0.005)
    for (let k = 0; k < 12; k++) {
      const a = (k * TAU) / 12,
        dx = Math.cos(a),
        dy = Math.sin(a)
      h.box(alloy, [x + 0.112 * dx, y + 0.112 * dy, 0.127], [0.091, 0.028, 0.018], [0, 0, a + 0.35])
      h.box(k % 2 ? steel : alloy, [x + 0.231 * dx, y + 0.231 * dy, -1.036], [0.046, 0.079, 0.165], [0, 0, a])
    }
    const decal = rig.part()
    decal.star(white, [0, 0, 0], 0.154, 5, 0.45)
    decal.mount(body, x + s * 0.269, y, -0.422).rotation.y = (s * Math.PI) / 2
    h.ring(lit(accent), [x, y, -1.107], 0.176, 0.037)
    const jet = exhaust(rig, body, [x, y, -1.116], 0.161, 0xff8026, 0x25ceff)
    const a = rig.mark(body, [x, y, -1.22])
    rig.spill(body, [x, 0.932, -0.55], 0xff7833, 1.33, 1.18)
    return {
      jet,
      dust: rig.dust(a, 'ember', 0xffaf38, 4, 0.062, 0.37, 1.21, 0.17, 0.8),
      trail: rig.ribbon(a, 'jet', 0x60deff, 0.126, 5, 0.41),
    }
  })
  h.mount(body)
  const cargo = groceries(rig, body),
    print = printer(body)
  rig.animate = ({ time, flinch, menu, preview, charge }) => {
    const { power, bank, phase, gate, flow } = rig
    body.position.y = 0.03 * Math.sin(time * 2.5) + power * 0.009 * Math.sin(phase * 17)
    wheels.forEach((w, i) => {
      w.rotation.x = phase * (i % 2 ? 5 : 3.7)
      w.rotation.y = i % 2 ? 0.39 * bank + 0.19 * power * Math.sin(phase * 12 + i) : 0
    })
    for (const { jet, dust, trail } of jets) {
      jet.update(time, power, 0.38 + 0.17 * flow + 1.12 * power + 0.54 * gate)
      dust.rate = menu ? 1 : 7 + 21 * power
      if (rig.passed) dust.burst = 10
      trail.width = 0.084 + 0.084 * power
      trail.alpha = 0.28 + 0.39 * power
    }
    cargo.forEach(({ mesh, base }, i) => {
      const t = T.MathUtils.clamp((0.32 - Math.max(flinch, rig.contact)) * 3.125, 0, 1)
      const jump = 4 * t * (1 - t)
      mesh.position.set(
        base[0] + bank * (i === 2 ? 0.093 : i === 3 ? 0.008 : 0.034),
        base[1] + jump * (i === 2 ? 0.315 : 0.47) + 0.041 * flow * Math.abs(Math.sin(phase * 3 + i)),
        base[2] - (i === 3 ? 0 : 0.027 * power),
      )
      mesh.rotation.set(
        [-0.15, -0.28, 0.1, 0.21][i] + 0.17 * power + 0.45 * jump,
        0,
        [0.17, -0.209, 0, -0.16][i] - 0.19 * bank + 0.047 * Math.sin(phase + i) + jump * (i % 2 ? -0.68 : 0.8),
      )
    })
    print(time, preview ? power : Math.min(1, (0.84 - charge) * 6 + 0.05, charge * 3))
  }
  rig.applyPilotTransform = (anchor, ctx, skin) => {
    const y = body.position.y
    seat(anchor, skin, [0, 0.955 + y, -0.076], 0, 0.037 + 0.067 * rig.power)
    skin.pieces.body.rotation.y = -0.055 * rig.bank
    if (ctx.menu) skin.pieces.head.rotation.y = 0.28
    for (const s of [-1, 1] as const) grip(anchor, skin, s, [s * 0.257, y + 1.16, 0.27])
  }
  return rig
}
