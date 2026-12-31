import { isRiftTrack, celestialEnd, frostEnd } from '../game'
import { shapedCollar } from './circuit/worlds'
import * as T from 'three'
import { N, R, length, frame, nodes, TAU, wrap, spacing, throat, track, isOpenSky } from '../game'
import { visibleStrip, wallGLSL } from './circuit/path'

// Keep the gameplay wall (and its hit/squeeze inputs) independent of the
// hardware outside it. Surface coordinates close on integer periods in both axes.
export function horizonField(uniforms) {
  return new T.ShaderMaterial({
    uniforms: { ...uniforms, waterEnd: {value:track.id==='atlantis-poseidon'?2900:track.id === 'atlantis-abyss'?2650:track.id==='atlantis-tide'?1900:0}, rift: { value: isRiftTrack() }, circumference: { value: TAU * R } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: /* glsl */ `
      attribute vec3 radial;
      ${wallGLSL}
      uniform float circumference;
      uniform int hits;
      uniform vec4 hit[8];
      varying vec2 st;
      varying vec3 eye, outward;
      varying float compression;
      void main(){
        float shrink=squeezeAt(uv.x);
        compression=shrink*.1;
        // Local displacement only: physics, rails and aperture positions stay on the authoritative wall.
        float dent=0.;
        for(int i=0;i<8;i++){
          if(i>=hits)break;
          vec2 d=abs(vec2(uv.x,uv.y*circumference)-hit[i].xy);
          d=min(d,vec2(lapsize,circumference)-d);
          float age=hit[i].z;
          dent+=.40*abs(hit[i].w)*sin(min(3.14159,age*14.+.36))*exp(-dot(d,d)*.14);
        }
        shrink-=min(.55,dent);
        vec4 p=modelViewMatrix*vec4(position-shrink*radial,1.);
        st=uv;
        eye=-p.xyz;
        outward=normalMatrix*radial;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 st;
      varying vec3 eye, outward;
      varying float compression;
      uniform float time,at,lapsize,circumference;
      uniform vec2 openSky;
      uniform bool rift; uniform float waterEnd;
      uniform vec2 reboot;
      uniform vec4 hit[8],pace,shock,wall;
      uniform int hits;
      uniform float lapAge,launch,theme;
      uniform vec3 base,beam,tip;
      float stripe(float d,float w,float aa){
        return 1.-smoothstep(w-aa*.45,w+aa*.55,abs(d));
      }
      float repeatDist(float t){return abs(fract(t+.5)-.5);}
      void main(){
        float s=st.x, a=st.y;
        if(s>550. && s<${frostEnd()}.) discard;
        if(s>350. && s<${celestialEnd()}. ) discard;
        float gapRim=0.;
        if(openSky.y>openSky.x){
          if(s>openSky.x&&s<openSky.y) discard;
          float dEdge=min(abs(s-openSky.x),abs(s-openSky.y));
          gapRim=exp(-dEdge*.85)*(0.85+0.35*sin(a*37.6991-time*5.));
        }
        float along=(fract((s-at)/lapsize+.5)-.5)*lapsize;
        float gap=abs(along);
        float fade=(1.-smoothstep(90.,195.,gap))*smoothstep(.55,3.,eye.z);
        if(fade<.001) discard;
        float close=1.-smoothstep(21.,76.,eye.z);
        float fresnel=pow(1.-clamp(abs(dot(normalize(eye),normalize(outward))),0.,1.),3.);
        float aaS=max(.001,fwidth(s)), aaA=max(.001,fwidth(a)*circumference);
        float alert=smoothstep(.04,.52,compression);

        // Interlocking etched cells. Filter out secondary lines before subpixel aliasing.
        float cols=floor(lapsize/2.82+.5);
        vec2 period=vec2(lapsize/cols,circumference/18.);
        vec2 uv=st*vec2(cols/lapsize,18.);
        vec2 g0=fract(uv)-.5, g1=fract(uv+.5)-.5;
        g0.y*=1.73205; g1.y*=1.73205;
        vec2 g=dot(g0,g0)<dot(g1,g1)?g0:g1;
        vec2 p=abs(g);
        float dist=.5-max(p.x,dot(p,vec2(.5,.8660254)));
        float w=max(.001,fwidth(dist));
        float line=(1.-smoothstep(.004,.007+.82*w,dist))*(1.-smoothstep(.042,.16,w));
        float etch=stripe(dist-.034,.003,w)*step(.235,min(p.y+.16,p.x+.11))*(1.-smoothstep(.012,.038,w));
        float node=(1.-smoothstep(.009,.019+w,abs(length(g)-.57735)))*(1.-smoothstep(.015,.061,w));
        float rim=close*(.212*line+.092*etch+.50*node);
        float shimmer=.5+.5*cos(12.56637*a+6.283185*s/lapsize*5.-time*.42);
        vec3 ice=mix(vec3(.25,.38,1.),vec3(.09,.95,1.),shimmer);
        if(theme>1.)ice=mix(beam,tip,shimmer);
        vec3 glass=mix(base,ice,.28+.45*fresnel);
        float film=.032+.066*fresnel+.018*shimmer;

        // Four primary reflections, four dashed secondary guides, fine vernier bands.
        float core=repeatDist(a*4.)*.25*circumference;
        float aux=repeatDist(a*4.+.5)*.25*circumference;
        float section=s/lapsize*floor(lapsize/16.+.5);
        float phase=fract(section-time*.61);
        float flow=smoothstep(.60,.985,phase)*(1.-smoothstep(.985,1.,phase));
        float glow=exp(-core*1.85)*(.32+flow*.5);
        float guide=(stripe(aux,.037,aaA)*(.44+.46*flow)+.085*exp(-aux*4.))*
                     (.24+.76*smoothstep(.14,.16,fract(section*2.)))*(1.-smoothstep(.10,.40,aaA));
        float notch=repeatDist(a*80.);
        float scale=stripe(repeatDist(section)*16.,.038,aaS)*
                    (.155+.67*stripe(notch,.105,aaA))*(1.-smoothstep(.15,.52,aaS));
        float station=repeatDist(s/lapsize*max(4.,4.*floor(lapsize/320.+.5))-.44);
        float emitter=exp(-station*40.)*(.09+.46*exp(-aux*1.4)+.35*exp(-core*.87));
        float marker=stripe(repeatDist(section)*16.,.22,aaS)*stripe(aux,.084,aaA)*close;
        float lit=glow+guide+scale+marker+emitter;
        vec3 cyan=mix(vec3(.045,.53,1.),vec3(.26,1.,1.),flow);
        if(theme>1.)cyan=mix(beam,tip,flow);
        if(theme==3.)film+=.038*pow(.5+.5*sin(s*1.1+6.*cos(a*37.699-time)+time),6.);
        if(theme==4.||theme==6.)lit+=.17*exp(-abs(aux-.68-.29*sin(section*6.283185+time*.55))*18.)*close;
        if(theme==5.)film+=.05*pow(.5+.5*cos(a*18.85+section*.5+time),4.);
        float alpha=film+rim+lit;
        vec3 col=(glass*film+ice*rim+cyan*lit)/max(.001,alpha);

        // Flight field. The radial bands are locked to the pilot and offset from
        // the eye so even a 115 m/s boost is visible from the chase camera.
        float velocity=pace.x;
        float power=velocity*(.36+.50*pace.z+.14*pace.y);
        float flowLight=power*exp(-gap*.045)*(.03+glow*.64+guide*.58+rim*.52);
        vec3 thrust=mix(vec3(.17,.79,1.),vec3(.68,.46,1.),pace.y);
        float wave=0.;
        if(shock.z>0.){
          float age=shock.y;
          float peak=20.+(74.-85.*age)*age;
          float sep=abs(fract((s-shock.x-peak)/lapsize+.5)-.5)*lapsize;
          wave=shock.z*(1.-smoothstep(.08,.6,age))*(exp(-sep*.43)*.31+exp(-sep*2.3)*.68+exp(-abs(sep-1.3)*4.)*.26);
        }
        vec3 pulse=mix(thrust,vec3(1.,.73,.21),step(.9,shock.w)*(1.-step(1.9,shock.w)));
        float beacon=launch<0.?0.:max(launch<1.?exp(-abs(s-launch*160.)*.14):0.,lapAge<1.?exp(-abs(s-lapAge*161.)*.12):0.);
        float wake=flowLight+wave*(.44+line*.6+glow*.3)+beacon*.5;
        vec3 wakeCol=beacon>.05?(lapAge<1.?vec3(1.,.8,.24):vec3(.11,1.,.67)):pulse;
        col=(col*alpha+wakeCol*wake)/max(alpha+wake,.001);
        alpha+=wake;

        // Progressive warning chevrons are independent of the stationary outer rings.
        float hazard=stripe(fract(s*.125-abs(fract(a*12.)-.5)*.44-time*.43)-.5,.054,.035+min(.05,aaS*.1));
        col=mix(col,vec3(1.,.055+.27*hazard,.081),alert*.93);
        alpha+=alert*(.052+.28*hazard+.115*line);
        vec2 extent=vec2(lapsize,circumference);
        vec2 pixel=vec2(s,a*circumference);
        vec2 center=pixel-g*period/vec2(1.,1.73205);

        // Near-field ionization. The trailing edge follows the pilot's angular velocity.
        if(wall.y>.002&&gap<23.){
          float az=wall.x+wall.z*min(0.,along)/max(20.,pace.w);
          float side=repeatDist(a-az*.15915494)*circumference;
          float local=exp(-side*.63)*exp(-abs(along)*(.17+.23*step(0.,along)))*wall.y;
          float ion=local*(.30+line+etch*.48+node*.51);
          vec3 contact=mix(vec3(1.,.51,.11),vec3(.07,1.,1.),wall.w);
          col=mix(col,contact,min(1.,ion*2.2));
          alpha+=ion;
        }

        for(int i=0;i<8;i++){
          if(i>=hits)break;
          vec2 delta=abs(center-hit[i].xy);
          vec2 dp=abs(pixel-hit[i].xy);
          float r=length(min(delta,extent-delta));
          float smoothR=length(min(dp,extent-dp));
          float age=hit[i].z;
          float front=age*(31.-10.*age);
          float spark=exp(-abs(r-front)*.75);
          float ring=exp(-abs(smoothR-front)*3.)+.45*exp(-abs(smoothR-front*.61)*2.6);
          float energy=abs(hit[i].w)*pow(max(0.,1.-age/.86),2.);
          float strength=energy*(spark*(.38+line+.46*etch)+.55*ring+.7*exp(-smoothR*.49));
          vec3 ink=mix(vec3(1.,.12,.025),vec3(1.,.60,.03),step(hit[i].w,0.));
          col=mix(col,ink+(ring+.35*line)*vec3(.08,.58,.65),min(1.,strength*2.8));
          alpha+=strength*.64;
        }
        float gridS=min(s,lapsize-s);
        float start=stripe(gridS,.75,aaS);
        float checkers=mod(floor(a*112.)+step(s,lapsize*.5),2.);
        vec3 flag=mix(vec3(.012,.024,.06),vec3(.74,.88,1.),checkers);
        if(launch<0.)flag=mix(flag,vec3(.06,.48,.97),.19);
        if(launch>=0.&&launch<1.)flag=mix(flag,vec3(.08,1.,.49),.6);
        col=mix(col,flag,start*.84);
        float left=openSky.x-s;
        if(rift && left>=0. && left<180.){
          float alarm=1.-smoothstep(20.,180.,left);
          vec2 tile=uv-g/vec2(1.,1.73205);
          float hash=fract(sin(dot(floor(tile*2.+.5),vec2(13.31,35.87)))*937.5);
          float fault=alarm*(.5+.5*sin(13.*hash+4.*time+.28*left));
          float cut=step(left,hash*9.);
          float live=1.-smoothstep(.4,.86,fault)*.86;
          float chase=pow(.5+.5*cos(left*.43+time*8.),5.);
          vec3 amber=vec3(1.,.058+.29*chase,.014);
          col=mix(col,amber,alarm*.87);
          alpha*=mix(1.,live,alarm)*(1.-cut);
          float surge=alarm*(rim*1.65+guide+glow)*(.5+1.4*chase)*live;
          float crack=alarm*alarm*step(.78,hash)*line*(.45+.5*fault);
          col=(col*alpha+amber*surge+vec3(.38,.7,1.)*crack)/max(.001,alpha+surge+crack);
          alpha+=surge+crack;
          gapRim=0.;
        }
        float into=s-openSky.y;
        if(reboot.x>.5 && into>=0. && into<120.){
          // Race-distance driven for deterministic pause and seek. Wake each
          // bank just ahead of the pilot, then sweep the seam down the tube.
          float head=max(0.,at-openSky.y)*1.38+12.;
          float bank=floor(into/12.)*12.;
          float wakeUp=smoothstep(bank,bank+13.,head);
          float endFade=1.-smoothstep(94.,120.,into);
          alpha*=mix(1.,.18+.82*wakeUp,endFade);
          float front=exp(-abs(into-head)*.26);
          float halo=exp(-abs(into-head+8.)*.12);
          float edge=exp(-abs(mod(into+.3,12.)-.3)*3.);
          float light=endFade*(front*(.16+line*.96+rim)+halo*(.13+edge*.64+glow)*wakeUp);
          vec3 restart=mix(vec3(.05,.94,1.),vec3(1.,.71,.21),reboot.y);
          col=(col*alpha+restart*light)/max(.001,alpha+light);
          alpha+=light;
        }
        if(gapRim>.01){
          vec3 rimCol=mix(vec3(.18,.88,1.),vec3(.88,.98,1.),clamp(gapRim,0.,1.));
          col=mix(col,rimCol,min(1.,gapRim*.92));
          alpha+=gapRim*.85;
        }
        if(s>1100. && s<waterEnd){
          vec2 uvw=vec2(s*.26,a*25.1327);
          uvw+=.6*sin(uvw.yx+time*.67)+.24*cos(uvw*3.-time*.73);
          vec2 ca=sin(uvw*3.+time*.8)+cos(uvw.yx*2.-time*.6);
          float light=.04/(.04+abs(ca.x+ca.y));
          float film=.023+.18*light;
          alpha*=.38;
          col=(col*alpha+vec3(.06,.85,.77)*film)/(alpha+film);
          alpha+=film;
        }
        gl_FragColor=vec4(col,min(1.,alpha+start)*fade);
        #include <colorspace_fragment>
      }`,
  })
}

// Sweep a faceted titanium profile along the sampled flight frame. Coordinates
// are tangential offset and clearance beyond the wall.
function spines(uniforms) {
  const profile = [
    [-0.255, 0.28],
    [-0.255, 0.14],
    [-0.195, 0.073],
    [-0.159, 0.073],
    [-0.121, 0.123],
    [-0.078, 0.123],
    [-0.058, 0.092],
    [0.058, 0.092],
    [0.078, 0.123],
    [0.121, 0.123],
    [0.159, 0.073],
    [0.195, 0.073],
    [0.255, 0.14],
    [0.255, 0.28],
  ]
  const xyz = [],
    data = [],
    idx = [],
    normals = []
  const strips = [[], [], [], []]
  for (let k = 0; k < 4; k++) {
    const a = (k * TAU) / 4,
      c = Math.cos(a),
      s = Math.sin(a)
    for (let i = 0; i <= N; i++) {
      const h = nodes[i % N]
      // Recess the overhead bus as it passes behind each curved sign.
      const ledger =
        k === 1 &&
        track.planes.some((f) => {
          const s = f === 1 ? 11.5 : f * length
          const d = wrap((length * i) / N - s + length * 0.5) - length * 0.5
          return d >= -21 && d <= 4
        })
      for (let j = 0; j < profile.length; j++) {
        const [x, y] = profile[j]
        normals.push(h.r.x * c + h.u.x * s, h.r.y * c + h.u.y * s, h.r.z * c + h.u.z * s)
        const u = (R + y) * c - x * s,
          v = (R + y) * s + x * c
        const n = xyz.length / 3,
          m = n + profile.length
        xyz.push(h.c.x + h.r.x * u + h.u.x * v, h.c.y + h.r.y * u + h.u.y * v, h.c.z + h.r.z * u + h.u.z * v)
        data.push(i / N, x, ledger ? 0 : 1)
        if (i < N && j + 1 < profile.length) strips[k].push(n, n + 1, m, m, n + 1, m + 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('coat', new T.Float32BufferAttribute(data, 3))
  geo.setAttribute('radial', new T.Float32BufferAttribute(normals, 3))
  const step = (profile.length - 1) * 6
  for (let i = 0; i < N; i++)
    for (const strip of strips) {
      for (let j = 0; j < step; j++) idx.push(strip[i * step + j])
    }
  const setRange = visibleStrip(geo, idx, 160, 160)
  const mat = new T.ShaderMaterial({
    uniforms: { ...uniforms, rift: { value: isRiftTrack() }, lap: { value: length } },
    side: T.DoubleSide,
    transparent: true,
    forceSinglePass: true,
    vertexShader: `
      attribute vec3 coat;
      attribute vec3 radial;
      ${wallGLSL}
      varying vec3 detail;
      varying float range;
      uniform float at,lap;
      void main(){
        float contraction=squeezeAt(coat.x*lap);
        detail=vec3(coat.xy,contraction);
        float d=abs(fract(coat.x-at/lap+.5)-.5)*lap;
        range=coat.z*(1.-smoothstep(86.,154.,d));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position-contraction*radial,1.);
      }`,
    fragmentShader: `
      uniform float time,lap,theme,at;
      uniform vec2 reboot;
      uniform bool rift;
      uniform vec2 openSky;
      uniform vec3 enamel,beam,inlay,tip;
      varying vec3 detail;
      varying float range;
      void main(){
        if(range<.005)discard;
        float sPos=detail.x*lap;
        if(sPos>550. && sPos<${frostEnd()}.) discard;
        if(sPos>350. && sPos<${celestialEnd()}. ) discard;
        if(openSky.y>openSky.x&&sPos>openSky.x&&sPos<openSky.y)discard;
        float u=detail.x*floor(lap/8.+.5);
        float x=abs(detail.y);
        float seam=abs(fract(u+.5)-.5);
        float pulse=fract(detail.x*floor(lap/32.+.5)-time*.56);
        float power=smoothstep(.42,.975,pulse)*(1.-smoothstep(.975,1.,pulse));
        vec3 c=vec3(.014,.034,.074);
        if(x>.195)c=vec3(.09,.16,.28);
        else if(x>.159)c=vec3(.46,.65,.83);
        else if(x>.121)c=vec3(.045,.078,.15);
        if(theme>1.)c=x>.159&&x<.195?inlay:enamel*(x>.195?1.7:.8);
        if(seam<.031)c*=.18;
        if(x<.077)c=mix(mix(beam,tip,power),vec3(1.,.13,.04),smoothstep(.4,4.,detail.z));
        if(seam<.015&&x<.077)c*=.42;
        if(x>.115&&x<.19&&seam>.05&&seam<.13)c=tip;
        float left=openSky.x-sPos;
        if(rift && left>0. && left<180. && x<.077){
          c=mix(c,vec3(1.,.06+.42*power,.01),1.-smoothstep(44.,180.,left));
        }
        float into=sPos-openSky.y;
        if(reboot.x>.5 && into>=0. && into<120. && x<.077){
          float front=max(0.,at-openSky.y)*1.38+12.;
          float bank=floor(into/12.)*12.;
          float live=smoothstep(bank,bank+12.,front);
          vec3 flash=mix(vec3(.2,1.,1.),vec3(1.,.68,.1),reboot.y);
          vec3 powered=mix(c,flash,exp(-abs(front-into)*.1));
          c=mix(mix(vec3(.025,.08,.18),powered,live),c,smoothstep(96.,120.,into));
        }
        gl_FragColor=vec4(c,range);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.syncWall = setRange
  return mesh
}

// One annular extrusion batch per ring type. Small chamfers, split ceramic
// plates, recesses and navigation lights share a single vertex-colour atlas.
function collar(major) {
  const xyz = [],
    rgb = [],
    indices = []
  const ink = 0x101c35,
    steel = 0x344e69,
    alloy = 0x7794ae,
    white = 0xc6def2,
    ice = 0x60faff,
    blue = 0x128bcb,
    amber = 0xffac52
  function arc(mid, span, r, h, z, width, paint, steps = Math.max(1, Math.ceil(span * 18))) {
    const color = new T.Color(paint)
    const start = xyz.length / 3
    for (let j = 0; j <= steps; j++) {
      const a = mid + span * (j / steps - 0.5),
        c = Math.cos(a),
        s = Math.sin(a)
      for (const [y, d] of [
        [r, z - width / 2],
        [r, z + width / 2],
        [r + h, z + width / 2],
        [r + h, z - width / 2],
      ]) {
        xyz.push(c * (R + y), s * (R + y), d)
        rgb.push(color.r, color.g, color.b)
      }
      if (j === steps) break
      const b = start + 4 * j
      for (let f = 0; f < 4; f++) {
        const l = b + f,
          n = b + ((f + 1) % 4)
        indices.push(l, n, l + 4, n, n + 4, l + 4)
      }
    }
    const b = start + 4 * steps
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3, b, b + 2, b + 1, b, b + 3, b + 2)
  }
  const w = major ? 1.45 : 0.78
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8
    // Broken arcs expose the sky between successive load-bearing pylons.
    const m = a + TAU / 16
    arc(m, 0.694, 0.46, 0.27, 0, w, ink)
    for (const sign of [-1, 1]) {
      arc(m, 0.68, 0.49, 0.19, sign * w * 0.53, 0.078, alloy)
      arc(m, 0.643, 0.445, 0.06, sign * w * 0.33, 0.055, blue)
      arc(m + sign * 0.207, 0.175, 0.416, 0.06, 0, w * 0.34, steel)
      arc(m + sign * 0.207, 0.157, 0.4, 0.036, 0, w * 0.12, ice)
      arc(m + sign * 0.115, 0.012, 0.398, 0.06, 0, w * 0.34, white)
      if (major) {
        arc(m, 0.565, 0.94, 0.16, sign * 1.22, 0.17, steel)
        arc(m, 0.535, 0.92, 0.055, sign * 1.31, 0.058, ice)
        arc(m + sign * 0.218, 0.036, 0.55, 0.54, 0, 2.64, alloy)
      }
    }
    arc(m, 0.173, 0.39, 0.14, 0, w * 0.46, steel)
    for (let j = -3; j <= 3; j++)
      arc(m + j * 0.021, 0.012, 0.37, 0.04, 0, j === 0 ? w * 0.38 : w * 0.21, j === 0 ? white : blue)
    const size = (i % 2 === 0 ? 1 : 0.74) * (major ? 1.33 : 1)
    arc(a, 0.133 * size, 0.36, 0.62, 0, 1.62 * size, steel)
    arc(a, 0.105 * size, 0.33, 0.73, 0, 1.77 * size, ink)
    arc(a, 0.065 * size, 0.315, 0.1, 0, 1.37 * size, alloy)
    arc(a, 0.048 * size, 0.3, 0.09, 0, 1.18 * size, ink)
    for (const sign of [-1, 1]) {
      arc(a + sign * 0.046 * size, 0.011 * size, 0.29, 0.13, 0, 1.66 * size, white)
      arc(a + sign * 0.031 * size, 0.008 * size, 0.28, 0.11, 0, 1.04 * size, ice)
      arc(a + sign * 0.067 * size, 0.014, 0.405, 0.2, 0, 1.02 * size, steel)
      arc(a + sign * 0.063 * size, 0.009, 0.37, 0.11, 0.11, 0.37 * size, amber)
      arc(a + sign * 0.036 * size, 0.018, 0.45, 0.49, 0.93 * size, 0.08, blue)
      arc(a + sign * 0.036 * size, 0.012, 0.48, 0.31, 0.978 * size, 0.02, ice)
    }
    if (major) {
      arc(a, 0.069, 1, 0.71, 0, 1.1, steel)
      arc(a, 0.044, 1.22, 0.61, 0, 0.82, ink)
      arc(a, 0.032, 1.29, 0.46, 0.43, 0.06, amber)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(indices)
  return g
}

export function horizonHardware(uniforms, spec) {
  const { at } = uniforms
  const group = new T.Group()
  const spine = spines(uniforms)
  group.add(spine)
  const count = Math.max(4, 4 * Math.round(length / 320))
  const batches = [false, true].map((major) => {
    const frames = []
    for (let i = 0; i < count; i++) {
      if ((i % 4 === 0) !== major) continue
      const s = (length * (i + 0.44)) / count
      if ((s>550 && s<frostEnd()) || (s>350 && s<celestialEnd()) || (track.id==='atlantis-poseidon' && s>2660 && s<2990) || isOpenSky(s) || (isRiftTrack() && Math.abs(s - track.zones[0].s0) < 150)) continue
      if (track.planes.some((f) => Math.abs(wrap(s - f * length + length / 2) - length / 2) < 13)) continue
      const h = frame(s)
      const matrix = new T.Matrix4().makeBasis(h.r, h.u, h.t.clone().negate()).setPosition(h.c)
      frames.push({ s, matrix, iris: Math.abs(s - throat - Math.round((s - throat) / spacing) * spacing) < 16 })
    }
    const geometry = spec.id === 'event-horizon' ? collar(major) : shapedCollar(spec.id, major)
    const material = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexColors: true,
      vertexShader: `
        uniform float theme,time;
        varying vec3 paint;
        varying vec3 eye;
        void main(){
          vec3 local=position;
          if(theme==2.){float a=time*.14;local.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*local.xy;}
          vec4 p=modelViewMatrix*instanceMatrix*vec4(local,1.);
          paint=color;
          eye=-p.xyz;
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader: `
        varying vec3 paint;
        varying vec3 eye;
        void main(){
          vec3 normal=normalize(cross(dFdx(eye),dFdy(eye)));
          float key=.61+.48*max(0.,dot(normal,normalize(vec3(.48,.76,.42))));
          float edge=pow(1.-abs(dot(normal,normalize(eye))),3.);
          vec3 c=paint.g>.8||paint.r>.9?paint:paint*key+vec3(.055,.09,.14)*edge;
          float fade=1.-smoothstep(115.,184.,length(eye));
          if(fade<.005) discard;
          gl_FragColor=vec4(c,fade);
          #include <colorspace_fragment>
        }`,
    })
    const mesh = new T.InstancedMesh(geometry, material, frames.length)
    mesh.frustumCulled = false
    group.add(mesh)
    return { mesh, frames }
  })
  return {
    group,
    update(g) {
      spine.syncWall(at.value)
      for (const { mesh, frames } of batches) {
        let n = 0
        const useSqueeze = g.combat || (g.rules ?? 1) >= 2
        for (const f of frames) {
          if (useSqueeze && f.iris) continue
          const ds = wrap(f.s - at.value + length * 0.5) - length * 0.5
          if (ds >= -52 && ds <= 205) mesh.setMatrixAt(n++, f.matrix)
        }
        mesh.count = n
        if (n) mesh.instanceMatrix.needsUpdate = true
      }
    },
    dispose() {
      group.removeFromParent()
      for (const m of group.children) {
        m.geometry.dispose()
        m.material.dispose()
        if (m.isInstancedMesh) m.dispose()
      }
    },
  }
}
