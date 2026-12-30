import * as T from 'three'
import { TAU, R } from '../../game'
import { Foundry, polar } from './foundry'
import { quads, noiseGLSL } from './flow'
import { pathGLSL } from './path'

// Shell colour, filament, light tip, enamel, metal inlay. Interaction colours
// stay gold / cyan / amber / red regardless of the scenery.
const finishes = {
  'event-horizon': [0x344e93, 0x3bbfff, 0x8cffff, 0x142442, 0xb4d2e9],
  clockwork: [0x372138, 0xfe8031, 0xffdf88, 0x432932, 0xe9ad63],
  atlantis: [0x003b61, 0x13c8ee, 0x86ffe0, 0x103c66, 0x9feeda],
  celestial: [0x164262, 0x18bebc, 0xf4ffcf, 0x163a45, 0xffcc75],
  frostheim: [0x272267, 0x907bff, 0x77fffd, 0x26356d, 0xb2edff],
  evergreen: [0x12332e, 0x5fe39a, 0xdaff78, 0x18362e, 0xc99f52],
}
export function lacquer(spec) {
  const [base, beam, tip, enamel, inlay] = finishes[spec.id]
  return {
    theme: { value: Number(spec.index) },
    base: { value: new T.Color(base) },
    beam: { value: new T.Color(beam) },
    tip: { value: new T.Color(tip) },
    enamel: { value: new T.Color(enamel) },
    inlay: { value: new T.Color(inlay) },
  }
}

// These are different annular sections, not a tint over the mechanical collar.
export function shapedCollar(theme, major) {
  const m = new Foundry()
  const [, , glow, dark, metal] = finishes[theme]
  const light = [0, 0, 1]
  const count = { clockwork: 16, atlantis: 12, celestial: 8, frostheim: 12, evergreen: 10 }[theme]
  const da = TAU / count
  const unit = major ? 1.23 : 0.84
  for (let i = 0; i < count; i++) {
    const a = i * da,
      b = a + da * 0.5
    const point = (angle, y) => polar(angle, R + y * unit)
    const arc = (t, width, r, h, z, d, c) => m.arc(t, width, R + r * unit, h * unit, z * unit, d * unit, c)
    arc(b, da, 0.43, 0.34, 0, 0.58, dark)
    arc(b, da - 0.018, 0.38, 0.12, 0.31, 0.13, metal)
    arc(b, da - 0.042, 0.33, 0.06, 0.03, 0.16, glow)
    const jewel = (t, y, w, h, color, z = 0.46) => {
      const shape = [point(t - w, y), point(t, y + h), point(t + w, y), point(t, y - h)]
      m.plate(shape, z, 0.16, color, light)
    }
    if (theme === 'clockwork') {
      arc(b, da, 0.94, 0.35, -0.38, 0.43, 0xa5673a)
      for (const j of [-1, 0, 1]) {
        const t = b + (j * da) / 3
        m.plate(
          [point(t - 0.042, 1.14), point(t - 0.028, 1.71), point(t + 0.028, 1.71), point(t + 0.042, 1.14)],
          -0.34,
          0.58,
          metal,
        )
        arc(t, 0.042, 0.52, 0.14, 0.42, 0.09, 0xffb346)
      }
      arc(a, 0.126, 0.3, 1.13, 0, 1.1, 0x673632)
      arc(a, 0.095, 0.23, 1.22, 0.53, 0.24, metal)
      arc(a, 0.067, 0.42, 0.77, 0.69, 0.18, dark)
      arc(a, 0.045, 0.55, 0.51, 0.77, 0.12, glow)
      for (const side of [-1, 1]) arc(a + side * 0.046, 0.015, 0.28, 0.85, 0, 1.86, 0xffd072)
    } else if (theme === 'atlantis') {
      // Scalloped fins with a nacre bead at each hinge.
      for (let j = -3; j <= 3; j++) {
        const t = b + j * 0.047,
          h = 1.8 - Math.abs(j) * 0.32
        m.plate(
          [point(b + j * 0.017, 0.55), point(t - 0.023, h), point(t, h + 0.19), point(t + 0.023, h)],
          0.08,
          0.34,
          j % 2 ? 0x158da6 : 0x4cdcca,
        )
        m.plate([point(b + j * 0.017, 0.53), point(t - 0.007, h), point(t + 0.006, h)], 0.27, 0.032, metal)
      }
      arc(a, 0.104, 0.26, 0.72, 0.08, 0.98, 0x147395)
      jewel(a, 0.7, 0.036, 0.56, 0xc1fff6, 0.63)
      arc(b, 0.32, 0.22, 0.12, 0.3, 0.15, 0x55ffd4)
    } else if (theme === 'celestial') {
      // Swept roof tiles, gilt eaves, paired red lanterns and jade keys.
      arc(b, da - 0.012, 0.8, 0.16, -0.34, 0.18, metal)
      for (const side of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const t = a + side * (0.075 + j * 0.065)
          m.plate(
            [
              point(t - side * 0.078, 0.69),
              point(t - side * 0.083, 1.6 - j * 0.24),
              point(t + side * 0.089, 2.18 - j * 0.27),
              point(t + side * 0.043, 1.1 - j * 0.15),
            ],
            0.15 - j * 0.072,
            0.18,
            j === 0 ? metal : 0x15978d,
          )
        }
        const t = a + side * 0.164
        arc(t, 0.043, 0.22, 0.73, 0.31, 0.41, 0xcc3831)
        arc(t, 0.026, 0.25, 0.64, 0.548, 0.04, 0xff9960)
        for (const y of [0.19, 0.92]) arc(t, 0.054, y, 0.08, 0.32, 0.5, metal)
      }
      arc(a, 0.133, 0.35, 1.27, 0, 1.44, 0x145d67)
      jewel(a, 0.95, 0.076, 0.77, metal, 0.8)
      jewel(a, 0.95, 0.049, 0.56, 0x8bffdc, 0.93)
      arc(b, 0.25, 0.38, 0.09, 0.53, 0.08, 0xffedb0)
    } else if (theme === 'frostheim') {
      for (let j = -2; j <= 2; j++) {
        const t = a + j * 0.072,
          ht = 2.5 - 0.61 * Math.abs(j)
        const root = point(t, 0.35),
          left = point(t - 0.049, 0.91),
          right = point(t + 0.049, 0.91),
          tip = point(t + 0.017, ht),
          peak = point(t, 0.99)
        for (const [l, r, c] of [
          [left, root, 0x707acc],
          [root, right, 0xacfbff],
          [right, tip, 0x698ff5],
          [tip, left, 0xa0e3ff],
        ]) {
          m.prism(
            [
              [...l.slice(0, 2), 0.22],
              [...r.slice(0, 2), 0.22],
              [peak[0], peak[1], 0.91],
            ],
            [
              [...l.slice(0, 2), -0.26],
              [...r.slice(0, 2), -0.26],
              [peak[0], peak[1], -0.44],
            ],
            c,
          )
        }
      }
      jewel(a, 0.78, 0.035, 0.5, glow, 1)
    } else {
      // Woven shoots with a ridged leaf blade on each side of a gold vein.
      for (const sign of [-1, 1]) {
        const t = a + sign * 0.09
        m.plate(
          [point(a, 0.41), point(t, 1.8), point(a + sign * 0.25, 2.12), point(t, 1.03)],
          0.05,
          0.42,
          sign > 0 ? 0x308957 : 0x41b777,
        )
        m.plate(
          [point(a, 0.43), point(t, 1.54), point(a + sign * 0.25, 2.12), point(t, 1.3)],
          0.31,
          0.07,
          0xa9df67,
        )
        arc(b + sign * 0.12, 0.31, 0.69, 0.15, sign * 0.3, 0.2, 0x99734d)
      }
      arc(a, 0.096, 0.26, 1.03, 0, 1.1, metal)
      jewel(a, 0.82, 0.046, 0.61, 0x18423b, 0.68)
      jewel(a, 0.82, 0.026, 0.41, glow, 0.8)
    }
    if (major) arc(b, da - 0.06, 1.2, 0.07, -1.31, 0.073, glow)
  }
  return m.geometry()
}

export function motes(uniforms) {
  return quads(
    uniforms,
    216,
    /* glsl */ `
    ${pathGLSL}
    ${noiseGLSL}
    uniform float time,at,theme;
    varying vec2 q;
    varying float opacity,seed;
    void main(){
      float id=float(gl_InstanceID);
      seed=random01(id+87.1);
      float k=random01(id+6.08),v=random01(id+122.23);
      float cycle=lapsize/max(1.,floor(lapsize/97.));
      float s=at+fract(seed-at/cycle)*cycle-8.;
      float a=6.283185*k+.051*sin(time*.84+id);
      float h=radius-squeezeAt(s);
      vec2 off=axis(a)*h*(.74+v*.25);
      float size=.064+.127*v;
      if(theme==2.)size*=3.3;
      if(theme==3.)off.y+=1.4*sin(time+id);
      if(theme==5.)off.y-=1.1*sin(time+id);
      vec4 p=viewMatrix*vec4(pointOnPath(s,off),1.);
      float spin=time*.84+id;
      q=position.xy;
      p.xy+=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*q*size;
      opacity=smoothstep(3.,11.,-p.z)*(1.-smoothstep(35.,80.,-p.z))*(.53+.28*sin(2.*time+id));
      gl_Position=projectionMatrix*p;
    }`,
    /* glsl */ `
    varying vec2 q;
    varying float opacity,seed;
    uniform float theme;
    uniform vec3 tip;
    void main(){
      float r=length(q);
      vec3 c=tip;
      float a=exp(-5.*r)+.51*exp(-18.*min(abs(q.x),abs(q.y)))*(1.-smoothstep(.0,.72,r));
      if(theme==2.)a=.26*(1.-smoothstep(.02,1.,r));
      if(theme==3.)a=.68*exp(-abs(r-.75)*22.)+.67*exp(-length(q-vec2(.32,.48))*12.);
      if(theme==4.){a=exp(-3.*r)+.87*(1.-smoothstep(.12,.42,abs(q.x)+abs(q.y)*.53));c=vec3(1.,.72,.22);}
      if(theme==5.)a=.74*(1.-smoothstep(.05,.5,abs(q.x)+abs(q.y)));
      if(theme==6.){a=exp(-3.*r)+exp(-14.*r);c=mix(vec3(1.,1.,.16),tip,seed);}
      gl_FragColor=vec4(c,opacity*a);
      #include <colorspace_fragment>
    }`,
  )
}
