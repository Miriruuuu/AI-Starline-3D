import * as T from 'three'
import { randomStream } from '../core/world'
import { noise } from './sky'
import { tau } from './station'

// Each spherical triangle has a curved crust, three exposed fault walls and
// a triangular inner cap. Adjacent plates drift apart along their own normals.
function crust(seed: number) {
  const random = randomStream(seed)
  const soup = new T.IcosahedronGeometry(1, 1).attributes.position
  const pos: number[] = [],
    normal: number[] = [],
    plate: number[] = [],
    wall: number[] = []
  const n = 10
  // Shared direction field keeps both sides of each break complementary.
  function rough(v: T.Vector3) {
    const { x, y, z } = v
    return v
      .add(
        new T.Vector3(
          0.052 * Math.sin(y * 13 + z * 6) + 0.019 * Math.cos(z * 38),
          0.046 * Math.sin(z * 14 + x * 7) + 0.017 * Math.cos(x * 42),
          0.043 * Math.sin(x * 15 + y * 5) + 0.016 * Math.cos(y * 45),
        ),
      )
      .normalize()
  }
  for (let i = 0; i < soup.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((j) => new T.Vector3().fromBufferAttribute(soup, i + j))
    const mid = a.clone().add(b).add(c).normalize()
    const shift = mid.clone().multiplyScalar(0.043 + random() ** 4 * 0.29 + (mid.y > 0 ? 0.058 : 0))
    const point = (u: number, v: number) =>
      rough(
        a
          .clone()
          .multiplyScalar(1 - u / n - v / n)
          .addScaledVector(b, u / n)
          .addScaledVector(c, v / n)
          .normalize(),
      )
    function triangle(x: T.Vector3, y: T.Vector3, z: T.Vector3, side = false) {
      const face = y.clone().sub(x).cross(z.clone().sub(x)).normalize()
      for (const v of [x, y, z]) {
        pos.push(v.x, v.y, v.z)
        const m = side ? face : v
        normal.push(m.x, m.y, m.z)
        plate.push(shift.x, shift.y, shift.z)
        wall.push(side ? 1 : 0)
      }
    }
    for (let j = 0; j < n; j++)
      for (let k = 0; k < n - j; k++) {
        triangle(point(j, k), point(j + 1, k), point(j, k + 1))
        if (j + k < n - 1) triangle(point(j + 1, k), point(j + 1, k + 1), point(j, k + 1))
      }
    for (const [v, w] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      for (let j = 0; j < n; j++) {
        const x = rough(
            v
              .clone()
              .lerp(w, j / n)
              .normalize(),
          ),
          y = rough(
            v
              .clone()
              .lerp(w, (j + 1) / n)
              .normalize(),
          )
        const l = x.clone().multiplyScalar(0.71),
          r = y.clone().multiplyScalar(0.71)
        triangle(x, l, y, true)
        triangle(l, r, y, true)
      }
    }
    triangle(
      rough(c).multiplyScalar(0.71),
      rough(b).multiplyScalar(0.71),
      rough(a).multiplyScalar(0.71),
      true,
    )
  }
  const g = new T.BufferGeometry()
  for (const [key, data] of Object.entries({ position: pos, normal, plate, wall }))
    g.setAttribute(key, new T.Float32BufferAttribute(data, key === 'wall' ? 1 : 3))
  g.computeBoundingSphere()
  g.boundingSphere!.radius = 1.5
  return g
}

export function createPlanet(seed: number) {
  const root = new T.Group()
  const time = { value: 0 }
  const mat = new T.ShaderMaterial({
    uniforms: { time },
    vertexShader: `
 attribute vec3 plate;
 attribute float wall;
 varying vec3 N,v,p;
 varying float fault;
 uniform float time;
 void main(){
 p=position;
 fault=wall;
 N=normalMatrix*normal;
 vec3 q=p+plate*(1.+.15*sin(time*.24+plate.y*13.));
 vec4 view=modelViewMatrix*vec4(q,1.);
 v=-view.xyz;
 gl_Position=projectionMatrix*view;
 }`,
    fragmentShader: `
 varying vec3 N,v,p;
 varying float fault;
 ${noise}
 void main(){
 vec3 n=normalize(N);
 float s=clouds(p*6.);
 float f=clouds(p*26.+s*3.);
 float light=max(0.,dot(n,mat3(viewMatrix)*normalize(vec3(-.75,.48,.23))));
 float rim=pow(1.-max(0.,dot(normalize(v),n)),3.);
 vec3 c=mix(vec3(.019,.014,.037),vec3(.22,.33,.52),smoothstep(.21,.81,s*f*2.));
 c*=.083+1.19*light*light;
 c*=.46+1.4*valueNoise(p*96.);
 c+=vec3(.031,.089,.24)*smoothstep(.1,.8,light)*s;
 c+=vec3(.1,.45,1.)*rim*(.24+light);
 float lava=pow(max(0.,1.-abs(f-.45)*13.),4.);
 c+=vec3(1.,.163,.024)*lava*smoothstep(.48,.68,s);
 if(fault>.5)c=vec3(3.9,.57,.042)*(.13+f)*smoothstep(.0,.27,1.09-length(p)+.12*(s-.5));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  const shell = new T.Mesh(crust(seed), mat)
  root.add(shell)
  const core = new T.Mesh(
    new T.SphereGeometry(0.793, 48, 32),
    new T.MeshBasicMaterial({ color: new T.Color(3.6, 0.75, 0.09) }),
  )
  root.add(core)
  const belt = rocks(seed + 2, 420, 1.5, 2.48, 0.088)
  belt.rotation.z = 0.38
  root.add(belt)
  function update(t: number) {
    time.value = t
    shell.rotation.set(0.23, (t * tau) / 160, -0.46)
    belt.rotation.y = (-t * tau) / 86
  }
  return { root, update }
}

export function rocks(seed: number, count: number, inner: number, outer: number, size: number) {
  const rand = randomStream(seed)
  const g = new T.IcosahedronGeometry(1, 1)
  const vertices = g.attributes.position
  const q = new T.Vector3()
  for (let i = 0; i < vertices.count; i++) {
    q.fromBufferAttribute(vertices, i)
    q.multiplyScalar(
      0.87 + 0.19 * Math.sin(q.x * 9 + q.y * 4) * Math.cos(q.z * 6) + 0.13 * Math.sin(q.y * 8),
    )
    vertices.setXYZ(i, q.x, q.y, q.z)
  }
  g.computeVertexNormals()
  const m = new T.ShaderMaterial({
    vertexShader: `
 varying vec3 col;
 void main(){
 vec3 n=normalize(mat3(instanceMatrix)*normal);
 col=instanceColor*(.12+1.13*max(0.,dot(n,normalize(vec3(-.68,.44,.35)))));
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`,
    fragmentShader: `
 varying vec3 col;
 void main(){
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  const mesh = new T.InstancedMesh(g, m, count),
    p = new T.Object3D()
  for (let i = 0; i < count; i++) {
    const a = rand() * tau,
      r = inner + (outer - inner) * rand()
    const w = size * (0.08 + 0.94 * rand() ** 4)
    p.position.set(r * Math.cos(a), (rand() - 0.5) * size * 3, r * Math.sin(a))
    p.rotation.set(rand() * tau, rand() * tau, rand() * tau)
    p.scale.set(w, w * (0.34 + rand()), w * (0.5 + rand()))
    p.updateMatrix()
    mesh.setMatrixAt(i, p.matrix)
    mesh.setColorAt(i, new T.Color(i % 13 ? 0x53688a : 0x9c5a49))
  }
  return mesh
}

// Cold outer system on the opposite sightline.
export function giant() {
  const root = new T.Group()
  const material = new T.ShaderMaterial({
    vertexShader: `varying vec3 p,n,v;
 void main(){
 p=position;
 n=normalMatrix*normal;
 vec4 mv=modelViewMatrix*vec4(position,1.);
 v=-mv.xyz;
 gl_Position=projectionMatrix*mv;
 }`,
    fragmentShader: `varying vec3 p,n,v;
 ${noise}
 void main(){
 vec3 N=normalize(n);
 float light=max(0.,dot(N,mat3(viewMatrix)*normalize(vec3(.81,.54,.12))));
 float rim=pow(1.-max(0.,dot(N,normalize(v))),4.);
 float h=p.y+.12*clouds(p*6.);
 float bands=clouds(vec3(p.x*2.,h*23.,p.z*2.));
 vec3 color=mix(vec3(.018,.049,.18),vec3(.24,.74,.92),bands*bands*1.71);
 color*=.045+light*1.34;
 color+=vec3(.18,.68,1.6)*rim*(.16+light);
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  const globe = new T.Mesh(new T.SphereGeometry(1, 80, 64), material)
  root.add(globe)
  const dust = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 p;
 void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 p;
 void main(){
 float r=length(p);
 float bands=.36+.27*sin(45.*r)+.23*sin(121.*r)+.13*cos(280.*r);
 float shadow=smoothstep(-1.,1.,p.x);
 float gap=smoothstep(.019,.025,abs(r-1.67));
 gl_FragColor=vec4(mix(vec3(.14,.28,.56),vec3(.8,.89,1.),bands)*(.18+.82*shadow),
 gap*(.23+.61*bands)*smoothstep(1.18,1.27,r)*(1.-smoothstep(2.,2.17,r)));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  root.add(new T.Mesh(new T.RingGeometry(1.18, 2.17, 196).rotateX(Math.PI / 2), dust))
  root.rotation.set(-0.16, 0, 0.39)
  return {
    root,
    update(t: number) {
      globe.rotation.y = (t * tau) / 110
    },
  }
}
