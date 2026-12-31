import { starCores } from './starCores'
import * as T from 'three'
import { zoneOf, isRiftTrack, TAU, gates, length, wrap, frame, pos } from '../../game'
import { Foundry, align, metal } from './foundry'
import { noiseGLSL, quads } from './flow'
import { pathGLSL } from './path'

const RING = 3.85
function body() {
  const f = new Foundry()
  // The gold boundary stays fixed. The split instrument bezels turn independently.
  f.arc(0, TAU, RING, 0.114, 0, 0.145, 0xfff6b0, [0, 0, 1])
  f.arc(0, TAU, RING + 0.12, 0.083, 0, 0.105, 0xffab1f, [0, 0, 1])
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8
    f.arc(a, 0.74, 4.09, 0.158, 0, 0.156, 0x462d2f, [1, 0, 0])
    f.arc(a, 0.67, 4.1, 0.102, 0.097, 0.08, 0xffb328, [1, 0, 0.98])
    f.arc(a + 0.23, 0.135, 4.1, 0.105, 0.136, 0.03, 0xfffbce, [1, 0, 1])
    f.arc(a, 0.116, 4.015, 0.28, 0.025, 0.254, 0xcf7024, [1, 0, 0])
    f.arc(a, 0.068, 4.035, 0.249, 0.167, 0.06, 0xffdf8e, [1, 0, 1])
    if (i % 2 === 0) {
      f.arc(a, 0.72, 4.34, 0.063, 0, 0.065, 0xffed79, [-1, 0, 1])
      for (const side of [-1, 1]) {
        f.arc(a + side * 0.4, 0.034, 4.34, 0.084, 0, 0.085, 0xffdf75, [-1, 0, 1])
        f.arc(a + side * 0.47, 0.043, 4.34, 0.084, 0, 0.085, 0xffe6a9, [-1, 0, 1])
      }
    }
    for (let k = -1; k <= 1; k++) {
      f.arc(a + k * 0.031, 0.012, 3.72, 0.124, 0, 0.075, 0xfffcdb, [0, 0, 1])
    }
  }
  return f.geometry()
}

function optics(uniforms) {
  const m = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: /* glsl */ `
      attribute vec4 gateFX;
      attribute vec2 gateDir;
      varying vec2 point;
      varying vec4 state;
      varying vec2 dirFX;
      void main(){
        state=gateFX;dirFX=gateDir;point=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 point;
      varying vec4 state;
      varying vec2 dirFX;
      uniform float time;
      float line(float d,float w,float aa){return 1.-smoothstep(w,w+aa,abs(d));}
      void main(){
        float d=length(point);
        float aa=max(.001,fwidth(d));
        float angle=atan(point.y,point.x);
        if(state.w>.5){
          // Lightweight translucent holographic star-ring with directional beacon & domino wave
          float delta=abs(d-3.85);
          float spin=fract(angle*.63661977-time*.55);
          float dashes=smoothstep(.10,.18,spin)*(1.-smoothstep(.70,.78,spin));
          float core=line(d-3.85,.055,aa)*.92+.46*exp(-delta*5.2)+.16*exp(-delta*1.8);
          float outerArc=line(d-4.18,.038,aa)*dashes*.62;
          float innerGlow=line(d-3.60,.024,aa)*.34;
          // Subtle eccentric crescent glow along the ring itself toward the next mini-ring center
          float guide=0.;
          if(dirFX.x>-9.){
            float da=atan(sin(angle-dirFX.x),cos(angle-dirFX.x));
            guide=exp(-da*da*2.6)*(line(d-3.85,.12,aa)*.9+.35*exp(-delta*3.5));
          }
          float domino=dirFX.y;
          float shape=clamp(core+outerArc+innerGlow+guide,0.,1.);
          vec3 col=mix(vec3(.10,.82,1.),vec3(.82,.98,1.),clamp(core*.55+guide*.75+domino*.9,0.,1.));
          float alpha=(core*.54+outerArc*.85+innerGlow+guide*.72)*.76+domino*shape*.48;
          if(state.y>=0.){
            float k=clamp(state.y/.18,0.,1.);
            float ripple=line(d-(3.85+1.35*k),.09,aa*2.)*(1.-k);
            col=mix(col,vec3(.80,1.,1.),clamp(ripple*1.4,0.,1.));
            alpha+=ripple*.85;
          }
          gl_FragColor=vec4(col,clamp(alpha,0.,.92)*state.x);
          #include <colorspace_fragment>
          return;
        }
        float sweep=pow(.5+.5*cos(4.*angle-time*4.),12.);
        float delta=abs(d-3.85);
        float halo=(.19+.29*sweep)*exp(-delta*2.7)+.63*exp(-delta*11.);
        float back=line(d-4.,.265,aa)*.65;
        float gleam=line(d-3.85,.04,aa);
        vec3 gold=vec3(1.,.51,.032);
        vec3 c=gold;
        float alpha=halo+gleam;
        float outline=max(line(d-3.655,.064,aa),line(d-4.49,.061,aa));
        c=mix(c,vec3(.072,.025,.012),outline*.92);
        alpha+=outline*.78;
        if(d>=3.93&&d<4.26&&state.y<0.){
          c=vec3(.10,.04,.014);alpha=back;
        }
        // The segmented sight spans the actual 25% perfect gate radius.
        float phase=fract(angle*1.273239545+.5);
        float sight=line(d-.9625,.018,aa)*smoothstep(.12,.24,phase)*(1.-smoothstep(.76,.88,phase));
        float diamond=abs(point.x)+abs(point.y);
        float star=line(diamond-.20,.041,aa)+line(diamond,0.,.08);
        float bearing=abs(fract(angle*.63661977+.5)-.5);
        float markers=(1.-smoothstep(.001,.012,bearing))*line(d-1.27,.108,aa);
        float target=(.89*sight+.94*star+.77*markers)*state.z;
        c=mix(c,vec3(1.,.92,.45),min(1.,gleam+target));
        alpha+=target;
        if(state.y>=0.){
          float k=clamp(state.y/.14,0.,1.);
          c=vec3(1.,.86,.42);
          alpha+=.65*line(d-3.85*(1.-k*k),.055,aa*2.);
        }
        gl_FragColor=vec4(c,clamp(alpha,0.,1.)*state.x);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(12, 12), m, gates.length)
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  return mesh
}

function confetti(uniforms) {
  return quads(
    uniforms,
    58,
    /* glsl */ `
    ${pathGLSL}
    ${noiseGLSL}
    uniform vec4 prize;
    uniform float at;
    varying vec2 xy;
    varying vec4 paint;
    void main(){
      float k=float(gl_InstanceID);
      float f=random01(k+8.),seed=random01(k+82.);
      float t=prize.w;
      float a=k*2.39996+.65*seed;
      float life=.25+.24*f;
      float age=min(1.,t/life);
      // A wreath of short starbursts that opens outward, clear of the target.
      vec2 offset=prize.xy+axis(a)*(.87+(2.35+2.7*f)*(1.-(1.-age)*(1.-age)));
      float s=at+(.25+seed*4.6)*(1.-age);
      vec4 p=viewMatrix*vec4(pointOnPath(s,offset),1.);
      xy=position.xy;
      p.xy+=xy*(.065+.12*f)*(1.-age*.58);
      paint=vec4(mix(vec3(1.,.52,.04),vec3(1.,1.,.91),seed),smoothstep(0.,.025,t)*(1.-age));
      gl_Position=projectionMatrix*p;
    }`,
    /* glsl */ `
    varying vec2 xy;
    varying vec4 paint;
    void main(){
      float r=length(xy);
      float star=pow(max(0.,1.-abs(xy.x*xy.y)*8.),4.)*(1.-smoothstep(.04,1.,r));
      gl_FragColor=vec4(paint.rgb,paint.a*(star+exp(-r*4.2)));
      #include <colorspace_fragment>
    }`,
  )
}

// Flowing twin energy guide filaments linking consecutive mini-rings into one continuous Starline conduit.
function helixConduits(uniforms, cores = false) {
  const xyz = [],
    uvs = [],
    indices = []
  const chains = []
  let cur = []
  for (let i = 0; i < gates.length; i++) {
    const g = gates[i]
    if (!g.mini) {
      if (cur.length >= 2) chains.push(cur)
      cur = []
      continue
    }
    if (cur.length) {
      const prev = cur[cur.length - 1]
      const ds = wrap(g.s - prev.s)
      if (ds > 55) {
        if (cur.length >= 2) chains.push(cur)
        cur = []
      }
    }
    cur.push(g)
  }
  if (cur.length >= 2) chains.push(cur)
  if (!chains.length) return null

  const halfW = cores ? 0.125 : 0.24
  for (const chain of chains) {
    // 3 symmetric cross-ribbon starlight guide filaments (120 deg apart) around the ring rim
    for (let strand = 0; strand < 3; strand++) {
      const pts = []
      for (let i = 0; i < chain.length - 1; i++) {
        const a = chain[i],
          b = chain[i + 1]
        const ds = wrap(b.s - a.s)
        const steps = Math.max(2, Math.round(ds / 5))
        const subEnd = i === chain.length - 2 ? steps : steps - 1
        for (let k = 0; k <= subEnd; k++) {
          const t = k / steps
          const s = wrap(a.s + ds * t)
          const h = frame(s)
          const cx = a.x + (b.x - a.x) * t
          const cy = a.y + (b.y - a.y) * t
          const rad = cores
            ? 0.58 + 0.32 * Math.sin(t * Math.PI)
            : (a.radius || RING) + ((b.radius || RING) - (a.radius || RING)) * t
          const rimAng = (strand * TAU) / 3 + (i + t) * 0.26
          const ox = cx + Math.cos(rimAng) * rad
          const oy = cy + Math.sin(rimAng) * rad
          const p = pos(h, ox, oy)
          const radial = h.r.clone().multiplyScalar(Math.cos(rimAng)).addScaledVector(h.u, Math.sin(rimAng))
          const tangent = h.r.clone().multiplyScalar(-Math.sin(rimAng)).addScaledVector(h.u, Math.cos(rimAng))
          pts.push({ p, radial, tangent, s })
        }
      }
      // Build orthogonal cross-ribbons (radial + tangential) so filaments stay volumetric from every angle
      for (const axisKey of ['radial', 'tangent']) {
        const base = xyz.length / 3
        for (let j = 0; j < pts.length; j++) {
          const { p, s } = pts[j]
          const side = pts[j][axisKey]
          xyz.push(
            p.x - side.x * halfW,
            p.y - side.y * halfW,
            p.z - side.z * halfW,
            p.x + side.x * halfW,
            p.y + side.y * halfW,
            p.z + side.z * halfW,
          )
          uvs.push(s, 0, s, 1)
          if (j + 1 < pts.length) {
            const v = base + j * 2
            indices.push(v, v + 1, v + 2, v + 1, v + 3, v + 2)
          }
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main(){
        vUv=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float time,at,lapsize;
      void main(){
        float d=fract((vUv.x-at)/lapsize+.5)*lapsize-lapsize*.5;
        if(d<-14.||d>255.) discard;
        float distFade=(1.-smoothstep(195.,255.,d))*smoothstep(-12.,4.,d);
        float across=1.-abs(vUv.y*2.-1.);
        float core=pow(across,1.6);
        float pulse=pow(.5+.5*sin(vUv.x*.28-time*12.),3.);
        vec3 col=mix(vec3(.08,.82,1.),vec3(.88,.99,1.),pulse*.78);
        float alpha=core*(.28+.54*pulse)*distFade;
        gl_FragColor=vec4(col,alpha);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  return mesh
}

export function starGates(uniforms) {
  const group = new T.Group()
  const geo = body()
  const material = metal(
    uniforms,
    /* glsl */ `
    uniform float time;
    attribute vec4 gateFX;
    void main(){
      float a=control.x*time*.62;
      vec2 xy=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
      float pulse=gateFX.y<0.?0.:smoothstep(0.,.25,gateFX.y);
      vec4 p=modelViewMatrix*instanceMatrix*vec4(xy*(1.+.38*pulse),position.z,1.);
      viewPoint=-p.xyz;
      glow=control.z;
      paint=mix(color,mix(vec3(.09,.62,.98),vec3(.65,.98,1.),control.z),gateFX.w);
      visibility=gateFX.x;
      gl_Position=projectionMatrix*p;
    }`,
  )
  const ring = new T.InstancedMesh(geo, material, gates.length)
  ring.frustumCulled = false
  const fxRing = new T.InstancedBufferAttribute(new Float32Array(gates.length * 4), 4).setUsage(
    T.DynamicDrawUsage,
  )
  const fxShine = new T.InstancedBufferAttribute(new Float32Array(gates.length * 4), 4).setUsage(
    T.DynamicDrawUsage,
  )
  const dirShine = new T.InstancedBufferAttribute(new Float32Array(gates.length * 2), 2).setUsage(
    T.DynamicDrawUsage,
  )
  const shine = optics(uniforms)
  const prize = new T.Vector4()
  const spray = confetti({ ...uniforms, prize: { value: prize } })
  const conduits = helixConduits(uniforms)
  const cores = isRiftTrack() && conduits && starCores(uniforms)
  const threads = cores && helixConduits(uniforms, true)
  if (cores) group.add(cores.group, threads)
  ring.geometry.setAttribute('gateFX', fxRing)
  shine.geometry.setAttribute('gateFX', fxShine)
  shine.geometry.setAttribute('gateDir', dirShine)
  group.add(ring, shine, spray)
  if (conduits) group.add(conduits)
  const tide = zoneOf('current-vortex')
  const slots = gates.map((g, idx) => {
    const matrix = align(g.s, g.x, g.y)
    const scale = (g.radius || RING) / RING
    if (Math.abs(scale - 1) > 0.005) matrix.multiply(new T.Matrix4().makeScale(scale, scale, scale))
    const next = gates[(idx + 1) % gates.length]
    const dsNext = wrap(next.s - g.s)
    const linked = Boolean(g.mini && next.mini && dsNext > 1 && dsNext <= 55)
    const nextAngle = linked ? Math.atan2(next.y - g.y, next.x - g.x) : -10
    return { idx, s: g.s, mini: Boolean(g.mini), linked, nextAngle, matrix }
  })
  const domino = new Float32Array(gates.length)
  function update(g, p, events) {
    if (cores) {
      conduits.visible = !g.stars
      threads.visible = !!g.stars
      cores.update(g, p, events)
    }
    let nRing = 0,
      nShine = 0
    spray.visible = false
    domino.fill(0)
    const now = uniforms.time.value
    for (const e of events) {
      if (g.stars && e.kind === 'gate' && slots.some((slot) => slot.mini && Math.abs(wrap(e.s) - slot.s) < 3))
        continue
      if (e.i === p.i && e.perfect && now - e.when < 0.52) {
        prize.set(e.x, e.y, e.s, Math.max(0, now - e.when))
        spray.visible = true
      }
      if (e.i === p.i && e.kind === 'gate') {
        const age = now - e.when
        if (age >= 0 && age < 0.34) {
          for (let k = 0; k < slots.length; k++) {
            if (!slots[k].mini) continue
            if (Math.abs(wrap(e.s - slots[k].s + length / 2) - length / 2) <= 3) {
              // Forward domino chase highlight on next 2 mini-rings in the chain
              for (let step = 1; step <= 2; step++) {
                const prevIdx = (k + step - 1) % slots.length
                const targetIdx = (k + step) % slots.length
                if (!slots[prevIdx].linked) break
                const localAge = age - step * 0.045
                if (localAge >= 0 && localAge < 0.22) {
                  domino[targetIdx] = Math.max(domino[targetIdx], 1 - localAge / 0.22)
                }
              }
              break
            }
          }
        }
      }
    }
    for (const slot of slots) {
      if (g.tide && tide && slot.s > tide.s0 && slot.s < tide.s1) continue
      if (slot.mini && g.stars) continue
      const d = wrap(slot.s - p.s + length / 2) - length / 2
      const maxDist = slot.mini ? 255 : 164
      if (d > maxDist || d < -10) continue
      let pass = -1
      if (d <= 2) {
        for (const e of events) {
          if (e.i !== p.i || e.kind !== 'gate' || Math.abs(wrap(e.s - slot.s + length / 2) - length / 2) > 3)
            continue
          pass = Math.max(0, now - e.when)
        }
      }
      const opacity =
        (1 - T.MathUtils.smoothstep(d, maxDist - 42, maxDist)) * T.MathUtils.smoothstep(d, -6, 1.2)
      if (opacity === 0) continue
      const aim = g.rules >= 2 ? T.MathUtils.smoothstep(d, 1, 9) : 0
      fxShine.setXYZW(nShine, opacity, pass, aim, slot.mini ? 1 : 0)
      dirShine.setXY(nShine, slot.nextAngle, domino[slot.idx])
      shine.setMatrixAt(nShine, slot.matrix)
      nShine++
      if (!slot.mini) {
        fxRing.setXYZW(nRing, opacity, pass, aim, 0)
        ring.setMatrixAt(nRing, slot.matrix)
        nRing++
      }
    }
    ring.count = nRing
    ring.visible = nRing > 0
    if (nRing) ring.instanceMatrix.needsUpdate = true
    fxRing.needsUpdate = true
    shine.count = nShine
    shine.visible = nShine > 0
    if (nShine) shine.instanceMatrix.needsUpdate = true
    fxShine.needsUpdate = true
    dirShine.needsUpdate = true
  }
  return { group, update }
}
