// One mesh per moving part. Static facets share a palette shader, including the lit inlays.
import * as T from 'three'

export type V = [number, number, number]
export type XY = [number, number]
export type Paint = number | { color: number; alloy: number; light: number }
export type Plane = 'xy' | 'xz' | 'zy'
export const metal = (color: number, alloy = 1): Paint => ({ color, alloy, light: 0 })
export const lit = (color: number, light = 1): Paint => ({ color, alloy: 0, light })
export const TAU = Math.PI * 2
export const sat = (x: number) => Math.min(1, Math.max(0, x))
export function joint(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const p = new T.Group()
  parent.add(p)
  p.position.set(x, y, z)
  return p
}
export function mirror(parent: T.Object3D, side: number, x = 0, y = 0, z = 0) {
  const p = joint(parent, x * side, y, z)
  p.scale.x = side
  return p
}
export const to3 = (plane: Plane, x: number, y: number, z: number): V =>
  plane === 'xy' ? [x, y, z] : plane === 'xz' ? [x, z, y] : [z, y, x]
const vec = (a: V) => new T.Vector3(...a)
const rgb = new T.Color()
export function blend(a: number, b: number, weight: number) {
  return new T.Color(a).lerp(new T.Color(b), weight).getHex()
}

export function paintShader() {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    uniforms: {
      uTime: { value: 0 },
      uPower: { value: 0 },
      uFlash: { value: 0 },
      uImpact: { value: 0 },
      uSweep: { value: 5 },
    },
    vertexShader: /* glsl */ `
      attribute vec2 finish;
      varying vec2 vFinish;
      varying vec3 vPigment, vN, vLocal, vView;
      void main(){
        vFinish=finish; vPigment=color; vLocal=position;
        vN=normalize(normalMatrix*normal);
        vec4 p=modelViewMatrix*vec4(position,1.);
        vView=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vFinish;
      varying vec3 vPigment, vN, vLocal, vView;
      uniform float uPower, uFlash, uTime, uImpact, uSweep;
      #ifdef LIGHT_FEATHER
        uniform float uFlight;
      #endif
      void main(){
        vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.), eye=normalize(vView);
        // Soft studio key, blue undersides and crisp moving bands on polished metal.
        vec3 key=normalize(vec3(-.52,.84,.62));
        float face=max(0.,dot(n,key)), rim=1.-clamp(dot(n,eye),0.,1.);
        vec3 hemi=mix(vec3(.44,.48,.64),vec3(.98,.992,1.),.5+.5*n.y);
        vec3 diffuse=hemi+face*vec3(.43,.39,.32);
        vec3 refl=reflect(-eye,n);
        float band=smoothstep(.26,.34,refl.y)-smoothstep(.45,.55,refl.y);
        float shine=pow(max(0.,dot(n,normalize(eye+key))),38.);
        vec3 metal=vPigment*(.62+max(0.,refl.y)*.64+.45*band)
          +vec3(.8,.92,1.)*(.2*band+.045*max(-refl.y,0.)+.75*shine);
        vec3 c=mix(vPigment*diffuse,metal,vFinish.x);
        c+=pow(rim,3.)*(.045+.1*vFinish.x)*vec3(.62,.82,1.);
        float phase=dot(abs(vLocal),vec3(.63,.24,.39));
        float scan=pow(max(0.,cos(phase*6.-uTime*3.)),8.);
        float emission=vFinish.y;
        vec3 fire=vPigment*(1.04+.48*uPower+.45*scan+.62*uFlash);
        fire+=vec3(.15*scan+.05*uPower+.26*uFlash)*emission;
        c=mix(c,fire,min(1.,emission))+max(0.,emission-1.)*fire;
        float pulse=1.-smoothstep(.02,.24,abs(uSweep-phase));
        c+=(vPigment*.6+vec3(.21,.21,.24))*pulse*(vFinish.x*.48+emission);
        c+=vec3(.28,.045,.025)*uImpact;
        float alpha=1.;
        #ifdef LIGHT_FEATHER
          float reach=smoothstep(.46,2.05,vLocal.x);
          float breath=.5+.5*sin(2.15*uTime-3.7*vLocal.x-1.5*vLocal.y);
          float gilded=max(vFinish.x,vFinish.y);
          c=mix(c,vec3(.46,.69,1.)+.24*breath,reach*.38*(1.-gilded));
          alpha=mix(.94,.48,reach)+.13*breath-uFlight*(.26+.08*uPower);
          alpha=mix(clamp(alpha,.18,1.),.9,gilded);
        #endif
        gl_FragColor=vec4(c,alpha);
        #include <colorspace_fragment>
      }`,
  })
}

export class Hull {
  private xyz: number[] = []
  private color: number[] = []
  private finish: number[] = []
  constructor(private material: T.Material) {}
  private vertex(c: Paint, v: V) {
    this.xyz.push(...v)
    if (typeof c === 'number') {
      rgb.setHex(c)
      this.finish.push(0, 0)
    } else {
      rgb.setHex(c.color)
      this.finish.push(c.alloy, c.light)
    }
    this.color.push(rgb.r, rgb.g, rgb.b)
  }
  tri(c: Paint, a: V, b: V, d: V) {
    this.vertex(c, a)
    this.vertex(c, b)
    this.vertex(c, d)
  }
  quad(c: Paint, a: V, b: V, d: V, e: V) {
    this.tri(c, a, b, d)
    this.tri(c, a, d, e)
  }
  // Extrude an arbitrary outline. edge can be a darker paint for a hand-inked seam.
  plate(c: Paint, outline: XY[], at: number, depth: number, plane: Plane = 'xy', edge: Paint = c) {
    const faces = T.ShapeUtils.triangulateShape(
      outline.map((p) => new T.Vector2(...p)),
      [],
    )
    const top = outline.map(([x, y]) => to3(plane, x, y, at + depth * 0.5))
    const bot = outline.map(([x, y]) => to3(plane, x, y, at - depth * 0.5))
    for (const [i, j, k] of faces) {
      this.tri(c, top[i], top[j], top[k])
      if (depth) this.tri(c, bot[k], bot[j], bot[i])
    }
    if (depth)
      for (let i = 0; i < top.length; i++) {
        const j = (i + 1) % top.length
        this.quad(edge, top[i], top[j], bot[j], bot[i])
      }
  }
  box(c: Paint, center: V, size: V, rotation?: V) {
    const base = vec(center),
      q = rotation && new T.Quaternion().setFromEuler(new T.Euler(...rotation))
    const corner = (i: number) => {
      const v = new T.Vector3(
        (i & 1 ? 0.5 : -0.5) * size[0],
        (i & 2 ? 0.5 : -0.5) * size[1],
        (i & 4 ? 0.5 : -0.5) * size[2],
      )
      if (q) v.applyQuaternion(q)
      return v.add(base).toArray() as V
    }
    const p = Array.from({ length: 8 }, (_, i) => corner(i))
    for (const [i, j, k, l] of [
      [0, 1, 3, 2],
      [4, 5, 7, 6],
      [0, 1, 5, 4],
      [2, 3, 7, 6],
      [0, 2, 6, 4],
      [1, 3, 7, 5],
    ])
      this.quad(c, p[i], p[j], p[k], p[l])
  }
  // A short tapered cylinder in any direction, optionally open at the ends.
  tube(c: Paint, a: V, b: V, r: number, end = r, sides = 10, caps = true) {
    const from = vec(a),
      to = vec(b),
      n = to.clone().sub(from).normalize()
    const u = new T.Vector3()
      .crossVectors(n, Math.abs(n.y) > 0.98 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0))
      .normalize()
    const v = new T.Vector3().crossVectors(n, u)
    let p: V = a,
      q: V = b
    for (let i = 0; i <= sides; i++) {
      const t = (i * TAU) / sides,
        d = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t))
      const x = from.clone().addScaledVector(d, r).toArray() as V
      const y = to.clone().addScaledVector(d, end).toArray() as V
      if (i) {
        if (r) this.tri(c, p, x, y)
        if (end) this.tri(c, p, y, q)
        if (caps && r) this.tri(c, a, p, x)
        if (caps && end) this.tri(c, b, q, y)
      }
      p = x
      q = y
    }
  }
  wire(c: Paint, path: V[], radius: number, sides = 6) {
    for (let i = 1; i < path.length; i++) this.tube(c, path[i - 1], path[i], radius, radius, sides)
  }
  ring(
    c: Paint,
    center: V,
    radius: number,
    width: number,
    plane: Plane = 'xy',
    count = 32,
    start = 0,
    span = TAU,
  ) {
    const edge = (i: number, r: number): V => {
      const a = start + (span * i) / count
      const p = to3(plane, Math.cos(a) * r, Math.sin(a) * r, 0)
      return [center[0] + p[0], center[1] + p[1], center[2] + p[2]]
    }
    for (let i = 0; i < count; i++)
      this.quad(
        c,
        edge(i, radius - width / 2),
        edge(i + 1, radius - width / 2),
        edge(i + 1, radius + width / 2),
        edge(i, radius + width / 2),
      )
  }
  gem(c: Paint, [x, y, z]: V, [w, h, d]: V) {
    const corners: V[] = [
      [x + w, y, z],
      [x, y + h, z],
      [x - w, y, z],
      [x, y - h, z],
    ]
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1]) this.tri(c, corners[i], corners[(i + 1) % 4], [x, y, z + d * s])
  }
  star(c: Paint, [x, y, z]: V, r: number, points = 4, ratio = 0.36, angle = 0) {
    const path: XY[] = []
    for (let i = 0; i < points * 2; i++) {
      const a = angle + (i * Math.PI) / points,
        k = i % 2 ? r * ratio : r
      path.push([x + Math.sin(a) * k, y + Math.cos(a) * k])
    }
    this.plate(c, path, z, r * 0.09)
  }
  // Low-poly ellipsoid with optional hand-picked bands, ordered bottom to top.
  bulb(c: Paint | Paint[], [x, y, z]: V, [w, h, d]: V, n = 10, rows = 6) {
    const point = (i: number, j: number): V => {
      const a = (i * TAU) / n + Math.PI / n,
        b = Math.PI * (j / rows - 0.5)
      return [x + w * Math.cos(a) * Math.cos(b), y + h * Math.sin(b), z + d * Math.sin(a) * Math.cos(b)]
    }
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < n; i++) {
        const paint = Array.isArray(c) ? c[Math.floor((j * c.length) / rows)] : c
        if (j > 0) this.tri(paint, point(i, j), point(i + 1, j), point(i + 1, j + 1))
        if (j < rows - 1) this.tri(paint, point(i, j), point(i + 1, j + 1), point(i, j + 1))
      }
  }
  mount(parent: T.Object3D, x = 0, y = 0, z = 0) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.color, 3))
    geo.setAttribute('finish', new T.Float32BufferAttribute(this.finish, 2))
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, this.material)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
}
