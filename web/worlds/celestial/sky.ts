import * as T from 'three'

export const uniforms=()=>({clock:{value:0}, pulse:{value:0}, phase:{value:-1}})
export type SkyUniforms=ReturnType<typeof uniforms>
const output=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
`
const noise=`
  float hash(vec2 p) {
    vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  float field(vec2 p){
    vec2 a=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
  }
  float mist(vec2 p){
    float s=0.,w=.55;
    for(int i=0;i<5;i++){s+=w*field(p);p=mat2(1.65,1.29,-1.29,1.65)*p+1.6;w*=.5;}
    return s;
  }
`

export function sky(u:SkyUniforms) {
  const dome=new T.Mesh(new T.SphereGeometry(390,42,24),new T.ShaderMaterial({
    uniforms:u,side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 dir;
      void main(){
        dir=position;
        gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);
        gl_Position.z=gl_Position.w;
      }`,
    fragmentShader:noise+`
      uniform float clock;
      varying vec3 dir;
      void main(){
        vec3 d=normalize(dir);
        vec3 sun=normalize(vec3(-.48,.47,-1.));
        float lum=max(0.,dot(d,sun));
        vec3 air=mix(vec3(1.,.675,.413),vec3(.072,.372,.59),smoothstep(.07,.66,d.y));
        air=mix(air,vec3(.794,.903,.915),1.-smoothstep(-.16,.13,d.y));
        vec2 p=d.xz/(abs(d.y)+.15);
        float n=mist(p*vec2(2.,4.3)+clock*vec2(.018,.004));
        float strand=mist(p*vec2(3.7,10.)-clock*.011);
        float banks=smoothstep(.46,.71,n+.14*strand)*smoothstep(.08,.4,d.y);
        air=mix(air,mix(vec3(.91,.698,.58),vec3(1.23,1.05,.87),strand),banks*.66);
        air+=vec3(1.,.595,.225)*(.17*pow(lum,9.)+.39*pow(lum,66.));
        air+=vec3(.96,.78,.52)*(1.-smoothstep(.082,.085,length(d-sun)));
        gl_FragColor=vec4(air,1.);
        ${output}
      }`,
  }))
  dome.renderOrder=4
  dome.frustumCulled=false
  return dome
}

// Light the portable buildings locally. Height haze links the rocks to the cloud deck.
export function sunrise(root:T.Group,u:SkyUniforms) {
  const old=new Set<T.Material>()
  const mat=new T.ShaderMaterial({
    uniforms:u,side:T.DoubleSide,
    vertexShader:`
      uniform float clock,pulse,phase;
      varying vec3 tint;
      varying vec3 point;
      void main(){
        mat4 m=modelMatrix*instanceMatrix;
        vec3 size=vec3(length(m[0].xyz),length(m[1].xyz),length(m[2].xyz));
        vec3 n=normalize(mat3(m)*(normal/(size*size)));
        vec4 p=m*vec4(position,1.);
        point=(instanceMatrix*vec4(position,1.)).xyz;
        float light=max(0.,dot(n,normalize(vec3(-.65,.88,.34))));
        vec3 base;
        #ifdef USE_INSTANCING_COLOR
          base=instanceColor;
        #else
          base=color;
        #endif
        tint=base*(vec3(.55,.56,.64)+light*vec3(.88,.72,.52));
        if(base.r>.78 && base.g<.68){
          float ring=max(0.,1.-abs(phase-.025*point.y-.008*abs(point.x)));
          tint+=vec3(1.46,.74,.11)*pulse*ring;
        }
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 tint,point;
      uniform float clock;
      void main(){
        float radius=length(point.xz);
        float h=point.y+2.9*sin(point.x*.086+clock*.25)+2.1*cos(point.z*.12+clock*.28);
        float bank=1.-smoothstep(-6.,14.+max(radius-145.,0.)*.29,h);
        float farMist=smoothstep(148.,327.,radius);
        vec3 col=mix(tint,vec3(.76,.817,.8),farMist*.91);
        col=mix(col,vec3(.91,.879,.82),bank*.95);
        gl_FragColor=vec4(col,1.);
        ${output}
      }`,
  })
  const tileMat=mat.clone()
  tileMat.uniforms=u
  tileMat.vertexColors=true
  root.traverse(m=>{
    if(!(m instanceof T.InstancedMesh))return
    old.add(m.material)
    m.material=m.instanceColor?mat:tileMat
  })
  old.forEach(m=>m.dispose())
}

export function cloudSea(u:SkyUniforms) {
  const group=new T.Group()
  for(let i=0;i<2;i++){
    const geo=new T.PlaneGeometry(720,720,110,110).rotateX(-Math.PI/2)
    const deck=new T.Mesh(geo,new T.ShaderMaterial({
      uniforms:{...u,layer:{value:i}},transparent:i===1,depthWrite:i===0,side:T.DoubleSide,forceSinglePass:true,
      vertexShader:noise+`
        varying vec3 pt;
        uniform float layer,clock;
        void main(){
          pt=position;
          pt.y=layer*15.-19.+mist(position.xz*.026+clock*.021)*18.;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);
        }`,
      fragmentShader:noise+`
        varying vec3 pt;
        uniform float layer,clock;
        void main(){
          vec2 q=pt.xz*.034+vec2(clock*.036,clock*.013)+layer*8.;
          float n=mist(q);
          float edge=mist(q*2.14+vec2(n*.86,-clock*.042));
          float density=n*.68+edge*.32;
          vec3 col=mix(vec3(.285,.51,.68),vec3(1.02,.914,.82),smoothstep(.24,.64,density));
          col+=.14*smoothstep(.55,.81,edge);
          col=mix(col,vec3(.98,.88,.76),smoothstep(126.,340.,length(pt.xz)));
          float opacity=smoothstep(.36,.65,density)*smoothstep(51.,92.,length(pt.xz));
          gl_FragColor=vec4(col,mix(1.,opacity*.93,layer));
          ${output}
        }`,
    }))
    deck.renderOrder=i===1?6:0
    group.add(deck)
  }
  return group
}

export function falls(u:SkyUniforms,summits:number[]) {
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1,12,48),new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      varying vec2 v;
      uniform float clock;
      void main(){
        v=uv;
        vec3 p=position;
        p.z+=.13*sqrt(1.-uv.y)+.009*sin(uv.y*11.+clock)*pow(1.-uv.y,2.);
        p.x*=.72+.27*uv.y+.18*sin(uv.y*6.+clock)*pow(1.-uv.y,2.);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float clock;
      varying vec2 v;
      void main(){
        float x=v.x+.004*sin(v.y*11.+clock*3.);
        float k=v.y*19.+clock*4.4;
        float foam=.45+.21*sin(x*76.+sin(k+x*36.))+.17*sin(x*156.+.64*sin(k*1.67+x*59.));
        foam+=.14*sin(k*1.61+sin(x*82.));
        float a=smoothstep(.0,.38,v.y)*smoothstep(.0,.23,min(x,1.-x));
        gl_FragColor=vec4(mix(vec3(.156,.696,.788),vec3(1.),foam),a*.86);
        ${output}
      }`,
  }),24)
  summits.forEach((h,i)=>{
    const a=i*Math.PI/6+.29
    for(let j=0;j<2;j++){
      const x=(j===0?1:-1)*(i%6===0?21:11),y=h-1.36
      const m=new T.Matrix4().makeRotationY(-a).multiply(new T.Matrix4().makeScale(3+j*2,y+10,40).setPosition(x,(y-10)/2,-121.5))
      mesh.setMatrixAt(i*2+j,m)
    }
  })
  return mesh
}
