import type { PilotSkin } from './poses'
import * as T from 'three'
import type { V } from './workshop'

// S8 uses two sets of limb lengths. Place the hip (not the soles) on the saddle.
const v = new T.Vector3(),
  n = new T.Vector3(),
  pole = new T.Vector3(),
  x = new T.Vector3(),
  y = new T.Vector3(),
  z = new T.Vector3(),
  basis = new T.Matrix4(),
  inv = new T.Quaternion()
export function seat(anchor: T.Group, skin: PilotSkin, position: V, yaw: number, pitch = 0, roll = 0) {
  anchor.rotation.set(pitch, yaw, roll, 'ZXY')
  v.copy(skin.mesh.position).applyQuaternion(anchor.quaternion)
  anchor.position.set(...position).sub(v)
}

// Solve the two S8 arm links in the torso's coordinates. Keep a soft bend at full reach.
// The wrist is the center of the painted palm, not the end of the sleeve.
export function grip(anchor: T.Group, skin: PilotSkin, side: 1 | -1, target: V) {
  const p = skin.pieces
  if (p.wheelchair) return
  const arm = side === 1 ? p.armA : p.armB
  const a = arm.upperLength,
    b = (arm.foreLength * 5.14) / 6
  n.set(...target)
    .sub(anchor.position)
    .applyQuaternion(inv.copy(anchor.quaternion).invert())
    .sub(skin.mesh.position)
    .divide(skin.mesh.scale)
    .sub(p.body.position)
    .applyQuaternion(inv.copy(p.body.quaternion).invert())
    .sub(arm.position)
  const d = T.MathUtils.clamp(n.length(), Math.abs(a - b) + 0.01, a + b - 0.014)
  n.normalize()
  pole.set(side * 0.67, -1, -0.22)
  pole.addScaledVector(n, -pole.dot(n)).normalize()
  const c = (d * d + a * a - b * b) / (2 * a * d),
    s = Math.sqrt(Math.max(0, 1 - c * c))
  y.copy(n).multiplyScalar(-c).addScaledVector(pole, -s)
  z.copy(n).multiplyScalar(s).addScaledVector(pole, -c)
  x.crossVectors(y, z)
  arm.quaternion.setFromRotationMatrix(basis.makeBasis(x, y, z))
  arm.flex(Math.acos(T.MathUtils.clamp((d * d - a * a - b * b) / (2 * a * b), -1, 1)))
}
// With the knee rotation supplied by S8, the shins can stay upright while the
// thighs open into a surfing stance. Compensate the lost leg height on the deck.
export function stand(
  anchor: T.Group,
  skin: PilotSkin,
  height: number,
  yaw: number,
  spread: number,
  zOffset = 0,
) {
  const p = skin.pieces
  const roll = 0.212
  if (p.skirt) p.skirt.scale.set(1.09, 1, 1.32)
  for (const side of [1, -1]) {
    const leg = side > 0 ? p.footA : p.footB
    const knee = side > 0 ? p.kneeA : p.kneeB
    leg.rotation.set(spread * side, 0, roll * side, 'ZXY')
    knee.quaternion.copy(leg.quaternion).invert()
  }
  const drop = -p.kneeA.position.y * skin.mesh.scale.x * (1 - Math.cos(spread) * Math.cos(roll))
  anchor.position.set(0, height - drop, zOffset)
  anchor.rotation.set(0, yaw, 0, 'XYZ')
}
