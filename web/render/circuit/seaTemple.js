import * as T from 'three'
import { TAU, frame } from '../../game'
import { align, Foundry, polar } from './foundry'
import { pathGLSL } from './path'
import { noiseGLSL, quads } from './flow'
import { createWhale } from '../../worlds/atlantis/whale'

const smooth = T.MathUtils.smoothstep
const gold = 0xf6b94f,
  bronze = 0xaa6334,
  slate = 0x174250,
  deep = 0x072332,
  aqua = 0x59fff5,
  jade = 0x359492

// A bas-relief assembled around the clear bore. Metadata selects the eyes,
// runes and individual teeth of the charge dial in the shared stone shader.
function colossus(u) {
  const b = new Foundry()
  const slab = (p, z, c, d = 1, m) => b.plate(p, z, d, c, m)
  function facet(p, c) {
    b.prism(
      p,
      p.map(([x, y, z]) => [x, y, z - 1.2]),
      c,
    )
  }
  function jewel(x, y, w, h, z, c, m) {
    slab(
      [
        [x - w, y],
        [x, y + h],
        [x + w, y],
        [x, y - h],
      ],
      z,
      c,
      0.42,
      m,
    )
  }
  // Solar crown and stepped nimbus behind the mask
  for (let i = 0; i < 60; i++) {
    const a = (i * TAU) / 60
    b.arc(a, 0.098, 41, 2, -9, 1, gold)
    b.arc(a, 0.09, 44, 0.32, -9, 1, aqua, [2, i / 60, 0])
    b.arc(a, 0.042, 43, i % 5 ? 4 : 9, -9, 0.8, bronze, undefined, 0.021)
  }
  for (const side of [-1, 1]) {
    const face = (p, c) =>
      facet(
        p.map(([x, y, z]) => [x * side, y, z]),
        c,
      )
    const plate = (p, z, c, d = 1, m) =>
      slab(
        p.map(([x, y]) => [x * side, y]),
        z,
        c,
        d,
        m,
      )
    // Shoulders, sleeves and forearms
    plate(
      [
        [0, 26],
        [16, 27],
        [38, 17],
        [45, -10],
        [30, -31],
        [0, -26],
      ],
      -9,
      slate,
      5,
    )
    plate(
      [
        [11, 20],
        [36, 16],
        [44, -6],
        [30, -25],
        [17, -17],
      ],
      -4,
      deep,
      2,
    )
    for (let i = 0; i < 5; i++) {
      const x = 22 + i * 3
      plate(
        [
          [x, 14 - i],
          [x + 1.2, 14 - i],
          [x + 8, -10],
          [x + 5, -13],
        ],
        -2,
        i % 2 ? bronze : jade,
      )
    }
    face(
      [
        [40, -11, -1],
        [33, -22, 1],
        [16, -17, 6],
        [22, -9, 6],
      ],
      0x236276,
    )
    face(
      [
        [33, -22, 1],
        [26, -25, 0],
        [12, -20, 4],
        [16, -17, 6],
      ],
      slate,
    )
    for (let i = 0; i < 3; i++) {
      plate(
        [
          [27 + i * 2, -10],
          [28 + i * 2, -10],
          [25 + i * 2, -22],
          [24 + i * 2, -22],
        ],
        5,
        i === 1 ? jade : gold,
      )
    }
    // Cupped palms, curled fingers and opposed thumb
    face(
      [
        [25, -5, 5],
        [19, -11, 8],
        [8, -15, 7],
        [14, -21, 5],
        [23, -17, 5],
      ],
      0x44898c,
    )
    for (let i = 0; i < 4; i++) {
      let x = 13 + i * 3,
        y = -14 + i * 2
      plate(
        [
          [x, y],
          [x - 2.4, y + 0.8],
          [x - 3.4, y + 0.2],
          [x - 2.4, y - 2.5],
          [x + 3, y - 5],
          [x + 4, y - 3],
        ],
        12 - i * 0.55,
        i % 2 ? 0x418f99 : 0x72bcb7,
        1.8,
      )
      plate(
        [
          [x - 2.9, y + 0.3],
          [x - 1.7, y + 0.35],
          [x - 0.6, y - 1],
          [x - 2, y - 1.4],
        ],
        13.1 - i * 0.55,
        gold,
        0.25,
      )
    }
    plate(
      [
        [22, -13],
        [20, -3],
        [22, 5],
        [25, 3],
        [25, -7],
        [26, -13],
      ],
      10,
      0x64b5ac,
      2,
    )
    // Temple wings and beard locks
    for (let i = 0; i < 4; i++) {
      let x = 10 + i * 2.7
      plate(
        [
          [x, 32 - i * 3],
          [x + 9, 38 - i * 4],
          [x + 6, 20 - i * 3],
          [x + 3, 12 - i * 3],
        ],
        -1,
        bronze,
        2,
      )
      plate(
        [
          [x, 31 - i * 3],
          [x + 8, 36 - i * 4],
          [x + 5, 20 - i * 3],
          [x + 3, 13 - i * 3],
        ],
        0.5,
        slate,
      )
      plate(
        [
          [x + 1, 28 - i * 3],
          [x + 7, 34 - i * 4],
          [x + 4, 23 - i * 3],
        ],
        1.2,
        gold,
      )
    }
    face(
      [
        [0, 39, 5],
        [12, 35, 2],
        [11, 26, 4],
        [0, 25, 9],
      ],
      0x367c81,
    )
    face(
      [
        [0, 25, 9],
        [11, 26, 4],
        [8, 19, 6],
        [0, 17, 8],
      ],
      0x225865,
    )
    face(
      [
        [4, 25, 8],
        [11, 28, 5],
        [8, 21, 6],
      ],
      0x4f9592,
    )
    plate(
      [
        [1, 28],
        [11, 31],
        [8, 26],
        [3, 25],
      ],
      8,
      deep,
    )
    plate(
      [
        [1, 28],
        [10, 30],
        [7, 27.4],
        [3, 26.8],
      ],
      9,
      0xffef9d,
      0.4,
      [1, 0, 0],
    )
    plate(
      [
        [0, 30],
        [11, 33],
        [13, 32],
        [2, 28],
      ],
      9.5,
      gold,
    )
    face(
      [
        [0, 31, 10],
        [2.6, 24, 9],
        [0, 23, 13],
      ],
      side < 0 ? 0x69b7af : jade,
    )
    for (let i = 0; i < 3; i++) {
      let x = 2 + i * 3
      plate(
        [
          [x, 22],
          [x + 3, 23],
          [x + 9, 14 - i * 2],
          [x + 5, 16 - i * 2],
        ],
        9 - i * 0.6,
        i === 0 ? gold : slate,
      )
    }
    plate(
      [
        [0, 34],
        [6, 36],
        [13, 46],
        [11, 32],
        [1, 30],
      ],
      10,
      bronze,
    )
    plate(
      [
        [0, 35],
        [6, 37],
        [12, 44],
        [10, 34],
        [1, 31],
      ],
      11,
      gold,
    )
    // Twin tridents
    for (let k = -1; k <= 1; k++) {
      const x = 39 + k * 4,
        y = 31 - Math.abs(k) * 5
      plate(
        [
          [x - 0.8, 15],
          [x - 0.8, y],
          [x - 2, y],
          [x, y + 7],
          [x + 2, y],
          [x + 0.8, y],
          [x + 0.8, 15],
        ],
        2,
        gold,
      )
      jewel(side * x, y, 0.68, 3, 3, aqua, [2, 0.2, 0])
    }
    plate(
      [
        [34, 16],
        [44, 16],
        [39, 11],
      ],
      2,
      bronze,
    )
    plate(
      [
        [38, -31],
        [40, -31],
        [40, 13],
        [38, 13],
      ],
      2,
      gold,
    )
  }
  jewel(0, 39, 4.2, 13, 11.8, gold)
  jewel(0, 39, 3, 9, 12.2, deep)
  jewel(0, 39, 1.7, 6, 12.6, aqua, [1, 0, 0])
  for (let i = 0; i < 30; i++) {
    const a = (i * TAU) / 30 - Math.PI / 2
    b.arc(a, 0.198, 14.6, 3.2, 10, 1.8, deep)
    b.arc(a, 0.187, 14.7, 0.32, 11.2, 0.38, gold)
    b.arc(a, 0.191, 17.4, 0.32, 11.2, 0.38, bronze)
    b.arc(a, 0.12, 15.56, 1.28, 11.3, 0.45, 0xffcf62, [3, i, 0], 0.05)
    b.arc(a, 0.067, 18, 1.48, 10, 0.35, aqua, [2, i / 30, 0])
  }
  const mat = new T.ShaderMaterial({
    uniforms: u,
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    forceSinglePass: true,
    vertexShader: `
   attribute vec3 control;
   varying vec3 v,c,m;
   void main(){v=position;c=color;m=control;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
   varying vec3 v,c,m;
   uniform float time,wake,power,appear;
   void main(){
     vec3 n=normalize(cross(dFdx(v),dFdy(v)));
     float light=.42+.65*abs(dot(n,normalize(vec3(-.4,.82,.52))));
     float f=sin(.85*v.x+sin(v.y*.51+time))+cos(v.y*.84+cos(.72*v.x-time));
     float glint=.07/(.08+abs(f));
     float activeRune=m.x>2.5?step(m.y+.5,power):m.x>1.5?smoothstep(m.y*.64,m.y*.64+.3,wake):m.x>.5?smoothstep(.1,.44,wake):0.;
     vec3 base=c*(light+glint*.24)+vec3(.02,.09,.12)*glint;
     if(m.x>.5)base*=.09;
     vec3 col=mix(base,c*(1.8+glint),activeRune);
     if(appear<.002 || length(v.xy)<14.5+(v.z<4.?5.:0.))discard;
     gl_FragColor=vec4(col,appear);
     #include <colorspace_fragment>
   }`,
  })
  return new T.Mesh(b.geometry(), mat)
}

// Receding water diaphragm and pulse fronts, in the local plane of the hands.
function core(u) {
  const m = new T.Mesh(
    new T.PlaneGeometry(100, 100),
    new T.ShaderMaterial({
      uniforms: u,
      side: T.DoubleSide,
      depthWrite: false,
      transparent: true,
      forceSinglePass: true,
      vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
    varying vec2 p;
    uniform float time,wake,appear,breach;
    void main(){
      float a=atan(p.y,p.x),r=length(p);
      float h=sin(a*11.+time*4.+sin(r*.91-time*4.))*.34+.17*cos(23.*a-5.*time);
      float d=abs(r-13.6-h);
      float w=abs(r-2.-breach*38.-h);
      float lip=exp(-d*1.3)+.35*exp(-.32*d);
      float ray=pow(.5+.5*cos(a*30.+.32*sin(time)),12.);
      float pulse=exp(-.95*w)*smoothstep(.01,.2,breach);
      float foam=.5+.5*cos(r*2.6-7.*time+h*5.);
      float part=abs(p.x)+h;
      float sea=(1.-smoothstep(13.,14.,r))*smoothstep(breach*18.-1.,breach*18.+1.,part);
      float curl=exp(-abs(part-breach*18.)*1.6)*smoothstep(.01,.24,breach)*(1.-smoothstep(11.,14.,r));
      float star=exp(-.28*r)*(1.-breach)*wake;
      vec3 c=vec3(.03,.64,.92)*(lip+.28*sea*foam)+vec3(.98,.74,.28)*(pulse+star+ray*exp(-.19*d)*wake);
      c+=vec3(.83,1.,1.)*(.55*lip+star+pulse*.6);
      c+=vec3(.6,1.,1.)*curl;
      float alpha=curl+lip+pulse+star+.47*sea+ray*.65*exp(-.18*d)*wake;
      gl_FragColor=vec4(c,min(1.,alpha)*appear);
    }`,
    }),
  )
  m.position.z = 12
  m.renderOrder = 3
  return m
}

function spindrift(u) {
  return quads(
    u,
    2800,
    pathGLSL +
      noiseGLSL +
      `
  uniform float at,time,breach,jet;
  varying vec2 q; varying vec3 tint; varying float opacity;
  void main(){
    float i=float(gl_InstanceID),f=random01(i+2.),b=random01(i+33.),k=random01(i+60.);
    float a=f*6.28318;
    vec2 dir=axis(a);
    float t=fract(b+time*.82);
    float s=at-6.+t*79.;
    float r=4.+k*9.;
    float size=.018+.035*b;
    float tail=.26+1.05*k;
    opacity=jet;
    tint=mix(vec3(.3,.93,1.),vec3(1.,.7,.21),step(.76,b));
    if(i<1840.){
      float age=clamp((at-2854.)/112.,0.,1.);
      s=2888.+(age-.3)*(40.+k*112.)+b*14.;
      r=3.+(k*14.+7.)*age+3.*b;
      size=.05+.22*k;
      tail=size*(1.+2.*b);
      opacity=breach*(1.-smoothstep(.68,1.,age));
      tint=vec3(.7,.97,1.);
    }
    vec4 v=modelViewMatrix*vec4(pointOnPath(s,dir*r),1.);
    opacity*=smoothstep(.9,3.,-v.z)*(1.-smoothstep(54.,85.,-v.z));
    q=position.xy;
    v.xy+=dir*q.x*tail+vec2(-dir.y,dir.x)*q.y*size;
    gl_Position=projectionMatrix*v;
  }`,
    `varying vec2 q;varying vec3 tint;varying float opacity;
  void main(){gl_FragColor=vec4(tint,opacity*(1.-smoothstep(.06,1.,length(q))));}`,
  )
}

export function seaTemple(shared, parent) {
  const u = {
    ...shared,
    wake: { value: 0 },
    appear: { value: 0 },
    power: { value: 0 },
    breach: { value: 0 },
    jet: { value: 0 },
  }
  const monument = new T.Group()
  monument.matrixAutoUpdate = false
  const portal = frame(2900)
  monument.matrix.lookAt(portal.c, frame(2800).c, portal.u).multiply(new T.Matrix4().makeRotationY(Math.PI))
  monument.matrix.setPosition(portal.c)
  monument.matrix.multiply(new T.Matrix4().makeTranslation(0, 0, -10))
  monument.add(colossus(u), core(u))
  const spray = spindrift(u)
  const leap = createWhale(),
    mount = new T.Group()
  mount.matrixAutoUpdate = false
  mount.add(leap.root)
  parent.add(monument, spray, mount)
  return (g, p, s) => {
    const run = g.poseidon?.[p.i]
    monument.visible = !!run && s > 2590 && s < 2904
    spray.visible = !!run && s > 2854 && s < 3100
    mount.visible = !!run && s > 2860 && s < 3090
    if (!run) return
    u.appear.value = smooth(s, 2590, 2660) * (1 - smooth(s, 2894, 2904))
    u.power.value = run.power
    u.wake.value = smooth(s, 2640, 2820)
    u.breach.value = smooth(s, 2830, 2886)
    u.jet.value = smooth(run.jet, 0, 50)
    if (mount.visible) {
      const t = (s - 2860) / 230
      align(s + 56, -45 + 90 * t, -57 + 91 * Math.sin(Math.PI * t), mount.matrix)
      mount.matrixWorldNeedsUpdate = true
      leap.root.rotation.set(0, 0.52, 1.05 - 2 * t, 'YZX')
      leap.update(3 + 5 * t)
    }
  }
}
