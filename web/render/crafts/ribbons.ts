import * as T from 'three'
import type { Rig, Tail } from './rig'
import type { CraftUpdateContext } from './poses'
import { sat } from './workshop'

const LANES = 32,
  SAMPLES = 32
const scratch = new T.Vector3(),
  tint = new T.Color()
class Sample {
  position = new T.Vector3()
  axis = new T.Vector3()
  s = 0
  age = 0
  width = 0
}

class Trace {
  data = Array.from({ length: SAMPLES }, () => new Sample())
  count = 0
  frame = -1
  add(tail: Tail, s: number, now: number, frame: number) {
    const list = this.data
    if (
      frame > this.frame + 1 ||
      s < list[0].s - 0.1 ||
      s - list[0].s > 16 ||
      now < list[0].age ||
      now - list[0].age > 0.2
    )
      this.count = 0
    this.frame = frame
    // Always follow the actual socket even between distance samples.
    if (this.count < 2 || list[0].s - list[1].s > 0.28) {
      list.unshift(list.pop()!)
      this.count = Math.min(SAMPLES, this.count + 1)
    }
    const p = list[0]
    p.position.setFromMatrixPosition(tail.anchor.matrixWorld)
    p.axis.copy(tail.axis).transformDirection(tail.anchor.matrixWorld)
    p.s = s
    p.width = tail.width
    p.age = now
  }
}

// All strips share a draw call. World-space history is sampled from animated sockets,
// after banking, model pitch, local hinges, tail kicks and dynamic extensions.
export class RibbonStage {
  private geometry = new T.BufferGeometry()
  private pos = new T.BufferAttribute(new Float32Array(LANES * SAMPLES * 2 * 3), 3).setUsage(T.DynamicDrawUsage)
  private ink = new T.BufferAttribute(new Float32Array(LANES * SAMPLES * 2 * 4), 4).setUsage(T.DynamicDrawUsage)
  private style = new T.BufferAttribute(new Float32Array(LANES * SAMPLES * 2 * 4), 4).setUsage(
    T.DynamicDrawUsage,
  )
  private index = new T.BufferAttribute(new Uint16Array(LANES * SAMPLES * 6), 1).setUsage(T.DynamicDrawUsage)
  private traces = new WeakMap<Tail, Trace>()
  private frame = 0
  private vertex = 0
  private pointer = 0
  private mesh: T.Mesh
  constructor(scene: T.Scene) {
    this.geometry.setAttribute('position', this.pos)
    this.geometry.setAttribute('ink', this.ink)
    this.geometry.setAttribute('style', this.style)
    this.geometry.setIndex(this.index)
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: /* glsl */ `
        attribute vec4 ink, style;
        varying vec4 col, coord;
        void main(){
          vec4 v=viewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*v;
          col=ink;
          col.w*=smoothstep(1.25,3.3,-v.z);
          coord=style;
        }`,
      fragmentShader: /* glsl */ `
        varying vec4 col,coord;
        void main(){
          float x=coord.x, d=coord.y, u=coord.z, kind=coord.w;
          float w=abs(x);
          float edge=1.-smoothstep(.72,1.,w);
          float core=exp(-13.*w*w);
          float a=(.28+.66*core)*edge;
          vec3 c=mix(col.rgb,vec3(1.),.47*core);
          if(kind==1.){ // ion wake
            float shock=.5+.5*cos(u*12.+w*4.);
            a=edge*(.18+.76*exp(-w*w*6.)+.16*shock);
            c=mix(col.rgb,vec3(1.),(.42+shock*.36)*core);
          }else if(kind==2.){ // wet brush splitting into finer hairs
            float stroke=sin(27.*x+sin(d*7.+x*8.)*1.5);
            float gold=1.-smoothstep(.045,.14,abs(x-.61));
            a=edge*(.62+.2*stroke+.28*core+gold);
            c=mix(mix(col.rgb*.24,col.rgb,core),vec3(1.,.68,.2),gold);
            c+=vec3(.61,.8,.75)*pow(core,6.);
          }else if(kind==3.){ // rail markers
            float marks=smoothstep(.25,.32,fract(u*1.65-x*.19));
            a=edge*(.16+marks*.58+core*.42);
            c+=vec3(.55)*marks*core;
          }else if(kind==4.){ // wingtip vortex
            float twist=abs(x+.47*sin(u*3.2));
            a=edge*(.14+exp(-44.*twist*twist)*.75+.16*core);
          }else if(kind==5.){ // arcing current
            float noise=.46*sin(u*7.4+sin(u*17.))+.19*sin(u*19.);
            float hot=exp(-62.*pow(abs(x-noise),2.));
            a=edge*(.24*core+.88*hot);
            c+=vec3(.64)*hot;
          }else if(kind==6.){ // spiral dust
            float coil=abs(x-.64*sin(u*3.));
            a=edge*(.22+.58*exp(-32.*coil*coil)+.32*core);
          }else if(kind==7.){
            a=edge*(.14+.34*smoothstep(.45,.77,w)+.17*core);
          }
          gl_FragColor=vec4(c,clamp(a*col.a*(1.-smoothstep(.02,1.,d)),0.,1.));
          #include <colorspace_fragment>
        }`,
    })
    this.mesh = new T.Mesh(this.geometry, mat)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 2
    scene.add(this.mesh)
  }
  clear() {
    this.traces = new WeakMap()
  }
  begin() {
    this.frame++
    this.vertex = this.pointer = 0
  }
  place(rig: Rig, ctx: CraftUpdateContext, s: number, distance: number, wind?: T.Vector3) {
    if (ctx.menu || ctx.speed < 2 || distance > 92) return
    for (const tail of rig.tails) {
      if (tail.alpha <= 0.01 || this.vertex + 2 * SAMPLES > this.pos.count) continue
      let trace = this.traces.get(tail)
      if (!trace) {
        trace = new Trace()
        this.traces.set(tail, trace)
      }
      trace.add(tail, s, ctx.time, this.frame)
      if (trace.count < 2) continue
      tint.setHex(tail.color)
      const alpha = tail.alpha * sat((92 - distance) / 52) * sat(ctx.speed / 25)
      for (let j = 0; j < trace.count; j++) {
        const p = trace.data[j]
        const d = Math.max(
          (s - p.s) / (wind ? Math.min(2.6, tail.length) : tail.length),
          (ctx.time - p.age) / 0.4,
          0,
        )
        const width = p.width * (1 - 0.74 * sat(d))
        const k = this.vertex
        for (const side of [-1, 1]) {
          scratch.copy(p.position).addScaledVector(p.axis, width * side)
          if (wind) scratch.addScaledVector(wind, p.s - s)
          this.pos.setXYZ(this.vertex, scratch.x, scratch.y, scratch.z)
          this.ink.setXYZW(this.vertex, tint.r, tint.g, tint.b, alpha)
          this.style.setXYZW(this.vertex, side, d, p.s - ctx.time * 8, tail.kind)
          this.vertex++
        }
        if (j) {
          const indices = this.index.array
          indices[this.pointer++] = k - 2
          indices[this.pointer++] = k - 1
          indices[this.pointer++] = k
          indices[this.pointer++] = k - 1
          indices[this.pointer++] = k + 1
          indices[this.pointer++] = k
        }
        if (d >= 1) break
      }
    }
  }
  end() {
    this.mesh.visible = this.pointer > 0
    if (!this.pointer) return
    this.geometry.setDrawRange(0, this.pointer)
    this.pos.needsUpdate = this.ink.needsUpdate = this.style.needsUpdate = this.index.needsUpdate = true
  }
}
