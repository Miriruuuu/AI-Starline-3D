import * as T from 'three'
import { frame, pos, TAU } from '../game'
import { align, polar, Foundry } from './circuit/foundry'
import { quads, noiseGLSL } from './circuit/flow'

export const itemNames = { 1: '追踪星导', 4: '虚空水雷', 9: '光速跃迁' }
export const itemColors = { 1: 0xb776ff, 4: 0xffac36, 9: 0x38faff }
export const reduced = matchMedia('(prefers-reduced-motion: reduce)')

function mineCore() {
  const b = new Foundry(),
    lit = [1, 0, 0]
  const facet = (r, z) => Array.from({ length: 6 }, (_, i) => polar((i * TAU) / 6, r, z))
  b.prism(facet(0.18, -0.43), facet(0.54, 0), 0x403478)
  b.prism(facet(0.54, 0), facet(0.26, 0.37), 0x221538)
  b.plate(facet(0.2, 0), 0.4, 0.11, 0xff2769, lit)
  for (let k = 0; k < 3; k++) {
    const a = (k * TAU) / 3
    b.arc(a + 0.26, 1.69, 0.47, 0.105, 0, 0.17, 0x973aff, lit)
    b.plate(
      [polar(a - 0.28, 0.43), polar(a + 0.28, 0.43), polar(a + 0.11, 0.84), polar(a - 0.13, 1.09)],
      0,
      0.29,
      0x401e62,
    )
    b.plate(
      [polar(a, 0.48), polar(a + 0.09, 0.8), polar(a - 0.12, 1.09), polar(a - 0.12, 0.75)],
      0.16,
      0.05,
      0xff1d66,
      lit,
    )
    b.arc(a, 0.22, 0.32, 0.08, 0.31, 0.04, 0xffedff, lit)
  }
  return b.geometry()
}
function fieldMaterial() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { age: { value: 0 }, ally: { value: 0 } },
    vertexShader: `varying vec2 p; void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p;uniform float age,ally;
      void main(){
        float d=length(p),a=atan(p.y,p.x);
        float armed=step(.45,age);
        float pulse=fract(age*1.9);
        float aa=max(.018,fwidth(d));
        float ring=1.-smoothstep(.036,.036+aa,abs(d-2.45));
        float arcs=step(.26,fract(a*1.90986+age*.38));
        float scan=exp(-abs(d-.48-1.92*pulse)*8.)*(1.-pulse);
        float rim=exp(-abs(d-2.45)*6.);
        float power=ring*mix(.35,.98,armed)*mix(arcs,1.,armed)+armed*(.28*scan+.34*rim);
        float markers=step(.945,cos(a*6.))*step(2.13,d)*step(d,2.42);
        vec3 ink=mix(vec3(.66,.12,1.),vec3(1.,.009,.09),armed*(1.-ally));
        gl_FragColor=vec4(ink+vec3(.32)*markers,min(1.,power+.8*markers)*mix(1.,.38,ally)*(1.-smoothstep(4.8,5.,age)));
        #include <colorspace_fragment>
      }`,
  })
}
function warpCone() {
  const geo = new T.CylinderGeometry(0.08, 3.35, 6.5, 56, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 1.4)
  return new T.Mesh(
    geo,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
      blending: T.AdditiveBlending,
      uniforms: { phase: { value: 0 } },
      vertexShader: `varying vec2 flow;void main(){flow=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 flow;uniform float phase;
      void main(){
        float u=flow.x*6.2831853,t=1.-flow.y;
        float waves=fract(3.5*t-3.*phase);
        float edge=pow(max(0.,1.-abs(waves-.55)*9.),3.);
        float rays=pow(max(0.,cos(17.*u+1.5*t+phase*2.)),14.);
        float mask=smoothstep(.14,.39,t)*(1.-smoothstep(.65,1.,t));
        float alpha=(.045+.52*edge+.34*rays)*mask;
        gl_FragColor=vec4(.10+.4*edge,.74,1.,alpha);
        #include <colorspace_fragment>
      }`,
    }),
  )
}
export function arsenal(parent, body) {
  const clock = { value: 0 }
  const rush = quads(
    { clock },
    156,
    `
    ${noiseGLSL}
    uniform float clock;
    varying vec2 uv0;
    varying float bright;
    void main(){
      float id=float(gl_InstanceID);
      float t=fract(clock*(1.65+random01(id+41.)*.98)+random01(id+123.));
      float a=random01(id+1.)*6.2831853;
      float len=.08+.35*random01(id+5.);
      float r=.34+1.36*t+position.y*len*.5;
      vec2 line=axis(a)*r+axis(a+1.5708)*position.x*(.0016+.004*t);
      uv0=position.xy;
      bright=smoothstep(.1,.42,t)*(1.-smoothstep(.84,1.,t));
      gl_Position=vec4(line,0.,1.);
    }`,
    `varying vec2 uv0;varying float bright;
    void main(){
      float mask=(1.-abs(uv0.x))*(1.-abs(uv0.y));
      gl_FragColor=vec4(.34,.88,1.,bright*mask*.87);
      #include <colorspace_fragment>
    }`,
  )
  rush.material.depthTest = false
  parent.add(rush)
  const cone = warpCone(),
    cones = Array.from({ length: 8 }, () => cone.clone())
  for (const m of cones) {
    m.matrixAutoUpdate = false
    parent.add(m)
  }
  const core = mineCore(),
    plane = new T.PlaneGeometry(5.4, 5.4)
  const mines = []
  const exit = new T.RingGeometry(0.94, 1, 64)
  const waves = cones.map(() => {
    const m = new T.Mesh(
      exit,
      new T.MeshBasicMaterial({
        color: 0x72ffff,
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    parent.add(m)
    m.matrixAutoUpdate = false
    return m
  })
  const wires = new T.LineSegments(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({ color: 0xe294ff, transparent: true, opacity: 0.61, depthWrite: false }),
  )
  const linePos = new T.BufferAttribute(new Float32Array(96 * 6), 3)
  wires.geometry.setAttribute('position', linePos)
  wires.frustumCulled = false
  parent.add(wires)
  const rot = new T.Matrix4(),
    scale = new T.Vector3()
  function makeMine() {
    const gem = new T.Mesh(core, body),
      ring = new T.Mesh(plane, fieldMaterial())
    gem.matrixAutoUpdate = ring.matrixAutoUpdate = false
    parent.add(gem, ring)
    return { gem, ring }
  }
  function update(g, p, free, gap, events) {
    const now = g.time
    clock.value = cone.material.uniforms.phase.value = now
    rush.visible = !free && !reduced.matches && !!g.inventory[p.i].warp
    for (const q of g.players) {
      const mesh = cones[q.i]
      mesh.visible = !!g.inventory[q.i].warp && !q.done && (free || Math.abs(gap(q.s)) < 180)
      if (mesh.visible) {
        align(q.s, q.x, q.y, mesh.matrix)
        mesh.matrixWorldNeedsUpdate = true
      }
      waves[q.i].visible = false
    }
    for (const e of events) {
      if (!e.kind.startsWith('warp_')) continue
      const t = (now - e.tick / 120) / 0.44
      if (t < 0 || t >= 1) continue
      const m = waves[e.i]
      m.visible = true
      m.material.opacity = 0.85 * (1 - t)
      const q = g.players[e.i]
      align(e.s + (q.s - e.s) * 0.91 - 1, e.x, e.y, m.matrix).scale(scale.setScalar(1.3 + t * 8))
      m.matrixWorldNeedsUpdate = true
    }
    let used = 0,
      lines = 0
    for (const m of g.mines) {
      if (!free && (gap(m.s) < -10 || gap(m.s) > 185)) continue
      if (!mines[used]) mines.push(makeMine())
      const { gem, ring } = mines[used++]
      const age = Math.max(0, now - m.born / 120),
        open = T.MathUtils.smoothstep(age, 0, 0.38)
      const group = g.mines.filter((n) => n.born === m.born && n.owner === m.owner)
      const center = (axis) => group.reduce((v, n) => v + n[axis], 0) / group.length
      const x = m.x * open + center('x') * (1 - open),
        y = m.y * open + center('y') * (1 - open)
      gem.visible = ring.visible = true
      align(m.s, x, y, ring.matrix)
      gem.matrix
        .copy(ring.matrix)
        .multiply(rot.makeRotationZ(2 * now + (m.index * TAU) / 3))
        .scale(scale.setScalar(0.38 + 0.62 * open))
      ring.matrix.scale(scale.setScalar(0.12 + 0.88 * open))
      gem.matrixWorldNeedsUpdate = ring.matrixWorldNeedsUpdate = true
      ring.material.uniforms.age.value = age
      ring.material.uniforms.ally.value = +(m.owner === p.i)
      if (age < 0.45 && group.length === 3) {
        const n = group[(m.index + 1) % 3],
          h = frame(m.s)
        for (const v of [pos(h, x, y), pos(h, x + (n.x - m.x) * open, y + (n.y - m.y) * open)])
          linePos.setXYZ(lines++, v.x, v.y, v.z)
      }
    }
    for (let i = used; i < mines.length; i++) mines[i].gem.visible = mines[i].ring.visible = false
    wires.geometry.setDrawRange(0, lines)
    if (lines) linePos.needsUpdate = true
  }
  return update
}

// Sample the visible hull rather than cloning animated rigs and their materials.
// Both trailing copies share one draw, with near-camera points fading out.
export function warpEcho(parent) {
  const count = 2400,
    geo = new T.BufferGeometry()
  const attr = new T.BufferAttribute(new Float32Array(count * 2 * 3), 3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position', attr)
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying float opacity;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        opacity=(gl_VertexID%2==0?.43:.22)*smoothstep(1.,4.,-p.z);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(12./max(1.,-p.z),1.,3.5);
      }`,
    fragmentShader: `varying float opacity;
      void main(){
        float w=1.-smoothstep(.12,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(.06,.83,1.,opacity*w);
        #include <colorspace_fragment>
      }`,
  })
  const cloud = new T.Points(geo, mat)
  cloud.frustumCulled = false
  cloud.renderOrder = 6
  parent.add(cloud)
  const v = new T.Vector3(),
    dir = new T.Vector3(),
    pieces = []
  return (root, p) => {
    cloud.visible = !!root && !reduced.matches
    if (!cloud.visible) return
    root.updateWorldMatrix(true, true)
    pieces.length = 0
    let total = 0
    root.traverseVisible((m) => {
      if (
        !m.isMesh ||
        m.isInstancedMesh ||
        m.isSkinnedMesh ||
        m.material?.transparent ||
        !m.geometry.attributes.position
      )
        return
      pieces.push(m)
      total += m.geometry.attributes.position.count
    })
    const f = frame(p.s)
    dir
      .copy(f.t)
      .addScaledVector(f.r, p.vx / 145)
      .addScaledVector(f.u, p.vy / 145)
    let n = 0,
      offset = 0
    for (const m of pieces) {
      const a = m.geometry.attributes.position
      for (; offset < a.count && n < count * 2; offset += Math.max(1, total / count)) {
        v.fromBufferAttribute(a, Math.floor(offset)).applyMatrix4(m.matrixWorld).addScaledVector(dir, -1.2)
        attr.setXYZ(n++, v.x, v.y, v.z)
        v.addScaledVector(dir, -1.05)
        attr.setXYZ(n++, v.x, v.y, v.z)
      }
      offset -= a.count
    }
    attr.needsUpdate = true
    geo.setDrawRange(0, n)
  }
}
