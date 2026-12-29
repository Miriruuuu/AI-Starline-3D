import * as THREE from 'three'

type Point = [number, number, number]
type Part = { matrix: THREE.Matrix4; color: THREE.Color }

// Local building coordinates, +Z toward the pitch. Bake all static transforms
// into instances so adding a window, brace or lamp doesn't add a draw call.
export class Architecture {
  private frame = new THREE.Matrix4()
  private parts = new Map<string, Part[]>()
  private dummy = new THREE.Object3D()

  origin(x: number, y: number, z: number, yaw = 0) {
    this.frame.makeRotationY(yaw).setPosition(x, y, z)
  }

  private record(shape: string, color: number, glow: number) {
    const key = shape + (glow ? '-lit' : '')
    if (!this.parts.has(key)) this.parts.set(key, [])
    this.dummy.updateMatrix()
    // Softly compress excess HDR glow (>1.05) on distant architectural windows/lamps to avoid Bloom shimmer
    const safeGlow = glow ? (glow <= 1.0 ? glow : 1.0 + Math.min(0.18, (glow - 1.0) * 0.12)) : 1
    this.parts.get(key)!.push({
      matrix: this.dummy.matrix.clone().premultiply(this.frame),
      color: new THREE.Color(color).multiplyScalar(safeGlow),
    })
  }

  box(color: number, x: number, y: number, z: number, w: number, h: number, d: number, glow = 0, roll = 0, yaw = 0) {
    this.dummy.position.set(x, y, z)
    this.dummy.rotation.set(0, yaw, roll, 'YXZ')
    this.dummy.scale.set(w, h, d)
    this.record('box', color, glow)
  }

  beam(color: number, a: Point, b: Point, width: number, glow = 0, depth = width) {
    const dir = new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a))
    this.dummy.position.fromArray(a).addScaledVector(dir, 0.5)
    this.dummy.scale.set(width, dir.length(), depth)
    this.dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
    this.record('box', color, glow)
  }

  drum(color: number, x: number, y: number, z: number, radius: number, height: number, glow = 0) {
    this.dummy.position.set(x, y, z)
    this.dummy.rotation.set(0, 0, 0)
    this.dummy.scale.set(radius, height, radius)
    this.record('drum', color, glow)
  }

  rock(color: number, x: number, y: number, z: number, width: number, height: number, angle: number) {
    this.dummy.position.set(x, y, z)
    this.dummy.rotation.set(0.19 * Math.sin(angle), angle, 0.23 * Math.cos(angle))
    this.dummy.scale.set(width, height, width)
    this.record('rock', color, 0)
  }

  build(parent: THREE.Object3D) {
    const solid = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.26, flatShading: true })
    // Distance & angle stabilized unlit material: prevents sub-pixel distant lights from strobing into Bloom when camera moves
    const light = new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAtten;
        void main() {
          #ifdef USE_INSTANCING_COLOR
            vColor = instanceColor;
          #else
            vColor = vec3(1.0);
          #endif
          vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          float dist = length(mvPos.xyz);
          vAtten = mix(0.76, 1.0, smoothstep(160.0, 48.0, dist));
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAtten;
        void main() {
          vec3 col = vColor;
          float peak = max(col.r, max(col.g, col.b));
          if (peak > 0.92) {
            float damped = 0.92 + (peak - 0.92) * vAtten * 0.35;
            col *= damped / peak;
          } else {
            col *= mix(0.88, 1.0, vAtten);
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
    for (const [key, parts] of this.parts) {
      const geo = key === 'rock' ? new THREE.DodecahedronGeometry(1)
        : key.startsWith('drum') ? new THREE.CylinderGeometry(1, 1, 1, 16) : new THREE.BoxGeometry()
      const mesh = new THREE.InstancedMesh(geo, key.endsWith('-lit') ? light : solid, parts.length)
      parts.forEach(({ matrix, color }, i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, color)
      })
      parent.add(mesh)
    }
    this.parts.clear()
  }
}
