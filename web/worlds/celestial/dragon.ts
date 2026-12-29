import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { disposeTree } from '../core/world'

type P = [number,number,number]
const amber=0xe87911, gold=0xffbc31, silk=0xffe698, mane=0xc44215, jade=0x097673
const length=84, count=56, step=length/count
const tau=Math.PI*2
const radius=(s:number)=>2.12*(1-.88*(s/length)**2.4)*(.88+.12*Math.sin(Math.min(1,s/12)*Math.PI/2))

// Rest pose points along +X. Blend neighbouring spine stations only on soft parts.
// The skull, antlers and jaws all share the first bone.
function sculpt() {
  const parts:T.BufferGeometry[]=[]
  const sun=new T.Vector3(.33,.88,.41).normalize()
  const normal=new T.Vector3()
  function add(g:T.BufferGeometry, hue:number, lock?:number) {
    g.deleteAttribute('uv')
    const p=g.getAttribute('position'), n=g.getAttribute('normal')
    const c=new T.Color(hue)
    const colors=[],weights=[],joints=[]
    for(let i=0;i<p.count;i++){
      normal.fromBufferAttribute(n,i)
      const lum=.62+.49*normal.dot(sun)+.24*Math.abs(normal.z)
      colors.push(c.r*lum,c.g*lum,c.b*lum)
      const k=T.MathUtils.clamp((lock ?? -p.getX(i))/step,0,count)
      const j=Math.floor(k), f=k-j
      weights.push(1-f,f,0,0)
      joints.push(j,Math.min(count,j+1),0,0)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    parts.push(g)
  }
  function oval(col:number,center:P,size:P,angle=0,lock=0) {
    add(new T.SphereGeometry(1,14,9).scale(...size).rotateZ(angle).translate(...center),col,lock)
  }
  // Tapered swept sections form the individual strands, antlers, talons and limbs.
  function stroke(col:number,r:number,points:P[],lock?:number,end=.02) {
    const line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    const steps=(points.length-1)*4
    const tube=new T.TubeGeometry(line,steps,r,7)
    const pos=tube.getAttribute('position')
    for(let j=0;j<=steps;j++){
      const v=j/steps, center=line.getPointAt(v)
      for(let i=0;i<=7;i++){
        const k=j*8+i
        const p=new T.Vector3().fromBufferAttribute(pos,k).lerp(center,(1-end)*v**1.5)
        pos.setXYZ(k,p.x,p.y,p.z)
      }
    }
    add(tube,col,lock)
  }
  // Staggered rows of embossed scales share a continuous watertight trunk.
  const body=new T.CylinderGeometry(1,1,length,48,224,true).rotateZ(-Math.PI/2).translate(-length/2,0,0)
  const pos=body.getAttribute('position')
  for(let j=0;j<=224;j++) for(let i=0;i<=48;i++){
    const k=j*49+i, a=i*tau/48, s=j*length/224
    const r=radius(s)*(1+.054*Math.sin(j*Math.PI/2)*Math.cos(8*a))
    pos.setXYZ(k,-s+.16*Math.cos(8*a),r*Math.sin(a),r*Math.cos(a))
  }
  body.computeVertexNormals()
  add(body,gold)
  const colors=body.getAttribute('color')
  for(let j=0;j<=224;j++) for(let i=0;i<=48;i++){
    const k=j*49+i, y=Math.sin(i*tau/48)
    const stripe=j%4===0
    const c=new T.Color(y<-.52 ? (stripe?0xdf9641:silk) : stripe && i%3!==0 ? amber : gold)
    const gain=.86+.27*y+.18*Math.cos((j+i)*Math.PI*.5)
    colors.setXYZ(k,c.r*gain,c.g*gain,c.b*gain)
  }
  for(let s=3;s<length;s+=2.3){
    const r=radius(s)
    stroke(mane,.46*r,[[-s,r*.74,0],[-s-1,r*1.6,0],[-s-3.1,r*1.91,0]])
    stroke(gold,.23*r,[[-s+.2,r*.9,0],[-s-.9,r*1.76,0],[-s-2.7,r*1.94,0]])
  }
  for(const sign of [-1,1]){
    for(let j=0;j<5;j++){
      const v=j-2
      stroke(j%2?gold:mane,.84,[[-80,.15*v,0],[-85,v,sign*1.15],[-89,v*1.35+1.6,sign*1.65],[-94+Math.abs(v),v*2+.8,sign*.4]],82)
    }
    for(const s of [15,56]){
      const d=s===15?1:-1
      stroke(amber,1.04,[[-s,.1,sign],[-s-2*d,-1.6,sign*3],[-s+d,-4,sign*3.65]],s,.57)
      oval(gold,[-s+d,-4,sign*3.65],[1.05,.64,.72],0,s)
      for(const f of [-1,0,1]){
        stroke(silk,.33,[[-s+d,-4,sign*3.65+f*.48],[-s+d+1.25,-4.32,sign*3.65+f*.91],[-s+d+1.54,-5.2,sign*3.65+f]],s)
      }
      stroke(mane,.58,[[-s-2*d,-1.6,sign*3],[-s-2*d-2,-1.8,sign*3.7],[-s-2*d-4,-1,sign*4.4]],s)
    }
  }
  oval(gold,[0,.12,0],[3.65,2.74,2.76])
  oval(0x661d1b,[3,-1.03,0],[3.72,.78,1.62])
  oval(silk,[3,-1.82,0],[3.68,.55,1.52],-.1)
  oval(gold,[3.93,-.02,0],[3.27,.96,1.86])
  oval(amber,[6.24,.48,0],[1.22,.87,1.88])
  for(const s of [-1,1]){
    oval(0x462019,[6.77,.99,s*1.22],[.49,.32,.37])
    oval(0x502020,[1.88,.58,s*2.14],[1.14,.73,.43],.04)
    oval(silk,[2.05,.6,s*2.4],[.79,.58,.25])
    oval(jade,[2.29,.6,s*2.57],[.39,.52,.15])
    oval(0x142628,[2.35,.61,s*2.68],[.14,.38,.065])
    oval(0xffffff,[2.46,.83,s*2.74],[.13,.13,.05])
    stroke(mane,.56,[[2.99,.88,s*1.85],[1.6,1.54,s*2.55],[.2,1.54,s*2.83],[-1.6,2.6,s*3]],0)
    stroke(0xce7b24,.48,[[-.18,2,s*1.34],[-1.54,4.51,s*1.92],[-4,5.72,s*2.43],[-7.21,6.28,s*2.4]],0)
    stroke(0xe79b26,.36,[[-1.8,4.66,s*1.96],[-1.91,6.18,s*2.2],[-2.91,7.59,s*2.62]],0)
    stroke(0xe79b26,.26,[[-4,5.7,s*2.43],[-4.33,6.8,s*2.62],[-5,7.65,s*2.66]],0)
    for(let j=0;j<8;j++){
      const a=j*.51-1.8, y=Math.sin(a), z=s*Math.cos(a)
      stroke(j%2?mane:amber,.94,[[.3,1.92*y,2.16*z],[-2.55,3.55*y,3.82*z],[-5.3,3.84*y+1.1,4.4*z],[-9+j%3,4.95*y,4.88*z]],0)
    }
    stroke(silk,.28,[[5.3,-.58,s*1.36],[5.14,-1.64,s*1.41]],0)
    stroke(silk,.26,[[3.41,-.57,s*1.72],[3.17,-1.42,s*1.72]],0)
    stroke(0xf79617,.19,[[6.4,.24,s*1.48],[7.62,.46,s*3.2],[4,1.84,s*5.83],[-1,-.72,s*6.8],[-8,-.38,s*7],[-12,1.62,s*6.45]],0)
    stroke(amber,.59,[[4.6,-1.94,s*.61],[2,-3.42,s*1.34],[-1,-3.18,s*.81],[-4,-4.46,s*.84]],0)
  }
  const geometry=mergeGeometries(parts)
  parts.forEach(g=>g.dispose())
  return geometry
}

export function createDragon() {
  const root=new T.SkinnedMesh(sculpt(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  root.name='Tianlong'
  const bones=Array.from({length:count+1},(_,i)=>{
    const b=new T.Bone()
    b.name='spine_'+i
    b.position.x=-step*i
    root.add(b)
    return b
  })
  const rig=new T.Skeleton(bones)
  root.bind(rig)
  root.frustumCulled=false
  const tangent=new T.Vector3(), up=new T.Vector3(), lateral=new T.Vector3()
  const axis=new T.Vector3(0,1,0), basis=new T.Matrix4()
  const points=Array.from({length:count+2},()=>new T.Vector3())
  // Sample one continuous travelling wave. Keep a stable up vector at inflections.
  function update(time:number, bend=0, pulse=0) {
    for(let i=0;i<points.length;i++){
      const s=i*step, u=s*.108-time*tau/6
      const a=s*bend
      const x=bend ? -Math.sin(a)/bend : -s
      const z=bend ? (1-Math.cos(a))/bend : 0
      const w=4.6*Math.sin(u*.5+time*tau/6)+pulse*7*Math.cos(u)
      points[i].set(x+w*Math.sin(a),7*Math.sin(u)+pulse*6*Math.sin(u*1.35),z+w*Math.cos(a))
    }
    for(let i=0;i<=count;i++){
      tangent.subVectors(points[Math.max(i-1,0)],points[i+1]).normalize()
      lateral.crossVectors(tangent,axis).normalize()
      up.crossVectors(lateral,tangent)
      bones[i].position.copy(points[i])
      bones[i].quaternion.setFromRotationMatrix(basis.makeBasis(tangent,up,lateral))
    }
  }
  update(0)
  return {root,bones,update,dispose(){rig.dispose();disposeTree(root)}}
}
