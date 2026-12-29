import * as T from 'three'

export function waterUniforms() {
  return {
    clock: { value: 0 },
    wave: { value: -1 },
    boost: { value: 0 },
    tint: { value: new T.Color() },
    origin: { value: new T.Vector3() },
    scale: { value: 1 },
  }
}
export type Water = ReturnType<typeof waterUniforms>

export const output = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`

// Project two moving interference fields onto surfaces in world coordinates.
export const caustics = /* glsl */ `
  uniform float clock;
  float lace(vec2 p) {
    float t = clock * 0.48;
    vec2 q = p + 0.58 * sin(p.yx * 1.32 + vec2(t,-t));
    vec2 k = q + 0.42 * cos(q.yx * 1.91 - t);
    float v = sin(k.x + t) + sin(k.y - t) + 0.55 * cos(k.x + k.y + t);
    return 1.0 - smoothstep(0.0, 0.19, abs(v));
  }
`

export function sea(water: Water) {
  const sky = new T.Mesh(new T.SphereGeometry(420, 48, 28), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, uniforms: water,
    vertexShader: `
      varying vec3 dir;
      void main(){
        dir = position;
        gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(mat3(modelMatrix)*position,1.);
        gl_Position.z = gl_Position.w;
      }`,
    fragmentShader: caustics + `
      varying vec3 dir;
      float hash(vec2 p) {
        vec3 v = fract(p.xyx * vec3(.1031,.1030,.0973));
        v += dot(v, v.yzx + 33.33);
        return fract((v.x + v.y) * v.z);
      }
      float noise(vec2 p) {
        vec2 a = floor(p), f = fract(p);
        f = f*f*(3.-2.*f);
        return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),
          mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
      }
      void main() {
        vec3 d = normalize(dir);
        float h = max(0., d.y);
        vec3 sun = normalize(vec3(-.32,.91,-.49));
        float sunward = max(0., dot(d,sun));
        vec3 col = mix(vec3(.001,.007,.036),vec3(.003,.086,.18), smoothstep(-.42,.22,d.y));
        col = mix(col,vec3(.013,.63,.76),pow(h,1.7));
        vec2 p = d.xz / (h + .18);
        float t = clock * .072;
        vec2 s = p * 8. + noise(p * 15. + t) * .85;
        float foam = noise(s+t) * .54 + noise(s*2.4-t)*.30 + noise(s*5.5+t)*.16;
        col += vec3(.35,.84,.9) * (foam * foam + lace(s*2.)*.09) * smoothstep(.28,.9,h);
        col += vec3(.74,1.,1.) * (pow(sunward,12.)*.51 + pow(sunward,96.)*1.9) * (.25 + foam);
        // Project curtains of light about a vanishing point above the water.
        vec2 ray = normalize(d.xz - sun.xz*d.y/sun.y + vec2(.00001));
        float beams = noise(ray*14.+t) * .68 + noise(ray*53.-t)*.23 + noise(ray*126.+t)*.09;
        col += vec3(.13,.76,.88) * pow(beams,3.) * smoothstep(-.16,.7,d.y) * (.58+sunward);
        gl_FragColor = vec4(col,1.);
        ${output}
      }`,
  }))
  sky.frustumCulled = false
  sky.renderOrder = 5
  return sky
}

export function underwaterStone(root: T.Group, water: Water) {
  // Keep the original instance colours while supplying independent lighting.
  const surface = new T.ShaderMaterial({
    uniforms: water,
    vertexShader: `
      varying vec3 pt, n, base;
      void main(){
        mat4 m = modelMatrix * instanceMatrix;
        pt = (m*vec4(position,1.)).xyz;
        n = normalize(mat3(m)*normal);
        base = instanceColor;
        gl_Position = projectionMatrix * viewMatrix * vec4(pt,1.);
      }`,
    fragmentShader: caustics + `
      uniform vec3 origin;
      uniform float scale;
      varying vec3 pt, n, base;
      void main(){
        vec3 lp = (pt - origin) / max(1., scale);
        float l = max(0.,dot(normalize(n),normalize(vec3(-.38,.8,.42))));
        float v = lace((lp.xz + lp.y * vec2(.31,.43)) * .49);
        float grain = fract(sin(dot(floor(lp*5.), vec3(12.12,5.78,19.9)))*432.46);
        vec3 color = base * (vec3(.21,.43,.55) + l*vec3(.82,1.,1.) + v*vec3(.16,.65,.59)*(.28+l));
        color *= (.89+.16*grain) * mix(.42,1.,smoothstep(-19.,36.,lp.y));
        float fog = smoothstep(55.,198.,distance(cameraPosition,pt) / max(1., scale));
        gl_FragColor = vec4(mix(color, vec3(.003,.076,.142),fog*.98),1.);
        ${output}
      }`,
  })
  const inlay = new T.ShaderMaterial({
    uniforms: water,
    vertexShader: `
      uniform float wave, boost, scale;
      uniform vec3 tint, origin;
      varying vec3 glow;
      void main(){
        vec4 p = modelMatrix*instanceMatrix*vec4(position,1.);
        vec3 lp = (p.xyz - origin) / max(1., scale);
        float delay = length(lp.xz)*.018 + lp.y*.009;
        float pulse = boost * max(0.,1.-abs(wave-delay)*1.65);
        glow = instanceColor * (1.+pulse) + tint * pulse;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 glow;
      void main(){
        gl_FragColor = vec4(glow,1.);
        ${output}
      }`,
  })
  const old = new Set<T.Material>()
  root.traverse(o => {
    if (!(o instanceof T.InstancedMesh)) return
    old.add(o.material)
    o.material = o.material instanceof T.MeshBasicMaterial ? inlay : surface
  })
  old.forEach(m => m.dispose())
}
