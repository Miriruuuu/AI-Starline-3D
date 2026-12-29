import * as T from 'three'
import { Architecture } from '../core/architecture'
import { randomStream } from '../core/world'
import { underwaterStone, type Water } from './water'

const marble = 0xb2dbca, shadow = 0x245066, patina = 0x317e82, gold = 0xf2af54
const pearl = 0x79fef5, amber = 0xffba61
const tau = 2*Math.PI

function pillar(p: Architecture, x: number, y: number, z: number, h: number, r: number, broken=false) {
  p.box(shadow,x,y+.4,z,3.35*r,.8,3.35*r)
  p.drum(gold,x,y+1,z,1.47*r,.44)
  for (let j=0;j<4;j++) {
    const height = (h-2)/4
    p.drum(marble,x,y+1+(j+.5)*height,z,r*(1.09-j*.035),height-.06)
  }
  for(let i=0;i<10;i++) {
    const a = tau*i/10
    p.drum(0x77a8a6,x+r*Math.sin(a),y+h/2,z+r*Math.cos(a),r*.085,h-3)
  }
  if (broken) return
  p.drum(gold,x,y+h-1.2,z,r*1.19,.75)
  p.drum(pearl,x,y+h-.74,z,r*1.25,.18,1.15)
  p.box(marble,x,y+h-.27,z,r*3.18,.72,r*3.18)
  for (const s of [-1,1]) p.box(gold,x+s*r*1.04,y+h-1,z+r,1.1,1.1,.85,0,Math.PI/4)
}

function arch(p: Architecture, x:number, y:number, z:number, radius:number, blocks=21) {
  for(let j=0;j<blocks;j++) {
    const a=(j+.5)*Math.PI/21, dx=Math.cos(a), dy=Math.sin(a)
    const width=radius*Math.PI/21
    p.box(j%2 ? marble : 0x84b7b8,x+radius*dx,y+radius*dy,z,width+.14,2.8,3.2,0,a-Math.PI/2)
    p.box(gold,x+(radius+1.42)*dx,y+(radius+1.42)*dy,z,width+.21,.32,3.55,0,a-Math.PI/2)
    p.box(pearl,x+(radius-1.41)*dx,y+(radius-1.41)*dy,z,width*.81,.22,3.31,1.05,a-Math.PI/2)
    if(j%3===1) p.box(patina,x+radius*dx,y+radius*dy,z+1.67,1,1,.4,0,Math.PI/4+a)
  }
}

function cupola(p: Architecture,x:number,y:number,z:number,r:number) {
  p.drum(gold,x,y,z,r*1.14,r*.22)
  for(let i=0;i<9;i++) {
    const v=i/9
    p.drum(i===1 ? gold : patina,x,y+r*(.17+v),z,r*Math.sqrt(1-v*v),r*.13)
  }
  for(let i=0;i<10;i++) {
    const a=i*tau/10
    for(let k=0;k<5;k++) {
      const point=(j:number):[number,number,number]=>{
        const s=j*Math.PI/10, b=r*1.065*Math.cos(s)
        return [x+b*Math.sin(a),y+r*(.14+Math.sin(s)),z+b*Math.cos(a)]
      }
      p.beam(gold,point(k),point(k+1),r*.054)
    }
  }
  p.drum(gold,x,y+r*1.37,z,r*.093,r*.65)
  p.rock(amber,x,y+r*1.75,z,r*.13,r*.24,0)
}

function shrine(p:Architecture) {
  for(let j=0;j<6;j++) p.box(j%2 ? marble : shadow,0,14+j,0,64-j*2,1,32-j*2)
  for(let j=0;j<9;j++) p.box(marble,0,12+j*.82,21-j*1.1,18,.85,1.45)
  for(const s of [-1,1]) {
    pillar(p,13*s,19,4,26,1.78)
    for(const z of [-7,5]) for(const x of [19,25]) pillar(p,x*s,19,z,19,1.38)
    p.box(marble,22*s,39,-1,11,2,18)
    p.box(gold,22*s,40,-1,12,.57,19)
    cupola(p,22*s,40,-1,5.2)
    for(let i=0;i<5;i++) p.box(amber,s*(18+i*2),38.92,8.14,.78,.78,.4,1.36,Math.PI/4)
  }
  arch(p,0,45,4,13)
  // Free-standing trident in the central portal. Gilded prongs surround a pearl.
  p.drum(shadow,0,21,5,4.1,4)
  p.drum(gold,0,23,5,4.5,.75)
  for(let i=0;i<16;i++){
    const a=tau*i/16
    p.box(pearl,4.1*Math.sin(a),21,5+4.1*Math.cos(a),.72,.72,.22,1.55,Math.PI/4,a)
  }
  for(const s of [-1,1]) {
    for(let i=0;i<4;i++) {
      const x=s*(12.7+i*4.1)
      p.box(shadow,x,16.5,14,3.6,4.5,2)
      p.box(gold,x,18.8,14,3.95,.44,2.36)
      p.box(pearl,x,16.5,15.13,1.14,1.14,.38,1.2,Math.PI/4)
    }
    for(let i=0;i<8;i++) {
      p.box(gold,s*9,13+i*.82,21-i*1.1,.6,2.6,.57)
      p.drum(pearl,s*9,14.45+i*.82,21-i*1.1,.41,.53,1.35)
    }
  }
  p.drum(gold,0,37.5,5,.74,29)
  p.drum(amber,0,37.5,5.75,.15,27,1.8)
  for(const s of [-1,1]) {
    p.beam(gold,[0,36,5],[s*5.4,40,5],1.15)
    p.beam(gold,[s*5.4,40,5],[s*5.4,47,5],1.15)
    p.box(amber,s*5.4,47,5,2.35,2.35,1.36,1.6,Math.PI/4)
    p.beam(gold,[s*5.4,47,5],[s*5.4,50,5],.52)
  }
  p.box(amber,0,52,5,3.26,3.26,1.35,1.6,Math.PI/4)
  p.box(pearl,0,37,6,2.9,2.9,.8,2.3,Math.PI/4)
  for(let j=0;j<13;j++) p.box(gold,0,58+j*.67,4,4.2-j*.29,.76,4-j*.26)
  p.drum(amber,0,68,4,.24,4,1.7)
}

// Half-buried ribbed hull and a snapped mast, leaning out from a shelf.
function wreck(p: Architecture) {
  const hull=0x693e34, rim=0xc18b57
  for(let j=-6;j<=6;j++) {
    const x=j*2, height=12+.25*x+.048*x*x
    for(const s of [-1,1]){
      const z=s*(5-.027*x*x)
      p.beam(rim,[x,height-6,0],[x,height+1,z],.48)
      for(let k=0;k<5;k++){
        if(j===-2 && k>2) continue
        p.box(hull,x,height-k*1.04,z*(1-k*.11),2.28,1,.53,0,.25+.091*x)
      }
    }
  }
  p.beam(hull,[0,10,0],[6,35,0],.86)
  p.beam(hull,[-6,29,0],[15,24,0],.55)
  p.beam(hull,[9,16,0],[16,33,0],.68)
  p.beam(rim,[-11,15,0],[6,35,0],.13)
  p.beam(rim,[5,32,0],[11,21,0],.15)
  for(let i=0;i<9;i++) {
    const h=3+Math.sin(i*4)*2
    p.box(0xb4ba96,-4+i*1.15,28.5-i*.28-h*.5,0,1.18,h,.14,0,.19)
  }
}

function coral(p:Architecture,x:number,y:number,z:number,r:number,rand:()=>number) {
  const hue=[0xff625b,0xff8bb1,0xec9764,0xae70fe][Math.floor(rand()*4)]
  const branch=(a:[number,number,number],angle:number,size:number,level:number)=>{
    const b:[number,number,number]=[a[0]+size*Math.sin(angle),a[1]+size*Math.cos(angle),a[2]+size*(rand()-.5)]
    p.beam(hue,a,b,size*.21,.62)
    if(level>0) {
      branch(b,angle-.22-rand()*.65,size*.76,level-1)
      branch(b,angle+.22+rand()*.65,size*.76,level-1)
    } else p.drum(0xffb6a4,...b,.12,.34,1.45)
  }
  branch([x,y,z],rand()-.5,r,3)
}

export function buildReef(seed:number,water:Water) {
  const rand=randomStream(seed), root=new T.Group()
  const p=new Architecture()
  const face=(a:number,r:number)=>p.origin(Math.sin(a)*r,0,-Math.cos(a)*r,-a)
  // Separate the whale lane, the two main sanctuaries and the distant skyline.
  for(let i=0;i<58;i++) {
    const a=i*tau/58
    face(a,163+rand()*43)
    const h=6+rand()*32+11*Math.cos(5*a)
    const r=3+rand()*5
    p.rock(shadow,0,-27,0,19,43+rand()*17,a)
    p.drum(0x517b85,0,h/2-12,0,r,h+24)
    p.drum(0x9be4d9,0,h-3,0,r*1.06,.62,.39)
    if(i%3===0) cupola(p,0,h,0,r)
    else {
      p.drum(patina,0,h+2,0,r*.68,4)
      p.drum(gold,0,h+6,0,.42,7)
    }
  }
  for(let i=0;i<12;i++) {
    const a=i*tau/12+.34, main=i%6===0
    face(a,main ? 128 : 112+rand()*16)
    for(let j=0;j<18;j++) {
      const x=rand()*60-30, z=rand()*27-11
      p.rock(j%2 ? 0x235269 : 0x356677,x,-18,z,10+rand()*7,25+rand()*10,j)
    }
    if(main) shrine(p)
    else {
      const y=11+rand()*9
      p.box(shadow,0,y-4,0,40,8,12)
      p.box(marble,0,y,0,41,1,13)
      if(i%3===0) {
        for(const x of [-12,12]) pillar(p,x,y,0,22,1.78)
        arch(p,0,y+22,0,12, i===3 ? 21 : 14)
      } else {
        for(let j=-2;j<=2;j++) pillar(p,j*8,y,0,j<1 ? 19 : 6+rand()*10,1.6,j>0)
        p.box(marble,-8,y+20,0,21,2,6)
        p.box(gold,-8,y+21,0,22,.52,7)
        if(i%2) cupola(p,-8,y+21,0,5.5)
      }
    }
    if(i===2 || i===9) {
      face(a,98)
      wreck(p)
      face(a,116)
    }
    for(let j=0;j<11;j++) {
      const x=(j-5)*5, h=9+rand()*12
      if(main && Math.abs(x)<11) continue
      p.rock(0x346377,x,h-16,15,7,17,j)
      p.rock(0x238686,x,h,15,4,2,j)
      if(rand()>.41) {
        coral(p,x,h+1,16,1.4+rand()*2,rand)
        coral(p,x-1.7,h+.8,17,.76+rand(),rand)
      }
      for(let k=0;k<8;k++) {
        const dx=rand()*6-3, z=16+rand()*2, len=rand()*3.3+.48
        p.beam(k%2?0x15ae9a:0x46d9ac,[x+dx,h,z],[x+dx*1.49,h+len,z+.62],.27,.47,.61)
      }
      for(let k=0;k<4;k++) {
        const y=h-3-rand()*17
        p.rock(k%2 ? 0x278179 : 0x1c6372,x,y,20,2+rand()*2.9,.4+rand()*.36,k)
      }
    }
  }
  p.build(root)
  underwaterStone(root,water)
  root.name='Poseidon sanctuary and reefs'
  return root
}
