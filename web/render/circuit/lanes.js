import * as T from 'three'
import { rails, colors, length, wrap } from '../../game'
import { pathGLSL } from './path'

function railMesh(rail, uniforms) {
  const pad = rail.kind === 'pad',
    span = rail.s1 - rail.s0
  const geo = new T.PlaneGeometry(1, 1, 24, Math.ceil(span / 1.15))
  const coords = geo.attributes.position
  const keys = rail.keys
  for (let i = 0; i < coords.count; i++) {
    const f = geo.attributes.uv.getY(i),
      x = coords.getX(i) * 2
    let j = 1
    while (j < keys.length - 1 && f > keys[j].f) j++
    const a = keys[j - 1],
      b = keys[j]
    const angle = T.MathUtils.lerp(a.a, b.a, (f - a.f) / (b.f - a.f))
    coords.setXYZ(i, rail.s0 + span * f, angle + x * rail.half_angle, x)
  }
  const mat = new T.ShaderMaterial({
    uniforms: { ...uniforms, hot: { value: 0 }, isPad: { value: pad ? 1 : 0 }, span: { value: span } },
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    forceSinglePass: true,
    vertexShader: `
      ${pathGLSL}
      varying vec3 lane;
      uniform float at;
      void main(){
        float s=position.x,a=position.y;
        float inset=.105+.093*smoothstep(.78,.93,abs(position.z));
        vec3 p=pointOnPath(s,vec2(cos(a),sin(a))*(radius-squeezeAt(s)-inset));
        lane=vec3(position.z,uv.y,(fract((s-at)/lapsize+.5)-.5)*lapsize);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec3 lane;
      uniform float isPad,time,span,hot;
      float bar(float d,float w){return 1.-smoothstep(w,w+max(.001,fwidth(d)),abs(d));}
      void main(){
        float x=abs(lane.x),s=lane.y*span;
        float edge=min(s,span-s);
        float u=fract(s/7.);
        float pulse=pow(.5+.5*cos(s*.42-time*6.),5.);
        vec3 light=mix(vec3(.025,.98,1.),vec3(1.,.43,.025),isPad);
        vec3 dark=mix(vec3(.008,.064,.172),vec3(.28,.031,.011),isPad);
        float rail=bar(x-.961,.022)+.63*bar(x-.815,.011);
        float bolt=bar(x-.894,.026)*step(.52,fract(s/2.4+x*2.3));
        float rim=bar(edge-.33,.15)+bar(edge-1.,.044);
        float beam=exp(-abs(x-.92)*14.)*(.42+.35*pulse);
        float chevron=abs(fract((s+x*3.2)/14.)-.45);
        float guide=(bar(chevron,.027)+.53*bar(chevron-.081,.009))*(1.-smoothstep(.42,.65,x));
        float grid=.17*bar(u-.5,.008)+.24*bar(x-.68,.008);
        if(isPad>.5){
          float diamond=abs(fract(s/12.)-.5)*2.+x;
          guide=bar(diamond-.61,.078)+.64*bar(diamond-.32,.035);
          grid+=bar(x-.72,.065)*step(.5,fract(s*.35+x*3.));
        }
        float energy=rail+rim+beam+bolt+guide*(.61+.37*pulse)+grid;
        float flash=hot*exp(-abs(lane.z)*.11);
        vec3 c=mix(dark,light,clamp(energy+.13*pulse+.44*flash,0.,1.));
        c+=vec3(.56)*(rail+rim+guide*flash);
        float alpha=.53+.25*smoothstep(.72,.82,x)+energy*.45;
        gl_FragColor=vec4(c,min(1.,alpha)*(1.-smoothstep(98.,170.,abs(lane.z))));
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  return mesh
}

// A single batched set of hollow luminous streamlines. Never bridge different
// burst sequences: the native draft sampler also stops at these discontinuities.
function wakes(uniforms) {
  const geo = new T.BufferGeometry()
  const max = 8 * 128 * 8
  const data = new T.BufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage)
  const ink = new T.BufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage)
  const index = new T.BufferAttribute(new Uint16Array(max * 6), 1).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('pathData', data)
  geo.setAttribute('colorData', ink)
  geo.setIndex(index)
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
      ${pathGLSL}
      attribute vec4 pathData,colorData;
      varying vec4 tint;
      varying vec3 local;
      void main(){
        float a=mod(float(gl_VertexID),8.)*.78539816;
        vec2 off=pathData.yz+vec2(cos(a),sin(a))*pathData.w;
        vec3 p=pointOnPath(pathData.x,off);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        tint=vec4(colorData.rgb,colorData.w*smoothstep(.6,4.,-eye.z));
        local=vec3(pathData.x,cos(a),sin(a));
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying vec4 tint;
      varying vec3 local;
      uniform float time;
      void main(){
        float k=cos(atan(local.z,local.y)*3.+local.x*.12-time*1.5);
        float strands=pow(max(k,0.),8.);
        float beat=pow(.5+.5*cos(local.x*.44-time*6.),12.);
        vec3 col=tint.rgb*(1.0+.55*strands+.35*beat)+vec3(.14)*strands;
        float alpha=tint.a*(.28+.44*strands+.22*beat);
        gl_FragColor=vec4(col,clamp(alpha,0.,.78));
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.renderOrder = 3
  mesh.frustumCulled = false
  const color = new T.Color()
  function update(g, p) {
    let base = 0,
      n = 0
    for (const q of g.players) {
      if (q === p || q.done || !q.trail || q.trail.length < 2) continue
      const gap = q.s - p.s
      if (gap < 1 || gap > 118) continue
      const distFade = T.MathUtils.smoothstep(gap, 1, 7) * (1 - T.MathUtils.smoothstep(gap, 92, 118))
      const pts = q.trail
      const first = Math.max(0, pts.length - 128)
      const count = pts.length - first
      for (let i = first; i < pts.length; i++) {
        const pt = pts[i]
        const idx = i - first
        const active = p.draft_target === q.i && pt.seq === p.draft_seq
        const spent = p.draft_cd > 0 || p.draft_used?.[q.i] === pt.seq
        const age = Math.min(1, Math.max(0, (g.tick - pt.tick) / 240))
        const lifeFade = Math.pow(1 - age, 1.6)
        const tailFade = Math.min(1, idx / 4)
        const headFade = Math.min(1, (count - 1 - idx) / 2)
        const strength =
          (active ? 0.82 : spent ? 0.12 : 0.48) *
          distFade *
          T.MathUtils.smoothstep(pt.s - p.s, -8, 3) *
          lifeFade *
          tailFade *
          headFade
        color.setHex(colors[q.id])
        if (active) color.lerp(activeTint, 0.22)
        const r = (active ? 2.05 : 1.52) * (0.45 + 0.55 * (1 - age))
        for (let j = 0; j < 8; j++) {
          data.setXYZW(base + j, pt.s, pt.x, pt.y, r)
          ink.setXYZW(base + j, color.r, color.g, color.b, strength)
          if (i > first && pts[i - 1].seq === pt.seq) {
            const a = base + j,
              b = base + ((j + 1) % 8)
            index.setXYZ(n, a - 8, b - 8, a)
            index.setXYZ(n + 3, a, b - 8, b)
            n += 6
          }
        }
        base += 8
      }
    }
    mesh.visible = n > 0
    geo.setDrawRange(0, n)
    if (n)
      for (const attr of [data, ink, index]) {
        attr.clearUpdateRanges()
        attr.addUpdateRange(0, attr === index ? n : base * 4)
        attr.needsUpdate = true
      }
  }
  const activeTint = new T.Color(0xffffff)
  return { mesh, update }
}

export function lanes(uniforms) {
  const group = new T.Group(),
    strips = rails.map((r) => railMesh(r, uniforms)),
    draft = wakes(uniforms)
  group.add(draft.mesh, ...strips)
  return {
    group,
    update(g, p, events) {
      group.visible = g.rules >= 2
      if (!group.visible) return
      strips.forEach((m, i) => {
        const r = rails[i]
        const d = wrap((r.s0 + r.s1) * 0.5 - p.s + length / 2) - length / 2
        m.visible = Math.abs(d) < (r.s1 - r.s0) * 0.5 + 175
        let hot = p.rail_attached && p.on_rail === i ? 1 : 0
        for (const e of events)
          if (e.kind === 'ricochet' && e.other === i)
            hot = Math.max(hot, 1 - T.MathUtils.smoothstep(g.time - e.when, 0, 0.37))
        m.material.uniforms.hot.value = hot
      })
      draft.update(g, p)
    },
  }
}
