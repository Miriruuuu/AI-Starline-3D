import * as T from 'three'
import { align } from './foundry'

// Deterministic local shower. The steam plume outruns the camera and peels to either side.
export function valveSpray(group) {
  const geo = new T.BufferGeometry(),
    count = 240
  const seeds = new Float32Array(count * 3)
  for (let i = 0; i < seeds.length; i++) seeds[i] = (i * 0.61803398875 + i * i * 0.03753) % 1
  geo.setAttribute('position', new T.BufferAttribute(seeds, 3))
  const uniforms = {
    age: { value: 0 },
    boost: { value: 0 },
    gold: { value: 0 },
    origin: { value: new T.Vector2() },
    speed: { value: 0 },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: /* glsl */ `
 uniform vec2 origin;
 uniform float age,speed,boost,gold;
 varying vec3 tint;
 varying float density,steam;
 void main(){
 float u=position.x,v=position.y,w=position.z;
 float t=age/(.27+.42*w);
 float a=u*6.2831853;
 steam=boost*step(.69,v);
 vec2 dir=vec2(sin(a),cos(a));
 vec2 move=dir*(.25+age*(6.+v*26.));
 move.x+=boost*sign(dir.x)*(.68+age*5.);
 vec3 p=vec3(origin+move,-age*(speed*(.77+w*.68)+7.*v));
 vec4 eye=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*eye;
 gl_PointSize=clamp((mix(46.+v*62.,510.+480.*t,steam))/max(1.,-eye.z),1.,96.);
 tint=mix(mix(vec3(1.,.13,.01),vec3(1.,.82,.32),w),mix(vec3(.05,.89,1.),vec3(.96,1.,.84),v),boost);
 tint=mix(tint,vec3(1.,.56+.4*v,.09+.42*v),gold);
 density=(1.-smoothstep(.05,1.,t))*mix(.94,.17,steam)*smoothstep(1.,4.,-eye.z);
 }`,
    fragmentShader: /* glsl */ `
 varying vec3 tint;
 varying float density,steam;
 void main(){
 vec2 p=gl_PointCoord*2.-1.;
 float d=dot(p,p);
 gl_FragColor=vec4(tint,density*pow(max(0.,1.-d),1.4+steam*1.6));
 #include <colorspace_fragment>
 }`,
  })
  const cloud = new T.Points(geo, material)
  cloud.matrixAutoUpdate = false
  cloud.frustumCulled = false
  cloud.renderOrder = 5
  group.add(cloud)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  return {
    reset() {
      cloud.visible = false
      uniforms.age.value = 1
    },
    fire(e, age, boost) {
      if (reduced || age >= uniforms.age.value) return
      align(e.s, 0, 0, cloud.matrix)
      cloud.matrixWorldNeedsUpdate = true
      uniforms.origin.value.set(e.x, e.y)
      uniforms.age.value = age
      uniforms.boost.value = boost ? 1 : 0
      uniforms.gold.value = boost && [0.25, 0.5, 1].includes(e.value) ? 1 : 0
      uniforms.speed.value = e.speed
    },
    finish() {
      cloud.visible = uniforms.age.value < 0.69
    },
  }
}
