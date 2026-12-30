import * as T from 'three'
import { TAU, gates, length, wrap } from '../../game'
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
      attribute vec3 gateFX;
      varying vec2 point;
      varying vec3 state;
      void main(){
        state=gateFX;point=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 point;
      varying vec3 state;
      uniform float time;
      float line(float d,float w,float aa){return 1.-smoothstep(w,w+aa,abs(d));}
      void main(){
        float d=length(point);
        float aa=max(.001,fwidth(d));
        float angle=atan(point.y,point.x);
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

export function starGates(uniforms) {
  const group = new T.Group()
  const geo = body()
  const material = metal(
    uniforms,
    /* glsl */ `
    uniform float time;
    attribute vec3 gateFX;
    void main(){
      float a=control.x*time*.62;
      vec2 xy=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
      float pulse=gateFX.y<0.?0.:smoothstep(0.,.25,gateFX.y);
      vec4 p=modelViewMatrix*instanceMatrix*vec4(xy*(1.+.38*pulse),position.z,1.);
      viewPoint=-p.xyz;
      glow=control.z;
      paint=color;
      visibility=gateFX.x;
      gl_Position=projectionMatrix*p;
    }`,
  )
  const ring = new T.InstancedMesh(geo, material, gates.length)
  ring.frustumCulled = false
  const fx = new T.InstancedBufferAttribute(new Float32Array(gates.length * 3), 3).setUsage(T.DynamicDrawUsage)
  const shine = optics(uniforms)
  const prize = new T.Vector4()
  const spray = confetti({ ...uniforms, prize: { value: prize } })
  for (const m of [ring, shine]) m.geometry.setAttribute('gateFX', fx)
  group.add(ring, shine, spray)
  const slots = gates.map((g) => ({ s: g.s, matrix: align(g.s, g.x, g.y) }))
  function update(g, p, events) {
    let n = 0
    spray.visible = false
    const now = uniforms.time.value
    for (const e of events) {
      if (e.i === p.i && e.perfect && now - e.when < 0.52) {
        prize.set(e.x, e.y, e.s, Math.max(0, now - e.when))
        spray.visible = true
      }
    }
    for (const slot of slots) {
      const d = wrap(slot.s - p.s + length / 2) - length / 2
      if (d > 164 || d < -10) continue
      let pass = -1
      if (d <= 2) {
        for (const e of events) {
          if (e.i !== p.i || e.kind !== 'gate' || Math.abs(wrap(e.s - slot.s + length / 2) - length / 2) > 3)
            continue
          pass = Math.max(0, now - e.when)
        }
      }
      const opacity = (1 - T.MathUtils.smoothstep(d, 127, 164)) * T.MathUtils.smoothstep(d, -6, 1.2)
      if (opacity === 0) continue
      fx.setXYZ(n, opacity, pass, g.rules >= 2 ? T.MathUtils.smoothstep(d, 1, 9) : 0)
      for (const m of [ring, shine]) m.setMatrixAt(n, slot.matrix)
      n++
    }
    for (const m of [ring, shine]) {
      m.count = n
      m.visible = n > 0
      if (n) m.instanceMatrix.needsUpdate = true
    }
    fx.needsUpdate = true
  }
  return { group, update }
}
