import * as THREE from 'three'

export interface VoxPartData {
  pivot: [number, number, number]
  outline?: boolean
  voxels: [number, number, number, string][]
  paint?: [number, number, number, number, string][]
  slabs?: [number, number, number, number, number, number, string][]
}

export type TailAnimMode = 'sway' | 'spin_z' | 'flap' | 'float'
export type WeaponStyleId =
  | 'star'
  | 'storm'
  | 'flame'
  | 'thunder'
  | 'frost'
  | 'gravity'
  | 'earth'
  | 'enhance'
  | 'sky'
  | 'water'

export const VALID_WEAPON_STYLES: ReadonlySet<string> = new Set<WeaponStyleId>([
  'star',
  'storm',
  'flame',
  'thunder',
  'frost',
  'gravity',
  'earth',
  'enhance',
  'sky',
  'water',
])

export interface VoxCharacterData {
  key: string
  unit: number
  hz: number
  scale?: number
  arm_len?: number
  hair_swing?: number
  tail_rest?: number
  tailAnim?: TailAnimMode
  weaponStyle?: WeaponStyleId
  palette?: Record<string, string>
  parts: Record<string, VoxPartData>
}

const DIRS: [number, number, number][] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
]

const QUAD: [number, number, number][][] = [
  [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]],
  [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]],
  [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]],
  [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]],
  [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]],
  [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]],
]

const OUTLINE_COLOR = new THREE.Color('#2E2238')

/**
 * Right-handed mapping from voxel local coordinates (front = -Y, up = +Z, char-left = +X)
 * into Three.js character local space (front = +X, up = +Y, char-left = -Z).
 */
export function mapVoxelToThree(x: number, y: number, z: number): [number, number, number] {
  return [-y, z, -x]
}

const colorCache = new Map<string, THREE.Color>()
function getColor(hex: string): THREE.Color {
  let c = colorCache.get(hex)
  if (!c) {
    c = new THREE.Color(hex)
    colorCache.set(hex, c)
  }
  return c
}

export interface BuiltPartGeom {
  geom: THREE.BufferGeometry
  outline: THREE.BufferGeometry | null
}

/**
 * Face-culled voxel + slab geometry builder with optional inverted-hull dark outline shell.
 */
export function buildVoxelPartGeometry(
  part: VoxPartData,
  unit: number,
  outlineWidth = 0.013,
): BuiltPartGeom {
  const vox = new Map<string, string>()
  for (const v of part.voxels || []) {
    vox.set(`${v[0]},${v[1]},${v[2]}`, v[3])
  }
  const paint = new Map<string, string>()
  for (const p of part.paint || []) {
    paint.set(`${p[0]},${p[1]},${p[2]},${p[3]}`, p[4])
  }

  const [px, py, pz] = part.pivot
  const P: number[] = []
  const N: number[] = []
  const C: number[] = []
  const corners: [[number, number, number][], THREE.Color][] = []
  const cornerDirs = new Map<string, Set<number>>()

  const va = new THREE.Vector3()
  const vb = new THREE.Vector3()
  const vc = new THREE.Vector3()
  const vn = new THREE.Vector3()

  const emitQuad = (pts: [number, number, number][], dirIdx: number, col: THREE.Color) => {
    const n = mapVoxelToThree(...DIRS[dirIdx])
    const q = pts.map((p) => mapVoxelToThree((p[0] - px) * unit, (p[1] - py) * unit, (p[2] - pz) * unit))
    va.set(...q[0])
    vb.set(...q[1]).sub(va)
    vc.set(...q[2]).sub(va)
    const order = vb.cross(vc).dot(vn.set(...n)) >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]
    for (const i of order) {
      P.push(...q[i])
      N.push(...n)
      C.push(col.r, col.g, col.b)
    }
  }

  const wantOutline = part.outline !== false && outlineWidth > 0

  for (const [k, hex] of vox) {
    const [x, y, z] = k.split(',').map(Number)
    for (let d = 0; d < 6; d++) {
      const D = DIRS[d]
      if (vox.has(`${x + D[0]},${y + D[1]},${z + D[2]}`)) continue
      const col = getColor(paint.get(`${k},${d}`) || hex)
      const pts = QUAD[d].map((o): [number, number, number] => [x + o[0], y + o[1], z + o[2]])
      emitQuad(pts, d, col)
      if (wantOutline) {
        corners.push([pts, col])
        for (const pt of pts) {
          const pk = `${pt[0]},${pt[1]},${pt[2]}`
          let s = cornerDirs.get(pk)
          if (!s) {
            s = new Set<number>()
            cornerDirs.set(pk, s)
          }
          s.add(d)
        }
      }
    }
  }

  const SLAB_EPS = 0.015
  const hasVoxels = vox.size > 0
  const isInt = (v: number) => Math.abs(v - Math.round(v)) < 1e-5
  for (const slab of part.slabs || []) {
    const [rx0, rx1, ry0, ry1, rz0, rz1, hex] = slab
    // Nudge exact-integer slab bounds slightly outward so decorative overlays (e.g. shoe soles at z=0)
    // never Z-fight with coplanar integer voxel faces.
    const x0 = hasVoxels && isInt(rx0) ? rx0 - SLAB_EPS : rx0
    const x1 = hasVoxels && isInt(rx1) ? rx1 + SLAB_EPS : rx1
    const y0 = hasVoxels && isInt(ry0) ? ry0 - SLAB_EPS : ry0
    const y1 = hasVoxels && isInt(ry1) ? ry1 + SLAB_EPS : ry1
    const z0 = hasVoxels && isInt(rz0) ? rz0 - SLAB_EPS : rz0
    const z1 = hasVoxels && isInt(rz1) ? rz1 + SLAB_EPS : rz1
    const col = getColor(hex)
    for (let d = 0; d < 6; d++) {
      const pts = QUAD[d].map(
        (o): [number, number, number] => [o[0] ? x1 : x0, o[1] ? y1 : y0, o[2] ? z1 : z0],
      )
      emitQuad(pts, d, col)
    }
  }

  const geom = new THREE.BufferGeometry()
  geom.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3))
  geom.setAttribute('color', new THREE.Float32BufferAttribute(C, 3))

  let outline: THREE.BufferGeometry | null = null
  if (wantOutline && corners.length > 0) {
    const OP: number[] = []
    const OC: number[] = []
    for (const [pts, fc] of corners) {
      const q = pts.map((p) => {
        const s = cornerDirs.get(`${p[0]},${p[1]},${p[2]}`)!
        let ox = 0
        let oy = 0
        let oz = 0
        for (const dd of s) {
          ox += DIRS[dd][0]
          oy += DIRS[dd][1]
          oz += DIRS[dd][2]
        }
        ox = Math.max(-1, Math.min(1, ox))
        oy = Math.max(-1, Math.min(1, oy))
        oz = Math.max(-1, Math.min(1, oz))
        return mapVoxelToThree(
          (p[0] - px) * unit + ox * outlineWidth,
          (p[1] - py) * unit + oy * outlineWidth,
          (p[2] - pz) * unit + oz * outlineWidth,
        )
      })
      const r = fc.r * 0.2 + OUTLINE_COLOR.r * 0.8
      const g = fc.g * 0.2 + OUTLINE_COLOR.g * 0.8
      const b = fc.b * 0.2 + OUTLINE_COLOR.b * 0.8
      // Ensure consistent winding for BackSide rendering
      va.set(...q[0])
      vb.set(...q[1]).sub(va)
      vc.set(...q[2]).sub(va)
      const order = [0, 1, 2, 0, 2, 3]
      for (const i of order) {
        OP.push(...q[i])
        OC.push(r, g, b)
      }
    }
    outline = new THREE.BufferGeometry()
    outline.setAttribute('position', new THREE.Float32BufferAttribute(OP, 3))
    outline.setAttribute('color', new THREE.Float32BufferAttribute(OC, 3))
  }

  return { geom, outline }
}

/**
 * Custom Lambert/Basic material with vertex colors, soft self-emissive glow,
 * and uTint uniform (alpha < 1 flashes bright white on damage hit).
 */
export function createVoxelMaterial(emissiveFactor = 0.16, isOutline = false): THREE.Material {
  const mat = isOutline
    ? new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })
    : new THREE.MeshLambertMaterial({ vertexColors: true })

  const uTint = { value: new THREE.Vector4(1, 1, 1, 1) }
  const uRimGlow = { value: new THREE.Vector4(0.4, 0.9, 1.0, 0.0) } // rgb = glow color, a = 0..1 intensity
  mat.userData.uTint = uTint
  mat.userData.uRimGlow = uRimGlow
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTint = uTint
    shader.uniforms.uRimGlow = uRimGlow
    if (isOutline) {
      shader.fragmentShader =
        'uniform vec4 uTint;\nuniform vec4 uRimGlow;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           diffuseColor.rgb = mix(diffuseColor.rgb * uTint.rgb, vec3(1.0), clamp(1.0 - uTint.a, 0.0, 1.0));
           diffuseColor.rgb = mix(diffuseColor.rgb, uRimGlow.rgb * 2.15, clamp(uRimGlow.a, 0.0, 1.0));`,
        )
    } else {
      shader.fragmentShader =
        'uniform vec4 uTint;\nuniform vec4 uRimGlow;\n' +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
             diffuseColor.rgb = mix(diffuseColor.rgb * uTint.rgb, vec3(1.0), clamp(1.0 - uTint.a, 0.0, 1.0));`,
          )
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
             totalEmissiveRadiance += diffuseColor.rgb * ${emissiveFactor.toFixed(3)};
             if (uRimGlow.a > 0.005) {
               vec3 rimN = normalize(normal);
               vec3 rimV = normalize(vViewPosition);
               float fresnel = pow(1.0 - clamp(abs(dot(rimN, rimV)), 0.0, 1.0), 2.1);
               totalEmissiveRadiance += uRimGlow.rgb * (fresnel * 1.35 + 0.14) * uRimGlow.a;
             }`,
          )
    }
  }
  mat.customProgramCacheKey = () => `vox_tint_rim_${emissiveFactor}_${isOutline ? 'o' : 'm'}`
  return mat
}

/**
 * Builds a charming jaunty mini voxel Wizard Hat matching the character's theme color.
 */
export function buildWizardHatPart(primaryHex: string, accentHex: string): VoxPartData {
  const voxels: [number, number, number, string][] = []
  const brimColor = new THREE.Color(primaryHex).lerp(new THREE.Color('#27203B'), 0.48).getStyle()
  const crownColor = new THREE.Color(primaryHex).lerp(new THREE.Color('#1E1B33'), 0.35).getStyle()
  const bandColor = accentHex

  // Wide chamfered brim (z = 0)
  for (let x = -4; x <= 3; x++) {
    for (let y = -4; y <= 3; y++) {
      const corner = (x === -4 || x === 3) && (y === -4 || y === 3)
      if (corner) continue
      voxels.push([x, y, 0, brimColor])
    }
  }
  // Glowing band (z = 1)
  for (let x = -2; x <= 1; x++) {
    for (let y = -2; y <= 1; y++) {
      voxels.push([x, y, 1, bandColor])
    }
  }
  // Lower cone (z = 2..3)
  for (let x = -2; x <= 1; x++) {
    for (let y = -2; y <= 1; y++) {
      if ((x === -2 || x === 1) && (y === -2 || y === 1)) continue
      voxels.push([x, y, 2, crownColor])
    }
  }
  for (let x = -1; x <= 0; x++) {
    for (let y = -1; y <= 0; y++) {
      voxels.push([x, y, 3, crownColor])
      voxels.push([x, y, 4, crownColor])
    }
  }
  // Bent wizard tip leaning slightly back (+y)
  voxels.push([-1, 0, 5, crownColor], [0, 0, 5, crownColor])
  voxels.push([0, 1, 6, accentHex])

  return {
    pivot: [0, 0, 0],
    outline: true,
    voxels,
    paint: [],
    slabs: [],
  }
}

/**
 * Builds 4 distinct anime-mage voxel Magic Staves (Star-Crown, Crescent Moon, Sun-Wing, Arcane Spire).
 * Grip sits at voxel (0, 0, 0); shaft extends along +Z (mapped to Three.js +Y) up to z=11..14,
 * leaving a socket at the tip for an animated HDR glowing crystal core!
 */
export function buildMagicStaffPart(
  styleSpec: number | WeaponStyleId,
  primaryHex: string,
  accentHex = '#FDE047',
): { part: VoxPartData; gemTipZ: number } {
  const voxels: [number, number, number, string][] = []
  const gold = accentHex
  const trim = new THREE.Color(primaryHex).lerp(new THREE.Color('#FFFFFF'), 0.22).getStyle()
  const deep = new THREE.Color(primaryHex).multiplyScalar(0.55).getStyle()

  let gemTipZ = 12.2

  if (typeof styleSpec === 'string') {
    if (styleSpec === 'star') {
      // Star Astrolabe Staff: gleaming ivory/gold shaft + intersecting dual astral rings
      const shaft = '#E2E8F0'
      voxels.push([0, 0, -5, gold])
      for (let z = -4; z <= 8; z++) {
        voxels.push([0, 0, z, z % 3 === 0 ? gold : shaft])
      }
      voxels.push([0, 0, 9, gold], [0, -1, 9, gold], [0, 1, 9, gold])
      voxels.push(
        [0, -2, 10, gold], [0, 2, 10, gold], [-2, 0, 10, '#38BDF8'], [2, 0, 10, '#38BDF8'],
        [0, -3, 11, '#FDE047'], [0, 3, 11, '#FDE047'], [-2, 0, 11, gold], [2, 0, 11, gold],
        [0, -3, 12, gold], [0, 3, 12, gold], [-2, 0, 12, '#38BDF8'], [2, 0, 12, '#38BDF8'],
        [0, -2, 13, '#FDE047'], [0, 2, 13, '#FDE047'], [-1, 0, 13, gold], [1, 0, 13, gold],
        [0, -1, 14, gold], [0, 1, 14, gold], [0, 0, 15, '#FDE047'],
      )
      gemTipZ = 12.0
    } else if (styleSpec === 'storm') {
      // Gale Wing Staff: pale wind-wood shaft + sweeping emerald twin feathers
      const shaft = '#D1FAE5'
      const wood = '#065F46'
      voxels.push([0, 0, -5, '#34D399'])
      for (let z = -4; z <= 8; z++) {
        voxels.push([0, 0, z, z % 2 === 0 ? wood : shaft])
      }
      voxels.push(
        [0, 0, 9, '#FDE047'], [-1, 0, 9, '#34D399'], [1, 0, 9, '#34D399'],
        [-2, 0, 10, '#6EE7B7'], [2, 0, 10, '#6EE7B7'],
        [-3, 0, 11, '#A7F3D0'], [3, 0, 11, '#A7F3D0'],
        [-3, 0, 12, '#34D399'], [3, 0, 12, '#34D399'],
        [-2, 0, 13, '#ECFDF5'], [2, 0, 13, '#ECFDF5'],
        [-1, 0, 14, '#A7F3D0'], [1, 0, 14, '#A7F3D0'],
        [0, 0, 15, '#ECFDF5'],
      )
      gemTipZ = 11.6
    } else if (styleSpec === 'flame') {
      // Inferno Brazier Torch: obsidian iron shaft + flared iron fire-bowl + blazing flame crown
      const iron = '#27272A'
      const ironHi = '#52525B'
      voxels.push([0, 0, -5, '#F97316'])
      for (let z = -4; z <= 8; z++) {
        voxels.push([0, 0, z, z % 3 === 0 ? ironHi : iron])
      }
      // Brazier bowl
      voxels.push(
        [0, 0, 9, iron], [-1, 0, 9, iron], [1, 0, 9, iron], [0, -1, 9, iron], [0, 1, 9, iron],
        [-2, 0, 10, ironHi], [2, 0, 10, ironHi], [0, -2, 10, ironHi], [0, 2, 10, ironHi],
        [-1, -1, 10, iron], [1, -1, 10, iron], [-1, 1, 10, iron], [1, 1, 10, iron],
        // Flame tongues
        [-1, 0, 11, '#EF4444'], [1, 0, 11, '#EF4444'], [0, -1, 11, '#F97316'], [0, 1, 11, '#F97316'],
        [-1, 0, 12, '#F97316'], [1, 0, 12, '#F97316'], [0, -1, 13, '#FDE047'], [0, 1, 13, '#FDE047'],
        [0, 0, 14, '#FEF08A'],
      )
      gemTipZ = 12.2
    } else if (styleSpec === 'thunder') {
      // Stormcaller Twin-Prong Trident: dark steel shaft + forked lightning prongs
      const steel = '#1E1B4B'
      const arc = '#C084FC'
      voxels.push([0, 0, -5, '#FDE047'])
      for (let z = -4; z <= 8; z++) {
        voxels.push([0, 0, z, z % 3 === 0 ? '#4338CA' : steel])
      }
      voxels.push(
        [0, 0, 9, '#FDE047'], [0, -1, 9, '#FDE047'], [0, 1, 9, '#FDE047'],
        [0, -2, 10, '#FDE047'], [0, 2, 10, '#FDE047'],
        [0, -2, 11, arc], [0, 2, 11, arc],
        [0, -3, 12, '#FDE047'], [0, 3, 12, '#FDE047'],
        [0, -2, 13, '#FDE047'], [0, 2, 13, '#FDE047'],
        [0, -2, 14, '#FEF08A'], [0, 2, 14, '#FEF08A'],
        [0, -1, 15, '#FFFFFF'], [0, 1, 15, '#FFFFFF'],
      )
      gemTipZ = 12.0
    } else if (styleSpec === 'frost') {
      // Glacial Crystal Lance: silver-ice shaft + snowflake crossguard + tall crystalline spearhead
      const silver = '#CBD5E1'
      const ice = '#38BDF8'
      const iceHi = '#E0F2FE'
      voxels.push([0, 0, -5, ice])
      for (let z = -4; z <= 8; z++) {
        voxels.push([0, 0, z, z % 3 === 0 ? '#64748B' : silver])
      }
      // Snowflake guard + diamond crystal spear
      voxels.push(
        [0, 0, 9, iceHi], [-1, 0, 9, ice], [1, 0, 9, ice], [0, -1, 9, ice], [0, 1, 9, ice],
        [-2, 0, 10, iceHi], [2, 0, 10, iceHi],
        [0, -1, 10, iceHi], [0, 1, 10, iceHi],
        [0, -1, 11, ice], [0, 1, 11, ice], [-1, 0, 11, iceHi], [1, 0, 11, iceHi],
        [0, -1, 12, iceHi], [0, 1, 12, iceHi],
        [0, 0, 13, ice], [0, 0, 14, iceHi], [0, 0, 15, '#FFFFFF'], [0, 0, 16, '#FFFFFF'],
      )
      gemTipZ = 11.4
    } else if (styleSpec === 'gravity') {
      // Singularity Crescent Staff: void-black shaft + sweeping purple crescent embracing a dark core
      const voidCol = '#18181B'
      const viol = '#7C3AED'
      const violHi = '#C4B5FD'
      voxels.push([0, 0, -5, viol])
      for (let z = -4; z <= 8; z++) {
        voxels.push([0, 0, z, z % 3 === 0 ? '#3B0764' : voidCol])
      }
      voxels.push(
        [0, 0, 9, gold], [0, 1, 9, viol],
        [0, 2, 10, viol], [0, 3, 11, violHi], [0, 3, 12, viol],
        [0, 3, 13, violHi], [0, 2, 14, viol], [0, 1, 15, violHi],
        [0, 0, 15, gold], [0, -1, 14, violHi], [0, -1, 9, viol],
      )
      gemTipZ = 12.1
    } else if (styleSpec === 'earth') {
      // Runic Monolith Warhammer: thick hardwood handle + massive 3x5x3 boulder hammerhead with gold runes
      const handle = '#78350F'
      const stone = '#92400E'
      const stoneHi = '#D97706'
      const stoneDk = '#451A03'
      voxels.push([0, 0, -5, gold])
      for (let z = -4; z <= 9; z++) {
        voxels.push([0, 0, z, z % 2 === 0 ? handle : '#92400E'])
      }
      // Heavy rectangular hammer head centered at z=11..13, y=-2..2, x=-1..1
      for (let x = -1; x <= 1; x++) {
        for (let y = -2; y <= 2; y++) {
          for (let z = 10; z <= 12; z++) {
            const isBand = y === 0
            const isEdge = Math.abs(y) === 2
            const c = isBand ? gold : isEdge ? stoneDk : z === 12 ? stoneHi : stone
            voxels.push([x, y, z, c])
          }
        }
      }
      voxels.push([0, 0, 13, gold])
      gemTipZ = 13.8
    } else if (styleSpec === 'sky') {
      // 'sky': Celestial Winged Sky Staff (pearl-silver shaft + twin cyan-white angel wings + floating wind crystal)
      const shaft = '#E2E8F0'
      const skyWing = '#7DD3FC'
      const feather = '#F8FAFC'
      const core = '#38BDF8'
      voxels.push([0, 0, -5, gold])
      for (let z = -4; z <= 9; z++) {
        voxels.push([0, 0, z, z % 4 === 0 ? gold : shaft])
      }
      // Twin swept sky-wings & gleaming crown
      voxels.push(
        [0, 0, 10, gold], [-1, 0, 10, gold], [1, 0, 10, gold],
        [0, -1, 10, skyWing], [0, 1, 10, skyWing],
        [0, -2, 11, skyWing], [0, 2, 11, skyWing],
        [0, -3, 12, feather], [0, 3, 12, feather],
        [0, -4, 13, feather], [0, 4, 13, feather],
        [0, -2, 12, feather], [0, 2, 12, feather],
        [0, -3, 13, skyWing], [0, 3, 13, skyWing],
        [0, 0, 12, core], [0, 0, 13, '#FFFFFF'],
        [-1, 0, 12, skyWing], [1, 0, 12, skyWing],
      )
      gemTipZ = 12.6
    } else if (styleSpec === 'water') {
      // 'water': Tidal Pearl Trident / Staff (deep-ocean cerulean shaft + wave crescent + floating aqua orb)
      const shaft = '#0369A1'
      const wave = '#0EA5E9'
      const foam = '#BAE6FD'
      const pearl = '#E0F2FE'
      voxels.push([0, 0, -5, '#7DD3FC'])
      for (let z = -4; z <= 9; z++) {
        voxels.push([0, 0, z, z % 3 === 0 ? '#38BDF8' : shaft])
      }
      // Sweeping ocean wave crescent + glowing water pearl
      voxels.push(
        [0, 0, 10, wave], [0, -1, 10, wave], [0, 1, 10, wave],
        [0, -2, 11, wave], [0, 2, 11, wave],
        [0, -3, 12, foam], [0, 3, 12, foam],
        [0, -2, 13, foam], [0, 2, 13, foam],
        [0, -1, 14, foam], [0, 1, 14, foam],
        [0, 0, 12, '#38BDF8'], [0, 0, 13, pearl],
        [-1, 0, 12, '#38BDF8'], [1, 0, 12, '#38BDF8'],
        [0, 0, 15, '#FFFFFF'],
      )
      gemTipZ = 12.8
    } else {
      // 'enhance': Army-Breaker War Halberd / Spear (extra-long crimson-gold polearm + twin blades + tassel)
      const pole = '#7F1D1D'
      const blade = '#F8FAFC'
      const bladeEdge = '#CBD5E1'
      voxels.push([0, 0, -6, gold])
      for (let z = -5; z <= 10; z++) {
        voxels.push([0, 0, z, z % 3 === 0 ? gold : pole])
      }
      // Crimson tassel & golden crossguard
      voxels.push(
        [0, -1, 10, '#EF4444'], [0, 1, 10, '#EF4444'],
        [0, -2, 10, '#FDE047'], [0, 2, 10, '#FDE047'],
        [-1, 0, 11, gold], [1, 0, 11, gold],
        // Tall gleaming spearhead + halberd side crescent
        [0, 0, 11, blade], [0, -1, 11, bladeEdge], [0, 1, 11, bladeEdge],
        [0, 0, 12, blade], [0, -1, 12, blade], [0, 1, 12, bladeEdge],
        [0, -2, 12, blade], [0, -2, 13, bladeEdge],
        [0, 0, 13, blade], [0, -1, 13, blade],
        [0, 0, 14, blade], [0, 0, 15, '#FFFFFF'], [0, 0, 16, '#FFFFFF'],
      )
      gemTipZ = 11.4
    }

    return {
      part: {
        pivot: [0, 0, 0],
        outline: true,
        voxels,
        paint: [],
        slabs: [],
      },
      gemTipZ,
    }
  }

  const style = ((styleSpec % 4) + 4) % 4
  const woodDark =
    style === 1 ? '#3B3654' : style === 3 ? '#2B2340' : '#5A3624'
  const woodMid =
    style === 1 ? '#57527A' : style === 3 ? '#433863' : '#7C4D33'
  void deep

  // Pommel cap + main vertical shaft (z = -5 .. +9)
  voxels.push([0, 0, -5, gold])
  for (let z = -4; z <= 8; z++) {
    const col = z === 0 || z === -1 ? trim : z % 3 === 0 ? woodDark : woodMid
    voxels.push([0, 0, z, col])
  }
  // Ornate gold collar below staff head (z = 9)
  voxels.push([0, 0, 9, gold], [0, -1, 9, gold], [0, 1, 9, gold])

  if (style === 0) {
    // Style 0: Star-Crown Staff (4-prong open golden cradle)
    voxels.push(
      [0, -1, 10, gold], [0, 1, 10, gold], [-1, 0, 10, gold], [1, 0, 10, gold],
      [0, -2, 11, gold], [0, 2, 11, gold],
      [0, -2, 12, gold], [0, 2, 12, gold],
      [0, -1, 13, trim], [0, 1, 13, trim],
      [0, 0, 14, gold],
    )
    gemTipZ = 12.0
  } else if (style === 1) {
    // Style 1: Crescent Moon Staff (sweeping asymmetrical crescent curving forward -Y)
    voxels.push(
      [0, 0, 10, gold], [0, 1, 10, gold],
      [0, 2, 11, gold], [0, 2, 12, gold],
      [0, 2, 13, gold], [0, 1, 14, gold],
      [0, 0, 14, gold], [0, -1, 14, trim],
      [0, -1, 10, trim],
    )
    gemTipZ = 12.0
  } else if (style === 2) {
    // Style 2: Sun-Wing Staff (flared twin golden wings flanking the gem)
    voxels.push(
      [0, 0, 10, gold],
      [-1, 0, 10, gold], [1, 0, 10, gold],
      [-2, 0, 11, trim], [2, 0, 11, trim],
      [-2, 0, 12, gold], [2, 0, 12, gold],
      [-3, 0, 13, gold], [3, 0, 13, gold],
      [-1, 0, 13, trim], [1, 0, 13, trim],
    )
    gemTipZ = 11.8
  } else {
    // Style 3: Arcane Spire Staff (diamond frame with tall finial)
    voxels.push(
      [0, -1, 10, gold], [0, 1, 10, gold],
      [0, -2, 11, trim], [0, 2, 11, trim],
      [0, -2, 12, gold], [0, 2, 12, gold],
      [0, -1, 13, gold], [0, 1, 13, gold],
      [0, 0, 14, gold], [0, 0, 15, trim],
    )
    gemTipZ = 11.9
  }

  return {
    part: {
      pivot: [0, 0, 0],
      outline: true,
      voxels,
      paint: [],
      slabs: [],
    },
    gemTipZ,
  }
}
