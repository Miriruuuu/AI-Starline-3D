import * as T from 'three'
import { randomStream } from '../core/world'

export function winterUniforms() {
  return {
    time: { value: 0 },
    age: { value: -1 },
    strength: { value: 1 },
    pulse: { value: 0 },
    aurora: { value: 1 },
    origin: { value: new T.Vector3() },
    scale: { value: 1 },
  }
}
export type Winter = ReturnType<typeof winterUniforms>

const noise = `
float hash(vec3 p){
 p=fract(p*.1031);
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float mist(vec3 p){
 vec3 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 vec3 x=vec3(1,0,0),y=x.yxz,z=x.zyx;
 return mix(mix(mix(hash(i),hash(i+x),f.x),mix(hash(i+y),hash(i+x+y),f.x),f.y),
 mix(mix(hash(i+z),hash(i+x+z),f.x),mix(hash(i+y+z),hash(i+1.),f.x),f.y),f.z);
}
`
export function sky(u: Winter) {
  const material = new T.ShaderMaterial({
    uniforms: u,
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 ray;
 void main(){
 vec4 v=modelViewMatrix*vec4(position,1.);
 ray=v.xyz*mat3(modelViewMatrix);
 gl_Position=projectionMatrix*v;
 }`,
    fragmentShader: `
 uniform float time,pulse,aurora;
 varying vec3 ray;
 ${noise}
 float stars(vec3 p){
 vec3 i=floor(p);
 float x=hash(i);
 vec3 delta=fract(p)-(.23+.54*vec3(hash(i+4.),hash(i+13.),hash(i+22.)));
 return smoothstep(.84,1.,x)*exp(-dot(delta,delta)*210.);
 }
 vec3 curtain(float a,float h,float phase,float base,vec3 tint){
 float t=time*.12+phase;
 float s=sin(a*3.+t);
 float wave=a+sin(a*4.-t)*.115+sin(a*9.+t)*.054;
 float floorY=base+.102*s+.053*sin(wave*7.+t)+.026*cos(wave*13.-t);
 float dy=h-floorY;
 float x=wave+.065*dy-.19*sin(dy*.9);
 vec3 p=vec3(cos(x),sin(x),t*.19);
 float strands=mist(p*39.)*.49+mist(p*136.)*.33+mist(p*354.)*.18;
 float glow=smoothstep(-.033,.018,dy)*exp(-max(0.,dy)*(6.7+2.*s));
 float haze=exp(-abs(dy)*11.)*.13;
 return mix(tint,vec3(.42,.08,.85),smoothstep(.05,.31,dy))*
 (glow*(.15+strands*strands*2.)+haze)*(.55+.34*cos(5.*a+phase)+.16*sin(wave*18.));
 }
 void main(){
 vec3 d=normalize(ray);
 float a=atan(d.x,-d.z),h=d.y;
 vec3 c=mix(vec3(.058,.114,.295),vec3(.003,.008,.047),smoothstep(-.04,.48,h));
 c+=vec3(.009,.025,.078)*mist(d*6.);
 c+=vec3(.77,.89,1.)*(stars(d*83.)*2.+stars(d*187.)*.49);
 if(h>0.&&h<.99){
 vec3 bands=curtain(a,h,1.1,.322,vec3(.024,1.,.63))
 +curtain(a,h,3.6,.51,vec3(.39,.25,1.))
 +curtain(a,h,6.3,.638,vec3(.07,.72,.67))*.69;
 c+=bands*aurora*(1.+.78*pulse)*(1.-smoothstep(.86,.99,h));
 }
 float r=length(d-normalize(vec3(-.47,.53,-1.)));
 c+=vec3(.21,.44,.83)*exp(-r*9.);
 c+=vec3(.87,1.1,1.38)*(1.-smoothstep(.072,.074,r))*(.37+.44*mist(d*49.)+.24*mist(d*109.));
 c=mix(vec3(.016,.044,.13),c,smoothstep(-.33,.0,h));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  const mesh = new T.Mesh(new T.SphereGeometry(480, 48, 32), material)
  mesh.renderOrder = 100
  return mesh
}

export function snowfall(u: Winter, seed: number) {
  const random = randomStream(seed)
  const data = []
  for (let i = 0; i < 2900; i++) {
    const a = random() * Math.PI * 2,
      r = 79 + random() * 83
    data.push(Math.sin(a) * r, random() * 92, Math.cos(a) * r)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(data, 3))
  const mat = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    vertexShader: `
 uniform float time;
 varying float opacity;
 void main(){
 vec3 p=position;
 p.y=mod(p.y-time*(1.6+.78*sin(p.z)),92.);
 p.x+=sin(.47*time+p.z)*2.+cos(.31*time+p.y*.14)*2.;
 opacity=smoothstep(10.,29.,p.y)*(1.-smoothstep(78.,92.,p.y))*.63;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 gl_PointSize=1.7+sin(p.z*9.);
 }`,
    fragmentShader: `
 varying float opacity;
 void main(){
 gl_FragColor=vec4(.75,.94,1.,opacity*(1.-smoothstep(.19,.51,length(gl_PointCoord-.5))));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  return new T.Points(geo, mat)
}

// Opaque, faceted ice uses an internal color gradient and grazing reflections.
// Scene depth resolves overlapping crystals even with bloom disabled.
export function frostMaterial(u: Winter) {
  return new T.ShaderMaterial({
    uniforms: u,
    vertexColors: true,
    vertexShader: `
 varying vec3 tint,n,p,local;
 uniform vec3 origin;
 uniform float scale;
 void main(){
 vec4 v=vec4(position,1.);
 vec3 norm=normal;
 tint=color;
 #ifdef USE_INSTANCING
 v=instanceMatrix*v;
 mat3 m=mat3(instanceMatrix);
 norm=m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));
 tint*=instanceColor;
 #endif
 vec4 world=modelMatrix*v;
 local=(world.xyz-origin)/scale;
 p=(viewMatrix*world).xyz;
 n=normalize(normalMatrix*norm);
 gl_Position=projectionMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
 varying vec3 tint,n,p,local;
 uniform float age,scale,strength;
 ${noise}
 void main(){
 vec3 N=normalize(n),V=normalize(-p);
 float light=max(0.,dot(N,mat3(viewMatrix)*normalize(vec3(-.65,.81,.35))));
 float rim=pow(1.-abs(dot(N,V)),3.);
 vec3 c=tint*(vec3(.29,.37,.6)+light*vec3(.63,.82,1.));
 if(tint.r>1.05||tint.g>1.05){
 c=tint;
 if(tint.g>1.05&&tint.b>1.){
 float delay=clamp(1.+(local.y-22.)*.023,1.,2.53);
 float f=age-delay;
 c+=strength*vec3(.5,2.2,3.2)*smoothstep(.0,.39,f)*(1.-smoothstep(.46,1.36,f));
 }
 }else if(tint.g>tint.r*3.&&tint.b>.23){
 float grain=mist(local*.32)+.34*mist(local*1.72);
 vec3 R=reflect(-V,N);
 float band=dot(R,viewMatrix[1].xyz);
 float crack=pow(max(0.,1.-abs(grain-.73)*55.),3.);
 c+=tint*(grain*.32+.48*smoothstep(.17,.26,band))+vec3(.18,.62,.8)*(rim+.24*crack);
 c+=vec3(.66,.98,1.)*pow(max(0.,dot(R,mat3(viewMatrix)*normalize(vec3(-.47,.53,-1.)))),18.);
 }else if(tint.r>.52)c+=vec3(.08,.15,.21)*rim;
 else c*=.8+.32*mist(local*.73);
 float dist=length(p)/scale;
 vec3 fog=mix(vec3(.025,.083,.22),vec3(.14,.29,.53),smoothstep(180.,400.,dist));
 c=mix(c,fog,.9*smoothstep(98.,398.,dist));
 gl_FragColor=vec4(mix(vec3(.016,.044,.13),c,smoothstep(-45.,15.,local.y)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
}
