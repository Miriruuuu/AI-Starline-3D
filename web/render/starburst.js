import * as T from 'three'

// One expanding shell per detonation. Phase is reconstructed from the authoritative
// event tick, so slow motion and seeking use the same noise and shock fronts.
export function starbursts(parent) {
  const geo = new T.SphereGeometry(1, 40, 26)
  const pool = Array.from({ length: 12 }, () => {
    const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      uniforms: { mine: { value: 0 }, age: { value: 0 }, seed: { value: 0 } },
      vertexShader: `
        varying vec3 local,eye;
        uniform float age;
        void main(){
          local=position;
          float radius=mix(.12,6.,1.-pow(1.-min(1.,age/.26),2.));
          vec4 v=modelViewMatrix*vec4(local*radius,1.);
          eye=normalize((vec4(-v.xyz,0.)*modelViewMatrix).xyz);
          gl_Position=projectionMatrix*v;
        }`,
      fragmentShader: `
        uniform float age,seed,mine;
        varying vec3 local,eye;
        float hash(vec3 p){
          p=fract(p*.1031);
          p+=dot(p,p.yzx+33.33);
          return fract((p.x+p.y)*p.z);
        }
        float noise(vec3 p){
          vec3 i=floor(p),u=fract(p);
          u=u*u*(3.-2.*u);
          vec3 x=vec3(1.,0.,0.),y=x.zxy,z=x.yzx;
          return mix(mix(mix(hash(i),hash(i+x),u.x),mix(hash(i+y),hash(i+x+y),u.x),u.y),
                     mix(mix(hash(i+z),hash(i+x+z),u.x),mix(hash(i+y+z),hash(i+1.),u.x),u.y),u.z);
        }
        void main(){
          vec3 n=normalize(local);
          float face=abs(dot(n,normalize(eye)));
          float rim=pow(1.-face,3.);
          vec3 p=n*(3.7+age*3.)+vec3(seed,-age*3.,0.);
          float gas=noise(p)*.58+noise(p*2.37)*.29+noise(p*5.8)*.13;
          float heat=clamp(gas*1.8-age*2.+.55*face,0.,1.);
          float flash=1.-smoothstep(.02,.105,age);
          vec3 ink=mix(vec3(.95,.018,.002),vec3(1.,.30,.008),smoothstep(.22,.84,heat));
          ink=mix(ink,vec3(1.,.93,.56),max(flash,smoothstep(.77,1.,heat)));
          float veil=(.09+.57*smoothstep(.27,.72,gas))*(1.-smoothstep(.06,.42,age));
          float shock=(rim+.36*exp(-abs(face-.32)*34.))*(1.-smoothstep(.18,.52,age));
          float alpha=clamp(veil+shock+.4*flash,0.,.94);
          if(mine>.5)ink=mix(vec3(.24,.018,.79),vec3(1.,.08,.62),heat)+flash*.6;
          gl_FragColor=vec4(ink+shock*vec3(.1,.33,.18),alpha*(gl_FrontFacing?1.:.21));
          #include <colorspace_fragment>
        }`,
    })
    const mesh = new T.Mesh(geo, material)
    mesh.renderOrder = 7
    parent.add(mesh)
    return mesh
  })
  let used = 0
  return {
    reset() {
      used = 0
      for (const m of pool) m.visible = false
    },
    show(center, age, id, mine = false) {
      if (used >= pool.length || age > 0.52) return
      const mesh = pool[used++]
      mesh.visible = true
      mesh.position.copy(center)
      mesh.scale.setScalar(mine ? 2 / 3 : 1)
      mesh.material.uniforms.mine.value = +mine
      mesh.material.uniforms.age.value = age
      mesh.material.uniforms.seed.value = (id % 89) * 0.47
    },
  }
}
