import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { SoccerReplay, TickFrame } from '../types/replay'

const tau = Math.PI * 2
const ice = 0x55edff, amber = 0xffb32e, shell = 0xc5d8ed, steel = 0x253954
const glow = (color: number, opacity = 1) => new T.MeshBasicMaterial({
  color, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, forceSinglePass: true,
})

function put<G extends T.BufferGeometry, M extends T.Material>(
  root: T.Object3D, geometry: G, material: M, x = 0, y = 0, z = 0,
) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  root.add(mesh)
  return mesh
}

// Batch fixed parts in local space, leaving only moving joints as separate draws.
class Alloy {
  private parts: T.BufferGeometry[] = []
  add(geo: T.BufferGeometry, hex: number, x: number, y: number, z: number) {
    const g = geo.index ? geo.toNonIndexed() : geo
    const rgb = new T.Color(hex)
    const colors = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    this.parts.push(g.translate(x, y, z))
  }
  box(w: number, h: number, d: number, hex: number, x: number, y: number, z: number, bevel = 0) {
    this.add(bevel ? new RoundedBoxGeometry(w,h,d,2,bevel) : new T.BoxGeometry(w,h,d), hex,x,y,z)
  }
  mount(root: T.Object3D) {
    return put(root, mergeGeometries(this.parts), new T.MeshStandardMaterial({
      vertexColors: true, metalness: .48, roughness: .31,
    }))
  }
}

export function buildClaw(root: T.Group, replay: SoccerReplay) {
  const top = 14.8, span = replay.arena.half_width - 2
  const rail = new Alloy(), bogie = new Alloy(), shellParts = new Alloy()
  const trolley = new T.Group(), head = new T.Group()
  root.add(trolley, head)
  for (const s of [-1,1]) {
    const x = s * .65
    rail.box(.17,.24,span*2,steel,x,top,0)
    rail.box(.2,.045,span*2,shell,x,top-.12,0)
    for (const z of [-.56,.56]) {
      bogie.add(new T.CylinderGeometry(.27,.27,.21,12).rotateZ(Math.PI/2),steel,x, .33,z)
      bogie.add(new T.CylinderGeometry(.13,.13,.24,12).rotateZ(Math.PI/2),amber,x,.33,z)
    }
    shellParts.box(.38,.48,1.04,amber,s*.98,.31,0,.12)
  }
  for (let i = -Math.floor(span); i < span; i++) {
    rail.add(new T.BoxGeometry(1.62,.09,.09).rotateY(i%2 ? .65 : -.65),steel,0,top+.08,i+.5)
  }
  rail.mount(root)
  bogie.box(1.94,.43,1.88,steel,0,-.37,0,.14)
  bogie.box(1.73,.16,1.6,shell,0,-.6,0,.07)
  bogie.mount(trolley)
  const cable = put(trolley,new T.CylinderGeometry(.115,.115,1,10),new T.MeshStandardMaterial({color:steel}))
  const chain = new Alloy()
  for (let i=0;i<9;i++) chain.box(.29,.052,.23,i%3 ? shell : amber,0,(i-4)/10,0)
  chain.mount(cable)
  shellParts.box(2.05,.88,1.88,shell,0,.32,0,.28)
  shellParts.box(1.9,.42,1.99,steel,0,.33,0,.16)
  shellParts.add(new T.CylinderGeometry(.98,.76,.25,24),steel,0,-.17,0)
  shellParts.mount(head)
  const signal = new T.MeshBasicMaterial({color:amber})
  const beacon = put(head,new T.SphereGeometry(.22,12,8),signal,.59,.81,0)
  put(head,new T.BoxGeometry(1.16,.105,2.01),signal,0,.34)
  const radius = replay.arena.ball_radius
  const fingers: T.Group[] = []
  for (let i=0;i<4;i++) {
    const anchor = new T.Group(), pivot = new T.Group()
    anchor.rotation.y = (i+.5)*tau/4
    head.add(anchor)
    anchor.add(pivot)
    pivot.position.set(.78,-.22,0)
    const blade = new T.Shape()
    blade.moveTo(0,0)
    blade.bezierCurveTo(.73,-.38,.77,-1.29,.32,-1.88)
    blade.lineTo(.18,-1.8)
    blade.bezierCurveTo(.51,-1.16,.51,-.55,-.1,-.13)
    blade.closePath()
    const jaw = new Alloy()
    jaw.add(new T.ExtrudeGeometry(blade,{depth:.16,bevelThickness:.035,bevelSize:.03,bevelSegments:2,curveSegments:10}),shell,0,0,-.08)
    jaw.add(new T.CylinderGeometry(.21,.21,.33,12).rotateX(Math.PI/2),steel,0,0,0)
    jaw.box(.24,.29,.31,steel,.245,-1.82,0,.075)
    jaw.mount(pivot)
    put(pivot,new T.CylinderGeometry(.108,.108,.35,12).rotateX(Math.PI/2),signal)
    pivot.scale.setScalar(radius/1.05)
    fingers.push(pivot)
  }
  const target = new T.Group()
  root.add(target)
  const laser = glow(amber,.68)
  const beam = put(target,new T.CylinderGeometry(.024,.043,1,8),laser)
  const dial = put(target,new T.RingGeometry(.91,1,64).rotateX(-Math.PI/2),laser)
  const ticks = []
  for (let i=0;i<8;i++) ticks.push(new T.RingGeometry(1.42,1.55,10,1,i*tau/8,.53).rotateX(-Math.PI/2))
  put(target,mergeGeometries(ticks),glow(ice,.85))
  const releases = replay.events.filter(e=>e.type==='claw_release')
  return (index: number, alpha: number) => {
    const a = replay.frames[index].cl
    if (!a) return
    const b = replay.frames[index+1]?.cl ?? a
    const t = replay.frames[index].t + alpha
    const hold = !!a[0]
    const next = releases.findIndex(e=>e.t+(hold ? 1 : 0)>t)
    const end = releases[next]?.t ?? t
    const prev = releases[next<0 ? releases.length-1 : next-1]?.t ?? 0
    const age = Math.max(0,(t-prev)*replay.tick_dt)
    const lift = hold ? 0 : T.MathUtils.smootherstep(age,0,.62)*1.32
    head.position.set(a[1],a[3]+lift,-T.MathUtils.lerp(a[2],b[2],alpha))
    trolley.position.set(a[1],top,head.position.z)
    cable.scale.y = top-head.position.y-1.22
    cable.position.y = -.6-cable.scale.y/2
    const angle = hold ? 0 : .65*(1-Math.exp(-age*11)*Math.cos(age*18))
    for (const f of fingers) f.rotation.z = angle
    signal.color.setHex(hold ? Math.sin(t*replay.tick_dt*17)>0 ? amber : 0xff4840 : ice)
    beacon.position.set(.59*Math.cos(t*.4),.81,.59*Math.sin(t*.4))
    target.visible = hold
    target.position.set(a[1],.105,head.position.z)
    beam.scale.y = a[3]-.45-2*radius
    beam.position.y = beam.scale.y/2
    dial.scale.setScalar(.48+T.MathUtils.clamp((end+1-t)*replay.tick_dt/3,0,1)*2.65)
  }
}

export function buildPad(root: T.Group, r: number) {
  const base = new Alloy()
  base.add(new T.RingGeometry(.83*r,1.045*r,64).rotateX(-Math.PI/2),steel,0,0,0)
  for (let i=0;i<12;i++) {
    base.add(new T.RingGeometry(.91*r,1.03*r,6,1,i*tau/12,.44).rotateX(-Math.PI/2),i%3 ? shell : amber,0,.012,0)
  }
  base.mount(root)
  const surface = put(root,new T.SphereGeometry(r*.89,36,8,0,tau,0,Math.PI/2),glow(ice,.19))
  const rings = Array.from({length:3},()=>put(root,new T.RingGeometry(.86*r,.91*r,48).rotateX(-Math.PI/2),glow(ice)))
  return (age: number) => {
    surface.scale.y = (.025+.52*Math.sin(Math.min(1,age/.32)*Math.PI))/r
    rings.forEach((ring,i)=>{
      const u = (age-i*.085)/.43
      ring.visible = u>=0 && u<1
      if (!ring.visible) return
      ring.position.y = .09+u*3.2
      ring.scale.setScalar(.94-.44*u)
      ring.material.opacity = .92*(1-u)
    })
  }
}

export function buildJet(root: T.Group, x: number, z: number, color: number) {
  const housing = new Alloy()
  housing.add(new T.CylinderGeometry(.34,.34,.86,10).rotateX(Math.PI/2),steel,x,.38,z)
  for (const s of [-1,1]) housing.add(new T.CylinderGeometry(.38,.38,.14,10).rotateX(Math.PI/2),shell,x,.38,z+s*.38)
  housing.mount(root)
  const plume = put(root,new T.ConeGeometry(.31,1,14).translate(0,.5,0).rotateX(Math.PI/2),glow(color),x,.38,z)
  put(plume,new T.ConeGeometry(.17,.66,10).translate(0,.33,0).rotateX(Math.PI/2),glow(0xffffff))
  return (offset: number, velocity: number, time: number) => {
    root.position.z = -offset
    plume.visible = Math.abs(velocity)>.12
    plume.position.z = z + Math.sign(velocity)*.45
    plume.scale.z = Math.sign(velocity)*Math.min(3.1,Math.abs(velocity)*.42)*(1+.13*Math.sin(time*48))
  }
}

export function buildEmitter(arm: T.Group, unit: number, tint: number) {
  const prop = new T.Group()
  arm.add(prop)
  const hand = (arm.children[0] as T.Mesh).geometry
  hand.computeBoundingBox()
  prop.position.y = (hand.boundingBox?.min.y ?? -4*unit)+unit*.55
  prop.scale.setScalar(unit)
  prop.rotation.z = -Math.PI/2
  const casework = new Alloy()
  casework.box(1.45,2.7,1.35,steel,0,.48,0,.28)
  casework.box(4.7,1.9,1.9,shell,1.44,1.53,0,.42)
  casework.box(2.3,1.56,1.62,steel,3.62,1.53,0,.22)
  casework.mount(prop)
  const neon = new T.MeshBasicMaterial({color:tint})
  put(prop,mergeGeometries([
    new T.BoxGeometry(4.45,.54,1.96).translate(1.86,1.52,0),
    new T.CylinderGeometry(.68,.68,.76,8).rotateZ(Math.PI/2).translate(4.85,1.52,0),
  ]),neon)
  // FPS-grade dual-layer plasma muzzle flash (outer team-colored flame petals + white-hot core)
  const spark = new T.Group()
  spark.position.set(5.45,1.52,0)
  const outerFlameGeo = mergeGeometries([
    new T.ConeGeometry(1.75, 5.2, 6).toNonIndexed().rotateZ(-Math.PI/2).translate(2.4, 0, 0),
    new T.OctahedronGeometry().scale(1.1, 4.4, 1.1).translate(0.5, 0, 0),
    new T.OctahedronGeometry().scale(1.1, 1.1, 4.4).translate(0.5, 0, 0),
  ])
  const outerMat = glow(tint, 0.92)
  outerMat.color.multiplyScalar(2.2)
  outerMat.toneMapped = false
  put(spark, outerFlameGeo, outerMat)
  const coreGeo = mergeGeometries([
    new T.ConeGeometry(0.95, 3.4, 6).toNonIndexed().rotateZ(-Math.PI/2).translate(1.6, 0, 0),
    new T.OctahedronGeometry().scale(0.65, 2.7, 0.65).translate(0.35, 0, 0),
    new T.OctahedronGeometry().scale(0.65, 0.65, 2.7).translate(0.35, 0, 0),
  ])
  const coreMat = glow(0xfffbe6, 1.0)
  coreMat.color.multiplyScalar(2.6)
  coreMat.toneMapped = false
  put(spark, coreGeo, coreMat)
  spark.visible = false
  prop.add(spark)
  return spark
}

// All projectiles share two draws + a lightweight 6-light dynamic PointLight pool for FPS atmosphere!
export function buildBolts(root: T.Group, capacity: number) {
  const outer = new T.CapsuleGeometry(.21,1.55,3,8).rotateX(Math.PI/2).toNonIndexed()
  outer.deleteAttribute('uv')
  outer.deleteAttribute('normal')
  const ribbon = new T.BufferGeometry()
  ribbon.setAttribute('position',new T.Float32BufferAttribute([
    -.18,0,0, .18,0,0, 0,0,-5.4, 0,-.18,0, 0,.18,0, 0,0,-5.4,
  ],3))
  const geometry = mergeGeometries([outer,ribbon])
  const colors = new T.BufferAttribute(new Float32Array(geometry.attributes.position.count*4).fill(1),4)
  colors.setW(colors.count-1,0)
  colors.setW(colors.count-4,0)
  geometry.setAttribute('color',colors)
  const halo = glow(0xffffff,.58)
  halo.vertexColors = true
  halo.toneMapped = false
  const trails = new T.InstancedMesh(geometry,halo,capacity)
  const coreMat = glow(0xffffff, 1.0)
  coreMat.toneMapped = false
  const cores = new T.InstancedMesh(new T.CapsuleGeometry(.095,1.65,3,6).rotateX(Math.PI/2),coreMat,capacity)
  cores.instanceMatrix = trails.instanceMatrix
  cores.frustumCulled = trails.frustumCulled = false
  cores.count = trails.count = 0
  root.add(cores,trails)

  // Dynamic PointLight pool (4 lights, ALWAYS visible=true to prevent Three.js NUM_POINT_LIGHTS shader recompilation stalls!)
  const lightPool = Array.from({ length: 4 }, () => {
    const l = new T.PointLight(0x38dfff, 0, 12.5, 1.65)
    l.position.set(0, -999, 0)
    root.add(l)
    return l
  })

  const transform = new T.Object3D()
  const palette = [0x38dfff,0xff5289].map(hex=>new T.Color(hex).multiplyScalar(2.4))
  const lightColors = [0x38dfff, 0xff5289]
  return (bolts: TickFrame['bl'], dt: number) => {
    const count = Math.min(capacity, bolts?.length ?? 0)
    cores.count = trails.count = count
    for (let li = 0; li < lightPool.length; li++) {
      const l = lightPool[li]
      if (li < count && bolts) {
        const [team, x, y, z, vx, vy, vz] = bolts[li]
        l.position.set(x + vx * dt, z + vz * dt, -y - vy * dt)
        l.color.setHex(lightColors[team] ?? lightColors[0])
        l.intensity = 18
      } else {
        l.intensity = 0
      }
    }
    if (!count || !bolts) return
    for (let i=0;i<count;i++) {
      const [team,x,y,z,vx,vy,vz] = bolts[i]
      const pos = transform.position.set(x+vx*dt,z+vz*dt,-y-vy*dt)
      transform.lookAt(pos.x+vx,pos.y+vz,pos.z-vy)
      transform.updateMatrix()
      trails.setMatrixAt(i,transform.matrix)
      trails.setColorAt(i,palette[team] ?? palette[0])
    }
    trails.instanceMatrix.needsUpdate = true
    trails.instanceColor!.needsUpdate = true
  }
}

export function buildStars(root: T.Group) {
  const shape = new T.Shape()
  for (let i=0;i<10;i++) {
    const a = i*tau/10, r = i%2 ? .093 : .205
    const x = Math.sin(a)*r, y = Math.cos(a)*r
    if (!i) shape.moveTo(x,y)
    else shape.lineTo(x,y)
  }
  shape.closePath()
  const star = new T.ExtrudeGeometry(shape,{depth:.04,bevelSize:.014,bevelThickness:.018,bevelSegments:1})
  const stars = put(root,mergeGeometries([0,1,2].map(i=>star.clone().rotateY(.55).translate(.62,.07*i,0).rotateY(i*tau/3))),
    new T.MeshBasicMaterial({color:0xffdf43}))
  return stars
}

export function buildImpact(root: T.Group) {
  const rays = []
  for (let i=0;i<20;i++) {
    const length = .55+(i*13%7)*.19
    rays.push(new T.ConeGeometry(i%2 ? .044 : .11,length,4).translate(0,.72+length/2,0).rotateZ(i*tau/20))
  }
  rays.push(new T.RingGeometry(.61,.7,40))
  return put(root,mergeGeometries(rays),glow(0xffcd53))
}

export function buildArc(root: T.Group, radius: number) {
  const paths = []
  for (let i=0;i<5;i++) {
    const pts = []
    for (let j=0;j<12;j++) {
      const a = j*.112
      pts.push(new T.Vector3(Math.sin(a), .1*Math.sin(j*11+i), Math.cos(a))
        .normalize().multiplyScalar(radius+.026))
    }
    paths.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts),22,.032,4).rotateZ(i*tau/5))
  }
  return put(root,mergeGeometries(paths),glow(ice))
}

export function buildFlare(root: T.Object3D) {
  const positions = new T.BufferAttribute(new Float32Array(54),3)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',positions)
  const embers = new T.Points(geometry,new T.PointsMaterial({
    size:.12, color:0xffb632, transparent:true, blending:T.AdditiveBlending, depthWrite:false,
  }))
  embers.frustumCulled = false
  root.add(embers)
  const tongues = Array.from({length:14},(_,i)=>{
    const h = 1.3+.85*Math.sin(i*7.5)**2
    return new T.ConeGeometry(.21,h,4).translate(.75,h*.5,0).rotateY(i*tau/14)
  })
  const fire = put(root,mergeGeometries(tongues),glow(0xffc52c,.29))
  return (stacks:number, time:number)=>{
    embers.visible = stacks>=4
    fire.visible = stacks>=8
    if (!embers.visible) return
    for (let i=0;i<positions.count;i++) {
      const u = (i*.618+time*(.78+.09*(i%4)))%1
      const a = i*2.4+u*.6
      positions.setXYZ(i,Math.cos(a)*.78,u*2.35,Math.sin(a)*.78)
    }
    positions.needsUpdate = true
    fire.scale.y = 1+.17*Math.sin(time*15)
    fire.rotation.y = time*1.7
  }
}

