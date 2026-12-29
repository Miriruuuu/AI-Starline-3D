import * as T from 'three'
import { Architecture } from '../core/architecture'
import { randomStream } from '../core/world'

const jade=0x146a69, vermilion=0xcc3225, red=0x722025, gold=0xffb642, white=0xffecd1
const tau=Math.PI*2

// Cluster fluted, tapered karst shafts. Offset rings break up flat cliff walls.
function crag() {
  const geo=new T.CylinderGeometry(.93,.73,2,13,11)
  const p=geo.getAttribute('position')
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const a=Math.atan2(z,x)
    const fluting=1+.095*Math.sin(a*6+y*.7)+.054*Math.cos(a*4-y*1.5)
    const shelf=.05*Math.sin(y*17+a)+.024*Math.sin(y*27-a*2)
    const rim=Math.min(1,Math.hypot(x,z))
    const taper=1-.34*Math.max(0,y)**3
    const height=y-.12*rim*Math.max(0,y)**4*(1+.57*Math.sin(a*5))
    p.setXYZ(i,x*(fluting+shelf)*taper+.18*y,height,z*(fluting+shelf)*taper+.09*Math.sin(y*4))
  }
  geo.computeVertexNormals()
  return geo
}
type P=[number,number,number]

// Four roof slopes with a raised ridge, tiled channels and curling corners.
function glazedTiles() {
  const xyz:number[]=[], indices:number[]=[], colors:number[]=[]
  for(let side=0;side<4;side++){
    const a=side*Math.PI/2, front=side%2===0
    for(let j=0;j<=8;j++) for(let i=0;i<=64;i++){
      const v=j/8,u=i/32-1
      const x=(front?.53+.47*v:v)*u,z=front?v:.53+.47*v
      const y=(1-v)**2*.85+.15*(1-v)+.49*u**6*v**2+.032*(i%2)
      xyz.push(x*Math.cos(a)+z*Math.sin(a),y,z*Math.cos(a)-x*Math.sin(a))
      const c=new T.Color(j===8?0x236e66:i%2?0x339688:0x15516a)
      colors.push(c.r,c.g,c.b)
      const k=xyz.length/3-1
      if(i && j) indices.push(k-66,k-1,k,k-66,k,k-65)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function palace(seed:number) {
  const p=new Architecture(), rand=randomStream(seed)
  const root=new T.Group()
  const roofs:T.Matrix4[]=[]
  const cliffs:{m:T.Matrix4,col:number}[]=[]
  function peak(x:number,top:number,z:number,r:number,h:number,col:number){
    const m=new T.Matrix4().makeRotationY(x*.89+z)
    m.scale(new T.Vector3(r,h*.5,r))
    m.setPosition(x,top-h*.5,z)
    cliffs.push({m:m.premultiply(frame),col})
  }
  const frame=new T.Matrix4()
  const origin=(a:number,r:number)=>{
    const x=Math.sin(a)*r,z=-Math.cos(a)*r
    p.origin(x,0,z,-a)
    frame.makeRotationY(-a).setPosition(x,0,z)
  }
  function roof(x:number,y:number,w:number,d:number,h:number, grand=false) {
    roofs.push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,0).premultiply(frame))
    p.box(red,x,y-.48,0,w*1.66,1,d*1.62)
    p.box(gold,x,y+h,0,w*1.21,.39,.44)
    for(const s of [-1,1]){
      const tip=x+s*w*.56
      p.beam(gold,[tip,y+h,0],[tip+s*w*.11,y+h+1.44,0],.53)
      p.rock(gold,tip+s*w*.11,y+h+1.5,0,.41,.81,0)
      for(const side of [-1,1]){
        const z=side*d
        const edge=(t:number):P=>[x+s*w*t,y+h*.49*t**6,z]
        const ridge=(t:number):P=>[x+s*w*(.53+.47*t),y+h*((1-t)**2*.85+.15*(1-t)+.49*t*t)+.15,z*t]
        for(let i=0;i<10;i++) {
          const a=i/10,b=(i+1)/10
          const u=edge(a),v=edge(b)
          p.beam(gold,u,v,.28,.94)
          p.beam(red,[u[0],u[1]-.36,z],[v[0],v[1]-.36,z],.51)
          p.beam(gold,ridge(a),ridge(b),.32)
          if(grand && i>4) {
            const [rx,ry,rz]=ridge(a)
            p.rock(gold,rx,ry+.41,rz,.31,.59,a)
          }
        }
        for(let i=0;i<6;i++){
          const u=i/6,v=(i+1)/6
          p.beam(gold,[x+s*w,y+h*.49*u**6,z*u],[x+s*w,y+h*.49*v**6,z*v],.25)
        }
        const end=edge(1)
        p.beam(gold,end,[end[0]+s*.85,end[1]+1.13,z+.19*side],.32)
        p.drum(gold,x+s*w,end[1]-1.34,z,.064,2.8)
        p.drum(0xff6125,x+s*w,end[1]-2.08,z,.45,1.2,1.52)
        p.drum(gold,x+s*w,end[1]-2.77,z,.41,.21)
      }
    }
  }
  function column(x:number,y:number,z:number,h:number,r:number) {
    p.box(white,x,y+.36,z,3*r,.76,3*r)
    p.drum(white,x,y+1.17,z,1.38*r,1.07)
    p.drum(vermilion,x,y+.5*h,z,r,h)
    for(const dy of [1.87,h-2.1,h-1.62]) p.drum(gold,x,y+dy,z,r*1.09,.27)
    for(let j=0;j<3;j++){
      p.box(j===1?gold:jade,x,y+h-1.25+j*.52,z,(2.43+j*1.39)*r,.47,2*r)
      p.box(j===1?jade:red,x,y+h-1.25+j*.52,z,1.51*r,.54,(2.6+j*1.45)*r)
    }
  }
  function hall(x:number,y:number,w:number,levels:number) {
    const d=w*.62
    p.box(white,x,y,0,w*1.91,1.6,2*d)
    for(let j=0;j<levels;j++) {
      const r=w*(1-.14*j), h=6.5-j*.6
      p.box(red,x,y+h*.5,0,r*1.35,h,d*1.14)
      for(const s of [-1,1]) {
        const z=s*d*.58
        p.box(0xffa74c,x,y+h*.47,z,r*1.25,h*.57,.31,1.15)
        for(let i=-7;i<=7;i++) p.box(red,x+i*r*.087,y+h*.47,z+.21*s,.18,h*.62,.24)
        p.box(vermilion,x,y+h*.49,z+.24*s,r*1.31,.21,.2)
        for(const k of [-1,-.33,.33,1]) column(x+k*r*.71,y,z,h,.53)
        p.box(jade,x,y+h-.39,z,1.73*r,.81,.69)
      }
      roof(x,y+h,r,d*(1-j*.08),r*.42)
      y+=h+2.25
    }
  }
  function balustrade(x:number,y:number,z:number,width:number) {
    const count=Math.ceil(width/2.7)
    for(let j=0;j<=count;j++){
      const xx=x+width*(j/count-.5)
      p.box(white,xx,y+.88,z,.39,1.8,.39)
      p.drum(gold,xx,y+1.89,z,.27,.43)
    }
    for(const h of [.48,1.38]) p.box(white,x,y+h,z,width,.24,.23)
  }
  function gate(y:number) {
    for(let j=0;j<5;j++) p.box(j%2?0xb1c7c4:white,0,y-3+j*.71,0,68-2*j,.76,23-j)
    p.box(0x818e8c,0,y-8,11,17,3,18)
    for(const s of [-1,1]){
      p.beam(white,[s*8,y+.36,9],[s*8,y-6.57,20],.8)
      for(let j=0;j<8;j++){
        const x=s*8, z=9+1.56*j, h=y-j*1.0
        p.box(white,x,h+.81,z,.52,1.86,.52)
        p.drum(gold,x,h+1.84,z,.35,.32)
      }
      p.beam(white,[s*8,y+1.46,9],[s*8,y-5.54,20],.32)
      for(const z of [-4,4]){
        for(let j=0;j<3;j++){
          const height=y+3+j*5.7
          p.drum(gold,s*10,height,z,1.23,.17)
          p.box(gold,s*10,height+2.44,z+1.2,.62,.62,.13,0,Math.PI/4)
        }
      }
    }
    for(let j=0;j<14;j++) p.box(white,0,y-.53*j,9+j*.82,16,.58,1)
    for(const s of [-1,1]){
      for(const z of [-4,4]) {
        column(s*10,y,z,24,1.19)
        column(s*22,y,z,15,.9)
      }
      p.box(red,s*16,y+14,0,14,2,10)
      p.box(gold,s*16,y+13.16,5.04,14,.23,.19)
      roof(s*17,y+15,9.1,7,4.3)
      balustrade(s*18.7,y+.23,8.8,20)
      for(let i=0;i<6;i++){
        const k=i/5
        p.box(gold,s*(9.44-4*k),y+21.4+1.8*k,4.75,.76,1.4,.68,0,-s*.49)
      }
      for(let i=0;i<6;i++) {
        const x=s*(12+i*1.77)
        p.drum(gold,x,y+12.5,4.7,.063,1.7)
        p.drum(0xff5822,x,y+11.42,4.7,.5,1.43,1.35)
        p.drum(gold,x,y+10.38,4.7,.12,.76)
      }
    }
    p.box(jade,0,y+23,0,26,2.3,10)
    p.box(gold,0,y+21.85,0,27,.36,10.24)
    roof(0,y+24.4,16.4,9,5.55,true)
    p.box(vermilion,0,y+27,0,18,4,8)
    for(let i=-8;i<=8;i++) p.box(gold,i,y+27.6,4.1,.3,1.84,.2)
    roof(0,y+29,13.9,7.5,6.2,true)
    p.box(gold,0,y+22,6,10.4,4.15,.68)
    p.box(0x14374a,0,y+22,6.32,9.91,3.63,.38)
    // Hand-drawn strokes keep the plaque independent of installed CJK fonts.
    // Coordinates are on a 10 by 10 grid, right to left on the lintel.
    const text=[
      ['0191','5053','0393','030A','939A','9A8A','2446','7466','2676','565A','2888'],
      ['1181','0595','4145','4528','280A','4568','689A'],
      ['0030','000A','3034','0434','0232','6090','909A','6064','6292','6494','9A8A'],
    ]
    text.forEach((lines,i)=>{
      const xy=(line:string,k:number):P=>[(1-i)*3+(parseInt(line[k],16)-4.5)*.257,y+23.29-parseInt(line[k+1],16)*.259,6.57]
      for(const l of lines) p.beam(0xffdd76,xy(l,0),xy(l,2),.181,1.38)
    })
  }
  function pine(x:number,y:number,z:number,h:number) {
    p.beam(0x483c35,[x,y,z],[x+h*.19,y+h,z],.51)
    for(let j=0;j<5;j++) {
      const t=.42+j*.14,dx=h*(j%2?-.44:.53)*(1.38-t)
      p.beam(0x504737,[x+h*.19*t,y+h*(t-.2),z],[x+dx,y+h*t,z],.29)
      for(let k=-1;k<=1;k++)
        p.rock(k===0?0x155c51:k===1?0x347e62:0x286448,x+dx+k*h*.12,y+h*t+.37*Math.cos(k*5+j),z+k*.83,h*(.33-.14*t),h*.099,j*.73)
    }
  }
  const summits:number[]=[]
  for(let i=0;i<12;i++) {
    const a=i*tau/12+.29, main=i%6===0
    const y=main?26:13+rand()*16
    summits.push(y)
    origin(a,142)
    for(let k=0;k<26;k++){
      const x=rand()*(main?49:31)-(main?24.5:15.5),z=rand()*18-9
      const h=30+rand()*34
      peak(x,y-1.85,z,6+rand()*5,h*2,k%3?0x496a77:0x71898b)
      if(!main || Math.abs(x)>12) p.rock(0x307059,x,y-2.05,z,6,1.77,k)
      if(k%2===0){
        const h1=y-6-9*rand()
        const shelfX=main && Math.abs(x)<12 ? (x>0?12:-12) : x
        peak(shelfX,h1,14,3+rand()*2,39,0x5d7b85)
        p.rock(0x377661,shelfX,h1,14,3.6,.94,k)
        if(k%4===0) pine(shelfX,h1,14,3.4)
      }
    }
    if(main){
      peak(0,y-7.9,16,10,68,0x677f79)
      peak(0,y-8.5,21,7.5,62,0x677f79)
    }
    for(const s of [-1,1]){
      const x=(main?28:16)*s
      peak(x,y-1,5,8,62,0x536a78)
      const lip=(main?21:11)*s
      peak(lip,y-2,16,5.5,62,0x688688)
      p.rock(0x42795d,lip,y-2.4,16,6,1.36,0)
      p.rock(0x68bec1,lip,y-1.44,18.81,3.55,.49,0)
      for(let k=0;k<7;k++){
        const a=k*1.7
        const xx=lip+Math.sin(a)*3.88
        const yy=y-4-k*1.36
        peak(xx,yy,18,2.1,43,0x66797a)
        p.rock(0x357358,xx,yy,18,2.19,.78,a)
      }
      for(let j=0;j<6;j++){
        const dx=x+(j-3)*1.22
        p.rock(j%2?0x609461:0x307459,dx,y-.23,11,2.1,1.18,j*.64)
      }
      p.rock(0x2e6e59,x,y-1,5,8,2.1,1)
      pine(x,y,6,6+rand()*7)
      pine(x-s*3,y-1,9,5+rand()*3)
    }
    if(main) gate(y)
    else {
      hall(0,y,11+rand()*3,i%3===0?3:i%2?2:1)
      balustrade(0,y+.74,8,20)
    }
  }
  // Each span lies on the chord between two neighbouring islands.
  for(let i=0;i<12;i++){
    origin((i+.5)*tau/12+.29,142*Math.cos(Math.PI/12))
    const h=(j:number)=>T.MathUtils.lerp(summits[i],summits[(i+1)%12],j/24)+3.6*Math.sin(Math.PI*j/24)-.7
    for(let j=0;j<24;j++){
      const x=(j-12)*3.08
      p.beam(white,[x,h(j),0],[x+3.08,h(j+1),0],1.09,0,4.2)
      for(const z of [-2,2]){
        p.box(white,x,h(j)+.86,z,.31,1.7,.31)
        p.beam(gold,[x,h(j)+1.52,z],[x+3.08,h(j+1)+1.52,z],.22)
      }
    }
  }
  for(let i=0;i<100;i++) {
    const a=tau*i/100
    origin(a,220+rand()*92)
    const h=22+rand()*59+17*Math.cos(7*a)
    const top=h*(1-.66*Math.exp(-((Math.sin(a-.29)**2)*64)))
    const width=4+rand()*8
    peak(0,top,0,width,top+48,0x35637b)
    for(let j=0;j<4;j++){
      const dh=top*(.38+rand()*.57)
      peak((j-2)*5,dh,6+rand()*6,width*.55,dh+37,0x497789)
    }
    for(let j=0;j<4;j++) {
      const t=j*1.9, x=width*(.2+.39*Math.sin(t))
      const y=top-.56-j*.86
      p.rock(j%2?0x34524e:0x376453,x,y,width*.36*Math.cos(t),width*.44,1.9,t)
      if(j===1 && i%3!==0) pine(x,y,0,4+i%6)
    }
    for(let j=0;j<5;j++){
      const x=width*Math.sin(i+j)*.68
      const y=top*(.36+.12*j)
      peak(x,y,width*.68,2.8,top+24,0x326679)
      p.rock(0x305c52,x,y,width*.68,3.67,1.26,j)
    }
  }
  p.build(root)
  const stone=new T.InstancedMesh(crag(),new T.MeshBasicMaterial(),cliffs.length)
  cliffs.forEach(({m,col},i)=>{
    stone.setMatrixAt(i,m)
    stone.setColorAt(i,new T.Color(col))
  })
  root.add(stone)
  const tiles=new T.InstancedMesh(glazedTiles(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),roofs.length)
  roofs.forEach((m,i)=>tiles.setMatrixAt(i,m))
  root.add(tiles)
  return {root,summits}
}
