import * as T from 'three'
import { frame, TAU } from '../../game'

// Centreline basis maps positive local Z toward an approaching racer.
export function align(s, offsetX = 0, offsetY = 0, out = new T.Matrix4()) {
  const h = frame(s)
  const p = h.c.addScaledVector(h.r, offsetX).addScaledVector(h.u, offsetY)
  return out.makeBasis(h.r, h.u, h.t.negate()).setPosition(p)
}

export const polar = (a, r, z = 0) => [Math.cos(a) * r, Math.sin(a) * r, z]

// Small indexed foundry for the gate, iris, timing arches and world variants.
// Each extrusion has a local surface code: fixture response, animation, light.
export class Foundry {
  constructor() {
    this.xyz = []
    this.rgb = []
    this.controls = []
    this.ids = []
    this.paint = new T.Color()
  }
  vertex(p, ink, meta) {
    this.xyz.push(...p)
    this.paint.set(ink)
    this.rgb.push(this.paint.r, this.paint.g, this.paint.b)
    this.controls.push(...meta)
  }
  bridge(b, n) {
    for (let i = 0; i < n; i++) {
      const x = b + i,
        y = b + ((i + 1) % n)
      this.ids.push(x, y, x + n, y, y + n, x + n)
    }
  }
  cap(b, n) {
    for (let i = 1; i < n - 1; i++) this.ids.push(b, b + i, b + i + 1)
  }
  // A slanted annular panel. Twist shifts its outer edge by a fixed angle.
  arc(mid, span, r, h, z, depth, ink, meta = [0, 0, 0], twist = 0, steps = Math.max(1, Math.ceil(span * 18))) {
    const start = this.xyz.length / 3
    for (let j = 0; j <= steps; j++) {
      const a = mid + span * (j / steps - 0.5)
      this.vertex(polar(a, r, z - depth / 2), ink, meta)
      this.vertex(polar(a, r, z + depth / 2), ink, meta)
      this.vertex(polar(a + twist, r + h, z + depth / 2), ink, meta)
      this.vertex(polar(a + twist, r + h, z - depth / 2), ink, meta)
      if (j < steps) this.bridge(start + 4 * j, 4)
    }
    if (span < TAU - 0.0001) {
      this.cap(start, 4)
      this.cap(start + steps * 4, 4)
    }
  }
  prism(a, b, ink, meta = [0, 0, 0]) {
    const start = this.xyz.length / 3
    for (const v of a) this.vertex(v, ink, meta)
    for (const v of b) this.vertex(v, ink, meta)
    this.cap(start, a.length)
    this.cap(start + a.length, a.length)
    this.bridge(start, a.length)
  }
  // Sweep an arbitrary polygon in the ring plane, clockwise or anticlockwise.
  plate(polygon, z, depth, ink, meta = [0, 0, 0]) {
    this.prism(
      polygon.map(([x, y]) => [x, y, z - depth / 2]),
      polygon.map(([x, y]) => [x, y, z + depth / 2]),
      ink,
      meta,
    )
  }
  geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3))
    g.setAttribute('control', new T.Float32BufferAttribute(this.controls, 3))
    g.setIndex(this.ids)
    return g
  }
}

export const metalFragment = /* glsl */ `
  varying vec3 viewPoint,paint;
  varying float glow,visibility;
  void main(){
    vec3 n=normalize(cross(dFdx(viewPoint),dFdy(viewPoint)));
    vec3 eye=normalize(viewPoint);
    float key=clamp(dot(n,normalize(vec3(-.34,.77,.62))),0.,1.);
    float rim=pow(max(0.,1.-abs(dot(n,eye))),3.);
    float glint=pow(max(0.,dot(reflect(-eye,n),normalize(vec3(.4,.6,.5)))),22.);
    vec3 lit=paint*(.55+key*.64)+vec3(.058,.086,.141)*rim+.27*glint;
    vec3 ink=mix(lit,paint*(1.+.54*glow),min(1.,glow));
    if(visibility<=.003)discard;
    gl_FragColor=vec4(ink,visibility);
    #include <colorspace_fragment>
  }`

export function metal(uniforms, code) {
  return new T.ShaderMaterial({
    uniforms,
    vertexColors: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    transparent: true,
    vertexShader: /* glsl */ `
      attribute vec3 control;
      varying vec3 viewPoint,paint;
      varying float glow,visibility;
      ${code}
    `,
    fragmentShader: metalFragment,
  })
}
