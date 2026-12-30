import * as T from 'three'
import { pathGLSL } from './path'

// All streams share a quad. Construct the tapered strokes in view space so a
// nearly head-on streak still has a soft edge instead of flickering box ends.
export function quads(uniforms, count, vertexShader, fragmentShader, additive = true) {
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3))
  g.setIndex([0, 1, 2, 2, 1, 3])
  g.instanceCount = count
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    side: T.DoubleSide,
    forceSinglePass: true,
    transparent: true,
    depthWrite: false,
    blending: additive ? T.AdditiveBlending : T.NormalBlending,
  })
  const mesh = new T.Mesh(g, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 4
  return mesh
}

export const noiseGLSL = /* glsl */ `
  float random01(float key){
    float p=fract(key*.1031);
    p*=p+33.33;
    return fract((p+p)*p);
  }
  vec2 axis(float a){return vec2(cos(a),sin(a));}
`

export function streams(uniforms) {
  return quads(
    uniforms,
    168 + 8 * 32 + 42,
    /* glsl */ `
    ${pathGLSL}
    ${noiseGLSL}
    uniform float at,time;
    uniform vec4 pace,shock,wall,hit[8];
    uniform int hits;
    varying vec2 coord;
    varying vec4 tint;
    varying float mode;
    void main(){
      float id=float(gl_InstanceID);
      float seed=random01(id+11.56), k=random01(id+150.7), f=random01(id+308.72);
      coord=position.xy;
      mode=0.;
      gl_Position=vec4(2.,2.,2.,1.);
      vec3 start,finish,ink;
      float width,visibility;
      if(id<168.){
        float power=pace.x;
        if(power<.001||k>.24+power*.76)return;
        float period=lapsize/floor(lapsize/50.);
        float offset=fract(seed-at/period)*period-6.;
        float s=at+offset;
        float reach=(.45+4.9*power+pace.y*1.2)*(.5+f);
        vec2 n=axis(6.283185*random01(id+544.));
        float inset=.28+f*1.65;
        start=pointOnPath(s,n*max(.2,radius-inset-squeezeAt(s)));
        finish=pointOnPath(s-reach,n*max(.2,radius-inset-squeezeAt(s-reach)));
        width=.048+.039*f;
        visibility=smoothstep(-5.,4.,offset)*(1.-smoothstep(24.,40.,offset))*sqrt(power)*(.33+.55*k);
        ink=mix(vec3(.18,.61,1.),vec3(.64,1.,1.),f);
        ink=mix(ink,vec3(.68,.35,1.),pace.y*step(.55,seed));
      }else{
        bool graze=id>=424.;
        float s,angle,age,life,force;
        if(graze){
          if(wall.y<.12||pace.w<43.)return;
          age=fract(time*(3.8+k*1.8)+seed);
          life=.27;
          s=at-age*life*pace.w*.53;
          angle=wall.x+(.5-f)*.09-age*life*wall.z;
          force=wall.y;
          ink=mix(vec3(1.,.52,.09),vec3(.08,1.,1.),wall.w);
        }else{
          int i=int((id-168.)/32.);
          if(i>=hits)return;
          vec4 e=hit[i];
          life=.20+seed*.32;
          age=e.z/life;
          if(age>=1.)return;
          s=e.x+age*life*(k-.38)*27.;
          angle=e.y/radius+(f-.5)*age*1.05;
          force=abs(e.w);
          ink=mix(vec3(1.,.18,.028),vec3(1.,.74,.15),max(step(e.w,0.),step(f,.5)));
        }
        mode=step(.32,k);
        float drift=graze?.28+.93*age*k:.15+age*force*(.75+seed*3.);
        float rad=max(.24,radius-squeezeAt(s)-drift);
        start=pointOnPath(s,axis(angle)*rad);
        float dz=graze?.5+seed*.79:.24+.65*seed;
        finish=pointOnPath(s-dz,axis(angle+(graze?.003:.038)*(f-.5))*max(.24,rad-.06));
        width=graze?.029+f*.039:.042+f*.085;
        visibility=force*(1.-age)*1.57;
        ink=mix(ink,vec3(1.),.29*seed);
      }
      vec3 a=(viewMatrix*vec4(start,1.)).xyz;
      vec3 b=(viewMatrix*vec4(finish,1.)).xyz;
      if(a.z>-.3||b.z>-.3)return;
      if(id<168.){
        // Keep the aiming region free even while the player rides a wall.
        vec4 clip=projectionMatrix*vec4(a,1.);
        visibility*=smoothstep(.26,.70,length(clip.xy/clip.w));
      }
      vec2 tangent=b.xy/b.z-a.xy/a.z;
      tangent=length(tangent)<.00001?vec2(0.,1.):normalize(tangent);
      vec3 p=mix(a,b,position.y*.5+.5);
      p.xy+=width*(position.x*vec2(-tangent.y,tangent.x)-tangent*position.y);
      visibility*=smoothstep(.45,2.7,-a.z);
      tint=vec4(ink,visibility);
      gl_Position=projectionMatrix*vec4(p,1.);
    }`,
    /* glsl */ `
    varying vec2 coord;
    varying vec4 tint;
    varying float mode;
    void main(){
      float x=abs(coord.x), y=abs(coord.y);
      float glow=exp(-x*x*7.)*(1.-smoothstep(.04,1.,y));
      float core=1.-smoothstep(.12,.42,x+.18*y);
      float spark=1.-smoothstep(.42,.95,1.4*x+y);
      float alpha=mix(.42*glow+.72*core*(1.-y*y),spark+.23*glow,mode);
      gl_FragColor=vec4(tint.rgb+.21*core,clamp(alpha*tint.a,0.,1.));
      #include <colorspace_fragment>
    }`,
  )
}
