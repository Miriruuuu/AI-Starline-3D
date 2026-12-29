import * as THREE from 'three'

/**
 * Procedural truncated-icosahedron energy soccer ball (12 pentagons + 20 hexagons)
 * injected into MeshStandardMaterial for full PBR lighting, shadows, zero polar distortion,
 * and speed-driven HDR glowing seams.
 */
export function createEnergyBallMaterial() {
  const uniforms = { uLowGravity: { value: 0 }, uSkill: { value: 0 }, uSpeed: { value: 0 }, uTime: { value: 0 }, uDoom: { value: 0 } } // uSpeed = ballSpeed / 34 in [0, 1]
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.32,
    metalness: 0.06,
    emissive: 0xffffff,
  })

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObjN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjN = normalize(position);')

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        varying vec3 vObjN;
        uniform float uLowGravity;
        uniform float uSpeed;
        uniform float uTime;
        uniform float uDoom;
        uniform float uSkill;
        const float PHI = 1.6180339887;
        const float IPHI = 0.6180339887;
        const vec3 C[32] = vec3[32](
          // 12 pentagon centers (icosahedron vertices)
          vec3(0, 1, PHI), vec3(0, -1, PHI), vec3(0, 1, -PHI), vec3(0, -1, -PHI),
          vec3(1, PHI, 0), vec3(-1, PHI, 0), vec3(1, -PHI, 0), vec3(-1, -PHI, 0),
          vec3(PHI, 0, 1), vec3(-PHI, 0, 1), vec3(PHI, 0, -1), vec3(-PHI, 0, -1),
          // 20 hexagon centers (dodecahedron vertices)
          vec3(1, 1, 1), vec3(1, 1, -1), vec3(1, -1, 1), vec3(1, -1, -1),
          vec3(-1, 1, 1), vec3(-1, 1, -1), vec3(-1, -1, 1), vec3(-1, -1, -1),
          vec3(IPHI, 0, PHI), vec3(-IPHI, 0, PHI), vec3(IPHI, 0, -PHI), vec3(-IPHI, 0, -PHI),
          vec3(0, PHI, IPHI), vec3(0, -PHI, IPHI), vec3(0, PHI, -IPHI), vec3(0, -PHI, -IPHI),
          vec3(PHI, IPHI, 0), vec3(-PHI, IPHI, 0), vec3(PHI, -IPHI, 0), vec3(-PHI, -IPHI, 0)
        );`,
      )
      .replace(
        '#include <map_fragment>',
        /* glsl */ `
        vec3 bn = normalize(vObjN);
        float d1 = -2.0, d2 = -2.0; int bi = 0;
        for (int i = 0; i < 32; i++) {
          float d = dot(bn, normalize(C[i]));
          if (d > d1) { d2 = d1; d1 = d; bi = i; }
          else if (d > d2) { d2 = d; }
        }
        bool isPent = bi < 12;
        float bevel = 1.-smoothstep(.002,.028,d1-d2);
        float seam = 1.-smoothstep(.001,.014,d1-d2);
        // Moulded leather grain fades below the pixel footprint.
        vec3 pores = bn*360.;
        float grain = sin(pores.x)*sin(pores.y)*sin(pores.z)
                    * (1.-smoothstep(.65,3.1,length(fwidth(pores))));
        float emboss = .0009*grain-.016*bevel;
        float ring = isPent ? 1.0 - smoothstep(0.0, 0.012, abs(d1 - 0.975)) : 0.0;
        vec3 panel = isPent ? vec3(0.075, 0.13, 0.25) : vec3(0.93, 0.95, 0.97);
        float isRedFire = smoothstep(0.4, 0.6, uDoom) * (1.0 - smoothstep(1.4, 1.6, uDoom));
        float isBlueFire = smoothstep(1.4, 1.6, uDoom);
        vec3 redPanel = isPent ? vec3(0.32, 0.05, 0.02) : vec3(1.0, 0.42, 0.08);
        vec3 bluePanel = isPent ? vec3(0.03, 0.14, 0.38) : vec3(0.22, 0.78, 1.0);
        panel = mix(panel, redPanel, isRedFire);
        panel = mix(panel, bluePanel, isBlueFire);
        diffuseColor.rgb *= mix(panel * (1.+.055*grain-.26*bevel), vec3(.02,.034,.058),seam);
        vec3 seamCol = mix(vec3(0.35, 0.85, 1.0), vec3(1.0, 0.65, 0.2), smoothstep(0.76, 0.95, uSpeed));
        seamCol = mix(seamCol, vec3(1.0, 0.78, 0.22), isRedFire);
        seamCol = mix(seamCol, vec3(0.55, 0.92, 1.0), isBlueFire);
        float glowK = mix(0.24, 3.4, smoothstep(0.2, 0.95, uSpeed));
        vec3 ballGlow = seamCol * seam * glowK + seamCol * ring * smoothstep(0.7, 0.95, uSpeed) * 3.0;
        ballGlow += vec3(1.0, 0.36, 0.04) * isRedFire * (isPent ? 0.55 : 1.15);
        ballGlow += vec3(0.16, 0.68, 1.0) * isBlueFire * (isPent ? 0.55 : 1.15);
        `,
      )
      .replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        roughnessFactor = clamp(.46+grain*.11+bevel*.22, .25, .86);
      `)
      .replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition);
        vec3 sx=cross(dy,normal), sy=cross(normal,dx);
        float det=dot(dx,sx);
        vec3 slope=sx*dFdx(emboss)+sy*dFdy(emboss);
        normal=normalize(normal-sign(det)*slope/max(abs(det),1.e-8));
      `)
      .replace('#include <emissivemap_fragment>', `
        if(uSkill>.5){
          float flow=dot(bn,vec3(4.,9.,6.))*2.-uTime*6.;
          float pattern=uSkill<1.5 ? cos(32.*abs(bn.y)) : uSkill<2.5 ?
            sin(atan(bn.x,bn.z)*4.+bn.y*12.-uTime*9.) : uSkill<3.5 ?
            cos(45.*(d1-d2)-uTime*8.) : uSkill<4.5 ? sin(flow+sin(bn.z*15.+uTime*6.)) : cos(bn.y*27.-uTime*8.);
          vec3 hue=uSkill<1.5 ? vec3(.14,1.,1.) : uSkill<3.5 ? vec3(.62,.17,1.) : seamCol;
          ballGlow+=hue*(.5*seam + .85*smoothstep(.91,1.,pattern));
        }
        float rim = pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.4);
        ballGlow += uLowGravity * rim * mix(vec3(.45,.17,1.),vec3(.04,.88,1.),normal.y*.5+.5);
        totalEmissiveRadiance = ballGlow;
      `)
  }
  return { material: mat, uniforms }
}

/**
 * Camera-facing ribbon trail replacing 1px THREE.Line.
 * Scales width and HDR color dynamically with ball speed.
 */
export class RibbonTrail {
  readonly mesh: THREE.Mesh
  private readonly pts: THREE.Vector3[] = []
  private readonly geo = new THREE.BufferGeometry()
  private readonly posArr: Float32Array
  private readonly alphaArr: Float32Array
  private readonly mat: THREE.ShaderMaterial

  constructor(private readonly maxPts = 26) {
    this.posArr = new Float32Array(maxPts * 2 * 3)
    this.alphaArr = new Float32Array(maxPts * 2)
    const idx: number[] = []
    for (let i = 0; i < maxPts - 1; i++) {
      const b = i * 2
      idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2)
    }
    this.geo.setIndex(idx)
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.posArr, 3))
    this.geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphaArr, 1))

    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(0x7dd3fc) },
        uBoost: { value: 1.5 },
      },
      vertexShader: /* glsl */ `
        attribute float aAlpha;
        varying float vA;
        void main() {
          vA = aAlpha;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uBoost;
        varying float vA;
        void main() {
          gl_FragColor = vec4(uColor * uBoost * vA, vA);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    })
    this.mesh = new THREE.Mesh(this.geo, this.mat)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 3
  }

  clear() {
    this.pts.length = 0
    this.alphaArr.fill(0)
    this.geo.attributes.aAlpha.needsUpdate = true
  }

  update(
    ballPos: THREE.Vector3,
    speed: number,
    camera: THREE.Camera,
    playing: boolean,
    fireMode: 'none' | 'red' | 'blue' | 'emerald' | 'violet' = 'none',
  ) {
    const isSpecial = fireMode !== 'none'
    if (playing) {
      if (speed > 8 || isSpecial) {
        // Guard against teleports (kickoff resets) creating giant stretched ribbons
        if (this.pts.length > 0 && this.pts[0].distanceToSquared(ballPos) > 64) {
          this.pts.length = 0
        }
        this.pts.unshift(ballPos.clone())
      } else if (this.pts.length) {
        this.pts.pop()
      }
      if (this.pts.length > this.maxPts) this.pts.length = this.maxPts
    }

    const width =
      fireMode === 'red' || fireMode === 'blue'
        ? 2.15
        : fireMode === 'violet'
          ? 1.95
          : fireMode === 'emerald'
            ? 1.75
            : speed > 26
              ? 1.6
              : speed > 18
                ? 1.1
                : 0.55
    const colHex =
      fireMode === 'red'
        ? 0xf97316
        : fireMode === 'blue'
          ? 0x38bdf8
          : fireMode === 'violet'
            ? 0xa855f7
            : fireMode === 'emerald'
              ? 0x34d399
              : speed > 26
                ? 0xfbbf24
                : speed > 18
                  ? 0x38bdf8
                  : 0xe0f2fe
    this.mat.uniforms.uColor.value.set(colHex)
    this.mat.uniforms.uBoost.value = isSpecial ? 2.15 : speed > 26 ? 2.6 : 1.55

    const camPos = camera.getWorldPosition(new THREE.Vector3())
    const n = this.pts.length
    const side = new THREE.Vector3()
    const tangent = new THREE.Vector3()
    const toCam = new THREE.Vector3()

    for (let i = 0; i < this.maxPts; i++) {
      const p = this.pts[Math.min(i, n - 1)] ?? ballPos
      const q = this.pts[Math.min(i + 1, n - 1)] ?? p
      tangent.subVectors(p, q)
      if (tangent.lengthSq() < 1e-6) tangent.set(1, 0, 0)
      toCam.subVectors(camPos, p)
      side.crossVectors(tangent, toCam)
      if (side.lengthSq() < 1e-6) side.set(0, 1, 0)
      else side.normalize()

      const k = n > 1 ? i / (n - 1) : 1
      const w = width * (1 - k) * 0.5
      this.posArr.set([p.x + side.x * w, p.y + side.y * w, p.z + side.z * w], i * 6)
      this.posArr.set([p.x - side.x * w, p.y - side.y * w, p.z - side.z * w], i * 6 + 3)
      const a = i < n ? Math.pow(1 - k, 1.6) * 0.85 : 0
      this.alphaArr[i * 2] = a
      this.alphaArr[i * 2 + 1] = a
    }
    this.geo.attributes.position.needsUpdate = true
    this.geo.attributes.aAlpha.needsUpdate = true
  }

  dispose() {
    this.geo.dispose()
    this.mat.dispose()
  }
}

/**
 * Exact future landing point lookup from replay frames (including post-bounce trajectories!).
 */
export function findLandingPoint(
  frames: { b: (number | undefined)[] }[],
  fromIdx: number,
  ballRadius: number,
  maxLookahead = 70,
): { pos: THREE.Vector3; ticksLeft: number } | null {
  const cur = frames[fromIdx]?.b
  if (!cur || (cur[2] ?? 0) < ballRadius + 1.0) return null
  for (let i = fromIdx + 1; i < Math.min(frames.length, fromIdx + maxLookahead); i++) {
    const b = frames[i].b
    if ((b[2] ?? 0) <= ballRadius + 0.12) {
      return {
        pos: new THREE.Vector3(b[0] ?? 0, 0.055, -(b[1] ?? 0)),
        ticksLeft: i - fromIdx,
      }
    }
  }
  return null
}

/**
 * Soft radial ground contact shadow texture beneath the giant ball.
 */
export function createSoftShadowTexture(): THREE.CanvasTexture {
  const S = 128
  const c = document.createElement('canvas')
  c.width = S
  c.height = S
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2)
  g.addColorStop(0, 'rgba(0, 0, 0, 0.72)')
  g.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)')
  g.addColorStop(1, 'rgba(0, 0, 0, 0.0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, S, S)
  return new THREE.CanvasTexture(c)
}

/**
 * Dashed target ring texture for the exact aerial landing point marker.
 */
export function createLandingRingTexture(): THREE.CanvasTexture {
  const S = 256
  const c = document.createElement('canvas')
  c.width = S
  c.height = S
  const ctx = c.getContext('2d')!
  ctx.clearRect(0, 0, S, S)
  ctx.strokeStyle = '#fde047'
  ctx.lineWidth = 10
  ctx.setLineDash([22, 16])
  ctx.beginPath()
  ctx.arc(S / 2, S / 2, S * 0.42, 0, Math.PI * 2)
  ctx.stroke()

  ctx.setLineDash([])
  ctx.fillStyle = 'rgba(253, 224, 71, 0.75)'
  ctx.beginPath()
  ctx.arc(S / 2, S / 2, 9, 0, Math.PI * 2)
  ctx.fill()

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
