import * as T from 'three'
import { disposeTree, type WorldOptions, type WorldFrame } from '../core/world'
import { createDragon } from './dragon'
import { palace } from './palace'
import { sky, sunrise, falls, cloudSea, uniforms } from './sky'
import { cranes } from './cranes'

export { createDragon } from './dragon'

function solarWheel(){
  const ring=new T.Group()
  const material=new T.MeshBasicMaterial({color:0xffd973})
  for(const r of [17.6,21,21.5])
    ring.add(new T.Mesh(new T.TorusGeometry(r,.115,5,100),material))
  const rays=new T.InstancedMesh(new T.BoxGeometry(),material,96)
  for(let i=0;i<96;i++){
    const a=Math.PI*i/48
    const m=new T.Matrix4().makeRotationZ(a).multiply(
      new T.Matrix4().makeScale(i%4?.16:.48,i%4?1.38:2.76,.25).setPosition(0,19.25,0))
    rays.setMatrixAt(i,m)
  }
  ring.add(rays)
  return ring
}

export function createCelestial({seed=916,clearRadius=55,signal}:WorldOptions={}) {
  signal?.throwIfAborted()
  const root=new T.Group()
  root.name='Celestial Palace'
  const u=uniforms(), city=palace(seed), dragon=createDragon()
  sunrise(city.root,u)
  city.root.add(falls(u,city.summits))
  const wheels=[.29,Math.PI+.29].map(a=>{
    const disk=solarWheel()
    disk.position.set(Math.sin(a)*158,56,-Math.cos(a)*158)
    disk.rotation.y=-a
    city.root.add(disk)
    return disk
  })
  const layers={ sky:sky(u), palace:city.root, clouds:cloudSea(u), dragon:dragon.root, cranes:cranes(u) }
  root.add(...Object.values(layers))
  root.scale.setScalar(Math.max(1,clearRadius/55))
  function update({time,celebration}:WorldFrame){
    const age=celebration?.age ?? -1
    const pulse=age>=0 && age<4 ? Math.sin(Math.PI*age/4)**2*(celebration?.intensity ?? 0):0
    u.clock.value=time
    u.phase.value=age
    u.pulse.value=pulse
    for(const wheel of wheels) {
      wheel.rotation.z=time*.038+pulse*.29
      wheel.scale.setScalar(1+.12*pulse)
    }
    const a=time*Math.PI/30+.36
    const r=78
    dragon.root.position.set(r*Math.sin(a),51+9*Math.cos(2*a)+pulse*8,-r*Math.cos(a))
    dragon.root.rotation.y=-a
    dragon.update(time,1/r,pulse)
  }
  update({time:0,delta:0})
  return {root,layers,update,dispose(){
    dragon.root.skeleton.dispose()
    disposeTree(root)
  }}
}
