// S8 增补造型。沿用既有七格脸、双段手臂、裙褶和接触解算。色板依次为发色/阴影/高光、上衣/裙/边饰/配色。
import {bow,flower,daisy,badge,knot,nova,rosette,whale} from './s8_cast.js';

const W=0xfff9f5, ice=0xe5e8ff, gold=0xffc660, ink=0x292039, rose=0xf06284, sky=0x7adcff;
const blue=0x3059bd, indigo=0x292c62, jade=0x188264, orange=0xff761c, red=0xa01b37;
const silver=[0xd4dce7,0x929bbb,0xfff7e8], lilac=[0xe8dcff,0xad9bd5,0xfff9ff];
const frost=[0xdadfff,0x9ba6da,0xfefbff], sea=[0x395598,0x1e2c65,0x739cef];
const blonde=[0xffd69e,0xbd8358,0xffefc2], milk=[0xffeee6,0xd8b6bc,0xfffff3];
const green=[0x328163,0xe2ef8c], amber=[0xad4616,0xffbf4e], iris=[0x5c4ab0,0xd5bfff], aqua=[0x324abc,0x79eaff];
const twins=[0xc43576,0xffa0cd], pupil={
  round:[2.05,1.67,-.04,.48], soft:[1.77,1.53,-.045,.52],
  cat:[1.84,1.46,.092,.56], calm:[1.48,1.33,.028,.48]
};
function eyes([dark,light],shape,glint,other){
  const [height,width,slant,lash]=pupil[shape];
  return {dark,light,shape,glint,height,width,slant,lash,ink:0x382239,
    other:other&&{dark:other[0],light:other[1]}};
}

const pairs=[-1,1], silk=['1221','2332','2221','1211'], strand=['21','33','22','12','21','11'];
function star(put,x,y,z,r,c=gold,core=W){
  for(const a of [0,1.57])put(x,y,z,.37*r,2.26*r,.31*r,c,a);
  put(x,y,z+.11*r,1.02*r,1.02*r,.47*r,c,.785,['32','21']);
  put(x,y,z+.35*r,.62*r,.62*r,.23*r,core,.785);
}
function moon(put,x,y,z,r,c=gold){
  for(let i=0;i<9;i++){
    const a=1.15+i*.477;
    put(x+r*Math.cos(a),y+r*Math.sin(a),z,r*(.19+.39*Math.sin(i*.393)),r*.58,.38,c,a);
  }
}
function ring(put,x,y,z,w,h,c,line=.2,n=14){
  for(let i=0;i<n;i++){
    const a=i*Math.PI*2/n, dx=w*Math.sin(a), dy=h*Math.cos(a);
    put(x+w*Math.cos(a),y+h*Math.sin(a),z,line,Math.hypot(dx,dy)*6.65/n,.25,c,Math.atan2(dx,dy));
  }
}
function glasses(put,c){
  for(const d of pairs){
    ring(put,d*2.09,1.95,4.47,1.69,1.52,c,.19);
    put(d*3.92,2.34,3.55,.84,.22,2.24,c,d*.12);
    put(d*2.12-.94,3.19,4.64,.48,.12,.14,W,.58);
  }
  put(0,2.24,4.48,.99,.19,.21,c);
}
function beret(put,c,band,angle=.12){
  put(0,7.72,-.04,10.29,1.45,9.38,band,angle,['122221','211112']);
  put(-angle*5,8.73,-.25,11.41,1.91,9.97,c,angle,silk);
  put(-angle*3,9.92,-.39,9.26,1.44,8.74,c,angle,['22333222','12222221']);
  put(-angle*2,10.57,-.41,6.19,.79,6.45,c,angle);
  put(.43,11.11,-.2,1.16,.78,1.47,band,angle);
}
function lace(put,c=W,trim=ice){
  for(let i=-5;i<=5;i++){
    const a=.267*i,x=Math.sin(a),y=Math.cos(a);
    put(5.29*x,4.46+5.42*y,2.62,1.7,i%2?1.85:2.34,i%2?2.07:2.55,c,-a,silk);
    put(5.01*x,4.48+4.85*y,3.92,1.61,.38,.57,trim,-a);
  }
}
function bun(put,x,y,z,c,band){
  put(x,y,z,3.32,2.57,3.81,c,.31,silk);
  put(x,y+.08,z,2.66,3.46,3.58,c,.33,strand);
  put(x,y,z+1.74,2.55,1.8,.84,c,-.31,['232','121','211']);
  put(x,y-.09,z+2.2,1.6,.38,.29,band,.57);
}
function batWings(put,c,edge,width){
  for(const d of pairs){
    put(4.96*d,8.15,-3.41,5.85,.71,1.41,edge,d*.51);
    for(let i=0;i<7;i++){
      const x=(6.72+i*.73)*d*width,y=9.98-i*.41;
      const h=2.48+Math.abs(i%3-1)*.73+i*.27;
      put(x,y-h/2,-3.72,.82*width,h,.65,c,-.08*d,['3','2','2','1']);
      put(x,y,-3.73,.91*width,.63,.93,edge,-d*.43);
      if(i%3===0)put(x+.11*d,y-h*.51,-3.34,.27,h+.78,.32,edge,d*.12);
    }
  }
}
function ears(hinge,c,inside=0xffa5bd,tip=c){
  for(const d of pairs){
    const put=hinge(d>0?'tailL':'tailR',4.1*d,7.49,.65,9);
    put(d*4.2,8.46,.54,3.3,3,2.95,c,-.17*d,silk);
    put(d*5.03,9.91,.56,2.04,2.42,2.62,c,-.17*d,strand);
    put(d*5.51,11.31,.55,1.24,1.3,2.18,tip,-.17*d);
    put(d*4.43,9.04,2.11,2.11,2.28,.57,inside,-.22*d,silk);
    put(d*5.01,10.28,2.04,.89,1.59,.64,inside,-.32*d);
    put(d*4.04,9.84,2.49,5.41,.82,1.1,c,.76*d,strand);
    put(d*4.35,8.57,2.54,1.93,.77,.38,W,-.27*d);
  }
}
function curl(hinge,c,light,y=9.18){
  const put=hinge('curl',-.97,y,2.11,5);
  put(-1.57,y+.63,2.11,.58,2.14,.73,c,.76);
  put(-1.36,y+1.81,2.11,1.76,.58,.76,c,.57);
  put(.05,y+2.2,2.11,1.48,.49,.81,light,-.14);
  put(.89,y+1.56,2.11,.52,1.37,.84,c,.47);
}
function tails(put,kind,c,end){
  // 偏向椅侧的外轮廓，根部和腰背相连。背面看得见从发尾下方探出的弯钩。
  const whale=kind==='whale',dragon=kind==='dragon';
  const points=whale?[[0,3],[3.1,1.05],[5.63,.62],[7.52,1.48],[8.62,3.19],[8.92,4.99]]:
    [[0,3],[3,1],[5,.6],[7,-.14],[8.84,.19],[10,1.61],[10.3,3.51],[9.43,5.08],[8.06,5.61]];
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[u,v]=points[i],w=dragon?2.96-i*.27:whale?2.33-i*.21:1.18;
    const angle=Math.atan2(x-u,v-y), length=Math.hypot(x-u,y-v);
    put((x+u)/2,(y+v)/2,-3.14,w,length+.61,w,i>5?end:c,angle,whale?['23','22','12','11']:['3','2','2','1']);
    if(whale&&i<5)put((x+u)/2+Math.cos(angle)*w*.4,(y+v)/2+Math.sin(angle)*w*.4,-3.11,
      w*.33,length+.37,w*.93,0xadbffe,angle,['3','2','1']);
  }
  if(whale)for(const d of pairs){
    put(8.94+d*1.04,5.56,-3.2,1.44,2.99,1.67,end,-d*1.03,['23','22','11']);
    put(8.96+d*2.11,6.32,-3.16,1.18,2.11,1.36,end,-d*.58,['32','22','21']);
    put(8.96+d*2.53,7.23,-3.15,.66,1.46,1.04,end,-d*.19,['3','2']);
  }
  if(whale){
    put(8.91,4.94,-3.24,1.24,1.75,1.5,end,-.18,['23','12']);
  }
}

// 发梢用独立关节，颜色变化沿发束走，侧视角保留后脑到发尾的连续轮廓。
function locks(style,d,lock,tip,back){
  const {cut,hair:[base,dark,light],accent,end=dark}=style;
  // 发束的明暗沿长度延伸。丝带和发束分开画，窄绺不重复画横向高光。
  const edge=d>0?['22','22','22','21','21','11']:['22','22','22','12','12','11'];
  const turn=d>0?['222','222','221','211']:['222','222','122','112'];
  const braid=cut==='braid'||cut==='sidebraid'&&d>0;
  const pony=cut==='twin'||cut==='ringlet'||cut==='side'&&d>0||cut==='rider'&&d>0;
  if(style.long){
    back(2.22*d,-3.49,-4.27,3.59,10.28,2.4,base,-.08*d,d>0?
      ['2221','2221','2232','1232','1222','1222','1122','1122']:
      ['1222','1222','2222','2221','2321','2321','2211','2211']);
    if(cut==='long'||cut==='sidebraid'){
      back(1.21*d,-7.37-.42*d,-4.64,2.26,4.89,1.92,base,d*.18,edge);
      back(1.48*d,-9.63-.37*d,-4.3,1.65,1.83,1.73,end,-d*.44,['32','11']);
    }
    back(4.4*d,-1.41,-2.77,2.36,9.13,3.48,base,.17*d,edge);
    back(4.72*d,-6.5,-3.03,2.68,5.49,3.31,base,-.33*d,turn);
    back(3.39*d,-8.49,-3.62,2.38,3.12,2.61,end,.29*d,turn);
    if(cut==='wave'||cut==='flow'){
      for(let i=0;i<4;i++){
        const e=i%2?1:-1;
        back((5.05+i*.23)*d,-.99-i*2.82,-2.85,2.31,4.2,3.15,i>1?end:base,e*d*.47,turn);
      }
      const flow=cut==='flow';
      back(1.2*d,-8.22,-4.43,2.71,flow?5.46:3.82,2.51,base,-d*.21,edge);
      back(1.32*d,flow?-11.16:-9.72,-4.4,1.94,flow?3.16:2.13,2.24,end,d*.32,turn);
    }
  }
  lock(4.64*d,1.13,.16,2.19,4.44,5.58,base,.14*d,edge);
  if(pony){
    const high=cut==='side'||cut==='rider', y=high?6.61:5.2;
    back(5.51*d,y,-.74,3.56,3.08,4.13,accent,.23*d,silk);
    for(let i=0;i<6;i++){
      const x=d*(6.61+.38*i+.57*Math.sin(i*1.53)), e=i%2?1:-1;
      back(x,y-1.19-i*2.49,-1.79-i*.23,3.1-i*.17,3.83,3.64-i*.18,i>=4?end:base,d*(.19+.42*e),turn);
      // 螺旋卷外沿接住光，卷底用原发色过渡，末段保留渐变。
      if(cut==='ringlet')back(x,y-1.21-i*2.49,.04-i*.23,3.49-i*.15,1.07,1.58,i>=4?end:base,.41*d,
        d>0?['2344','1233']:['4432','3321']);
      if(cut==='rider'||cut==='side')back(x+d*.88,y-1.24-i*2.49,.12-i*.23,.54,3.68,.76,end,d*(.19+.42*e));
    }
  }
  if(braid){
    for(let i=0;i<5;i++){
      const e=i%2?1:-1;
      lock((4.54+.23*e)*d,1.54-i*.96,2.96,1.94,1.61,2.18,e>0?base:light,e*d*.61,turn);
    }
    bow(tip,4.77*d,-3.13,3.27,.84,accent,gold);
    tip(d*4.92,-4.66,2.94,1.45,2.32,1.61,base,.26*d,edge);
  }else if(cut==='bob'||cut==='sidebraid'||cut==='short'||cut==='puff'){
    lock(4.58*d,.06,1.88,2.11,4.44,3.63,base,.24*d,turn);
    tip(4.36*d,-1.64,.25,2.41,2.86,5.06,base,-.49*d,edge);
    tip(3.97*d,-2.84,1.15,1.93,1.41,3.73,end,-.47*d,turn);
    if(cut==='bob'||cut==='short'){
      tip(d*4.26,-2.21,2.8,1.35,2.33,1.16,base,-d*.39,turn);
      back(d*3.29,-1.61,-4.03,2.28,3.38,2.53,base,-d*.21,turn);
      back(d*1.32,-1.46,-4.09,2.19,2.41,2.38,dark,d*.27,['22','21']);
    }
    if(cut==='puff'){
      bow(lock,4.97*d,.27,3.24,.95,accent,light);
      tip(5.94*d,-1.83,.77,3.03,3.07,3.68,base,.56*d,turn);
      tip(6.44*d,-3.42,.74,2.06,1.15,2.83,base,-.38*d,turn);
    }
  }else{
    const wide=cut==='wave'||cut==='flow'||cut==='curl', dy=wide?1.04:0;
    lock(4.18*d,.14,2.81,1.41,4.91,1.88,base,.2*d,edge);
    tip(4.38*d,-2.66,2.61,1.64,3.33,1.92,base,-d*.4,edge);
    tip(4.03*d,-4.46-dy*.47,2.83,1.19,2.11+dy,1.52,end,d*.38,edge);
    if(wide){
      lock(5.44*d,-.21,-.24,1.95,4.46,3.26,base,d*.51,turn);
      tip(5.56*d,-3.01,.21,2.09,3.46,2.81,end,-d*.5,turn);
      tip(5.32*d,-4.89,.59,1.63,1.96,2.19,end,d*.47,turn);
    }
  }
}

export {W,ice,gold,ink,rose,sky,blue,indigo,jade,orange,red,silver,lilac,frost,sea,blonde,milk,green,amber,iris,aqua,twins,eyes,pairs,silk,strand,star,moon,ring,glasses,beret,lace,bun,batWings,ears,curl,tails,locks,bow,flower,daisy,badge,knot,nova,rosette,whale};

// 不同分缝和发尾的下缘要避开眨眼、上视时的睫毛，最短的齐刘海在眉梢以上。
function fringe(put,style){
  const [base,dark,light]=style.hair, side=style.sweep<0?-1:1;
  if(style.bangs==='part'){
    for(const d of pairs){
      put(1.59*d,6.41,4.46,2.63,3.31,1.12,base,d*.57,['222','332','222','221']);
      put(2.34*d,5.04,4.47,1.52,2.37,1.06,base,d*.77,['22','22','11']);
      put(1.46*d,6.62,5.04,1.67,.39,.18,light,d*.63);
    }
    put(0,7.01,4.5,.32,1.61,.34,dark,-.31);
  }else if(style.bangs==='side'){
    put(-1.33*side,7.11,4.37,3.36,2.24,1.14,base,-.42*side,['222','222','221']);
    put(.09,5.89,4.55,2.21,4.59,1.18,base,side*.79,['22','33','22','22','21','11']);
    put(1.39*side,4.93,4.68,1.67,2.53,1.12,base,side*1.05,['222','222','211']);
    put(-1.37*side,6.63,5.17,.36,1.48,.18,light,side*.78);
    put(-1.64*side,5.33,4.66,.77,2.31,.87,base,-.19*side,['2','2','1']);
  }else{
    for(let i=-2;i<=2;i++){
      const len=3.33+(.34*Math.cos(i*3))+(style.bangs==='hime'?.04:.25*i*side);
      put(i*1.21,7.58-len*.5,4.49,1.36,len,1.17,base,i*.043,
        i<0?['22','22','22','22','12','11']:['22','22','22','22','21','11']);
      put(i*1.21-.1,6.51+.22*Math.cos(i*1.31),5.13,.97,.34,.18,base,.06*i,[Math.abs(i)===2?'3':'4']);
    }
    if(style.bangs==='hime')for(const d of pairs)
      put(3.83*d,2.41,4.28,1.21,4.72,1.36,base,-d*.032,['2','2','2','1']);
  }
}

function shade(c){
  return ((c>>16)*.71<<16)|(((c>>8)&255)*.71<<8)|((c&255)*.78);
}

function dress(put,style){
  const {collar,coat,panel,edge,accent,trim}=style;
  const open=collar==='blazer'||collar==='jacket';
  const cape=collar==='royal'||collar==='cape';
  if(open){
    put(0,7.18,2.01,3.98,6.66,.32,trim,0,['12221','22322','12221','23212']);
    for(const d of pairs){
      put(d*2.13,6.84,2.08,2.06,7.7,.61,coat,-d*.105,silk);
      put(d*1.07,7.03,2.39,.21,7.33,.22,edge,-d*.104);
      if(collar==='blazer'){
        put(d*1.52,8.67,2.55,1.37,4.41,.39,panel,-d*.44,silk);
        put(d*1.97,9.73,2.83,2.01,1.22,.37,trim,-d*.4);
        put(d*2.09,5.28,2.48,1.74,.41,.28,edge,d*.2);
      }else{
        put(d*1.83,9.4,2.39,1.76,2.36,.67,edge,-d*.41,silk);
        put(d*2.1,5.86,2.47,1.44,1.27,.26,panel,0,['11','33','22']);
      }
    }
    put(0,8.15,2.38,.69,3.43,.31,accent,.09,silk);
    put(.12,9.36,2.5,.9,.86,.46,accent,.785);
  }else if(cape){
    put(0,6.38,-2.39,7.12,9.02,1.18,panel,0,['122221','222232','212212','121121','101101']);
    put(0,2.26,-2.98,7.17,.47,.31,edge);
    for(const d of pairs){
      put(1.73*d,9.44,2.02,3.19,2.99,.96,panel,.36*d,silk);
      put(1.74*d,8.14,2.52,3.57,.38,.29,edge,.36*d);
      put(1.56*d,6.13,2.11,.27,4.68,.26,edge,-.28*d);
      put(2.43*d,6.24,-2.92,.53,8.19,.37,edge,d*.11);
      if(collar==='royal'){
        for(let i=0;i<3;i++)put(d*.82,5.07+i*1.11,2.26,1.86,.25,.22,accent,d*.43);
      }
    }
    star(put,0,8.36,2.81,1.1,edge,accent);
  }else if(collar==='hood'||collar==='fur'){
    const fur=collar==='fur';
    put(0,9.28,-2.16,6.94,3.97,2.95,panel,0,silk);
    put(0,7.63,-2.88,4.86,2.92,2.12,panel,0,silk);
    put(0,5.61,2,4.9,2.12,.58,fur?panel:coat,0,['11211','32223','22122','11111']);
    put(0,8,2.08,.31,6,.26,edge);
    for(const d of pairs){
      put(d*1.45,9.98,2.16,3.59,1.73,1.35,fur?trim:panel,d*.38,silk);
      put(d*.87,8.18,2.6,.23,3.49,.27,trim,.11*d);
      put(d*.98,6.64,2.67,fur?1.14:.44,1.11,fur?1.12:.49,fur?trim:accent,.24*d,silk);
      if(fur)for(let i=0;i<4;i++)put(d*(.41+.81*i),9.41+.32*i,2.58,1.17,1.69,1.28,trim,d*.5,silk);
    }
  }else{
    const maid=collar==='maid',sail=collar==='sailor';
    put(0,8.6,-2.06,6.32,4.27,.42,sail?panel:coat,0,silk);
    if(sail)for(const y of [6.87,7.34])put(0,y,-2.34,6.33,.21,.18,trim);
    if(maid){
      put(0,6.74,2.19,3.92,6.72,.58,trim,0,silk);
      bow(put,0,4.43,-2.32,1.29,trim,accent);
    }
    for(const d of pairs){
      put(d*1.63,9.39,2.16,2.28,3.4,.91,sail?panel:trim,-d*.58,silk);
      put(d*1.41,9.05,2.69,.33,3.84,.24,sail?trim:edge,-d*.62);
      if(maid)for(let i=0;i<5;i++)put(2.11*d,5.56+i*1.08,2.33,1.11,1.28,.83,trim,.73*d,silk);
    }
    bow(put,0,8.37,2.81,1.09,accent,edge);
    for(let i=0;i<3;i++)put(0,4.7+1.08*i,maid?2.57:2.19,.52,.52,.36,edge,.785);
  }
  put(0,3.84,2.12,6.22,.74,.54,edge,0,['33333','12221']);
  put(0,3.84,2.4,1.23,.91,.38,accent,0,['3323','1112']);
}

export function look(medium,hair,eye,cut,[coat,panel,edge,accent],collar,border,config={}){
  const style={
    medium,hair,eyes:eye,cut,coat,panel,edge,accent,collar,
    sleeve:coat,shoulder:coat,puff:coat,braid:accent,trim:W,
    long:['wave','flow','long'].includes(cut),apron:collar==='maid',
    skirt:[shade(panel),shade(panel),panel,edge],
    border:({check:'plaid',stripe:'sailor',flower:'lace'})[border]||border,
    cuff(arm,cuff,d){
      if(collar==='royal'||collar==='cape'){
        arm(0,-.92,0,3.68,2.46,4.01,panel,0,silk);
        arm(0,-2,0,3.79,.36,4.11,edge);
        arm(.83*d,-.79,2.16,.76,.76,.26,edge,.785);
      }else if(collar==='fur'||collar==='maid'){
        cuff(0,-3.69,0,4.13,1.61,4.07,style.trim,0,['1221','3333','2121','1231']);
        cuff(0,-2.94,0,4.21,.33,4.22,accent);
      }else{
        arm(0,-1.74,0,3.48,.39,3.97,edge);
        cuff(0,-2.5,0,3.53,.26,3.76,accent);
        cuff(.83*d,-1.57,1.67,.55,.55,.29,edge,.785);
      }
    },
    shoe(put,d,y){
      put(.1*d,y,2.07,3.34,.32,.26,edge);
      if(border==='flower')flower(put,.79*d,y,2.26,.63,accent);
      else if(border==='star')star(put,.94*d,y+.09,2.29,.62,edge,accent);
      else if(border==='lace')bow(put,.74*d,y+.09,2.31,.55,accent,edge);
      else put(.96*d,y,2.23,.69,.69,.21,accent,.785,['32','21']);
    },
    ...config
  };
  if(style.bangs)style.fringe=put=>fringe(put,style);
  style.locks=(...args)=>locks(style,...args);
  style.dress=put=>dress(put,style);
  style.adorn=(T,p,part,blocks,hinge,back)=>{
    const put=blocks(T,p.head,150,'hair:accessories').put;
    const torso=blocks(T,p.body,100,'accessories');
    torso.mesh.scale.y=p.head.position.y/12;
    if(style.tail){
      const root=part('tail',p.body,0,3,-3.14), tail=blocks(T,root,16,'tail:scales');
      root.userData.kind=style.tail;
      tail.mesh.position.set(0,-3,3.14);
      tails(tail.put,style.tail,style.tailColor??hair[0],style.tailTip??accent);
    }
    config.adorn({T,p,part,blocks,hinge,back,put,body:torso.put});
    if(torso.mesh.count===0)torso.mesh.visible=false;
  };
  return style;
}
