// A single world-space birth buffer for every pilot. The CPU never integrates live particles.
import * as T from 'three'
import type { Rig, Source } from './rig'
import type { CraftUpdateContext } from './poses'

const MAX_DUST = 1280
const MAX_LIGHTS = 160
const v3 = new T.Vector3(),
  velocity = new T.Vector3(),
  rgb = new T.Color()
export type Frame = { r: T.Vector3; u: T.Vector3; t: T.Vector3 }

function sprites(
  scene: T.Scene,
  capacity: number,
  vertexShader: string,
  fragmentShader: string,
  order: number,
) {
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3))
  g.setIndex([0, 1, 2, 2, 1, 3])
  g.instanceCount = 0
  const mat = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader,
    fragmentShader,
  })
  const mesh = new T.Mesh(g, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = order
  scene.add(mesh)
  function attr(name: string) {
    const a = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(T.DynamicDrawUsage)
    g.setAttribute(name, a)
    return a
  }
  return { mesh, g, mat, attr }
}

function lights(scene: T.Scene) {
  const pool = sprites(
    scene,
    MAX_LIGHTS,
    /* glsl */ `
    attribute vec4 center, tint, shape;
    varying vec2 p;
    varying vec4 rgba;
    varying float rays;
    void main(){
      vec4 origin=viewMatrix*vec4(center.xyz,1.);
      p=position.xy;
      origin.xy+=p*center.w;
      origin.z+=min(.065,center.w*.16);
      rgba=vec4(tint.rgb,tint.a*smoothstep(.45,2.,-origin.z)); rays=shape.x;
      gl_Position=projectionMatrix*origin;
    }`,
    /* glsl */ `
    varying vec2 p;
    varying vec4 rgba;
    varying float rays;
    void main(){
      float r=length(p);
      float falloff=max(0.,1.-r);
      float beam=pow(max(0.,1.-min(abs(p.x),abs(p.y))*18.),3.);
      float a=falloff*falloff*(.52+2.1*exp(-14.*r)+beam*rays);
      gl_FragColor=vec4(rgba.rgb,1.);
      #include <colorspace_fragment>
      gl_FragColor=vec4(gl_FragColor.rgb*rgba.a*a,0.);
    }`,
    6,
  )
  return { ...pool, center: pool.attr('center'), tint: pool.attr('tint'), shape: pool.attr('shape') }
}

function particles(scene: T.Scene) {
  const pool = sprites(
    scene,
    MAX_DUST,
    /* glsl */ `
    attribute vec4 birth, motion, ink, shape;
    uniform float clock;
    varying vec2 p;
    varying vec3 col;
    varying float age, kind, fade, seed;
    void main(){
      float t=clock-birth.w;
      if(motion.w<=0.||t<0.||t>=motion.w){gl_Position=vec4(2.,2.,2.,1.);return;}
      age=t/motion.w;
      seed=shape.y;
      kind=ink.w;
      col=ink.rgb;
      vec3 c=birth.xyz+t*motion.xyz;
      vec4 center=viewMatrix*vec4(c,1.);
      float a=age*6.28+seed;
      float scale=shape.x;
      float turn=seed+t*shape.z;
      vec2 size=vec2(1.);
      if(kind==1.){ // drifting quill
        center.xy+=vec2(sin(a)*.19,-age*age*.42);
        size.x=.25+.75*abs(cos(a*1.2));
        turn=seed+.98*sin(a*.82);
      }else if(kind==3.){
        center.y+=age*age*.52;
        center.x+=.064*sin(a);
        scale*=.52+age*.82;
      }else if(kind==4.){
        scale*=.55+1.55*age;
        turn=seed+t*.68;
      }else if(kind==7.){
        size=vec2(.42,1.);
      }else if(kind==8.){
        turn=seed+age*3.;
        scale*=.55+age;
      }else if(kind==2.)turn=seed*.12+age*.44;
      p=position.xy;
      float s=sin(turn),b=cos(turn);
      // Bound screen coverage when a pilot's wake crosses the chase camera.
      center.xy+=mat2(b,s,-s,b)*p*size*scale*clamp(-center.z*.27,0.,1.);
      fade=smoothstep(0.,.08,age)*(1.-smoothstep(.35,1.,age))*smoothstep(.8,3.1,-center.z);
      gl_Position=projectionMatrix*center;
    }`,
    /* glsl */ `
    varying vec2 p;
    varying vec3 col;
    varying float age, kind, fade, seed;
    float mask(float d){float w=max(.018,fwidth(d)*.55);return 1.-smoothstep(-w,w,d);}
    void main(){
      float r=length(p), a=0.,halo=0.;
      vec3 c=col;
      if(kind==1.){
        float y=p.y;
        float x=p.x-.17*y*y;
        float w=.35*pow(max(0.,1.-abs(y)),.64)*smoothstep(-.86,-.32,y);
        float notch=step(.82,fract(y*2.8-abs(x)*1.6))*step(.09,abs(x))*.09;
        float f=mask(abs(x)-w+notch)*mask(abs(y)-.94)*step(-.86,y);
        float stem=mask(abs(x)-.025)*mask(abs(y)-.94);
        a=max(f,stem)*.96; c=mix(vec3(1.,.94,.76),col,max(stem,step(0.,x)*.36));
        halo=.22*pow(max(0.,1.-r),2.);
      }else if(kind==2.){
        float star=abs(p.x*p.y)*9.+abs(p.x)+abs(p.y);
        a=mask(star-.81);halo=.9*pow(max(0.,1.-r),2.);
        c=mix(c,vec3(1.),.65*a);
      }else if(kind==3.){
        float rim=mask(abs(r-.77)-.067);
        float glint=mask(length(p-vec2(-.29,.42))-.163);
        a=mask(r-.8)*.12+rim*.67+glint*.85;
        c=mix(c,vec3(1.),clamp(glint+.36+p.y*.48,0.,1.));
        halo=.25*rim;
      }else if(kind==4.){
        float r2=length(p*vec2(.9,1.2));
        float d=min(r2-.62,min(length(p-vec2(.29,.12))-.5,length(p+vec2(.35,.11))-.42));
        a=(1.-smoothstep(-.38,.29,d))*.42;
        c=mix(vec3(.64,.38,.53),c,.68+p.y*.3);
      }else if(kind==5.){
        a=mask(max(abs(p.x)+p.y*.55-.43,-p.y-.72))*mask(p.y-.83);
        c=mix(c,vec3(1.),step(.1,p.x)*.42);
        halo=.19*a;
      }else if(kind==6.){
        a=mask(abs(p.x)*1.68+abs(p.y)-.9);
        c*=p.x<0.?.75:1.;halo=a*.32;
      }else if(kind==8.){
        float spiral=cos(atan(p.y,p.x)+r*9.);
        a=mask(.81-spiral)*mask(r-.89)*.78;
        halo=.19*max(0.,1.-r);
      }else{
        a=mask(r-.34);halo=.96*pow(max(0.,1.-r),2.);
      }
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      gl_FragColor=vec4(gl_FragColor.rgb*(a+halo),min(a,1.))*fade;
    }`,
    5,
  )
  return {
    ...pool,
    birth: pool.attr('birth'),
    motion: pool.attr('motion'),
    ink: pool.attr('ink'),
    shape: pool.attr('shape'),
  }
}

export class ParticleStage {
  private sparks: ReturnType<typeof particles>
  private lights: ReturnType<typeof lights>
  private cursor = 0
  private changed = false
  private seed = 17
  private latest = -1
  constructor(scene: T.Scene) {
    this.sparks = particles(scene)
    this.lights = lights(scene)
  }
  private random() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  clear() {
    this.cursor = this.sparks.g.instanceCount = this.lights.g.instanceCount = 0
    this.seed = 17
    this.latest = -1
  }
  begin(time: number) {
    this.lights.g.instanceCount = 0
    if (time > this.latest) this.sparks.g.instanceCount = this.cursor = 0
    this.sparks.mat.uniforms.clock.value = time
    this.changed = false
  }
  private release(s: Source, ctx: CraftUpdateContext, f: Frame, quality: number) {
    if (!ctx.dt) return
    s.debt += Math.max(0, s.rate) * ctx.dt * quality
    const count = Math.min(24, Math.floor(s.debt) + Math.round(s.burst * quality))
    s.burst = 0
    s.debt %= 1
    if (!count) return
    const { g, birth, motion, ink, shape } = this.sparks
    v3.setFromMatrixPosition(s.anchor.matrixWorld)
    rgb.setHex(s.color)
    for (let n = 0; n < count; n++) {
      const i = this.cursor
      this.cursor = (i + 1) % MAX_DUST
      const a = this.random() * Math.PI * 2,
        force = s.spread * (0.42 + this.random() * 0.76)
      const x = force * Math.cos(a),
        y = force * Math.sin(a) + s.drift
      if (ctx.menu) velocity.set(x, y, 0.3 * Math.sin(3 * a))
      else if (ctx.preview)
        velocity
          .copy(f.t)
          .multiplyScalar(-3.8 + this.random())
          .addScaledVector(f.r, x)
          .addScaledVector(f.u, y)
      else
        velocity
          .copy(f.t)
          .multiplyScalar(ctx.speed * (s.carry + 0.08 * (this.random() - 0.5)))
          .addScaledVector(f.r, x + ctx.vx * 0.29)
          .addScaledVector(f.u, y + ctx.vy * 0.29)
      const born = ctx.time - Math.min(ctx.dt, 0.032) * this.random()
      const life = s.life * (0.78 + this.random() * 0.38)
      this.latest = Math.max(this.latest, born + life)
      birth.setXYZW(i, v3.x, v3.y, v3.z, born)
      motion.setXYZW(i, velocity.x, velocity.y, velocity.z, life)
      ink.setXYZW(i, rgb.r, rgb.g, rgb.b, s.kind)
      shape.setXYZW(i, s.size * (0.66 + 0.65 * this.random()), a, this.random() * 9 - 4.5, 0)
      g.instanceCount = Math.max(g.instanceCount, i + 1)
    }
    this.changed = true
  }
  place(rig: Rig, ctx: CraftUpdateContext, f: Frame, distance: number) {
    const quality = distance < 17 ? 1 : distance < 36 ? 0.46 : distance < 55 ? 0.16 : 0
    const { g, center, tint, shape } = this.lights
    if (distance < 62)
      for (const l of rig.flares) {
        if (l.alpha <= 0 || g.instanceCount >= MAX_LIGHTS) continue
        const i = g.instanceCount++
        v3.setFromMatrixPosition(l.anchor.matrixWorld)
        center.setXYZW(i, v3.x, v3.y, v3.z, l.size)
        rgb.setHex(l.color)
        tint.setXYZW(i, rgb.r, rgb.g, rgb.b, l.alpha)
        shape.setXYZW(i, l.star, 0, 0, 0)
      }
    for (const s of rig.sources) this.release(s, ctx, f, quality)
  }
  end() {
    const { g, center, tint, shape } = this.lights
    if (g.instanceCount) center.needsUpdate = tint.needsUpdate = shape.needsUpdate = true
    const p = this.sparks
    if (this.changed)
      p.birth.needsUpdate = p.motion.needsUpdate = p.ink.needsUpdate = p.shape.needsUpdate = true
    p.mesh.visible = p.g.instanceCount > 0
    this.lights.mesh.visible = g.instanceCount > 0
  }
}
