import { arsenal, itemColors } from './arsenal'
import { starbursts } from './starburst'
import * as T from 'three'
import { frame, pos, TAU, wrap, length, clamp } from '../game'
import { Foundry, metal, polar, align } from './circuit/foundry'

// All assemblies face down local -Z. Meshes, sparks and trails are pooled across races.
const lit = [1, 0, 0],
  dark = 0x211934,
  violet = 0xa368ff,
  shell = 0xdadfff,
  pink = 0xff244b
function relic(item) {
  const violet = itemColors[item]
  const b = new Foundry()
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6
    b.arc(a, 0.94, 2.35, 0.18, 0, 0.18, dark)
    b.arc(a, 0.91, 2.39, 0.11, 0.11, 0.04, violet, lit)
    b.arc(a, 0.53, 2.44, 0.04, 0.14, 0.03, 0xffeaff, lit)
    for (const side of [-1, 1]) b.arc(a + side * 0.39, 0.033, 2.34, 0.21, 0.12, 0.04, shell, lit, 0.035)
    b.plate([polar(a, 2.19), polar(a - 0.06, 2.39), polar(a + 0.06, 2.39)], 0.12, 0.08, shell, lit)
    b.arc(a, 0.88, 0.96, 0.24, 0, 0.44, 0x463170, undefined, 0.16, 1)
    b.arc(a, 0.81, 1, 0.135, 0.24, 0.07, violet, lit, 0.16, 1)
  }
  return b.geometry()
}
function emblem(item) {
  const b = new Foundry()
  const hex = (r) => Array.from({ length: 6 }, (_, k) => polar((k * TAU) / 6, r))
  b.plate(hex(1.03), 0, 0.35, dark)
  b.plate(hex(0.91), 0.19, 0.05, item === 9 ? 0x056481 : item === 4 ? 0x88420a : 0x592098, lit)
  if (item === 9) {
    for (const y of [-0.21, 0.29]) {
      for (const s of [-1, 1])
        b.plate(
          [
            [0, y + 0.42],
            [s * 0.53, y + 0.03],
            [s * 0.53, y - 0.24],
            [0, y + 0.13],
          ],
          0.26,
          0.06,
          0xddffff,
          lit,
        )
    }
    return b.geometry()
  }
  if (item === 4) {
    b.plate(hex(0.32), 0.26, 0.07, 0xffecfe, lit)
    for (let j = 0; j < 3; j++) {
      const a = (TAU * j) / 3 + TAU / 4
      b.plate([polar(a - 0.42, 0.28), polar(a + 0.42, 0.28), polar(a, 0.78)], 0.25, 0.06, 0xffedb8, lit)
    }
    return b.geometry()
  }
  b.plate(
    [
      [0, 0.81],
      [0.17, 0.39],
      [0.14, -0.31],
      [-0.14, -0.31],
      [-0.17, 0.39],
    ],
    0.25,
    0.05,
    0xffffff,
    lit,
  )
  for (const s of [-1, 1])
    b.plate(
      [
        [s * 0.21, 0.11],
        [s * 0.44, -0.28],
        [s * 0.44, -0.49],
        [s * 0.2, -0.34],
      ],
      0.25,
      0.05,
      shell,
      lit,
    )
  b.plate(
    [
      [-0.12, -0.39],
      [0.12, -0.39],
      [0, -0.74],
    ],
    0.25,
    0.05,
    0xff90eb,
    lit,
  )
  return b.geometry()
}
function torpedo() {
  const b = new Foundry()
  const ring = (r, z) => Array.from({ length: 10 }, (_, k) => polar((k * TAU) / 10, r, z))
  for (const [z, r, end, r2, c, l] of [
    [-1.64, 0.02, -1, 0.205, pink, lit],
    [-1, 0.205, -0.87, 0.224, dark],
    [-0.87, 0.23, -0.8, 0.23, 0xffb158, lit],
    [-0.8, 0.22, 0.68, 0.25, dark],
    [0.67, 0.26, 0.87, 0.31, 0x504362],
    [0.88, 0.31, 0.96, 0.31, pink, lit],
    [0.96, 0.31, 1.09, 0.32, dark],
    [1.1, 0.24, 1.24, 0.16, 0xff6829, lit],
    [1.24, 0.16, 1.86, 0.01, 0xffefbb, lit],
  ])
    b.prism(ring(r, z), ring(r2, end), c, l)
  for (let i = 0; i < 4; i++) {
    const a = (TAU * i) / 4
    b.arc(a, 1.13, 0.22, 0.075, -0.14, 1.18, shell)
    b.arc(a, 0.25, 0.298, 0.01, -0.09, 0.55, pink, lit)
    for (const [r, c, l] of [
      [0.62, pink, lit],
      [0.48, dark, undefined],
    ]) {
      const fin = (t) => [
        polar(a + t, 0.25, -0.28),
        polar(a + t, r, 0.57),
        polar(a + t, r, 0.94),
        polar(a + t, 0.25, 0.68),
      ]
      b.prism(fin(-0.085), fin(0.085), c, l)
    }
  }
  return b.geometry()
}
function reticle() {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(13.6, 13.6),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      uniforms: { locked: { value: 0 }, phase: { value: 0 }, friendly: { value: 0 } },
      vertexShader: `varying vec2 coord;
    void main(){coord=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 coord;
    uniform float locked,phase,friendly;
    void main(){
      float d=length(coord), a=atan(coord.y,coord.x);
      float aa=max(.008,fwidth(d));
      float r=mix(2.,1.,friendly);
      float w=abs(d-r);
      float mask=mix(step(.40,fract(a*3.81972+phase)),1.,locked);
      float line=1.-smoothstep(.021,.021+aa,w);
      float tabs=step(.92,cos(a*4.))*(1.-smoothstep(.055,.055+aa,abs(d-r-.16)));
      float crosshair=(1.-smoothstep(.012,.012+aa,min(abs(coord.x),abs(coord.y))))*
          step(.09,d)*(1.-smoothstep(.25,.26,d))*locked;
      float shell=(1.-friendly)*(1.-smoothstep(.03,.03+aa,abs(d-6.)));
      float danger=(1.-friendly)*step(2.,d)*(1.-smoothstep(5.9,6.,d))*.07;
      float core=max(max(line*mask,tabs),max(crosshair,shell*mask));
      float aura=exp(-10.*w)*.53;
      vec3 color=mix(vec3(1.,.002,.018),vec3(.67,.22,1.),friendly);
      gl_FragColor=vec4(mix(color,vec3(1.),.26*core),max(core,aura)+danger);
      #include <colorspace_fragment>
    }`,
    }),
  )
  mesh.renderOrder = 18
  return mesh
}

// Vertex shader expands each burst deterministically from its event age.
// Each pair of plasma filaments uses the real path restored from the replay keyframe.
function plasma(parent) {
  const geo = new T.BufferGeometry(),
    maxPoints = 8192
  const attribute = (name, n) => {
    const attr = new T.BufferAttribute(new Float32Array(maxPoints * n), n).setUsage(T.DynamicDrawUsage)
    geo.setAttribute(name, attr)
    return attr
  }
  const position = attribute('position', 3),
    data = attribute('data', 4)
  const mat = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: { height: { value: 900 } },
    vertexShader: `attribute vec4 data;
    uniform float height;
    varying vec4 ink;
    void main(){
      float t=data.x,id=data.y,mode=data.z;
      vec4 p=modelViewMatrix*vec4(position,1.);
      float size=data.w;
      vec3 rgb=mix(vec3(1.,.026,.065),vec3(1.,.49,.11),step(.5,fract(id*.618)));
      float alpha=1.-t;
      if(mode<.5){
        float a=id+t*10.;
        p.xy+=vec2(cos(a),sin(a))*(.13+t*.34);
        rgb=mix(vec3(1.,.008,.036),vec3(1.,.36,.12),step(2.,id));
        size*=1.-.8*t; alpha*=.51;
      }else{
        float a=id*2.39996;
        float rnd=fract(id*.7183);
        if(mode>1.5)rgb=mix(vec3(.41,.08,1.),vec3(1.,.5,1.),rnd);
        if(mode>3.5){
          float heat=fract(id*.817);
          rgb=mix(vec3(1.,.082,.009),vec3(1.,.76,.17),heat);
          if(mode>4.5)rgb=mix(vec3(.48,.04,1.),vec3(1.,.17,.65),heat);
          float z=fract(id*.387)*2.-1.;
          vec3 dir=vec3(cos(a)*sqrt(1.-z*z),sin(a)*sqrt(1.-z*z),z);
          p.xyz+=dir*(.12+(1.-exp(-5.*t))*(3.+rnd*8.));
          p.y-=t*t*1.9;
          size*=(.55+heat)*(.98-.72*t);
          alpha*=.93;
        }else if(mode>2.5){
          a+=t*3.;
          p.xy+=vec2(cos(a),sin(a))*(1.19+1.25*rnd);
          alpha=sin(t*3.14159);
        }else{
          p.xyz+=vec3(cos(a),sin(a),sin(id*91.))*(.12+t*(2.+rnd*4.));
          size*=1.-.72*t; alpha*=.77;
        }
      }
      ink=vec4(rgb,alpha);
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(height*size/max(1.,-p.z),1.,128.);
    }`,
    fragmentShader: `varying vec4 ink;
    void main(){
      float d=length(gl_PointCoord-.5)*2.;
      float f=max(0.,1.-d);
      gl_FragColor=vec4(mix(ink.rgb,vec3(1.),pow(f,6.)),ink.a*f*f);
      #include <colorspace_fragment>
    }`,
  })
  const points = new T.Points(geo, mat)
  points.frustumCulled = false
  points.renderOrder = 9
  parent.add(points)
  let n = 0
  function add(v, t, i, mode, size) {
    if (n >= maxPoints) return
    position.setXYZ(n, v.x, v.y, v.z)
    data.setXYZW(n++, t, i, mode, size)
  }
  function flush() {
    mat.uniforms.height.value = innerHeight * Math.min(1.45, devicePixelRatio)
    geo.setDrawRange(0, n)
    for (const attr of [position, data]) {
      attr.clearUpdateRanges()
      if (n) attr.addUpdateRange(0, n * attr.itemSize)
      attr.needsUpdate = !!n
    }
    n = 0
  }
  return { add, flush }
}
export function createSeekerStage(parent) {
  const root = new T.Group()
  parent.add(root)
  const bursts = starbursts(root)
  const effects = plasma(root),
    warning = reticle(),
    aim = reticle()
  root.add(warning, aim)
  aim.material.uniforms.friendly.value = 1
  const body = metal(
    {},
    `void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    paint=color;glow=control.x;visibility=1.;viewPoint=p.xyz;
    gl_Position=projectionMatrix*p;
  }`,
  )
  const make = (geo) => {
    const mesh = new T.Mesh(geo, body)
    mesh.matrixAutoUpdate = false
    root.add(mesh)
    return mesh
  }
  const emitter = new Foundry()
  for (let k = 0; k < 8; k++) {
    const a = (TAU * k) / 8
    emitter.arc(a, 0.55, 0.58, 0.056, 0, 0.035, 0xff6b59, lit)
    emitter.plate(
      [polar(a, 0.49), polar(a - 0.09, 0.62), polar(a, k % 2 ? 0.86 : 1.13), polar(a + 0.09, 0.62)],
      0,
      0.04,
      0xffdec5,
      lit,
    )
  }
  const array = make(emitter.geometry())
  const rocket = torpedo(),
    pods = Array.from({ length: 8 }, () => make(rocket))
  const updateArsenal = arsenal(root, body)
  const variants = [1, 4, 9].map((item) => ({ item, ring: relic(item), icon: emblem(item) }))
  const supply = variants.map((v) => ({ rings: make(v.ring), icon: make(v.icon) }))
  const flareGeo = new T.ConeGeometry(0.43, 3.1, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, 2.63)
  const flareMat = new T.MeshBasicMaterial({
    color: 0xffd053,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const jets = pods.map((pod) => {
    const jet = new T.Mesh(flareGeo, flareMat)
    pod.add(jet)
    return jet
  })
  const events = [],
    rotate = new T.Matrix4(),
    current = new T.Vector3(),
    previous = new T.Vector3()
  function note(e) {
    if (
      ['pickup', 'launch', 'blast', 'seeker_wall', 'mine_blast', 'warp_in', 'warp_wall', 'warp_out'].includes(
        e.kind,
      )
    )
      events.push(e)
  }
  function update(g, p, free) {
    const slot = g.inventory?.[p.i]
    root.visible = !!slot
    if (!slot) return
    const now = g.time
    const gap = (s) => wrap(s - p.s + length * 0.5) - length * 0.5
    updateArsenal(g, p, free, gap, events)
    bursts.reset()
    const start = g.capsules.findIndex(
      (c) => gap(c.s) > 0 && gap(c.s) < 155 && p.s + gap(c.s) < length * g.totalLaps,
    )
    for (const [k, { rings, icon }] of supply.entries()) {
      rings.visible = icon.visible = start >= 0 && !slot.item && !p.done
      if (!rings.visible) continue
      const c = g.capsules[start + k],
        d = gap(c.s)
      const variant = variants.find((v) => v.item === c.item)
      rings.geometry = variant.ring
      icon.geometry = variant.icon
      const pull =
        (1 - T.MathUtils.smoothstep(d, 0, 15)) *
        (1 - T.MathUtils.smoothstep(Math.hypot(c.x - p.x, c.y - p.y), 2.9, 3.5))
      align(c.s, c.x, c.y, rings.matrix)
      rings.matrix.multiply(rotate.makeRotationZ(now * 0.94 + k)).scale(current.set(1.39, 1.39, 1))
      align(c.s, c.x + (p.x - c.x) * pull, c.y + (p.y - c.y) * pull, icon.matrix)
      icon.matrixWorldNeedsUpdate = rings.matrixWorldNeedsUpdate = true
      icon.matrix
        .multiply(rotate.makeRotationY(0.32 * Math.sin(now * 3 + k)))
        .scale(current.setScalar(1.31 - 0.9 * pull))
      for (let i = 0; i < 52; ++i)
        effects.add(current.setFromMatrixPosition(icon.matrix), (i * 0.618 + now * 0.56) % 1, i, 3, 0.29)
    }
    array.visible = false
    warning.visible = false
    aim.visible = !free && slot.target >= 0
    if (aim.visible) {
      const q = g.players[slot.target]
      const f = frame(q.s)
      aim.position.copy(pos(f, q.x, q.y))
      aim.quaternion.setFromRotationMatrix(align(q.s))
      aim.material.uniforms.phase.value = -now * 0.9
      aim.scale.setScalar(Math.max(1.6, (q.s - p.s) * 0.033))
    }
    for (const pod of pods) pod.visible = false
    for (const m of g.seekers) {
      if (m.target === p.i && !free) {
        warning.visible = true
        warning.position.copy(pos(frame(p.s), m.ax, m.ay))
        warning.quaternion.setFromRotationMatrix(align(p.s))
        warning.material.uniforms.locked.value = +(m.freeze >= 0)
        warning.material.uniforms.phase.value = now * 2
      }
      if (!free && (gap(m.s) < -13 || gap(m.s) > 175)) continue
      const pod = pods[m.target]
      pod.visible = true
      const terminal = m.freeze >= 0
      jets[m.target].visible = terminal
      align(m.s, m.x, m.y, pod.matrix).multiply(rotate.makeRotationZ(now * 6))
      pod.matrixWorldNeedsUpdate = true
      previous.setFromMatrixPosition(pod.matrix)
      for (let i = m.path.length - 1; i >= 0; i--) {
        const a = m.path[i],
          f = frame(a.s)
        const next = pos(f, a.x, a.y)
        for (let j = 0; j < 10; j++) {
          current.lerpVectors(previous, next, j / 10)
          const age = (m.path.length - 1 - i + j / 10) / m.path.length
          effects.add(current, age, 0, 0, terminal ? 0.48 : 0.34)
          effects.add(current, age, Math.PI, 0, terminal ? 0.39 : 0.28)
        }
        previous.copy(next)
      }
    }
    while (events.length && events[0].tick / 120 < now - 1.2) events.shift()
    for (const e of events) {
      if (e.kind.startsWith('warp_')) continue
      if (e.kind === 'pickup' && e.i !== p.i) continue
      const age = Math.max(0, now - e.tick / 120)
      if (!free && (gap(e.s) < -22 || gap(e.s) > 285)) continue
      const f = frame(e.s),
        pickup = e.kind === 'pickup',
        firing = e.kind === 'launch'
      const x = e.x + (firing ? (e.x > 0 ? -1.15 : 1.15) : 0)
      const center = pos(f, x, e.y)
      if (!pickup && !firing) {
        bursts.show(center, age, e.value, e.kind === 'mine_blast')
        for (let i = 0; i < 248; i++) effects.add(center, age / 1.2, i, e.kind === 'mine_blast' ? 5 : 4, 0.49)
        continue
      }
      if (age > 0.55) continue
      const t = age / 0.55
      center.addScaledVector(f.t, g.players[e.i].v * t * 0.41)
      if (firing && e.i === p.i && t < 0.49) {
        array.visible = true
        align(p.s, p.x + (x - e.x), p.y, array.matrix)
        array.matrix.multiply(rotate.makeRotationZ(t * 4)).scale(current.setScalar(Math.sin(t * 6.4)))
        array.matrixWorldNeedsUpdate = true
      }
      for (let i = 0; i < 48; i++) effects.add(center, t, i, pickup ? 2 : 1, firing ? 0.19 : 0.235)
    }
    effects.flush()
  }
  return {
    update,
    note,
    clear() {
      events.length = 0
    },
  }
}
