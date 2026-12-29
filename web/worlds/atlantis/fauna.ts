import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { randomStream } from '../core/world'
import { output, type Water } from './water'

const tau = Math.PI * 2

function jellyfish(water:Water, rand:()=>number) {
  // A bell and twelve tapering ribbons, all parameterised by angle and depth.
  const coords:number[]=[], indices:number[]=[]
  for(let part=-1;part<12;part++) {
    const width=part<0?48:1
    for(let j=0;j<=13;j++) for(let i=0;i<=width;i++){
      const k=coords.length/3
      coords.push(part<0?i/48:part/12,j/13,part<0?0:i*2-1)
      if(i && j) indices.push(k-width-2,k-1,k,k-width-2,k,k-width-1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  geo.setIndex(indices)
  const mat=new T.ShaderMaterial({
    uniforms:water, transparent:true, blending:T.AdditiveBlending, depthWrite:false,
    side:T.DoubleSide, forceSinglePass:true,
    vertexShader:`
      uniform float clock, wave, boost;
      uniform vec3 tint;
      varying vec3 col;
      varying float light;
      void main(){
        float a=position.x*6.2831853, v=position.y, ribbon=position.z;
        vec3 anchor=instanceMatrix[3].xyz;
        float phase=anchor.x*2.14+anchor.z*1.75;
        float t=clock*1.75+phase;
        float breathe=sin(t);
        vec3 p;
        if(ribbon==0.){
          float r=sin(v*1.86)*(.96+.084*breathe+.042*cos(12.*a));
          p=vec3(cos(a)*r,cos(v*1.86)*(.84-.085*breathe)+.056*cos(12.*a),sin(a)*r);
          light=.14+.2*pow(abs(cos(6.*a)),8.)+.32*pow(v,7.)+.26*pow(1.-v,4.);
        }else{
          float r=.54+.14*sin(8.*v-t+a)+.044*ribbon*(1.-v);
          p=vec3(r*cos(a)+.35*v*sin(t*.55-6.*v),-.18-v*(1.95+.62*sin(5.*a)),r*sin(a)+.19*v*cos(t-5.*v));
          light=.65*(1.-v);
        }
        p.y+=sin(.55*t)*1.2-.11*cos(t);
        p.x+=cos(.23*t)*1.48;
        float pulse=boost*max(0.,1.-abs(wave-.017*length(anchor.xz)-.28*sin(phase))*1.65);
        col=mix(vec3(.06,.96,.99),vec3(.93,.22,.87),smoothstep(.22,.95,cos(phase)))+pulse*tint;
        light*=.78+.16*breathe+pulse*1.8;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 col;
      varying float light;
      void main(){
        gl_FragColor=vec4(col,light);
        ${output}
      }`,
  })
  const mesh=new T.InstancedMesh(geo,mat,44)
  const m=new T.Matrix4()
  for(let i=0;i<mesh.count;i++){
    const a=(i+rand()*.6)*tau/mesh.count, r=66+rand()*25, size=.74+rand()*1.85
    mesh.setMatrixAt(i,m.makeScale(size,size,size).setPosition(Math.cos(a)*r,19+rand()*21,r*Math.sin(a)))
  }
  mesh.frustumCulled=false
  return mesh
}

// Local +X is the swimming direction. Schools follow tangents to concentric paths.
function swimmers(water:Water,rand:()=>number, manta:boolean) {
  let geo:T.BufferGeometry
  if(manta) {
    const coords:number[]=[], indices:number[]=[]
    for(let j=-20;j<=20;j++) for(let i=0;i<=10;i++){
      const z=j/20, w=Math.abs(z), u=i/10
      const leading=2.9-4.6*w*w+.56*Math.exp(-(((w-.09)*30)**2))
      const trailing=-3.6+4*w-2.1*w*w
      const k=coords.length/3
      coords.push(T.MathUtils.lerp(leading,trailing,u),Math.sin(u*Math.PI)*.88*(1-w),z*6.5)
      if(j>-20 && i) indices.push(k-12,k-1,k,k-12,k,k-11)
    }
    const wing=new T.BufferGeometry()
    wing.setAttribute('position',new T.Float32BufferAttribute(coords,3))
    wing.setIndex(indices)
    const tail=new T.CylinderGeometry(.14,.014,7,6).rotateZ(-Math.PI/2).translate(-6,0,0)
    tail.deleteAttribute('normal')
    tail.deleteAttribute('uv')
    geo=mergeGeometries([wing,tail])
    wing.dispose()
    tail.dispose()
  } else {
    const body=new T.SphereGeometry(1,8,5).scale(.92,.31,.19)
    const tail=new T.ConeGeometry(.4,.61,4).rotateZ(-Math.PI/2).scale(1,1,.28).translate(-.94,0,0)
    geo=mergeGeometries([body,tail])
    body.dispose()
    tail.dispose()
  }
  const count=manta?5:360
  const phases=new Float32Array(count*4)
  for(let i=0;i<count;i++){
    const school=Math.floor(i/30)
    phases.set(manta ? [i*1.21,75+i*4,39+i*4,.063] :
      [school*.54+(rand()-.5)*.52,67+school%4*6+rand()*5,24+school%5*6+(rand()-.5)*6,.088+school%3*.023],i*4)
  }
  geo.setAttribute('route',new T.InstancedBufferAttribute(phases,4))
  const mat=new T.ShaderMaterial({
    uniforms:water,defines:{MANTA:manta?1:0},side:T.DoubleSide,
    vertexShader:`
      uniform float clock;
      attribute vec4 route;
      varying vec3 color;
      void main(){
        float a=route.x+route.w*clock, t=clock*1.6+route.x*24.;
        vec3 p=position;
        #if MANTA
          p.y+=pow(abs(p.z)/6.5,1.65)*2.7*sin(t-abs(p.z)*.24);
          p.z+=smoothstep(3.,10.,-p.x)*.58*sin(2.*t+p.x*.53);
          color=mix(vec3(.009,.047,.094),vec3(.18,.62,.71),smoothstep(4.,6.6,abs(position.z)));
        #else
          p.z+=smoothstep(.1,1.2,-p.x)*.33*sin(t*5.);
          color=mix(vec3(.017,.21,.32),vec3(1.,.62,.16),smoothstep(.13,.28,p.y)+.65*step(p.x,-.86));
          p*=.51+.17*cos(route.x*29.);
        #endif
        vec3 pWorld=vec3(sin(a),0.,-cos(a))*(route.y+p.z)+vec3(cos(a),0.,sin(a))*p.x;
        pWorld.y=route.z+p.y+sin(a*6.+t*.34);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pWorld,1.);
      }`,
    fragmentShader:`
      varying vec3 color;
      void main(){
        gl_FragColor=vec4(color,1.);
        ${output}
      }`,
  })
  const mesh=new T.InstancedMesh(geo,mat,count)
  mesh.frustumCulled=false
  return mesh
}

export function fauna(water:Water,seed:number) {
  const rand=randomStream(seed+971)
  const group=new T.Group()
  group.add(swimmers(water,rand,false),swimmers(water,rand,true),jellyfish(water,rand))
  return group
}

export function plankton(water:Water,seed:number) {
  const rand=randomStream(seed+73)
  const coords=new Float32Array(1800*3)
  for(let i=0;i<coords.length;i+=3){
    const a=rand()*tau, r=61+rand()*77
    coords.set([Math.sin(a)*r,rand()*100,Math.cos(a)*r],i)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(coords,3))
  return new T.Points(geo,new T.ShaderMaterial({
    uniforms:water,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float clock;
      varying float gain;
      void main(){
        vec3 p=position;
        p.y=mod(p.y+clock*1.6,100.)-13.;
        p.x+=sin(clock+position.z)*.77;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gain=.37+.31*cos(position.x+clock*1.35);
        gl_PointSize=clamp(240.*length(modelViewMatrix[0].xyz)/max(1.,-mv.z),1.,8.);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying float gain;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(.34,.93,1.,gain*(1.-smoothstep(.07,.5,r)));
        ${output}
      }`,
  }))
}
