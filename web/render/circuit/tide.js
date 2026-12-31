import { seaTemple } from './seaTemple'
import { abyssStage } from './abyss'
import * as T from 'three'
import { gates, wrap, zoneOf, TAU, R } from '../../game'
import { Foundry, align, polar } from './foundry'
import { quads, noiseGLSL } from './flow'
import { pathGLSL } from './path'

// Stepped basalt voussoirs, bronze inlays and eight long compass petals.
function arch() {
  const b = new Foundry()
  const gold = 0xefad5c,
    light = 0x75fff2
  for (let i = 0; i < 32; i++) {
    const a = (i * TAU) / 32,
      d = TAU / 32
    b.arc(a, d - 0.006, R + 0.06, 2.65, 0, 3.4, i % 2 ? 0x164252 : 0x22606a)
    b.arc(a, d - 0.012, R + 0.35, 0.19, 1.75, 0.26, gold)
    b.arc(a, d - 0.013, R + 1, 0.055, 1.76, 0.12, light)
    b.arc(a, d - 0.009, R + 2.28, 0.17, 1.74, 0.29, gold)
    b.arc(a, d - 0.013, R + 0.08, 0.065, 0.3, 0.42, light)
    const diamond = (r, h, w, z, c) =>
      b.plate([polar(a, r - h), polar(a + w, r), polar(a, r + h), polar(a - w, r)], z, 0.17, c)
    if (i % 4 === 0) {
      diamond(19, 4.95, 0.104, 2, 0xb27742)
      diamond(19, 4.28, 0.084, 2.2, 0x082a3a)
      diamond(19, 3.4, 0.029, 2.4, light)
      for (const k of [-1, 1]) b.arc(a + k * 0.082, 0.035, 15, 6, 2, 0.21, gold, undefined, k * 0.121)
    } else {
      diamond(15.62, 0.61, 0.065, 1.91, gold)
      diamond(15.62, 0.43, 0.048, 2.02, 0x123443)
      diamond(15.62, 0.26, 0.019, 2.12, light)
    }
  }
  return b.geometry()
}

const waves = `
  uniform float time;
  varying vec2 q;
  float ripple(vec2 p){
    p += .38*sin(p.yx*1.7+time)+.22*cos(p*3.-time);
    vec2 b=sin(p*3.+time*.8)+cos(p.yx*2.-time*.6);
    return .035/(.04+abs(b.x+b.y));
  }
`
function vortex(u, veil) {
  const mat = new T.ShaderMaterial({
    uniforms: { ...u, blow: { value: 0 }, visibility: { value: 1 } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
      varying vec2 q;
      void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:
      waves +
      `
      uniform float blow,visibility;
      void main(){
        float r=length(q);
        if(r>1.4)discard;
        float a=atan(q.y,q.x);
        float w=ripple(q*4.);
        float curl=sin(a*7.+r*17.-time*4.)+.45*sin(a*13.-time*6.);
        float edge=abs(r-1.-.024*curl-.23*blow);
        float l=.014/(.014+edge);
        float foam=exp(-edge*10.)*(.32+w);
        float flares=pow(max(0.,cos(6.*a-time*1.8+r*6.)),12.);
        vec3 c=vec3(.025,.79,.98)*(l+foam)+vec3(.34,1.,.75)*exp(-edge*30.)+vec3(.88,1.,1.)*flares*exp(-edge*8.);
        float alpha=min(1.,l*1.8+foam+flares*exp(-edge*12.));
        ${
          veil
            ? `
        if(r>1.02)discard;
        c+=vec3(.01,.27,.46)+vec3(.13,.72,.84)*(w*.69+.15*sin(38.*r-time*4.+curl));
        alpha=max(alpha,.51+.25*w);
        `
            : `
        float dart=abs(r-.86-.013*sin(a*6.-time*2.));
        float jets=(1.-smoothstep(.004,.014,dart))*smoothstep(-.2,.6,sin(a*6.-time*2.));
        float spin=a*3.-time*3.2;
        float strand=abs(r-1.02-.09*sin(spin+.4*curl)-.23*blow);
        float braid=exp(-strand*84.)*(.58+.42*cos(spin*2.));
        float pearls=length(vec2(abs(fract(a*7.6394-time*.74)-.5)*.13,r-1.13-.046*cos(spin)));
        float drops=1.-smoothstep(.006,.018,pearls);
        c+=vec3(.42,1.,.94)*jets+vec3(.62,1.,.81)*(braid+drops);
        alpha+=braid+drops;
        alpha+=jets*.92;
        `
        }
        gl_FragColor=vec4(c,clamp(alpha,0.,1.)*visibility);
      }`,
  })
  const m = new T.Mesh(new T.PlaneGeometry(2.8, 2.8), mat)
  m.renderOrder = 3
  return m
}

// GPU billboards for entrained bubbles, surface foam and pilot wakes.
function bubbles(u) {
  return quads(
    u,
    3200,
    pathGLSL +
      noiseGLSL +
      `
    uniform float at,time,wet,pulse,waterEnd;
    uniform vec4 pilots[8];
    varying vec2 q;varying float opacity;
    void main(){
      float i=float(gl_InstanceID);
      float a=random01(i+1.)*6.28318;
      float f=random01(i+45.2);
      float b=random01(i+37.6);
      float t=fract(b+time*(.06+.05*f));
      float s=at-9.+t*93.;
      vec2 xy=axis(a+time*.04)*sqrt(f)*13.7;
      float size=.013+.085*b*b;
      opacity=.6*smoothstep(1100.,1106.,s)*(1.-smoothstep(waterEnd-1.,waterEnd,s));
      if(i<1600.){
        int slot=gl_InstanceID/200;
        vec4 p=pilots[slot];
        t=fract(b+time*(1.8+1.1*f));
        s=p.z-1.-t*(4.+7.*p.w);
        float side=mod(i,2.)*2.-1.;
        xy=p.xy+vec2(side*(.34+t*(1.+1.9*p.w)),t*t*1.6-.33)+axis(a)*(.19+1.15*t)*f;
        size=.017+.098*f;
        opacity=(1.-t)*(.52+.46*p.w)*step(1100.,p.z)*step(p.z,waterEnd);
      }else if(i<2300.){
        s=1100.+(b-.5)*5.;
        xy=axis(a+time*.09)*(11.9+2.*f);
        opacity=.85;
        size=.04+.13*b;
      }else if(i<2700.){
        vec4 p=pilots[0];
        s=at-4.+b*8.;
        xy=p.xy+axis(a)*(1.2+f*6.);
        opacity=pulse*wet*.8;
      }
      vec4 v=modelViewMatrix*vec4(pointOnPath(s,xy),1.);
      opacity*=smoothstep(.8,3.8,-v.z)*(1.-smoothstep(46.,110.,-v.z));
      q=position.xy;
      v.xy+=q*size;
      gl_Position=projectionMatrix*v;
    }
  `,
    `
    varying vec2 q; varying float opacity;
    void main(){
      float r=length(q);
      float rim=smoothstep(.46,.88,r)*(1.-smoothstep(.9,1.,r));
      float glint=1.-smoothstep(.08,.35,length(q-vec2(-.33,.43)));
      gl_FragColor=vec4(.55,.95,1.,opacity*(rim*.8+glint+.15*(1.-smoothstep(.5,1.,r))));
    }`,
  )
}

// A thin sheet peels off each flank, curling up as the pulse decays.
function fins(u) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2, 40, 6),
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: T.AdditiveBlending,
      vertexShader:
        pathGLSL +
        `
      uniform float at,pulse,time;
      uniform vec4 pilots[8];
      varying vec2 q;
      void main(){
        q=vec2(abs(position.x),uv.y);
        float t=q.x;
        float spread=.4+t*(1.25+1.16*pulse);
        float lift=t*t*(1.27+.2*sin(time*8.+t*3.))-.47;
        float s=at-1.-t*t*1.75-q.y*(1.+t);
        vec2 xy=pilots[0].xy+vec2(sign(position.x)*spread,lift-.24*q.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pointOnPath(s,xy),1.);
      }
    `,
      fragmentShader: `
      uniform float pulse,wet,time,cavity;
      varying vec2 q;
      void main(){
        float lip=exp(-q.y*17.);
        float rib=pow(.5+.5*sin(39.*q.x-5.*q.y-time*10.),8.);
        float a=(.23+.65*lip+.33*rib+.12*cavity)*(1.-q.y)*(1.-smoothstep(.68,1.,q.x));
        gl_FragColor=vec4(.32,.96,1.,wet*pulse*a);
      }
    `,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  return mesh
}

function immersion(u) {
  const m = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 q;void main(){q=position.xy;gl_Position=vec4(q,0.,1.);}`,
      fragmentShader:
        waves +
        `
    uniform float wet,pulse,impact,cavity;
    void main(){
      float r=length(q);
      float k=smoothstep(.48,1.46,r);
      float shafts=pow(.5+.5*sin(22.*q.x-5.*q.y+sin(q.x*13.+time)+time*.53),5.)*smoothstep(.2,1.,q.y);
      float film=ripple(q*3.);
      float caustic=k*film;
      float surge=impact*(.34+film*.67);
      vec3 c=mix(vec3(.005,.22,.38),vec3(.25,.95,1.),min(1.,shafts*.4+caustic+surge+cavity*k*.44));
      gl_FragColor=vec4(c,wet*(.057+k*(.27+.16*pulse)+caustic*.35+shafts*.2)+surge*.58);
    }`,
    }),
  )
  m.frustumCulled = false
  m.renderOrder = 99
  return m
}

export function tideStage(uniforms) {
  const zone = zoneOf('current-vortex')
  if (zone?.id !== 'tide-v1') return
  const group = new T.Group(),
    start = zone.s0 + zone.param,
    end = zone.s1
  const u = {
    ...uniforms,
    waterEnd: { value: end },
    wet: { value: 0 },
    impact: { value: 0 },
    pulse: { value: 0 },
    cavity: { value: 0 },
    pilots: { value: Array.from({ length: 8 }, () => new T.Vector4()) },
  }
  const foam = bubbles(u),
    tint = immersion(u)
  const temple = end === 2900 ? seaTemple(u, group) : null
  const abyss = end > 1900 ? abyssStage(u, group) : null
  group.add(foam, tint, fins(u))
  const geo = arch(),
    material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const arches = [922, 988, 1044, 1086, 1100, ...(temple ? [] : [end])].map((s) => {
    const m = new T.Mesh(geo, material)
    m.matrixAutoUpdate = false
    m.matrix.copy(align(s))
    group.add(m)
    return { s, m }
  })
  const rings = [
    { s: start, x: 0, y: 0, radius: R },
    ...(temple ? [] : [{ s: end, x: 0, y: 0, radius: R }]),
    ...gates.filter((g) => g.s > start && g.s < end),
  ].map(({ s, x, y, radius }) => {
    const veil = s === start || s === end
    const m = vortex(u, veil)
    m.matrixAutoUpdate = false
    m.matrix.copy(align(s, x, y)).scale(new T.Vector3(radius, radius, 1))
    group.add(m)
    return { m, s, veil }
  })
  const smooth = T.MathUtils.smoothstep
  group.visible = false
  return {
    group,
    update(g, p, events, free) {
      const at = wrap(p.s)
      group.visible = !!g.tide && at > zone.s0 - 190 && at < end + (temple ? 230 : 95)
      if (!group.visible) return
      abyss?.(g, p, at)
      temple?.(g, p, at)
      const wet = smooth(at, start, start + 8) * (1 - smooth(at, end, end + 12))
      const impact = 1 - smooth(Math.min(Math.abs(at - start), Math.abs(at - end)), 0, 19)
      u.wet.value = wet
      u.impact.value = impact
      u.cavity.value = g.tide[p.i].run >= 3 && g.tide[p.i].bubble > 0 ? 1 : 0
      u.pulse.value = smooth(p.v, 63, 125)
      tint.visible = !free && (wet > 0 || impact > 0)
      for (let i = 0; i < 8; i++) {
        const racer = g.players[(i + p.i) % g.players.length]
        u.pilots.value[i].set(
          racer.x,
          racer.y,
          i < g.players.length ? wrap(racer.s) : -1,
          smooth(racer.v, 55, 120),
        )
      }
      for (const { m, s } of arches) m.visible = s - at < 175 && s - at > -35
      for (const { m, s, veil } of rings) {
        const d = s - at
        m.visible = d < 160 && d > -10
        if (!m.visible) continue
        const mat = m.material.uniforms
        const passed =
          !veil && d < 1 && events.some((e) => e.i === p.i && e.kind === 'gate' && Math.abs(wrap(e.s) - s) < 3)
        mat.blow.value = passed ? smooth(-d, 0, 8) : 0
        mat.visibility.value =
          (temple && s >= 2810 ? 0.58 : 1) *
          (1 - smooth(d, temple && s > 2650 ? 37 : 85, temple && s > 2650 ? 85 : 160)) *
          smooth(d, -8, -2)
      }
    },
  }
}
