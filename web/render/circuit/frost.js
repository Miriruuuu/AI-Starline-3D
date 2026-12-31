import * as T from 'three'
import { frame, pos, frostEnd, wrap, TAU } from '../../game'
import { createIceDragon } from '../../worlds/frostheim'
import { align } from './foundry'
import { quads, noiseGLSL } from './flow'
import { pathGLSL } from './path'

// A faceted frozen ravine. The energy tube is the actual racing boundary.
// Everything solid is outside its radius, including the tips of the prisms.
function glacier(u, end) {
  const heights = [],
    xyz = [],
    rgb = [],
    distance = []
  let seed = 1859
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function tri(a, b, c, color, light) {
    const tint = new T.Color(color).multiplyScalar(light)
    for (const [s, x, y] of [a, b, c]) {
      const p = pos(frame(s), x, y)
      xyz.push(p.x, p.y, p.z)
      rgb.push(tint.r, tint.g, tint.b)
      distance.push(s)
      heights.push(y)
    }
  }
  for (const side of [-1, 1]) {
    let last
    for (let s = 550; s <= end; s += 10) {
      const spiral = T.MathUtils.smoothstep(s, 2600, 2790)
      let h = 13 + rand() * 19 + 9 * Math.sin(0.023 * s + side) + spiral * 18
      let row = [
        [s, side * 14, -18],
        [s, side * (15 + rand() * 4), -7 + rand() * 5],
        [s, side * (18 + rand() * 5), h * 0.33],
        [s, side * (22 + rand() * 6), h - 2],
        [s, side * 27, h],
        [s, side * 40, h - 16],
      ]
      // Close the exposed sections so the overhanging snow shelf has a base.
      if (s === 550 || s === end) {
        const foot = [s, side * 36, -22]
        for (let k = 0; k < 5; k++) tri(row[k], row[k + 1], foot, 0x3872be, 0.35 + k * 0.12)
      }
      if (last)
        for (let k = 0; k < 5; k++) {
          let c = [0x123680, 0x2666ab, 0x72c9e8, 0xb0edff, 0xe6ffff][k]
          tri(last[k], row[k], row[k + 1], c, 0.38 + rand() * 0.63)
          tri(last[k], row[k + 1], last[k + 1], c, 0.35 + rand() * 0.8)
        }
      last = row
      for (let n = 0; n < 3; n++) {
        let z = s + rand() * 9,
          x = 17 + rand() * 3,
          r = 1 + rand() * 1.7,
          y = -17 + rand() * 3,
          h = 16 + rand() * 24
        let top = [z + rand() * 5 - 2, side * (x + rand() * 3 - 2), y + h]
        let ring = (i, b) => [
          z + r * Math.cos((i * TAU) / 5) + b,
          side * (x + r * Math.sin((i * TAU) / 5)),
          y + h * 0.75 * b,
        ]
        for (let i = 0; i < 5; i++) {
          let a = ring(i, 0),
            b = ring(i + 1, 0),
            c = ring(i, 1),
            d = ring(i + 1, 1)
          let col = [0x4abfff, 0x224cad, 0x39e9fa, 0x6b8fff, 0x1162ae][i],
            light = 0.35 + rand() * 0.64
          tri(a, b, c, col, light)
          tri(b, c, d, col, light * 1.2)
          tri(c, d, top, 0xb1faff, 0.43 + rand() * 0.8)
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  for (const [key, v, size] of [
    ['position', xyz, 3],
    ['tint', rgb, 3],
    ['along', distance, 1],
    ['height', heights, 1],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(v, size))
  return new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: u,
      side: T.DoubleSide,
      vertexShader: `attribute vec3 tint;attribute float height;varying float y;varying vec3 world;attribute float along;varying vec3 color;varying float s;
 void main(){world=position;y=height;s=along;color=tint;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 color;varying float s;varying float y;varying vec3 world;uniform float focusS,time;
 void main(){
 float d=s-focusS;if(d>265.||d< -50.)discard;
 vec3 N=normalize(cross(dFdx(world),dFdy(world)));
 vec3 ray=normalize(world-cameraPosition);
 vec3 ref=reflect(ray,N);
 float rim=pow(1.-abs(dot(ray,N)),3.);
 float layer=y+1.2*sin(.16*s+.06*y)+.8*sin(.061*s);
 float seam=pow(.5+.5*cos(layer*2.8),12.);
 float veins=pow(.5+.5*cos(s*4.+.4*layer+sin(s)),18.);
 float crest=smoothstep(-10.,19.,y);
 vec3 c=color*(.21+.74*crest+.11*sin(s*.16+time));
 c+=vec3(.08,.49,.85)*(.09*seam+.16*veins+.24*rim);
 c+=mix(vec3(.29,.12,.76),vec3(.06,.81,.67),.5+.5*sin(5.*ref.z+time*.4))*
    pow(.5+.5*sin(ref.x*11.+ref.z*9.+ref.y*3.+time*.35),4.)*(.15+.32*rim);
 c+=vec3(.23,.78,.98)*.28*exp(-abs(y+8.)*.28);
 c=mix(c,vec3(.8,.95,1.),smoothstep(17.,32.,layer)*.8);
 ${
   end > 2300
     ? `float w=smoothstep(1600.,1840.,s), helix=smoothstep(2540.,2720.,s);
 c=mix(c,c.bgr*vec3(.72,.59,1.)+vec3(.02,.01,.2),w*.55*(1.-helix));
 float curtain=pow(.5+.5*sin(.15*s+.035*y+sin(s*.057)+time*.64),3.);
 c+=helix*curtain*vec3(.06,.58,.39)*smoothstep(-4.,19.,y);
 c+=w*vec3(.32,.08,.42)*(1.-helix)*pow(.5+.5*sin(s*.3+time*5.+.12*y),8.);`
     : ''
 }
 gl_FragColor=vec4(mix(c,vec3(.29,.51,.82),smoothstep(45.,260.,d)),1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
}

function sheet(u, floor, end) {
  const geom = new T.PlaneGeometry(1, 1, floor ? 8 : 52, (end - 550) / 2.5)
  const mesh = new T.Mesh(
    geom,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: !floor,
      side: T.DoubleSide,
      depthWrite: floor,
      forceSinglePass: true,
      vertexShader: `${pathGLSL}
 varying vec2 p;varying float turn;attribute float bend;
 void main(){
 float s=550.+uv.y*${end - 550}.,a=6.2831853*uv.x;
 vec2 q=${floor ? 'vec2((uv.x-.5)*39.,-14.08)' : '14.*vec2(cos(a),sin(a))'};
 turn=bend;p=vec2(${floor ? 'q.x' : 'a*14.'},s);
 gl_Position=projectionMatrix*viewMatrix*vec4(pointOnPath(s,q),1.);
 }`,
      fragmentShader: `
 varying vec2 p;varying float turn;uniform float focusS,time;
 float line(float x,float w){return 1.-smoothstep(w,w+max(fwidth(x),.004),abs(x));}
 float hex(vec2 p){
 vec2 g=vec2(1.,1.73205);
 vec2 a=mod(p,g)-g*.5,b=mod(p+g*.5,g)-g*.5;
 vec2 z=abs(dot(a,a)<dot(b,b)?a:b);
 return .5-max(z.x,dot(z,vec2(.5,.866)));
 }
 void main(){
 float d=p.y-focusS;
 if(d< -38.||d>245.)discard;
 float fog=smoothstep(48.,236.,d);
 float endFade=smoothstep(550.,586.,p.y)*(1.-smoothstep(${end - 45}.,${end}.,p.y));
 vec2 q=p*.26;
 float frost=line(hex(q),.007);
 float a=p.x/14.;
 float shine=.5+.5*sin(p.y*.091+3.*sin(.12*p.x+time*.6)-time*.85);
 vec3 glow=mix(vec3(.41,.15,1.),vec3(.04,1.,.85),shine);
 ${
   floor
     ? `
 float waves=sin(p.y*.45+p.x*.58)+sin(p.x*1.4-p.y*.23)*.5;
 vec2 ice=q+.12*vec2(sin(1.8*q.y+waves),cos(q.x*2.+q.y));
 float seam=line(hex(ice*.44),.002);
 float cracks=line(hex(ice),.005);
 float reflection=pow(.5+.5*cos(p.x*.44+waves*.6+sin(p.y*.05+time*.3)),5.);
 vec3 col=vec3(.017,.069,.19)+glow*(.1+.26*reflection+.1*shine)+vec3(.26,.72,1.)*(seam*.7+cracks*.18);
 float lane=line(abs(p.x)-10.,.09)+line(abs(p.x)-10.6,.04);
 col+=lane*glow;
 gl_FragColor=vec4(mix(col,vec3(.26,.56,.83),fog),1.);
 `
     : `
 float rim=abs(sin(a));
 float band=line(rim-.29,.004)+.65*line(rim-.315,.002);
 float ribs=line(mod(p.y,32.)-16.,.072);
 float wave=exp(-abs(p.y-560.-mod(time*58.,180.))*.085);
 float ice=frost*(1.+wave*3.)*(.06+.18*rim+.25*shine)+.075*rim;
 // Illuminated herringbone arrows run along the outside of a bend.
 float side=cos(a)*turn;
 vec2 tile=vec2(mod(p.y,11.)-5.5,14.*sin(a));
 float arrow=line(tile.x+abs(tile.y)*.84-1.3,.53)*(1.-smoothstep(2.3,2.8,abs(tile.y)))*smoothstep(.18,.7,-side);
 float edge=max(1.-endFade,0.);
 float pulse=exp(-abs(mod(p.y-time*41.,85.)-43.)*.32);
 vec3 col=vec3(.26,.68,1.)+glow*(pulse+band+arrow)+arrow*.53;
 ${
   end > 2300
     ? `float helix=smoothstep(2540.,2720.,p.y);
 col+=smoothstep(1650.,1820.,p.y)*mix(vec3(.78,.02,.42),vec3(.12,.92,.27),helix)*(band+.32);
 float whirl=line(sin(a*3.+p.y*.085-time*.6),.024);
 band+=whirl*helix*.45;`
     : ''
 }
 float alpha=ice*(.5+.38*pulse)+band*.71+ribs*.29+edge*(frost*.56+.09)+arrow*.92;
 gl_FragColor=vec4(col,clamp(alpha*(1.-fog),0.,1.));
 `
 }
 #include <colorspace_fragment>
 }`,
    }),
  )
  const bends = []
  for (let i = 0; i < geom.attributes.uv.count; i++)
    bends.push(frame(550 + (end - 550) * geom.attributes.uv.getY(i)).kx * 170)
  geom.setAttribute('bend', new T.Float32BufferAttribute(bends, 1))
  mesh.frustumCulled = false
  mesh.renderOrder = floor ? 0 : 2
  return mesh
}

// GPU snow, a conical frost jet at the dragon's jaw, and eight independent wakes.
function flurries(u, end) {
  return quads(
    u,
    1100 + 8 * 144,
    `${pathGLSL}
 ${noiseGLSL}
 uniform vec4 skater[8],slip[8];
 uniform float time,focusS,streak[8];
 varying vec2 uv0;varying vec4 light;
 void main(){
 float i=float(gl_InstanceID);
 float a=random01(i+2.),b=random01(i+132.6),c=random01(i+750.4);
 uv0=position.xy;
 float s,size;
 vec2 q;
 if(i<620.){
 s=focusS+mod(a*98.-time*5.,98.);
 q=axis(b*6.283+time*.035)*sqrt(c)*13.9;
 size=.012+.048*c;
 light=vec4(.67,.93,1.,.8*smoothstep(515.,560.,s)*(1.-smoothstep(${end - 40}.,${end}.,s)));
 }else if(i<1100.){
 float t=fract(time*(1.1+a*.35)+b);
 s=556.+t*38.+(c-.5)*t*19.;
 q=mix(vec2(11.3+10.*(1.-smoothstep(340.,512.,focusS)),14.5+.7*sin(time*2.)),vec2(-5.,-13.),t)+axis(6.283*a)*c*t*9.;
 size=.28+t*c*1.05;
 light=vec4(.22,.76,1.,.65*(1.-t*t));
 }else{
 int j=(gl_InstanceID-1100)/144;
 vec4 p=skater[j],z=slip[j];
 float t=fract(time*(2.2+a)+b);
 float side=mod(i,2.)*2.-1.;
 s=p.x-1.-t*min(15.,p.w*.13);
 q=p.yz+vec2(side*(.55+t*(1.+3.*c))+z.x*t*5.,-.6+t*(a*3.-1.6));
 size=(.045+.128*c)*(1.-.5*t);
 vec3 hue=z.y<.26?vec3(.09,.58,1.):z.y<.58?vec3(.67,.16,1.):.55+.45*cos(vec3(0.,2.,4.)+t*6.+side*2.+time*7.);
 light=vec4(hue+.15,(1.-t)*z.z);
 if(streak[j]>=8. && mod(i,3.)<1.){
   float phase=c*6.283+time*3.8+t*5.;
   s=p.x+1.1-t*6.;
   q=p.yz+axis(phase)*(1.35+t*1.42);
   size=.046+.098*b;
   light=vec4(.66+.34*cos(phase+vec3(0.,2.,4.)),.88*sin(3.14159*t));
 } else if(z.w>.0) {
 size*=1.38;
 light.a+=.6*(1.-t);
 }
 }
 vec4 v=viewMatrix*vec4(pointOnPath(s,q),1.);
 v.xy+=size*mat2(cos(i),sin(i),-sin(i),cos(i))*position.xy;
 gl_Position=projectionMatrix*v;
 }`,
    `varying vec2 uv0;varying vec4 light;
 void main(){
 float d=abs(uv0.x)+abs(uv0.y);
 gl_FragColor=vec4(light.rgb,light.a*(1.-smoothstep(.12,1.,d)));
 }`,
  )
}
// Twin strips shared by all racers. Reconstruct from replay state so a seek
// never leaves a trail joining two unrelated positions on the course.
function ribbons(u) {
  const geo = new T.InstancedBufferGeometry()
  const coords = [],
    index = []
  for (let i = 0; i <= 56; i++) {
    coords.push(i / 56, -1, 0, i / 56, 1, 0)
    let k = 2 * i
    if (i < 56) index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  geo.setIndex(index)
  geo.instanceCount = 16
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: T.AdditiveBlending,
      vertexShader: `${pathGLSL}
    uniform vec4 skater[8],slip[8];
    uniform float streak[8],time;
    varying vec2 v;
    varying vec3 hue;
    void main(){
      int j=gl_InstanceID/2;
      float n=streak[j],side=mod(float(gl_InstanceID),2.)*2.-1.;
      if(n<2.){gl_Position=vec4(2.,2.,2.,1.);return;}
      vec4 p=skater[j];
      float t=position.x;
      float len=n<4.?6.:n<6.?11.:19.;
      float phase=t*11.-time*3.+side*1.9;
      float z=t*len;
      vec2 q=p.yz+vec2(side*(.78+.15*z)+slip[j].x*z*.36,-.48+.18*sin(phase));
      q.y+=position.y*(.11+.21*min(1.,z*.52))*(1.-.8*t);
      q.x+=side*position.y*.13;
      v=position.xy;
      hue=n<4.?vec3(.07,.74,1.):n<6.?mix(vec3(.49,.06,1.),vec3(.92,.42,1.),.5+.5*sin(phase)):
          .54+.46*cos(vec3(0.,2.094,4.189)+z*1.13+side*2.-time*3.);
      gl_Position=projectionMatrix*viewMatrix*vec4(pointOnPath(p.x-.92-z,q),1.);
    }`,
      fragmentShader: `varying vec2 v;varying vec3 hue;
    void main(){
      float edge=abs(v.y),core=1.-smoothstep(.025,.18,edge);
      gl_FragColor=vec4(hue+core*.44,(1.-v.x)*(.46+core*.38)*(1.-smoothstep(.38,1.,edge)));
    }`,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 4
  return mesh
}

export function frostStage(base) {
  const end = frostEnd()
  if (!end) return
  const group = new T.Group(),
    dragon = createIceDragon(),
    perch = new T.Group()
  const slots = () => Array.from({ length: 8 }, () => new T.Vector4())
  const u = {
    ...base,
    focusS: { value: 0 },
    streak: { value: new Float32Array(8) },
    skater: { value: slots() },
    slip: { value: slots() },
  }
  perch.matrixAutoUpdate = false
  perch.matrix.copy(align(556, 25, 18))
  dragon.root.rotation.set(0, Math.PI, -0.38, 'YXZ')
  perch.add(dragon.root)
  group.add(perch, glacier(u, end), sheet(u, true, end), sheet(u, false, end), flurries(u, end))
  if (end > 2300) group.add(ribbons(u))
  return {
    group,
    update(g, me) {
      const s = wrap(me.s)
      group.visible = s > 265 && s < end + 60
      if (!group.visible) return
      u.focusS.value = s
      perch.visible = s < 583
      if (perch.visible) {
        dragon.update(g.time)
        dragon.root.position.x = -1.2 + 10 * (1 - T.MathUtils.smoothstep(s, 340, 512))
        dragon.root.position.y = 0.7 * Math.sin(g.time * 2)
      }
      u.streak.value.fill(0)
      for (const z of u.slip.value) z.set(0, 0, 0, 0)
      for (const p of g.players) {
        const d = g.drift?.[p.i]
        if (!d || p.done || Math.abs(wrap(p.s) - s) > 120) continue
        const w = wrap(p.s)
        u.streak.value[p.i] = g.driftChain?.[p.i] || 0
        u.skater.value[p.i].set(w, p.x, p.y, p.v)
        u.slip.value[p.i].set(
          d.yaw,
          d.jet ? d.level * 0.34 - 0.1 : d.ticks / 204,
          w >= 550 && w < end ? 0.16 + Math.min(0.84, d.ticks / 60) : 0,
          d.jet,
        )
      }
    },
  }
}
