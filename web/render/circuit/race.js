import { isRiftTrack } from '../../game'
import * as T from 'three'
import { celestialEnd, isOpenSky, R, TAU, track, length, wrap, frame, nodes, N, colors, spacing, throat } from '../../game'
import { align, Foundry, metal } from './foundry'
import { quads } from './flow'

const distance = (a, b) => Math.abs(wrap(a - b + length / 2) - length / 2)
const pad = (n) => String(n).padStart(2, '0')

// One mipmapped ledger of race lettering, projected onto concave in-world fascias.
function typeset(spec, sectors) {
  const page = document.createElement('canvas')
  const w = 1024,
    h = 160
  page.width = w
  page.height = h * (sectors.length + 1)
  const p = page.getContext('2d')
  const accent = spec.accent
  function polygon(points, ink) {
    p.fillStyle = ink
    p.beginPath()
    for (const [x, y] of points) p.lineTo(x, y)
    p.closePath()
    p.fill()
  }
  function text(label, x, y, size, ink, italic = false, limit = w) {
    p.save()
    p.translate(x, y)
    if (italic) p.transform(1, 0, -0.19, 1, 0, 0)
    p.fillStyle = ink
    p.font = '900 ' + size + 'px "Arial Black",Arial,sans-serif'
    p.textAlign = 'center'
    p.textBaseline = 'middle'
    p.fillText(label, 0, 0, limit)
    p.restore()
  }
  for (let i = 0; i <= sectors.length; i++) {
    p.save()
    p.translate(0, h * i)
    polygon(
      [
        [0, 80],
        [62, 6],
        [962, 6],
        [1024, 80],
        [970, 154],
        [54, 154],
      ],
      '#07122a',
    )
    polygon(
      [
        [22, 80],
        [69, 17],
        [953, 17],
        [1002, 80],
        [950, 143],
        [74, 143],
      ],
      '#112443',
    )
    polygon(
      [
        [122, 139],
        [153, 17],
        [905, 17],
        [862, 139],
      ],
      '#071932',
    )
    p.fillStyle = accent
    p.fillRect(74, 6, 876, 5)
    p.fillRect(76, 149, 872, 4)
    for (const side of [-1, 1]) {
      p.save()
      p.translate(side === 1 ? 0 : w, 0)
      p.scale(side, 1)
      for (let j = 0; j < 3; j++) {
        const x = 10 + j * 31
        polygon(
          [
            [x, 80],
            [x + 46, 21],
            [x + 65, 21],
            [x + 22, 80],
            [x + 65, 139],
            [x + 46, 139],
          ],
          j === 0 ? '#ffffff' : accent,
        )
      }
      p.restore()
    }
    if (i === 0) {
      text('STAR', 379, 67, 110, '#ffffff', true, 317)
      text('LINE', 665, 67, 110, accent, true, 253)
      // Race slash cutting through the logotype.
      polygon(
        [
          [216, 77],
          [775, 65],
          [773, 69],
          [209, 82],
        ],
        '#071932',
      )
      text('0 1    /    S T A R T    +    F I N I S H', 512, 126, 22, '#beebff')
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < 4; k++)
          if ((j + k) % 2 === 0) {
            p.fillStyle = j > 1 ? accent : '#fafcff'
            for (const x of [146, 814]) p.fillRect(x + j * 16, 40 + k * 16, 16, 16)
          }
    } else {
      text(spec.shortEn + '    /    ' + Math.round(sectors[i - 1]) + ' M', 512, 42, 34, accent, true, 660)
      text('SECTOR  ' + pad(i + 1), 511, 101, 76, '#ffffff', true, 582)
      for (const x of [162, 788]) {
        p.fillStyle = accent
        for (let n = 0; n < i + 1; n++) p.fillRect(x + n * 20, 62, 12, 50)
      }
    }
    p.restore()
  }
  const map = new T.CanvasTexture(page)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function marquees(spec, sectors) {
  const map = typeset(spec, sectors)
  const positions = [],
    uv = [],
    idx = []
  const loc = [11.5, ...sectors]
  const quads = 48
  for (const [i, s] of loc.entries()) {
    const M = align(s)
    const p = new T.Vector3()
    for (let j = 0; j <= quads; j++) {
      const f = j / quads
      const a = (f - 0.5) * (i ? 0.88 : 1.41)
      const k = positions.length / 3
      for (const top of [0, 1]) {
        const r = R + (i ? 0.73 : 0.68) + top * (i ? 1.97 : 3.16)
        p.set(r * Math.sin(a), r * Math.cos(a), i ? 1 : 0).applyMatrix4(M)
        positions.push(p.x, p.y, p.z)
        uv.push(f, 1 - (i + 1 - top) / loc.length)
      }
      if (j < quads) idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  const mat = new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.05, side: T.FrontSide })
  const mesh = new T.Mesh(geo, mat)
  function update(me, free) {
    let closest = 0,
      d = Infinity
    for (let i = 0; i < loc.length; i++) {
      const ds = wrap(loc[i] - me.s + length / 2) - length / 2
      if (ds > (free ? -86 : -6) && Math.abs(ds) < d) {
        closest = i
        d = Math.abs(ds)
      }
    }
    mesh.visible = d < 150
    geo.setDrawRange(closest * quads * 6, quads * 6)
    mat.opacity = 1 - T.MathUtils.smoothstep(d, 95, 150)
  }
  return { mesh, update, dispose: () => map.dispose() }
}

// Triple light banks are real parts of the arch and follow the game's countdown.
function launchArch(uniforms, spec) {
  const f = new Foundry()
  const alloy = 0x7894ad,
    night = 0x0c1a32,
    porcelain = 0xdce7ee,
    trim = 0x364867,
    accent = spec.accent
  const lamp = [0, 0, 1]
  for (let k = 0; k < 16; k++) {
    const a = (k * TAU) / 16
    const anchor = k % 2 === 0
    f.arc(a, 0.385, R + 0.49, 1.11, 0, 1.27, night)
    f.arc(a, 0.35, R + 0.63, 0.71, 0.74, 0.27, trim)
    f.arc(a, 0.312, R + 0.73, 0.47, 0.909, 0.1, alloy)
    f.arc(a, 0.282, R + 0.77, 0.38, 0.986, 0.083, night)
    for (let j = 0; j < 7; j++) {
      f.arc(a + (j - 3) * 0.034, 0.023, R + 0.821, 0.26, 1.045, 0.06, accent, [(j % 2) + 1, 0, 1])
    }
    for (const side of [-1, 1]) {
      f.arc(a, 0.373, R + 0.29, 0.72, 1.55 * side, 0.39, trim)
      f.arc(a, 0.367, R + 0.315, 0.53, 1.762 * side, 0.059, porcelain)
      f.arc(a, 0.31, R + 0.404, 0.173, 1.817 * side, 0.068, k % 2 ? accent : 0xffffff, lamp)
      f.arc(a, 0.287, R + 0.25, 0.059, 1.53 * side, 0.23, accent, lamp)
      f.arc(a + side * 0.162, 0.031, R + 0.44, 1.46, 0, 3.98, alloy)
      f.arc(a + side * 0.161, 0.015, R + 0.35, 1.52, 0, 4.06, night)
      f.arc(a + side * 0.161, 0.011, R + 0.324, 0.066, 0, 3.92, 0xdce9fb, lamp)
    }
    if (anchor) {
      f.arc(a, 0.157, R + 0.31, 2.34, 0, 4.06, night)
      f.arc(a, 0.113, R + 0.32, 2.2, 2.07, 0.15, alloy)
      f.arc(a, 0.094, R + 0.37, 1.97, 2.181, 0.12, 0x101933)
      for (let j = 0; j < 3; j++) {
        f.arc(a, 0.066, R + 0.52 + j * 0.56, 0.43, 2.282, 0.087, accent, [3 - j, 0, 1])
        f.arc(a, 0.08, R + 0.238, 0.09, -1.27 + j * 1.27, 0.904, accent, [1 + j, 0, 1])
      }
      f.arc(a, 0.133, R + 2.25, 0.49, 0, 4.62, porcelain)
      f.arc(a, 0.073, R + 2.22, 0.68, 0, 4.72, trim)
      f.arc(a, 0.034, R + 2.39, 0.23, 2.4, 0.07, 0xffad4a, lamp)
      for (const sign of [-1, 1]) {
        f.arc(a + sign * 0.066, 0.013, R + 0.31, 1.93, 2.125, 0.11, accent, lamp)
        f.arc(a + sign * 0.055, 0.018, R + 0.21, 0.102, 0, 3.98, porcelain)
      }
    }
  }
  // Forward pylon brackets cradle the floating overhead race title.
  for (const side of [-1, 1]) {
    const a = Math.PI * 0.5 + 0.706 * side
    f.arc(a, 0.042, R + 0.57, 2.32, -5.87, 11.34, trim)
    f.arc(a, 0.024, R + 0.49, 0.17, -5.87, 11.35, accent, lamp)
    f.arc(a, 0.09, R + 0.55, 2.89, -11.78, 0.62, night)
    f.arc(a, 0.047, R + 0.46, 2.58, -11.5, 0.301, porcelain)
  }
  const mat = metal(
    uniforms,
    /* glsl */ `
    uniform float time,at,lapsize,lapAge,launch;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      viewPoint=-p.xyz;
      float d=min(at,lapsize-at);
      visibility=1.-smoothstep(123.,193.,d);
      glow=control.z;paint=color;
      if(control.x>0.){
        float phase=4.-ceil(-launch);
        if(launch<0.){
          float lit=step(control.x,phase);
          paint=mix(vec3(.044,.074,.14),vec3(1.,.036,.011),lit);
          glow=lit;
        }else if(launch<1.6)paint=vec3(.016,1.,.45);
        else if(lapAge<1.)paint=vec3(1.,.74,.18);
      }
      gl_Position=projectionMatrix*p;
    }`,
  )
  const mesh = new T.Mesh(f.geometry(), mat)
  mesh.matrix.copy(align(0))
  mesh.matrixAutoUpdate = false
  mesh.name = 'Starline / control gantry'
  return mesh
}

function sectorArches(sectors, spec) {
  const m = new Foundry()
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12
    m.arc(a, 0.49, R + 0.45, 0.67, 0, 0.85, 0x102036)
    m.arc(a, 0.466, R + 0.51, 0.48, 0.47, 0.15, 0x90aabc)
    m.arc(a, 0.375, R + 0.55, 0.21, 0.58, 0.06, spec.accent, [0, 0, 1])
    m.arc(a, 0.456, R + 0.36, 0.12, 0, 0.37, spec.accent, [0, 0, 1])
    for (const side of [-1, 1]) {
      m.arc(a + side * 0.223, 0.04, R + 0.37, 1.08, 0, 1.37, 0x233048)
      m.arc(a + side * 0.22, 0.018, R + 0.355, 1.14, 0, 1.44, 0xe1eff7)
    }
    if (i % 3 === 0) {
      m.arc(a, 0.147, R + 0.27, 1.54, 0, 1.64, 0x233653)
      for (let j = -1; j <= 1; j++)
        m.arc(a + j * 0.04, 0.019, R + 0.24, 1.28, 0, 1.69, spec.accent, [0, 0, 1], 0.022)
    }
  }
  const mat = metal(
    {},
    `
    void main(){
      viewPoint=-(modelViewMatrix*instanceMatrix*vec4(position,1.)).xyz;
      visibility=1.-smoothstep(100.,163.,length(viewPoint));
      paint=color;
      glow=control.z;
      gl_Position=projectionMatrix*vec4(-viewPoint,1.);
    }`,
  )
  const mesh = new T.InstancedMesh(m.geometry(), mat, sectors.length)
  mesh.frustumCulled = false
  sectors.forEach((s, i) => mesh.setMatrixAt(i, align(s)))
  mesh.name = 'Sector split gates'
  return mesh
}

// The outer wall of each distinct high-curvature turn carries three chevrons.
// Adjacent samples vote on the direction to reject single-node curvature noise.
function markers(uniforms, spec) {
  const candidates = []
  const period = length / N
  for (let i = 0; i < N; i++) {
    let x = 0,
      y = 0
    for (let j = -7; j <= 7; j++) {
      const knot = nodes[(i + j + N) % N]
      x += knot.kx / 15
      y += knot.ky / 15
    }
    const strength = Math.hypot(x, y)
    if (strength > 0.0108) candidates.push({ strength, s: i * period, angle: Math.atan2(y, x) })
  }
  candidates.sort((a, b) => b.strength - a.strength)
  const turns = []
  for (const t of candidates) {
    if (turns.every((u) => distance(u.s, t.s) > 110)) turns.push(t)
  }
  const m = new Foundry()
  // The chevrons point toward the turn, NOT the forward axis of the tube.
  for (let j = 0; j < 3; j++) {
    const x = -R - 0.37 - j * 0.89
    for (const side of [-1, 1]) {
      for (const [border, z, color] of [
        [0.15, 0.06, 0x061226],
        [0, 0.17, 0xdffbff],
      ]) {
        m.plate(
          [
            [x + border, 0],
            [x - 0.76, side * (1.25 + border)],
            [x - 1.23 - border, side * (1.25 + border)],
            [x - 0.49 - border, 0],
          ],
          z,
          0.1,
          color,
          [j, 0, border ? 0 : 1],
        )
      }
    }
  }
  const mat = metal(
    { ...uniforms, accent: { value: new T.Color(spec.accent) } },
    /* glsl */ `
    uniform float time;
    uniform vec3 accent;
    void main(){
      viewPoint=-(modelViewMatrix*instanceMatrix*vec4(position,1.)).xyz;
      float d=length(viewPoint);
      visibility=smoothstep(9.,24.,d)*(1.-smoothstep(72.,112.,d));
      float light=.5+.5*cos(time*6.2+control.x*1.35);
      paint=control.z>0.?mix(accent,vec3(1.),light):color;
      glow=control.z*(.28+light);
      gl_Position=projectionMatrix*vec4(-viewPoint,1.);
    }`,
  )
  const points = []
  for (const turn of turns)
    for (const step of [46, 22, 0]) {
      const s = wrap(turn.s - step)
      if (
        (s>350 && s<celestialEnd()) || (isRiftTrack() && isOpenSky(s)) ||
        distance(s, 0) < 25 ||
        track.planes.some((p) => distance(s, p * length) < 7)
      )
        continue
      const matrix = align(s).multiply(new T.Matrix4().makeRotationZ(turn.angle))
      const besideIris = Math.abs(s - throat - Math.round((s - throat) / spacing) * spacing) < 18
      points.push({ s, matrix, besideIris })
    }
  const mesh = new T.InstancedMesh(m.geometry(), mat, Math.max(1, points.length))
  mesh.name = 'Turn indicators'
  mesh.frustumCulled = false
  function update(g, p) {
    let n = 0
    for (const point of points) {
      if (wrap(point.s - p.s) < 117 && !(g.combat && point.besideIris)) mesh.setMatrixAt(n++, point.matrix)
    }
    mesh.count = n
    mesh.visible = n > 0
    if (n) mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, update }
}

function startBays(uniforms) {
  const mesh = quads(
    uniforms,
    8,
    /* glsl */ `
    attribute vec2 dock;
    attribute vec3 tint;
    varying vec2 xy;
    varying vec3 paint;
    void main(){
      paint=tint;
      xy=position.xy;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(dock+xy*2.43,-.18,1.);
    }`,
    /* glsl */ `
    varying vec2 xy;
    varying vec3 paint;
    uniform float launch;
    float stripe(float d,float w){return 1.-smoothstep(w,w+.016,abs(d));}
    void main(){
      float a=atan(xy.y,xy.x),r=length(xy);
      float ring=stripe(r-.79,.009)*step(.06,fract(a*1.909859+.04));
      float ticks=stripe(r-.875,.032)*step(.75,fract(a*3.819718-launch*.26));
      float light=ring+ticks*.47+exp(-abs(r-.79)*17.)*.33;
      vec3 c=paint;
      if(abs(xy.y+.78)<.093&&abs(xy.x)<.43){
        float i=floor((xy.x+.43)/.29);
        float dx=abs(fract((xy.x+.43)/.29)-.5);
        c=vec3(.01,.036,.078);light=.84;
        if(dx<.35&&abs(xy.y+.78)<.049){
          c=launch>=0.?vec3(.04,1.,.4):vec3(1.,.06,.026);
          if(launch<-3.+i)c=vec3(.17,.24,.30);
          light=1.;
        }
      }
      gl_FragColor=vec4(c,min(1.,light)*(1.-smoothstep(.02,.46,launch)));
      #include <colorspace_fragment>
    }`,
    false,
  )
  const dock = new T.InstancedBufferAttribute(new Float32Array(8 * 2), 2)
  const tint = new T.InstancedBufferAttribute(new Float32Array(8 * 3), 3)
  mesh.geometry.setAttribute('dock', dock)
  mesh.geometry.setAttribute('tint', tint)
  mesh.matrix.copy(align(0))
  mesh.matrixAutoUpdate = false
  mesh.name = 'Launch marks'
  const col = new T.Color()
  function update(g) {
    mesh.visible = uniforms.launch.value < 0.46
    if (!mesh.visible) return
    mesh.geometry.instanceCount = g.players.length
    for (const p of g.players) {
      const [x, y] = track.grid[p.slot ?? p.i]
      dock.setXY(p.i, x, y)
      col.setHex(colors[p.id])
      tint.setXYZ(p.i, col.r, col.g, col.b)
    }
    dock.needsUpdate = tint.needsUpdate = true
  }
  return { mesh, update }
}

export function raceWorks(uniforms, spec) {
  const sectors = track.planes
    .slice(0, -1)
    .map((f) => f * length)
    .filter((s) => celestialEnd() ? s<350 || s>celestialEnd() : !isRiftTrack() || !isOpenSky(s))
  const banner = marquees(spec, sectors)
  const grid = startBays(uniforms)
  const turns = markers(uniforms, spec)
  const launch = launchArch(uniforms, spec)
  const sector = sectorArches(sectors, spec)
  const group = new T.Group()
  group.add(banner.mesh, launch, sector, turns.mesh, grid.mesh)
  return {
    group,
    update(g, me, free) {
      banner.update(me, free)
      grid.update(g)
      turns.update(g, me)
      launch.visible = distance(me.s, 0) < 194
      sector.visible = sectors.some((s) => distance(s, me.s) < 176)
    },
    dispose: banner.dispose,
  }
}
