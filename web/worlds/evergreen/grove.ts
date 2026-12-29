import * as T from 'three'

export const tau = Math.PI * 2
export type P = [number, number, number]
export const vec = (p: P) => new T.Vector3(...p)
export const xyz = (v: T.Vector3): P => [v.x, v.y, v.z]
export const mix = (a: P, b: P, t: number): P => xyz(vec(a).lerp(vec(b), t))
export const add = (a: P, x: number, y: number, z: number): P => [a[0] + x, a[1] + y, a[2] + z]
export const gold = 0xeab156,
  mint = 0x65ffe4,
  honey = 0xffbf53,
  wood = 0x784332,
  bark = 0x472833

export function uniforms() {
  return {
    time: { value: 0 },
    age: { value: -1 },
    power: { value: 0 },
    origin: { value: new T.Vector3() },
    scale: { value: 1 },
  }
}
export type Wind = ReturnType<typeof uniforms>

// Baked colors also serve as the unlit fallback for exported meshes.
// motion.x is wind amplitude and motion.y is the arrival time of a light pulse.
export function groveMaterial(u: Wind) {
  return new T.ShaderMaterial({
    uniforms: u,
    vertexColors: true,
    side: T.DoubleSide,
    vertexShader: `
 attribute vec2 motion;
 varying vec3 tint;
 varying float height,dist;
 varying vec3 worldPos;
 uniform float time,age,power,scale;
 uniform vec3 origin;
 void main(){
 vec4 w=modelMatrix*vec4(position,1.);
 vec3 q=(w.xyz-origin)/scale;
 float phase=dot(q.xz,vec2(.067,.045))-.047*q.y;
 float wind=sin(phase+time*1.14)+.42*sin(1.83*phase+time*1.72);
 w.xz+=vec2(wind,.35*cos(time+phase))*motion.x*scale;
 vec4 p=viewMatrix*w;
 height=q.y;
 worldPos=q;
 dist=length(p.xyz)/scale;
 tint=color;
 if(motion.y>=0.){
 float t=age-motion.y;
 float f=smoothstep(0.,.37,t)*(1.-smoothstep(.43,1.22,t))*power;
 tint+=f*(tint*1.8+vec3(.13,1.,.61));
 }
 gl_Position=projectionMatrix*p;
 }`,
    fragmentShader: `
 varying vec3 tint;
 varying float height,dist;
 varying vec3 worldPos;
 void main(){
 vec3 haze=mix(vec3(.025,.116,.16),vec3(.24,.39,.41),smoothstep(146.,338.,dist));
 vec3 painted=tint;
 float dapple=sin(worldPos.x*.67+sin(worldPos.z*.37))*sin(worldPos.z*.55+worldPos.y*.41);
 if(tint.r>tint.g*1.32&&tint.r<.55){
 float groove=sin(worldPos.x*4.1+worldPos.z*3.21+sin(worldPos.y*.68+worldPos.x*.43)*2.);
 painted*=.93+.11*groove+.14*dapple;
 }
 if(tint.g>tint.r*1.14&&tint.g>tint.b*.95&&tint.g<.58){
 painted*=1.+.29*dapple;
 painted+=vec3(.15,.08,.006)*max(0.,dapple-.38);
 }
 float fog=smoothstep(144.,347.,dist);
 vec3 c=mix(painted,haze,.94*fog);
 vec3 ray=normalize(worldPos+vec3(0.,.0001,0.));
 float sun=pow(max(0.,dot(ray,normalize(vec3(-.16,.46,-1.)))),28.);
 c+=sun*vec3(.63,.33,.079)*smoothstep(86.,235.,dist);
 c+=vec3(.017,.084,.074)*exp(-abs(height-6.)*.074);

 gl_FragColor=vec4(mix(vec3(.013,.046,.087),c,smoothstep(-42.,12.,height)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
}

export class Batch {
  private vertices = new Float32Array(3072)
  private colors = new Float32Array(3072)
  private motion = new Float32Array(2048)
  private count = 0
  private grow(a: Float32Array) {
    const next = new Float32Array(a.length * 2)
    next.set(a)
    return next
  }
  private color = new T.Color()
  private normal = new T.Vector3()
  private edge = new T.Vector3()
  private frame = new T.Matrix4()
  private tmp = new T.Vector3()
  private light = new T.Vector3(-0.54, 0.79, 0.31).normalize()
  private cube = new T.BoxGeometry().toNonIndexed()
  private gem = new T.IcosahedronGeometry(1, 0)
  origin(x: number, y: number, z: number, yaw = 0) {
    this.frame.makeRotationY(yaw).setPosition(x, y, z)
    this.light
      .set(-0.54, 0.79, 0.31)
      .normalize()
      .applyAxisAngle(new T.Vector3(0, 1, 0), -yaw)
  }
  tri(a: P, b: P, c: P, color: number, lit = 0, sway = 0, delay = -1) {
    const n = this.normal.subVectors(this.tmp.fromArray(b), this.edge.fromArray(a))
    this.edge.set(c[0] - a[0], c[1] - a[1], c[2] - a[2])
    n.cross(this.edge).normalize()
    const k = lit || 0.31 + 0.85 * Math.max(0, n.dot(this.light)) + 0.13 * Math.abs(n.y)
    const col = this.color.setHex(color)
    if (3 * (this.count + 3) > this.vertices.length) {
      this.vertices = this.grow(this.vertices)
      this.colors = this.grow(this.colors)
      this.motion = this.grow(this.motion)
    }
    for (const p of [a, b, c]) {
      const w = this.tmp.fromArray(p).applyMatrix4(this.frame)
      const index = this.count++
      this.vertices[index * 3] = w.x
      this.vertices[index * 3 + 1] = w.y
      this.vertices[index * 3 + 2] = w.z
      this.colors[index * 3] = col.r * k
      this.colors[index * 3 + 1] = col.g * k
      this.colors[index * 3 + 2] = col.b * k * (lit ? 1 : 1.18)
      this.motion[index * 2] = sway
      this.motion[index * 2 + 1] = delay
    }
  }
  quad(a: P, b: P, c: P, d: P, color: number, lit = 0, sway = 0, delay = -1) {
    this.tri(a, b, c, color, lit, sway, delay)
    this.tri(a, c, d, color, lit, sway, delay)
  }
  shape(
    g: T.BufferGeometry,
    p: P,
    size: P,
    color: number,
    lit = 0,
    sway = 0,
    delay = -1,
    rotation = new T.Euler(),
  ) {
    const m = new T.Matrix4()
      .makeRotationFromEuler(rotation)
      .scale(vec(size))
      .setPosition(...p)
    const attr = g.attributes.position
    const point = (i: number) => xyz(this.tmp.fromBufferAttribute(attr, i).applyMatrix4(m))
    for (let i = 0; i < attr.count; i += 3)
      this.tri(point(i), point(i + 1), point(i + 2), color, lit, sway, delay)
  }
  bead(p: P, size: P, color: number, lit = 0, sway = 0, delay = -1) {
    this.shape(this.gem, p, size, color, lit, sway, delay)
  }
  box(p: P, size: P, color: number, yaw = 0, lit = 0, delay = -1, roll = 0) {
    this.shape(this.cube, p, size, color, lit, 0, delay, new T.Euler(0, yaw, roll, 'YXZ'))
  }
  // Parallel transport rings along curved boughs and roots without flipping at a bend.
  limb(
    path: P[],
    radii: number[],
    color: number,
    sides = 7,
    lit = 0,
    delay = -1,
    rough = 0,
    sway = 0,
    inward = false,
  ) {
    let right = vec([1, 0, 0])
    let prev: P[] = []
    const rings: P[][] = []
    for (let i = 0; i < path.length; i++) {
      const axis = vec(path[Math.min(i + 1, path.length - 1)])
        .sub(vec(path[Math.max(i - 1, 0)]))
        .normalize()
      if (Math.abs(right.dot(axis)) > 0.995) right.set(0, 0, 1)
      const up = axis.clone().cross(right).normalize()
      right = up.clone().cross(axis).normalize()
      const row: P[] = []
      for (let j = 0; j < sides; j++) {
        const a = (tau * j) / sides + 0.055 * i * rough
        const r =
          radii[i] * (1 + rough * (0.088 * Math.cos(j * 2.7 + i * 0.38) + 0.052 * Math.sin(j * 5.1)))
        row.push(
          xyz(
            vec(path[i])
              .addScaledVector(right, Math.cos(a) * r)
              .addScaledVector(up, Math.sin(a) * r),
          ),
        )
      }
      if (i)
        for (let j = 0; j < sides; j++) {
          const k = (j + 1) % sides
          this.quad(
            prev[j],
            prev[k],
            row[k],
            row[j],
            rough && j % 4 === 0 ? 0x492633 : color,
            lit,
            (sway * i) / (path.length - 1),
            delay < 0 ? -1 : delay + (inward ? path.length - 1 - i : i) * 0.046,
          )
          // The previous ring shares its wind weight with the adjacent segment.
          if (sway) {
            const weight = (sway * (i - 1)) / (path.length - 1)
            for (const offset of [6, 5, 3]) this.motion[(this.count - offset) * 2] = weight
          }
        }
      rings.push(row)
      prev = row
    }
    return rings
  }
  rod(a: P, b: P, r: number, c: number, tip = r, lit = 0, delay = -1) {
    this.limb([a, b], [r, tip], c, 5, lit, delay)
  }
  mesh(name: string, mat: T.Material) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(this.vertices.slice(0, this.count * 3), 3))
    g.setAttribute('color', new T.BufferAttribute(this.colors.slice(0, this.count * 3), 3))
    g.setAttribute('motion', new T.BufferAttribute(this.motion.slice(0, this.count * 2), 2))
    const m = new T.Mesh(g, mat)
    m.name = name
    return m
  }
}
