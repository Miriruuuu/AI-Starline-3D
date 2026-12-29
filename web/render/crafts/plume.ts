import * as T from 'three'
import type { Rig } from './rig'
import { joint, type V } from './workshop'

// Axial -Z, from the nozzle lip. The shock train is evaluated on a tapered 3D shell.
// The narrow core stays visible both across the stream and looking down the exhaust.
export function exhaust(rig: Rig, parent: T.Object3D, at: V, radius: number, cold: number, hot: number) {
  const pivot = joint(parent, ...at)
  const g = new T.CylinderGeometry(1, 1, 1, 18, 22, true)
  g.rotateX(-Math.PI / 2).translate(0, 0, -0.5)
  const uniforms = {
    clock: { value: 0 },
    thrust: { value: 0 },
    cold: { value: new T.Color(cold) },
    hot: { value: new T.Color(hot) },
  }
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
    side: T.DoubleSide,
    uniforms,
    vertexShader: /* glsl */ `
      uniform float clock,thrust;
      varying float along,incidence,wave;
      void main(){
        float t=uv.y;
        vec3 p=position;
        float ring=t*(20.+thrust*14.)-clock*5.;
        float ripple=sin(clock*29.-t*32.+uv.x*18.85);
        float r=(1.-.95*pow(t,1.48))*(.9+.106*sin(ring)+.052*ripple);
        p.xy*=r;
        vec4 v=modelViewMatrix*vec4(p,1.);
        incidence=abs(dot(normalize(normalMatrix*normal),normalize(v.xyz)));
        along=t;
        wave=cos(ring+1.15);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 cold,hot;
      uniform float clock,thrust;
      varying float along,incidence,wave;
      void main(){
        float d=along;
        float shock=smoothstep(.12,.93,wave)*(.38+.62*thrust);
        float core=pow(incidence,2.)*.83+.32;
        float alpha=(1.-smoothstep(.46,1.,d))*(.27+.42*core+.23*shock);
        vec3 c=mix(cold,hot,thrust);
        c=mix(c,vec3(1.,.98,.94),clamp(.86*core*(1.-d)+.43*shock,0.,1.));
        gl_FragColor=vec4(c*(1.25+shock*.4),alpha);
        #include <colorspace_fragment>
      }`,
  })
  const flame = new T.Mesh(g, m)
  flame.renderOrder = 4
  pivot.add(flame)
  const aura = rig.shine(rig.mark(pivot, [0, 0, -0.04]), cold, radius * 3.6, 0.6, 0.68)
  const tip = rig.shine(rig.mark(pivot, [0, 0, -0.1]), hot, radius * 2.4, 0.4, 0.23)
  const shade = new T.Color()
  function update(time: number, power: number, length: number, width = 1) {
    const r = radius * width
    uniforms.clock.value = time
    uniforms.thrust.value = power
    flame.scale.set(r, r, length)
    aura.color = shade.copy(uniforms.cold.value).lerp(uniforms.hot.value, power).getHex()
    aura.alpha = 0.37 + 0.36 * power
    tip.anchor.position.z = -length * 0.61
    tip.alpha = 0.11 + 0.32 * power
  }
  return { pivot, update }
}
