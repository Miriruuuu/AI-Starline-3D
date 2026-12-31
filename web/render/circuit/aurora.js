import * as T from 'three'
import { wrap } from '../../game'
import { pathGLSL } from './path'
import { noiseGLSL } from './flow'

// Two curtains fold around the outer edges of the fast line. Sample the
// moving track basis so distant folds stay aligned through the banking turn.
export function aurora(uniforms) {
  const geo = new T.InstancedBufferGeometry(),
    xyz = [],
    idx = []
  for (let i = 0; i <= 220; i++) {
    for (const y of [0, 1]) xyz.push(i / 220, y, 0)
    const k = i * 2
    if (i < 220) idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setIndex(idx)
  geo.instanceCount = 8
  const mat = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    forceSinglePass: true,
    vertexShader: /* glsl */ `
   ${pathGLSL}
   ${noiseGLSL}
   uniform vec2 openSky;
   uniform float time,at;
   varying vec4 sheet;
   void main(){
    float i=float(gl_InstanceID),side=mod(i,2.)*2.-1.,k=floor(i*.5);
    float d=position.x*268.,s=openSky.x+1092.+d;
    float phase=.049*d+k*1.72+side+.58*time;
    float ripple=sin(phase)+.29*cos(phase*2.3+.84*time);
    float a=.3+.32*ripple+.46*sin(d*.026)+k*.34;
    vec2 n=vec2(side*cos(a),sin(a));
    float r=13.+k*5.+3.2*ripple;
    vec2 xy=n*r+vec2(side*9.,24.+3.*k)*position.y;
    if(k>2.5)xy.y=-xy.y;
    vec4 p=viewMatrix*vec4(pointOnPath(s,xy),1.);
    float fade=smoothstep(0.,32.,d)*(1.-smoothstep(203.,268.,d))*smoothstep(2.,16.,-p.z)*(1.-smoothstep(142.,228.,s-at));
    sheet=vec4(d,position.y,i,fade);
    gl_Position=projectionMatrix*p;
   }`,
    fragmentShader: /* glsl */ `
   uniform float time;
   varying vec4 sheet;
   void main(){
    float d=sheet.x,h=sheet.y,i=sheet.z;
    float u=d+.34*sin(1.25*d)+2.3*sin(.1*d+time)+time*4.+i;
    float rays=pow(.5+.5*cos(3.*u+.9*sin(5.*u)),4.)*(1.-smoothstep(.2,2.,fwidth(u)));
    float bands=.5+.5*sin(u*.83+.29*sin(d));
    float hem=exp(-h*42.);
    float curtain=(.075+.3*rays+.13*bands)*exp(-h*3.8);
    vec3 tint=mix(vec3(.035,.95,.57),vec3(.08,.46,1.),.5+.5*sin(.028*d+i));
    tint=mix(tint,vec3(.64,.18,1.),smoothstep(.12,.57,h));
    gl_FragColor=vec4(tint,(curtain+hem*.48)*sheet.w);
   }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.renderOrder = 2
  mesh.frustumCulled = false
  return {
    mesh,
    update(p) {
      const local = wrap(p.s) - uniforms.openSky.value.x
      mesh.visible = local > 860 && local < 1380
    },
  }
}
