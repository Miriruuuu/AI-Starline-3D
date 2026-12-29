import * as T from 'three'

export const noise = `
float hash(vec3 p){
 p=fract(p*.1031);
 p+=dot(p,p.zyx+31.32);
 return fract((p.x+p.y)*p.z);
}
float valueNoise(vec3 p){
 vec3 i=floor(p), f=fract(p);
 f=f*f*(3.-2.*f);
 vec3 x=vec3(1,0,0),y=x.yxz,z=x.zyx;
 return mix(mix(mix(hash(i),hash(i+x),f.x),mix(hash(i+y),hash(i+x+y),f.x),f.y),
 mix(mix(hash(i+z),hash(i+x+z),f.x),mix(hash(i+y+z),hash(i+1.),f.x),f.y),f.z);
}
float clouds(vec3 p){
 return .5*valueNoise(p)+.26*valueNoise(p*2.07)+.14*valueNoise(p*4.26)+.07*valueNoise(p*8.7)+.03*valueNoise(p*17.);
}
`

// Analytic sky projection. No screen texture, depth buffer or host postprocessing inputs.
export function createSky() {
  const uniforms = { seconds: { value: 0 }, burst: { value: 0 }, lens: { value: 1 } }
  const material = new T.ShaderMaterial({
    uniforms,
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 ray;
 void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 ray=p.xyz*mat3(modelViewMatrix);
 gl_Position=projectionMatrix*p;
 }`,
    fragmentShader: `
 varying vec3 ray;
 uniform float seconds,burst,lens;
 ${noise}
 float stars(vec3 p,float width){
 vec3 cell=floor(p);
 float h=hash(cell);
 vec3 offset=vec3(hash(cell+8.),hash(cell+31.),hash(cell-9.))*.64+.18;
 float r=distance(fract(p),offset)/width;
 return smoothstep(.88,1.,h)*(exp(-r*r)*2.+.09*exp(-r));
 }
 vec3 universe(vec3 d){
 float band=abs(dot(d,normalize(vec3(.25,1.,.28)))+.29*sin(3.*d.z));
 float v=clouds(d*4.+3.);
 float dust=clouds(d*13.+v*3.);
 float mist=pow(max(.0,1.-abs(band+v*.52-.32)),4.);
 vec3 c=vec3(.0016,.003,.013)+vec3(.012,.019,.053)*v;
 c+=mix(vec3(.023,.11,.34),vec3(.23,.048,.164),smoothstep(.3,.76,v))*mist*pow(dust*1.57,3.);
 c+=vec3(.21,.3,.54)*smoothstep(.62,.89,dust)*mist;
 c+=vec3(.68,.82,1.)*(stars(d*96.,.065)+stars(d*211.,.085)*.52);
 c+=vec3(1.,.73,.45)*stars(d*43.,.049)*2.;
 return c;
 }
 // Differential rotation shears turbulent knots into long streaks.
 float streak(float radius,float phase){
 float spin=phase-seconds*.44+sin(seconds*.37+radius*2.4)*.43;
 vec3 p=vec3(radius*14.,cos(spin)*1.9,sin(spin)*1.9);
 float n=clouds(p+valueNoise(p*.38)*1.5);
 return .21+2.7*n*n*n+.16*sin(radius*89.+5.*n);
 }
 vec3 fire(float heat){
 return vec3(1.,.207,.044)*heat+vec3(.12,.36,.28)*heat*heat+vec3(.0,.014,.052)*heat*heat*heat;
 }
 void main(){
 vec3 d=normalize(ray);
 vec3 axis=normalize(vec3(.22,.417,-1.));
 vec3 right=normalize(cross(axis,vec3(0,1,0)));
 vec3 up=cross(right,axis);
 float facing=dot(d,axis);
 vec3 c;
 if(facing<.52||lens<.5){
 c=universe(d);
 }else{
 vec2 q=vec2(dot(d,right),dot(d,up))/facing;
 vec2 p=mat2(.982,-.189,.189,.982)*q/.163;
 float r=length(p),a=atan(p.y,p.x);
 float warp=(1.-smoothstep(2.,7.,r))*1.5/max(r*r,.65);
 vec3 warped=normalize(axis+(right*q.x+up*q.y)*(1.-warp));
 c=universe(warped)*smoothstep(.996,1.015,r);
 float outside=max(0.,r-1.);
 float side=clamp(.80-.21*p.x,.38,1.5);
 float pulse=burst*exp(-3.*(1.-cos(a-seconds*.4)));
 // Secondary image of the rear disk around the shadow, dimmer underneath.
 float bend=1.07+(.18+.14*sign(p.y))*abs(sin(a));
 float w=.048+.17*abs(sin(a));
 float radial=(r-bend)/w;
 float arc=exp(-abs(radial)*1.39)*(.93+.37*sin(a));
 if(abs(radial)<6.)arc*=max(.12,streak(radial*.27+1.,a));
 float ring=exp(-abs(r-1.)*102.)*2.6+exp(-abs(r-1.02)*19.)*.58;
 float heat=side*(ring+arc*2.6+.3*exp(-outside*1.7))*(1.+pulse);
 c+=fire(heat)*smoothstep(.981,1.004,r);
 // The near disk crosses in front of the shadow.
 float x=p.x, width=.056+.022*sqrt(x*x+.28);
 float h=(p.y+.215*exp(-x*x*.42)+.022)/width;
 float fall=1.-smoothstep(1.45,6.7,abs(x));
 float flow=exp(-abs(h)*1.14)*2.5+.23*exp(-abs(h)*.37);
 if(abs(h)<10.) flow*=max(.15,streak(h*.23+sqrt(x*x+.42)*.29,atan(1.,x)));
 c+=fire(flow*fall*side*(.89+.3*burst));
 c+=vec3(.25,.048,.012)*exp(-abs(h)*.24)*smoothstep(.55,1.1,r)*fall;
 c+=vec3(.43,.23,.11)*exp(-abs(h)*8.)*fall;
 }
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  const root = new T.Mesh(new T.SphereGeometry(490, 56, 32), material)
  root.renderOrder = 100
  return { root, uniforms }
}
