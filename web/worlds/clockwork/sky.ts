import * as T from 'three'
import { tau } from './metal'

const noise = `
float hash(vec2 p){
 vec3 q=fract(p.xyx*.1031);
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p), f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float mist(vec2 p){
 return .5*noise(p)+.26*noise(p*2.14)+.14*noise(p*4.42)+.07*noise(p*9.3)+.03*noise(p*19.);
}
`
export function sunset(time: T.IUniform<number>) {
  const m = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { time },
    vertexShader: `varying vec3 ray;
 void main(){
 ray=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
    fragmentShader: `varying vec3 ray;
 uniform float time;
 ${noise}
 void main(){
 vec3 d=normalize(ray);
 float h=d.y;
 vec3 sun=normalize(vec3(-.39,.47,-1.));
 float s=length(d-sun);
 vec3 col=mix(vec3(1.,.35,.145),vec3(.105,.15,.29),smoothstep(.04,.84,h));
 col+=vec3(.73,.43,.12)*exp(-abs(h-.18)*7.);
 vec2 uv=d.xz/(max(h,0.)+.05)*vec2(1.8,3.)+time*.009;
 float v=mist(uv);
 float edge=mist(uv+.054);
 col=mix(col,mix(vec3(1.3,.65,.27),vec3(.19,.088,.142),smoothstep(.41,.68,edge)),smoothstep(.39,.64,v)*smoothstep(.036,.27,h)*.86);
 col+=vec3(1.5,.76,.23)*exp(-s*4.)+vec3(3.,2.6,1.8)*(1.-smoothstep(.082,.086,s));
 float rays=sin(49.*atan(d.y-sun.y,d.x-sun.x)+time*.042);
 col+=vec3(.14,.072,.024)*rays*rays*exp(-s*3.);
 col=mix(col,vec3(.17,.068,.093),1.-smoothstep(-.37,.02,h));
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  const mesh = new T.Mesh(new T.SphereGeometry(485, 48, 24), m)
  // Let opaque structures reject hidden sky fragments before evaluating cloud noise.
  mesh.renderOrder = 100
  return mesh
}

// Camera-facing quads. Evaluate birthplace at emission time, including moving exhaust.
export function vapor(vents: T.Vector3[], time: T.IUniform<number>) {
  const count = vents.length * 9 + 144
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time },
    vertexShader: `varying vec2 v;varying float fade;
 void main(){
 v=uv;
 fade=instanceMatrix[2][2];
 vec4 center=modelViewMatrix*instanceMatrix[3];
 center.xy+=position.xy*instanceMatrix[0][0]*length(modelViewMatrix[0].xyz);
 gl_Position=projectionMatrix*center;
 }`,
    fragmentShader: `varying vec2 v;varying float fade;uniform float time;
 ${noise}
 void main(){
 float f=mist(v*4.+vec2(time*.22,-time*.4));
 float a=1.-smoothstep(.08,.48,length(v-.5)+.48*(.5-f));
 gl_FragColor=vec4(mix(vec3(.58,.36,.32),vec3(1.26,.97,.72),f),fade*a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  const root = new T.InstancedMesh(new T.PlaneGeometry(), mat, count)
  root.frustumCulled = false
  const m = new T.Matrix4()
  function update(t: number, age: number, trains: boolean, clocks: boolean, city: boolean) {
    for (let i = 0; i < count; i++) {
      let x, y, z, size, opacity
      if (i < 144) {
        const id = i % 72
        const k = i % 18,
          s = Math.min(1, Math.max(0, (age - 0.32 * Math.floor(id / 18) - k * 0.045) / 1.87))
        x = (id < 36 ? -1 : 1) * (i % 36 < 18 ? 36 : 42) + s * 8
        y = 66 + s * 24
        z = (i < 72 ? -142 : 142) + Math.sin(i) * s * 4
        size = 3 + 20 * s
        opacity = clocks && s > 0 ? 0.52 * (1 - s) : 0
      } else {
        const j = Math.floor((i - 144) / 9)
        const s = T.MathUtils.euclideanModulo(t / (j < 2 ? 2 : 7) + i / 9 + j * 0.23, 1)
        if (j < 2) {
          const a = railAngle(t - 2 * s) + j * Math.PI + 4 / 94
          x = 94 * Math.sin(a)
          y = 30
          z = -94 * Math.cos(a)
        } else ({ x, y, z } = vents[j])
        x += s * (j < 2 ? 4 : 27)
        y += s * (j < 2 ? 12 : 26)
        size = (j < 2 ? 4 : 7) * (1 + s * 2)
        opacity = (j < 2 ? (trains ? 0.73 : 0) : city ? 0.36 : 0) * (1 - s)
      }
      if (opacity === 0) size = 0
      root.setMatrixAt(i, m.makeScale(size, size, opacity).setPosition(x, y, z))
    }
    root.instanceMatrix.needsUpdate = true
  }
  return { root, update }
}
export const railAngle = (t: number) => (t * tau) / 32 - 0.32
