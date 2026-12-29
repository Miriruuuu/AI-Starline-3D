import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { disposeTree } from '../core/world'
import { caustics, output } from './water'

// Longitudinal stations, from the tail stock to the upper lip.
// Each ring has its own centre height, vertical radius and half breadth.
type Ring = [number, number, number, number]
function loft(rows: Ring[], side = 0, kind = 0) {
  const verts: number[] = [], indices: number[] = [], skin: number[] = []
  const segments = 48
  const spline = new T.CatmullRomCurve3(rows.map(([x,y,r])=>new T.Vector3(x,y,r)), false, 'catmullrom')
  const widths = new T.CatmullRomCurve3(rows.map(([,,,w],i)=>new T.Vector3(i,w,0)), false, 'catmullrom')
  const count = (rows.length - 1) * 4
  for (let j = 0; j <= count; j++) {
    const { x,y,z:r } = spline.getPoint(j/count)
    const w = widths.getPoint(j/count).y
    for (let i = 0; i <= segments; i++) {
      const a = i * 2 * Math.PI / segments
      const v = Math.cos(a), u = Math.sin(a)
      if (side) verts.push(y + w*u, (kind === 2 ? -2.5 - x*.24 : 0) + r*v, x*side)
      else verts.push(x, y+r*v, w*u)
      skin.push(v, u, kind)
      if (i && j) {
        const k = verts.length / 3 - 1, prev = k-segments-1
        indices.push(prev-1,prev,k,prev-1,k,k-1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(verts,3))
  g.setAttribute('skinData', new T.Float32BufferAttribute(skin,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function createWhale() {
  const parts = [loft([
    [-32,0,.02,.02],[-30,0,1.2,1.3],[-27,.1,1.65,1.14],[-21,.25,2.45,1.56],
    [-15,.36,3.6,2.68],[-7,.42,5.5,4.35],[2,.15,6.84,6.05],[11,-.23,7.22,6.78],
    [18,-.49,6.63,6.22],[24,-.58,5.25,5.28],[29,-.54,3.85,4.3],
    [33,-.18,2.3,3.12],[35,.5,.85,1.72],[35.55,.67,.01,.01],
  ])]
  for (const sign of [-1,1]) {
    parts.push(loft([[0,-30,.8,1.4],[2,-31,1.08,3.1],[5,-32,.88,3.7],
      [9,-33.6,.58,2.95],[12,-35.4,.35,1.8],[14.5,-37.6,.02,.04]], sign,1))
    parts.push(loft([[4,12,.8,2.8],[6,10,1.15,4.6],[10,6,.77,4.1],
      [15,.8,.51,3.1],[20,-5,.35,1.92],[23,-9,.01,.02]],sign,2))
  }
  // A swept dorsal fin attached to the back.
  parts.push(loft([[-18,3,.04,.04],[-16,4.5,1.36,.22],[-14,4.1,1.5,.54],[-10,4.3,.48,.35],[-8,4.6,.02,.02]],0,3))
  const geometry = mergeGeometries(parts)
  parts.forEach(p => p.dispose())
  const clock = { value: 0 }
  const material = new T.ShaderMaterial({
    side: T.DoubleSide, uniforms: { clock },
    vertexShader: `
      uniform float clock;
      attribute vec3 skinData;
      varying vec3 skin, point, local, norm;
      varying float worldScale;
      void main(){
        skin=skinData;
        local=position;
        vec3 p=position;
        float t = clock*1.46 + .092*p.x;
        float tail = smoothstep(-6.,34.,-p.x);
        float fin = skin.z==2. ? smoothstep(5.,24.,abs(p.z)) : 0.;
        p.y += 5.2*tail*sin(t) + fin*(3.2*sin(clock*.88 + abs(p.z)*.09) + .6*sign(p.z));
        p.x += 1.1*tail*sin(t)*sin(t);
        vec3 n = normal;
        n.x -= n.y * tail * .47 * cos(t);
        norm = normalize(mat3(modelMatrix)*n);
        worldScale = max(1., length(modelMatrix[0].xyz));
        point=(modelMatrix*vec4(p,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader: caustics + `
      varying vec3 skin, point, local, norm;
      varying float worldScale;
      void main(){
        vec3 view = normalize(cameraPosition-point);
        vec3 n = normalize(norm)*sign(dot(norm,view));
        float rim = pow(1.-abs(dot(n,view)),2.6);
        float mottling = sin(local.x*.93+local.z)*sin(local.y*2.1-local.x*.46);
        float belly = 1.-smoothstep(-.59,-.27,skin.x + .055*mottling);
        float grooves = pow(.5+.5*cos(skin.y*61.+.3*sin(local.x*.24)),6.) * smoothstep(-5.,11.,local.x);
        vec3 col = mix(vec3(.011,.065,.143),vec3(.46,.76,.79)*(1.-.38*grooves),belly);
        if(skin.z>2.5) col=vec3(.013,.074,.14);
        if(skin.z>1.5 && skin.z<2.5) col=mix(col,vec3(.55,.85,.86),smoothstep(11.,23.,abs(local.z)));
        col *= (1.+mottling*.085)*(.43 + .64*max(0.,dot(n,normalize(vec3(-.3,1.,.28)))));
        col += vec3(.036,.27,.29)*lace(local.xz*.55 + local.y*.32)*(.33+.67*max(0.,n.y));
        // Two lines of luminous lateral markings and the curved jaw seam.
        float row = skin.x-.086*sin(local.x*.25);
        float mark = length(vec2(fract(local.x*.51)-.5,row*3.8));
        col += vec3(.09,.77,.84)*(1.-smoothstep(.056,.116,mark))*(1.-smoothstep(14.,20.,local.x));
        float lip = skin.x+.24-.034*(local.x-22.);
        col *= 1.-.77*smoothstep(20.,24.,local.x)*(1.-smoothstep(.014,.054,abs(lip)));
        float eye = length(vec2(local.x-20.4,(skin.x+.14)*6.));
        col = mix(col, vec3(.005,.012,.032), 1.-smoothstep(.46,.58,eye));
        col += vec3(.77,.95,.71)*(1.-smoothstep(.16,.31,eye));
        col += vec3(.04,.34,.44)*rim;
        gl_FragColor = vec4(mix(col,vec3(.004,.13,.2),smoothstep(56.,188.,distance(cameraPosition,point)/worldScale)*.78),1.);
        ${output}
      }`,
  })
  const root = new T.Mesh(geometry, material)
  root.name = 'Pelagic humpback'
  return { root, update(time: number) { clock.value = time }, dispose() { disposeTree(root) } }
}
