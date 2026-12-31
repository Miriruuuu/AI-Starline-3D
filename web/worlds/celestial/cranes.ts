import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { SkyUniforms } from './sky'

export function craneGeometry() {
  const parts:T.BufferGeometry[]=[]
  function part(g:T.BufferGeometry,c:number){
    g.deleteAttribute('normal')
    g.deleteAttribute('uv')
    const color=new T.Color(c)
    const values=new Float32Array(g.getAttribute('position').count*3)
    for(let j=0;j<values.length;j+=3)color.toArray(values,j)
    g.setAttribute('color',new T.BufferAttribute(values,3))
    parts.push(g)
  }
  const black=0x172839
  part(new T.SphereGeometry(1,10,6).scale(1.24,.34,.43),0xfff9ef)
  part(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(.8,0,0),new T.Vector3(1.43,.26,0),new T.Vector3(2.37,.28,0)]),7,.116,5),black)
  part(new T.SphereGeometry(.216,9,6).translate(2.32,.32,0),0xfff7db)
  part(new T.SphereGeometry(.132,8,5).translate(2.34,.47,0),0xef3824)
  part(new T.ConeGeometry(.112,.89,6).rotateZ(-Math.PI/2).translate(2.87,.26,0),0xc99348)
  for(const s of [-1,1]){
    part(new T.CylinderGeometry(.043,.032,2.1,5).rotateZ(Math.PI*.5).translate(-1.72,-.085,.084*s),black)
    const pts:number[]=[], indices:number[]=[]
    for(let i=0;i<=30;i++){
      const t=i/30
      const leading=.48-.09*t-1.13*t**5
      const trailing=-.95+.41*t-.53*t**4+.12*(i%2)
      const span=s*(.12+t*3)
      pts.push(leading,.07,span,(leading+trailing)*.5,.19,span,trailing,.08,span)
      for(let j=0;j<2 && i;j++){
        const k=i*3+j
        indices.push(k-3,k-2,k,k-2,k,k+1)
      }
    }
    const wing=new T.BufferGeometry()
    wing.setAttribute('position',new T.Float32BufferAttribute(pts,3))
    wing.setIndex(indices)
    part(wing,0xfff9ee)
    const color=wing.getAttribute('color')
    for(let k=0;k<color.count;k++){
      if(k>=66 || (k%3===2 && k>22)) color.setXYZ(k,.012,.028,.048)
    }
  }
  const geo=mergeGeometries(parts)
  parts.forEach(p=>p.dispose())
  return geo
}

export function cranes(u:SkyUniforms) {
  const mesh=new T.InstancedMesh(craneGeometry(),new T.ShaderMaterial({
    vertexColors:true,uniforms:u,
    vertexShader:`
      varying vec3 hue;
      uniform float clock;
      void main(){
        float i=float(gl_InstanceID);
        float j=mod(i,9.)-4.;
        float a=floor(i/9.)*1.571+clock*.137-.56-abs(j)*.052;
        vec3 p=position;
        float beat=sin(clock*3.35+i*7.5);
        float t=pow(abs(p.z)/3.1,1.52);
        p.y+=t*(.32+beat*1.95);
        p.z*=1.-.19*t*beat*beat;
        p.x-=t*.48;
        p+=vec3(0.,32.+sin(clock*.53+i)*1.22+floor(i/9.)*3.6+j*.72,90.+j*1.93);
        vec3 w=vec3(sin(a)*p.z+cos(a)*p.x,p.y,-cos(a)*p.z+sin(a)*p.x);
        hue=color*(.78+.16*beat);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.);
      }`,
    fragmentShader:`
      varying vec3 hue;
      void main(){
        gl_FragColor=vec4(hue,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }),36)
  mesh.frustumCulled=false
  return mesh
}
