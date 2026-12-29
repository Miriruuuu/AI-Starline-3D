// S8 接龙选手。沿用 Gemini 的像素阴影、坐姿和表情骨架。
import {pixelBlocks, outfit, expression, strandTip, faceBlock} from './s8_gemini.js';

const skin=0xffdecf, white=0xfff9f6, gold=0xffbd41, jade=0x127456, cobalt=0x3359bb;
const violet=0x9551c7, ink=0x392e47, coral=0xf05a7c, pearl=0xffefe9;
const sage=0x518f72, midnight=0x302d56, brass=0xeab571, rust=0xbe5932, apricot=0xf78d5b, scarlet=0xbf2626;
const looks={
  sol:{
    hair:[0xdbe1e5,0xa7b0bc,0xfff7e9],
    eyes:{light:0xe4e78c,dark:0x428e7b,ink:0x493344,height:2.04,width:1.71,slant:-.018,lash:.48,shape:'round',glint:'leaf'},
    coat:0xa3cbb0, skirt:[0x3d7365,0x649980,0x95c8a0,0x305d58], sleeve:0x9dc7a9,puff:0xb0d9b6,
    braid:sage,edge:sage,trim:white,border:'sailor',
    cuff(arm,cuff){cuff(0,-2.67,0,3.57,.31,3.76,white);}
  },
  kimi:{
    hair:[0xd4c9f5,0x988ccf,0xfaf0ff],
    eyes:{light:0xffc0d2,dark:0x7772d0,ink:0x423057,height:1.72,width:1.55,slant:-.07,lash:.58,shape:'soft',glint:'diamond'},
    coat:midnight,skirt:[midnight,0x484373,0x7871a3,0x25254a],apron:true,sleeve:midnight,puff:0x504b7a,
    braid:0xe4dcff,edge:brass,sock:0x453f6b,trim:0xffefff,border:'lace',
    shoe(put,d,y){bow(put,.58*d,y+.02,2.19,.55,white,brass);},
    cuff(arm,cuff){
      cuff(0,-3.71,0,4.06,1.72,4.03,0xf7f0ff,0,['3333','1212','2323']);
      cuff(0,-3.05,0,4.11,.32,4.11,0xbab1e9);
      arm(0,-.86,2,.65,.65,.26,brass,.785);
    }
  },
  neon:{
    medium:true,
    hair:[0x8276d8,0x504399,0xbc92ee],
    eyes:{light:0xff97b2,dark:0xb63379,other:{light:0xffdf63,dark:0xbb6a21},ink:0x43213f,
      height:1.91,width:1.48,slant:.095,lash:.62,shape:'cat',glint:'star'},
    coat:0x393261,skirt:[0x34305c,0x554381,0x9d81d6,0x2a214b],sleeve:0xdcc9ff,shoulder:skin,puff:skin,
    braid:0xf1e2ff,edge:brass,sock:0x494074,trim:0xe5ceff,border:'star',
    shoe(put,d,y){
      put(0,y+1.39,0,3.25,3.03,3.57,midnight,0,['1211','1221','1321','1211']);
      put(0,y+2.86,0,3.35,.31,3.69,brass);
      gem(put,d*.37,y+2.57,1.97,.79);
    },
    cuff(arm,cuff){
      arm(0,-2.5,0,3.61,1.06,3.94,0xf6eaff,0,['2323','1111']);
      arm(0,-2.96,0,3.68,.27,4,brass);
      for(const d of [-1,1])cuff(d*.66,-1.63,1.63,.21,2.87,.24,midnight,d*.44);
      cuff(0,-2.01,1.94,.86,.86,.24,midnight,.785);
      cuff(0,-2.01,2.1,.53,.53,.19,0xaaf4ff,.785);
    }
  },
  sonnet:{
    medium:true,
    hair:[0xe88448,0xa4462a,0xffbc7b],
    eyes:{light:0xffc584,dark:0x8c5135,ink:0x46242d,height:1.48,width:1.32,slant:.04,lash:.5,shape:'calm',glint:'line'},
    coat:0xffebd3,skirt:[0x5a302b,0x9e4734,0xd16f47,0x422632],sleeve:0xffead5,shoulder:0xffddb8,
    puff:0xffebd7,braid:brass,edge:0x61342f,sock:0xfff4e0,trim:0xffd080,border:'plaid',shortSock:true,
    shoe(put,d,y){
      put(0,y,2.06,2.93,.28,.2,brass);
      put(.87*d,y,2.24,.74,.74,.29,brass,.785,['42','21']);
      put(.87*d,y,2.4,.37,.37,.18,rust,.785);
    },
    cuff(arm,cuff,d){
      daisy(arm,1.12*d,-1.06,2.01,.74,rust,brass);
      cuff(0,-3.89,0,4.03,1.22,4.09,pearl,0,['1212','2323']);
    }
  },
  haiku:{
    hair:[0xffb59d,0xe57b62,0xffddba],
    eyes:{light:0xffcd71,dark:0xac5441,ink:0x55303b,height:1.93,width:1.54,slant:-.055,lash:.46,shape:'round',glint:'pearl'},
    coat:white,skirt:[0x9f4e37,0xd6714f,0xf3a46c,0x71363a],sleeve:white,puff:pearl,braid:apricot,edge:rust,border:'plaid',
    shoe(put,d,y){flower(put,.87*d,y,2.18,.67,apricot);},
    cuff(arm,cuff){
      cuff(0,-3.48,0,3.94,2.04,4.03,white,0,['12221','23332','12221','21112']);
      for(const y of [-3.11,-3.94])cuff(0,y,2.06,.46,.46,.23,brass,0,['42','21']);
    }
  },
  doubao:{
    hair:[0x392830,0x251927,0x6e4548],
    eyes:{light:0xc77957,dark:0x633139,ink:0x2c1823,height:1.71,width:1.63,slant:.044,lash:.57,shape:'soft',glint:'bubble'},
    coat:0x302b33,skirt:[0x241e2a,0x39313f,0x504451,0x231d2b],sleeve:0x302a34,shoulder:0x342d38,
    puff:0x39313c,braid:0x28232d,edge:scarlet,sock:0x433844,trim:0xe44732,border:'plaid',
    shoe(put,d,y){
      for(const a of [-1,1])put(0,y+.05,2.13+.08*a,2.13,.23,.17,scarlet,.37*a);
    },
    cuff(arm,cuff){cuff(0,-3.81,0,3.91,1.11,4.03,0x2d2631,0,['12121','11111']);}
  },
  astra:{
    medium:true,
    hair:[0xbadfc7,0x79b79d,0xeffadd],
    eyes:{light:0xb8e86a,dark:0x327752,ink:0x432939,height:1.72,width:1.46,slant:.064,lash:.54,shape:'cat',glint:'leaf'},
    skirt:[0x145e50,0x359779,0xc0ebca,0x184f45], sleeve:white, shoulder:skin, puff:skin, braid:jade, edge:jade,
    border:'lace',trim:0xfff6ee,
    shoe(put,d,y){bow(put,d*.46,y,2.21,.61,jade,brass);},
    cuff(arm,cuff){
      arm(0,-1.91,0,3.86,.83,4.13,white,0,['2323','1121']);
      bow(arm,0,-2.64,2.05,.64,jade,gold);
      for(let i=-1;i<=1;i++)cuff(i*1.11,-4.11,1.95,1.18,.87,.33,pearl,i*.19,['32','21']);
      cuff(0,-3.29,2.04,.58,.58,.25,gold,.785);
    }
  },
  deepseek:{
    hair:[0xdcdcff,0x999dd8,0xfffaff],
    eyes:{light:0x7bddff,dark:0x3459c0,ink:0x292551,height:2.05,width:1.6,slant:-.052,lash:.58,shape:'round',glint:'bubble'},
    skirt:[0x243883,0x344fa7,0x5a78d3,0x1a2759], sleeve:0x5066b4, shoulder:0x5362b6, puff:0x6679c4,
    braid:0x283581, edge:0x2c3a83, trim:white,border:'sailor',
    cuff(arm,cuff){
      arm(0,-2.6,0,3.24,.35,3.77,white);
      cuff(0,-2.55,0,3.53,.32,3.76,white);
    }
  },
  qwen:{
    hair:[0xe0b4f4,0xab71d3,0xffe2fb],
    eyes:{light:0xffb5f3,dark:0x893ad8,ink:0x45204e,height:1.88,width:1.45,slant:-.026,lash:.54,shape:'cat',glint:'diamond'},
    skirt:[0x673695,0xb682d7,0xf2cff5,0x723ca0], sleeve:0xfff0fc, puff:0xffeafa, braid:0xc191e8,
    trim:0xffeffd, edge:0xa064d0,border:'lace',
    shoe(put,d,y){flower(put,.76*d,y,2.21,.68,0xffcff4);},
    cuff(arm,cuff){
      cuff(0,-2.34,0,4.16,2.44,4.15,0xf6daf9,0,['1221','2322','2211','1121']);
      cuff(0,-3.35,0,4.25,.61,4.25,violet,0,['1321']);
      flower(cuff,0,-2.12,2.14,.65,violet);
    }
  },
  glm:{
    hair:[0x524b64,0x322c42,0x90778a],
    eyes:{light:0x91c4ff,dark:0x6953bf,ink:0x261d36,height:1.28,width:1.46,slant:-.075,lash:.62,shape:'calm',glint:'line'},
    skirt:[0x292436,0x40384e,0x665670,0x201d30], sleeve:0x4f455c, shoulder:ink, puff:0x544960,
    braid:0x382f48, edge:ink, sock:0x4b4158, trim:0xe2dbed,border:'sailor',
    cuff(arm,cuff){
      cuff(0,-3.81,0,3.95,1.38,4,0xf5edf9,0,['1121','2322']);
      cuff(0,-3.8,0,3.99,.47,4.06,ink);
      cuff(0,-3.8,2.09,.49,.49,.23,brass,.785);
    }
  },
  glm54:{
    medium:true,hair:[0x413e57,0x242441,0x797697],
    eyes:{light:0xc0c6f5,dark:0x585488,ink:0x39243d,height:1.75,width:1.53,slant:.05,lash:.49,shape:'soft',glint:'moon'},
    coat:0xfaf5ff,skirt:[0x252337,0x38374f,0x605e7a,0x1e1d31],sleeve:0xf5efff,puff:0xfffbff,
    braid:0xd2c8e4,edge:0x363451,sock:0x38364c,trim:0xdcd9ef,border:'lace',
    shoe(put,d,y){
      for(const a of [-1,1])put(0,y+.89,1.76+.09*a,3.13,.23,.23,0xaca4d5,a*.43);
      put(d*.98,y,2.13,.7,.7,.22,0x9eb8ed,.785,['42','21']);
    },
    cuff(arm,cuff){
      cuff(0,-3.32,0,3.78,.57,3.94,0x33324c);
      bow(cuff,0,-3.08,2.11,.61,0x33324c,0x99bcf3);
    }
  },
  minimax:{
    hair:[0xff8f9a,0xd95478,0xffc0aa],
    eyes:{light:0xffab53,dark:0xe23450,ink:0x51182d,height:1.82,width:1.54,slant:.085,lash:.62,glint:'star'},
    skirt:[0x883152,0xd6476d,0xff849b,0x742b4c], sleeve:0xffebea, puff:0xfff0ea,
    braid:0xff98ac, edge:coral, trim:0xfff1ef,border:'plaid',
    shoe(put,d,y){bow(put,.61*d,y,2.16,.58,coral,pearl);},
    cuff(arm,cuff){
      cuff(0,-2.1,0,3.54,2.02,3.71,0xffedea,0,['1221','2221','1121']);
      for(const x of [-.52,.52])cuff(x,-2.36,1.92,.43,.43,.18,coral);
    }
  }
};

function bow(put,x,y,z,k,c,knot){
  const face=Math.sign(z);
  for(const d of [-1,1]){
    put(x+d*.85*k,y+.2*k,z,1.52*k,1.35*k,.8*k,c,d*.28,d>0?['1233','0122','1221','1011']:['3321','2210','1221','1101']);
    put(x+d*.58*k,y-.95*k,z-face*.18*k,.81*k,1.95*k,.62*k,c,d*.4,['01','12','23','12']);
  }
  put(x,y,z+face*.37*k,.88*k,.87*k,.62*k,knot,0,['42','21']);
}
function flower(put,x,y,z,k,c){
  for(const d of [-1,1]){
    put(x+d*.57*k,y,z,.73*k,.78*k,.53*k,c,0,['32','21']);
    put(x,y+d*.57*k,z,.78*k,.73*k,.53*k,c,0,['32','21']);
  }
  put(x,y,z+.28*k,.61*k,.61*k,.35*k,gold,Math.PI/4);
}

function daisy(put,x,y,z,r,color,heart){
  for(let i=0;i<10;i++){
    const a=Math.PI*i/5;
    put(x-Math.sin(a)*r*.62,y+Math.cos(a)*r*.62,z,.31*r,.83*r,.42*r,color,a,['3','2','1']);
  }
  put(x,y,z+.17*r,.69*r,.69*r,.46*r,heart,.785,['43','21']);
}

function gem(put,x,y,z,k){
  for(const a of [0,Math.PI/2])put(x,y,z,.48*k,2.47*k,.35*k,brass,a);
  put(x,y,z+.09*k,1.36*k,1.36*k,.46*k,brass,.785);
  put(x,y,z+.27*k,1.1*k,1.1*k,.29*k,0x9580ec,.785,['42','31']);
  put(x-.13*k,y+.18*k,z+.46*k,.38*k,.34*k,.13*k,0xb3feff,.785);
}
function letterK(put,x,y,z,k){
  put(x-.43*k,y,z,.34*k,1.6*k,.28*k,white);
  for(const d of [-1,1])put(x+.12*k,y+d*.36*k,z,1.16*k,.35*k,.29*k,white,d*.83);
}

function blouse(id,put,style){
  const coat=style.coat??(id==='glm'?0x50445a:id==='deepseek'?0x455ca6:id==='qwen'?0xfce9ff:white);
  put(0,11.17,0,3,2.66,3,skin,0,['111','121','222']);
  put(0,7.95,0,6.23,5.81,4.06,coat,0,['111111','211112','121121','122221','221122','112211']);
  put(0,4.49,0,5.73,2.89,3.72,coat,0,['112211','123321','011110']);
  put(0,3.61,0,6.16,1.34,4.18,style.skirt[0],0,['122221','011110']);
  put(0,1.52,0,6.63,2.87,4.08,style.skirt[3]);
  if(style.dress)return style.dress(put);
  if(id==='sol'){
    put(0,8.38,-2.08,6.27,4.99,.43,sage,0,['1233321','2222222','1111111']);
    for(const h of [6.24,6.77])put(0,h,-2.32,6.21,.19,.16,white);
    put(0,7.08,2.01,3.54,6.44,.39,white,0,['12121','22222','23232','12121']);
    for(const d of [-1,1]){
      put(d*1.56,9.51,2.23,4.13,1.85,.46,white,d*.52,['3232','1221']);
      put(d*1.6,9.44,2.52,4.12,.35,.21,sage,d*.52);
      put(d*2.03,6.24,2.12,.37,4.92,.38,sage,-d*.09);
    }
    bow(put,0,8.16,2.81,1.02,sage,0x86c198);
    put(2.42,7.82,2.56,.99,.99,.27,white,.785);
    put(2.42,7.82,2.73,.64,.64,.17,sage,.785);
    for(const y of [5.8,4.67])put(0,y,2.27,.38,.38,.19,brass);
  }else if(id==='kimi'){
    put(0,10.77,0,3.45,1.89,3.59,0xfff4fd,0,['3232','1111','2222']);
    put(0,7.14,2.03,4.09,6.47,.42,white,0,['13231','12221','23232','12221']);
    for(const d of [-1,1]){
      for(let i=0;i<5;i++)put(d*(2.71-i*.2),10-i*1.05,2.29,1.19,1.24,.57,0xebe4ff,d*.24,['32','11']);
      put(d*1.59,9.01,2.56,3.37,.5,.36,0xb2a7d7,d*.4);
    }
    bow(put,0,8.54,2.87,1.16,midnight,brass);
    put(0,8.54,3.61,1.18,1.18,.28,0x282346);
    letterK(put,0,8.54,3.84,.64);
    for(const y of [6.43,5.28,4.13])put(0,y,2.36,.48,.48,.32,midnight);
    put(0,7.03,2.99,.59,.59,.37,0x67c5da,.785,['42','21']);
    put(0,3.87,0,6.36,.66,4.44,pearl,0,['23232','12121']);
  }else if(id==='neon'){
    put(0,10.96,0,3.23,1.7,3.41,midnight);
    put(0,11.42,0,3.29,.23,3.46,brass);
    for(const d of [-1,1]){
      put(d*1.79,8.67,2.17,4.19,1.45,.58,midnight,-d*.59,['2322','1111']);
      put(d*1.71,8.31,2.49,4.24,.21,.19,brass,-d*.59);
      put(d*1.97,6.09,2.14,.31,4.19,.33,brass,-d*.27);
      put(d*2.59,5.89,1.99,.59,4.06,.41,0x725197,-d*.23,['2','3','2','1']);
      for(let i=0;i<4;i++)put(d*(.55+i*.67),4.45+i*i*.095,2.49,.88,.18,.22,brass,d*i*.22);
      put(d*2.74,5.47,2.26,.37,.37,.64,brass,.785);
    }
    gem(put,0,9.57,2.59,.99);
    put(0,7.17,2.12,1.26,1.26,.51,midnight,.785);
    gem(put,0,7.17,2.38,.82);
    put(0,4.26,2,5.82,1.04,.41,midnight);
    put(0,4.18,2.25,1.22,1.22,.39,midnight,.785);
    gem(put,0,4.18,2.45,.77);
  }else if(id==='sonnet'){
    put(0,10.97,0,3.54,1.74,3.69,pearl,0,['32323','11111','22222']);
    for(const d of [-1,1]){
      put(d*2.29,8.51,2.11,1.72,5.45,.42,rust,d*.45,['11','21','22','21']);
      put(d*1.88,8.74,2.21,1.75,5.31,.51,white,d*.45,['23','32','22','11']);
      put(d*2.53,8.56,2.52,.19,5.03,.18,brass,d*.45);
      put(d*.71,6.95,2.53,1.45,4.5,.56,0x392531,d*.22,['21','12','21','10']);
      put(d*.99,5.54,2.86,1.38,.21,.2,brass,d*.22);
      put(d*2.07,4.28,2.3,.62,.62,.31,brass,.785,['42','21']);
    }
    for(let i=-2;i<=2;i++)put(i*.72,10.97+.16*Math.abs(i),1.93,.87,1.07,.64,pearl,i*.26,['32','22','11']);
    daisy(put,0,9.27,2.94,1.47,rust,gold);
    put(0,4.45,2.1,5.72,.58,.36,brass);
  }else if(id==='haiku'){
    for(const d of [-1,1]){
      put(d*2.14,7.48,2.18,.96,6.74,.52,0xe38a60,-.07*d,['32','22','22','11']);
      put(0,7.45,-2.13+d*.14,.83,8.12,.3,rust,d*.55,['23','22','21','22']);
      put(d*2.28,5.46,2.4,.97,1.17,.17,rust);
      put(d*2.29,5.45,2.52,.58,.58,.26,brass);
      put(1.35*d,10,2.4,2.56,1.47,.59,white,.54*d,['332','211']);
    }
    bow(put,0,9.24,2.84,.96,apricot,rust);
    for(const h of [7.21,6.03,4.92])put(0,h,2.14,.43,.43,.32,gold);
    put(0,4.04,2.21,5.95,1.26,.45,0xbe583e,0,['122221','110011']);
    put(0,4.06,2.51,1.71,1.08,.27,brass);
    put(0,4.06,2.65,1.1,.62,.16,rust);
    put(0,7.35,-2.44,1.41,1.41,.33,brass,.785);
  }else if(id==='doubao'){
    put(0,10.4,-.1,7.32,2.93,5.16,0x9c2023,0,['111211','222322','211111']);
    put(-1.55,9.87,2.6,4.68,2.11,1.28,0x9d1d24,-.47,['2322','2211','1212']);
    put(1.24,6.75,2.36,2.39,6.47,1.14,0xab2022,.16,['211','321','221','212','212','110']);
    put(.1,9.68,3.02,7.33,2.22,1.31,scarlet,.36,['1223222','2232221','1122111']);
    put(.27,8.67,3.28,6.72,1.24,1.13,0xd9322a,.27,['1322232','1211121']);
    put(-1.2,6.64,-2.41,2.86,6.36,1.18,0x921629,-.2,['1221','2322','1211','1221','1212']);
    for(const h of [4.51,5.03])put(-1.55,h,-3,2.85,.24,.22,scarlet,-.2);
    put(-1.81,6.32,2.09,1.23,1.53,.22,0x504451,0,['233','222','121']);
    put(-1.81,6.81,2.22,1.34,.42,.19,0x2a202c);
    put(-1.81,6.75,2.35,.27,.27,.17,brass);
    for(let i=0;i<4;i++)put(.98+i*.58,3.39+.1*i,2.49,.37,1.11,.6,scarlet,.17);
  }else if(id==='astra'){
    put(0,10.4,0,3.55,1.52,3.71,white,0,['2323','1111']);
    put(0,10.3,0,3.66,.56,3.82,jade);
    for(const d of [-1,1]){
      put(2.53*d,8.35,2.03,.53,5.03,.35,jade,-.08*d);
      put(1.31*d,8.02,2.14,2.81,.89,.48,white,d*.18,['332','112']);
      for(let i=0;i<3;i++)put(d*(.52+i*.87),7.58+i*.23,2.36,1.09,1.22,.42,pearl,d*(.1+i*.11),['32','22','11']);
      put(d*2.13,5.63,2.04,.41,3.71,.35,jade,-d*.19);
    }
    put(0,4.47,2.01,5.99,.98,.35,jade,0,['23232','11111']);
    for(const h of [5.99,6.74])put(0,h,2.09,.41,.41,.37,gold,.785);
    bow(put,0,9.32,2.53,1.07,jade,gold);
    put(0,8.36,2.95,.48,.82,.24,gold,.78);
    bow(put,0,4.49,2.33,.93,jade,0x65dba8);
  }else if(id==='deepseek'){
    put(0,8.46,-2.1,6.34,4.81,.45,0x354897,0,['222222','222222','122221','111111']);
    for(const h of [6.47,6.98])put(0,h,-2.36,6.27,.24,.19,white);
    put(0,8.07,2.05,2.99,5.1,.3,0x292c68);
    for(const h of [9.85,10.42])put(0,h,2.23,2.88,.21,.19,white);
    for(const d of [-1,1]){
      put(1.61*d,9.1,2.24,4.39,1.76,.5,0x333f8e,.68*d,['2232','1211']);
      for(const h of [8.78,9.3])put(d*1.62,h,2.53,4.04,.24,.16,white,.68*d);
      put(2.27*d,6.42,2.15,.25,3.18,.21,gold,d*.09);
      for(const h of [4.89,5.91])put(1.64*d,h,2.19,.47,.47,.29,brass,.785,['42','21']);
    }
    bow(put,0,7.41,2.68,1.1,0x3063d7,gold);
    put(0,7.41,3.38,.61,.61,.19,0x72ceff,.78);
  }else if(id==='qwen'){
    for(const d of [-1,1]){
      put(d*.62,8.56,2.18+d*.16,6.63,1.31,.31,0xb785df,d*.88,['222232','131221']);
      put(d*.62,8.56,2.36+d*.16,6.71,.65,.13,white,d*.88);
    }
    put(0,5.08,2.02,6.03,1.91,.53,0x8a50bf,0,['123321','211112']);
    put(0,5.29,2.35,6.08,.31,.22,gold);
    flower(put,.91,5.21,2.66,1.15,0xffcde5);
    put(1.45,3.89,2.55,.36,2.51,.38,gold,.26);
    for(const [x,y,k] of [[2.32,8.19,.69],[1.81,7.34,.47],[-2.12,6.68,.51]])flower(put,x,y,2.42,k,0xe7a8e2);
    bow(put,0,5.01,-2.41,1.81,violet,gold);
  }else if(id==='glm54'){
    // 高领、肩褶和带银边的菱形 Z 领章。
    put(0,10.84,0,3.75,1.28,3.71,white,0,['32323','11211']);
    for(const d of [-1,1]){
      put(2.54*d,8.38,2.08,.81,4.71,.43,0xddd6ef,-.15*d,['32','21','32','21']);
      for(let i=0;i<4;i++)put(d*(2.31+i*.27),7.21+i*.94,2.26,1.16,1.15,.51,0xf8f2ff,d*.48,['32','22','11']);
      put(1.12*d,10.02,2.21,2.82,1.27,.51,white,d*.61,['3232','2121']);
      put(1.11*d,6.87,2.34,1.12,3.19,.42,0x262538,d*.39,['21','22','11','32']);
      put(1.49*d,5.76,2.61,1.11,.24,.17,0x99b4dc,d*.39);
      put(1.23*d,8.67,2.65,2.22,1.88,.85,0x302d45,d*.24,['233','111','223','101']);
      put(1.39*d,8.64,3.09,1.98,.23,.16,0x839cce,d*.12);
    }
    put(0,8.74,3.23,1.43,1.43,.41,0xc7c8dc,.785);
    put(0,8.74,3.42,1.21,1.21,.24,0x252538,.785);
    for(const y of [8.45,9.03])put(0,y,3.58,.69,.16,.11,white);
    put(0,8.74,3.57,.17,.81,.1,white,-.75);
    for(const h of [6.81,5.69,4.57])put(0,h,2,.33,.33,.37,0x585576);
  }else if(id==='glm'){
    put(0,7.61,2.03,2.17,6.51,.43,white,0,['211','222','121','222']);
    for(const d of [-1,1]){
      put(d*1.15,9.98,2.27,2.72,1.61,.56,white,d*.62,['333','221']);
      put(d*1.93,7.45,2.13,.44,5.36,.38,ink,-d*.16);
    }
    bow(put,0,8.74,2.66,1.09,ink,0x655370);
    for(const h of [5.92,4.63])put(0,h,2.2,.4,.4,.33,ink);
    // 白边蓝色小烧瓶胸针。
    put(2.31,7.58,2.45,.44,.79,.26,gold);
    put(2.31,7.04,2.46,1.03,.79,.33,gold);
    put(2.31,7.02,2.65,.78,.53,.17,0x3063d7);
    for(const d of [-1,1])put(2.16*d,4.96,2.13,1.53,.37,.27,0xb1a1bb,.19*d);
  }else{
    put(0,11.16,0,3.23,.65,3.17,ink);
    flower(put,0,11.06,1.83,.72,0xff90a6);
    for(const d of [-1,1]){
      put(1.52*d,8.13,2.08,.41,6.28,.32,coral,d*.48);
      put(2.07*d,8.28,2.16,1.27,4.94,.5,0xffdedb,d*.37,['23','32','21']);
      put(2.53*d,9.61,2.47,1.84,1.12,.39,white,d*.34,['32','11']);
    }
    for(const h of [8.38,7.07,5.76,4.45])put(0,h,2.11,.43,.43,.32,coral);
    for(const d of [-1,1])put(d*2.17,5.52,2.26,1.77,.37,.27,coral,d*.14);
    put(0,4.54,-2,6.01,.64,.48,coral,0,['23332','11211']);
    bow(put,0,4.68,-2.36,1.19,coral,pearl);
    for(let i=-2;i<=2;i++)put(i*.29-1.98,7.54,2.33,.2,.47+(2-Math.abs(i))*.3,.65,coral);
  }
}


// 发卡的正面图案跟随自己的立体轮廓。正背面用同一张小贴图，斜看时露出瓷白镶边。
function badge(T,head,x,y,z,width,angle,points,draw,rim=0xfff6ff){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const g=canvas.getContext('2d');
  g.scale(2.56,2.56);
  g.lineJoin=g.lineCap='round';
  draw(g);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x-50,50-y)));
  const geo=new T.ExtrudeGeometry(shape,{depth:10,bevelThickness:2.2,bevelSize:2.4,bevelSegments:1});
  const {position,uv}=geo.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/100+.5,position.getY(i)/100+.5);
  const pin=new T.Mesh(geo,[new T.MeshStandardMaterial({map,roughness:.58}),new T.MeshStandardMaterial({color:rim})]);
  pin.scale.setScalar(width/100);
  pin.position.set(x,y,z);
  pin.rotation.set(0,.034*x,angle);
  head.add(pin);
}

function knot(T,head,sol=false){
  const edge=[];
  for(let i=0;i<72;i++){
    const a=i*Math.PI/36,b=(i%12-6)*Math.PI/36;
    const r=24*Math.cos(b)+Math.sqrt(24**2-(24*Math.sin(b))**2);
    edge.push([50+r*Math.cos(a),50+r*Math.sin(a)]);
  }
  badge(T,head,sol?3.48:-3.46,6.53,4.89,3.68,sol?-.19:.19,edge,g=>{
    g.fillStyle=sol?'#448966':'#006c4c';g.fillRect(0,0,100,100);
    g.strokeStyle='white';g.lineWidth=5.65;
    g.translate(50,50);
    for(let i=0;i<6;i++){
      g.beginPath();g.arc(0,-24,21,-2.7,0);
      g.lineTo(21,1.4);g.lineTo(0,13.52);g.stroke();
      g.rotate(Math.PI/3);
    }
  });
}

function prism(T,head,put,hinge){
  // 银色新月在棱镜后面，彩虹从右侧出射。
  const moon=[];
  for(let i=0;i<=16;i++){
    const a=-1.79-i*(2*Math.PI-3.58)/16;
    moon.push([54+46*Math.cos(a),50+46*Math.sin(a)]);
  }
  for(let i=1;i<16;i++){
    const a=1.94+i*(2*Math.PI-3.88)/16;
    moon.push([62+49*Math.cos(a),50+49*Math.sin(a)]);
  }
  badge(T,head,3.71,7.43,4.99,3.38,.03,moon,g=>{
    const f=g.createLinearGradient(0,10,28,96);
    f.addColorStop(0,'#fffdda');f.addColorStop(.5,'#baafcb');f.addColorStop(1,'#6b627c');
    g.fillStyle=f;g.fillRect(0,0,100,100);
  },0x9c90ad);
  badge(T,head,5.02,6.97,5.18,4.3,.12,[[2,76],[26,20],[43,51],[95,37],[95,66],[49,64],[54,76]],g=>{
    const rainbow=['#ff4662','#ffab42','#fff087','#74d781','#37bafe','#9552ed'];
    for(let i=0;i<6;i++){
      g.fillStyle=rainbow[i];g.beginPath();g.moveTo(32,57);
      g.lineTo(99,35+i*5.5);g.lineTo(99,41+i*5.5);g.fill();
    }
    g.fillStyle='#201d31';g.fill(new Path2D('M0 77 L26 17 L56 77Z'));
    g.fillStyle='#494359';g.fill(new Path2D('M26 19 L26 76 H54Z'));
    g.strokeStyle='#fffcf5';g.lineWidth=2.3;g.stroke(new Path2D('M5 65 L26 52 L46 57'));
  },0xcac2ce);
  bow(put,5.01,5.16,4.81,1.05,midnight,midnight);
  letterK(put,5.05,5.23,5.69,.87);
  const note=hinge('tasselA',5.41,4.8,5.29,7);
  note(5.47,3.66,5.29,.15,2.43,.21,0xd4c6b8);
  note(5.48,2.49,5.31,1.01,.27,.3,brass,.29);
  for(const d of [-1,1]){
    note(5.48+d*.39,1.89+d*.13,5.31,.22,1.37,.22,brass);
    note(5.25+d*.39,1.29+d*.13,5.32,.64,.49,.39,0xfff4c4,.23);
  }
}

function nova(T,head){
  const edge=[];
  for(let i=0;i<4;i++){
    for(const [x,y] of [[0,-47],[12,-14]]){
      const a=Math.PI*i/2;
      edge.push([50+x*Math.cos(a)-y*Math.sin(a),50+x*Math.sin(a)+y*Math.cos(a)]);
    }
  }
  badge(T,head,3.99,6.16,4.96,3.56,.12,edge,g=>{
    const tones=['#ffbadc','#ffe8ed','#e6aeff','#a890ff','#6058d2','#7b92ff','#96ceff','#fffbce'];
    for(let i=0;i<8;i++){
      g.fillStyle=tones[i];g.beginPath();g.moveTo(50,50);
      const a=i*Math.PI/4,b=a+Math.PI/4;
      g.lineTo(50+76*Math.cos(a),50+76*Math.sin(a));g.lineTo(50+76*Math.cos(b),50+76*Math.sin(b));g.fill();
    }
  },brass);
}

function rosette(T,head){
  const contour=[];
  for(let i=0;i<12;i++){
    const a=Math.PI*i/6;
    for(const [x,y] of [[-5.9,-22],[-7,-43],[-4,-47],[4,-47],[7,-43]]){
      contour.push([50+x*Math.cos(a)-y*Math.sin(a),50+x*Math.sin(a)+y*Math.cos(a)]);
    }
  }
  badge(T,head,3.61,8.37,4.96,3.59,-.14,contour,g=>{
    g.fillStyle='#f67c47';g.fillRect(0,0,100,100);
  });
}

function whale(T,head){
  badge(T,head,3.12,5.87,5.03,3.86,0,
    [[3,44],[5,36],[9,29],[15,24],[22,21],[30,19],[38,20],[47,17],[54,17],[55,20],[52,25],
     [62,33],[63,26],[64,18],[67,15],[70,16],[73,21],[79,26],[87,24],[93,20],[96,22],[96,29],
     [93,35],[88,40],[82,42],[81,51],[78,60],[71,69],[78,73],[78,77],[74,80],[61,79],[53,84],
     [44,86],[34,85],[23,81],[14,75],[8,67],[4,57]],g=>{
      g.fillStyle='#fff';g.fillRect(0,0,100,100);
      // 按参考图的坐标描出鲸背、双瓣尾鳍和胸鳍，腹部与眼睛用留白成形。
      g.translate(4,3);g.scale(.1,.1);
      g.fillStyle='#4d6bfe';
      g.fill(new Path2D(`
        M 337 189 C 374 177 432 148 479 163 Q 496 170 477 181
        C 446 199 449 231 480 251 C 549 292 595 376 667 397 L 681 354
        C 612 308 585 231 622 154 Q 634 130 645 159
        C 660 220 723 195 739 267 C 801 211 830 259 876 204
        Q 903 180 903 222 C 903 312 845 358 761 369
        C 759 481 726 579 634 669 C 648 681 726 694 718 720
        C 713 754 626 750 567 732 C 467 827 291 825 148 717
        C 49 644 -6 503 16 390 C 43 238 175 157 337 189 Z
        M 71 391 C 90 357 257 384 366 504 C 425 571 474 681 554 726
        C 468 738 435 688 359 644 C 306 612 284 610 312 672
        C 342 727 218 715 131 578 C 92 515 65 429 71 391 Z
        M 476 424 C 484 380 566 409 605 506 C 612 523 558 543 531 510
        C 510 486 544 434 484 432 Q 474 433 476 424 Z`),'evenodd');
      g.fillStyle='#fff';g.beginPath();g.arc(490,461,13,0,2*Math.PI);g.fill();
    });
}

function trinity(T,head){
  const edge=[];
  for(let i=0;i<3;i++){
    const a=2*Math.PI*i/3;
    for(const [x,y] of [[-10,-47],[6,-47],[14,-34],[30,-34],[40,-17],[34,-7]]){
      edge.push([50+x*Math.cos(a)-y*Math.sin(a),50+x*Math.sin(a)+y*Math.cos(a)]);
    }
  }
  badge(T,head,3.43,6.73,4.81,3.76,-.09,edge,g=>{
    g.fillStyle='#7046d6';g.fillRect(0,0,100,100);g.translate(50,50);
    g.fillStyle='white';
    for(let i=0;i<3;i++){
      g.fill(new Path2D('M-20 -19 L-8 -42 L3 -42 L-5 -28 L28 -28 L34 -17 L-16 -17Z'));
      g.rotate(2*Math.PI/3);
    }
  });
}

function sleepMask(T,head,lace=false){
  badge(T,head,lace?-.21:-.71,lace?7.74:7.28,4.83,lace?6.75:6.03,lace?.025:.115,
    [[1,53],[5,40],[12,34],[23,29],[37,28],[50,30],[63,28],[77,29],[88,34],[95,40],[99,53],[96,64],[89,70],[74,71],[61,67],[50,61],[39,67],[26,71],[11,70],[4,64]],g=>{
      g.fillStyle='#ffebf7';g.fillRect(0,0,100,100);
      if(lace){
        g.fillStyle='#302c3b';
        g.fill(new Path2D('M5 54 C5 22 95 22 95 54 Q91 78 50 56 Q9 78 5 54'));
      }
      g.strokeStyle=lace?'#ffeffa':'#4764dd';g.lineWidth=lace?1.7:2.65;
      for(const x of [27,73]){
        g.beginPath();g.moveTo(x-12,46);g.quadraticCurveTo(x,57,x+12,46);
        for(const d of [-1,0,1]){g.moveTo(x+d*8,52-2*Math.abs(d));g.lineTo(x+d*11,57-3*Math.abs(d));}
        g.stroke();
      }
    });
  badge(T,head,3.65,6.32,lace?5.43:5.17,lace?1.92:2.71,.28,[[7,2],[93,2],[98,7],[98,93],[93,98],[7,98],[2,93],[2,7]],g=>{
    g.fillStyle='#302d40';g.fillRect(0,0,100,100);
    g.fillStyle='white';g.fill(new Path2D('M14 18 H51 L42 33 H14Z M60 18 H84 L41 82 H17Z M59 67 H86 V82 H49Z'));
  });
}


// 鬓发和后发保留独立支点，使转头、操作键鼠时发梢有随动。
function hair(T,id,p,part,blocks,style){
  const {head}=p, [base,shadow,light]=style.hair;
  const put=blocks(T,head,68,'hair:locks').put;
  function hinge(name,x,y,z,n){
    const joint=part(name,head,x,y,z),tiles=blocks(T,joint,n,'hair:'+name);
    tiles.mesh.position.set(-x,-y,-z);
    return tiles.put;
  }
  faceBlock(put);
  put(0,7.11,0,9.71,1.74,8.75,base,0,['12222221','11222211']);
  put(0,8.18,-.21,8.54,1.31,7.82,base,0,['22233222','12222221']);
  put(0,8.98,-.11,6.56,.64,6.28,base,0,['223322','222222']);
  const back=hinge('hairback',0,4,-3.25,40);
  const long=style.long || ['astra','glm','glm54','kimi','neon','sonnet'].includes(id), wave=id==='minimax';
  // 后脑的高光是一道弧，下面留出连续本色。暗部沿两边和颈部的遮挡收拢。
  back(0,4.11,-3.66,9.68,7.34,2.45,base,0,long?
    ['11222211','12222221','12223332','23344222','22222221','12222221','11222221']:
    ['11222211','12222221','23332221','22443332','12222222','12222221','11222211']);
  const fall=long?9.46:wave?5.24:3.56;
  back(0,1.53-fall*.5,-3.93,9.47,fall,2.11,long?base:shadow,0,
    long?['12211221','12211221','11211211','11211211','11200211','01100110','00100100']:['12222221','12222221','11222211']);
  for(const d of [-1,1]){
    // 后颈留出长短交错的发尾。长发的内层压暗，外层跟着两侧的卷度走。
    if(style.locks&&!long){
      // 短发覆盖后颈的暗底，发束在中间合拢，给马尾和侧辫的扎口留位置。
      const bob=style.cut==='bob'||style.cut==='short';
      back(d*2.91,-.42,-4.37,3.47,bob?3.33:3.59,1.55,base,-d*.13,d>0?['222','222','122','112']:['222','222','221','211']);
      back(d*1.1,-.64-.19*d,-4.39,2.44,bob?3.02:3.96,1.49,base,d*.21,['22','22','22','11']);
    }
    if(!style.locks){
      const flip=id==='haiku'||id==='qwen'||id==='minimax';
      const tipY=1.53-fall+(long?.24:.32)+.27*d;
      back(d*2.86,tipY+.48,-4.33,2.67,long?3.67:2.42,1.89,base,(flip?.31:-.21)*d,['222','222','122','111']);
      back(d*1.13,tipY-.23,-4.18,1.62,long?2.52:1.76,1.66,shadow,d*.34,['22','22','11']);
    }
    const lock=hinge(d>0?'lockA':'lockB',d*4.11,2.3,.89,16);
    const tip=strandTip(T,part,blocks,d>0?p.lockA:p.lockB,d>0?'A':'B',4.35*d,long?-1.8:-1.34,2.13);
    put(4.02*d,4.68,-.15,2.19,6.73,7.52,base,d*.062,
      ['12','22','33','22','22','11'],['11222211','12222221','23332221','22334432','12222221','12222221','11222211']);
    put(4.41*d,1.91,-.21,2,3.96,7.86,base,-d*.105,['22','22','21','11']);
    if(id==='doubao'){
      // 偏分短发，一侧别到耳后，另一侧的发尾向下巴内扣。
      const full=d<0;
      put(3.83*d,5.33,3.64,1.58,full?5.49:3.67,1.37,base,d*.32,['11','32','22','12','11']);
      put(2.08*d+.67,6.72,3.93,full?4.55:3.49,1.94,1.42,base,-d*.49,['11221','22232','21111']);
      put(2.14*d,3.98,3.55,1.51,.19,.25,0x58343a,.045*d);
      if(!full){
        put(3.93,1.58,3.61,1.38,1.96,.83,skin,-.26,['22','21','11']);
        put(4,1.57,4.07,.64,1.01,.18,0xe9a193,-.22);
      }
      lock(4.48*d,1.13,full?.56:-.61,1.96,5.67,full?6.97:5.63,base,.04*d,['12','32','22','21','11'],
        ['122221','123321','122221','122211','112211']);
      tip(d*3.72,-2.32,full?.96:-1.41,1.41,full?2.27:1.51,full?5.72:3.61,shadow,-.54*d,['32','21']);
      tip(d*4.21,-1.55,full?.61:-.82,1.81,full?2.87:1.66,full?6.59:5.18,base,-.22*d,['21','12','10']);
      if(full){
        lock(-4.02,2.15,3.88,1.39,5.14,1.21,base,-.17,['12','32','22','21','11']);
        tip(-3.78,-1.37,3.95,1.08,3.33,1.12,base,.31,['2','2','1']);
        tip(-3.04,-2.88,3.94,.79,1.58,.91,shadow,.59);
      }
      continue;
    }
    put(3.99*d,4.93,3.79,1.76,4.55,1.32,base,d*.19,['22','33','22','22','11']);
    put(3.92*d,2.43,3.92,.99,2.42,1.14,base,-d*.19,['2','2','1']);
    // 一侧遮到眉梢，另一侧留出徽章和眼睛。
    const sign=style.sign??(id==='astra'||id==='haiku'||wave?-1:1);
    const short=d===sign;
    put(2.28*d,5.98,4.02,1.92,short?3.68:4.16,1.55,base,d*(short?.29:.17),['22','33','22','11']);
    put(1.45*d,5.63,4.27,1.25,3.74,1.25,base,d*.23,['2','3','2','1']);
    if(style.locks){
      style.locks(d,lock,tip,back);
    }else if(id==='sol'){
      // 双低马尾，绿色结扣下的银发随动作向外荡。
      lock(d*4.71,1.53,.16,2.16,3.41,4.75,base,d*.11,['21','32','21','10']);
      lock(d*5.62,.63,.78,2.12,1.49,3.34,sage,d*.51,['23','12']);
      bow(lock,d*5.16,.99,3.22,.96,sage,0x83c39a);
      tip(5.93*d,-.82,.73,2.93,2.63,3.91,base,d*.44,['132','342','221','111']);
      tip(6.27*d,-1.97,.66,2.62,1.81,3.54,base,-.14*d,['232','112']);
      tip(5.8*d,-2.71,.52,1.68,1.12,2.65,shadow,-d*.44,['32','21']);
      tip(d*6.69,-2.54,.71,1.57,1.68,2.24,base,d*.54,['32','21']);
      tip(7.19*d,-1.19,1.25,1.04,2.21,1.89,light,.3*d,['2','2','1']);
    }else if(id==='haiku'){
      lock(d*4.74,1.43,.3,2.39,4.13,5.81,base,d*.19,['12','33','21','10']);
      for(let i=0;i<4;i++){
        const e=i%2?-1:1;
        lock(d*(4.83+.22*e),1.08-i*.93,2.12,2.18,1.56,2.35,i%2?base:light,.57*d*e,['22','32','11']);
      }
      bow(lock,d*5.04,-2.42,2.92,.92,apricot,rust);
      lock(d*5.04,-2.47,3.46,.68,.69,.46,brass,.785,['43','21']);
      tip(d*5.68,-3.44,1.59,2.15,2.34,2.69,base,d*.56,['23','32','11']);
      tip(d*5.96,-4.61,1.49,1.78,1.32,2.13,light,-d*.31,['22','11']);
    }else if(long){
      back(2.41*d,-3.15,-4.17,3.07,10.72,2.39,base,-d*.12,d>0?
        ['222','222','232','232','122','122','112','111']:['222','222','222','221','231','231','211','111']);
      back(4.4*d,-.43,-2.87,2.15,8.92,3.33,base,.16*d,['22','22','22','22','21','21','11']);
      back(5.14*d,-5.42,-2.96,2.22,5.52,2.8,base,-d*.27,['22','22','22','21','11']);
      back(4.12*d,-8.17,-2.81,1.44,2.61,2.42,shadow,-d*.51,['3','2','1']);
      lock(4.24*d,.09,2.44,1.36,4.83,2.07,base,d*.26,['1','2','3','2','1']);
      tip(4.12*d,-2.67,2.71,1.29,2.58,1.7,base,-d*.54,['2','3','1']);
      tip(3.71*d,-4.31,2.79,.88,2.01,1.37,shadow,d*.36,['3','2','1']);
      lock(5.02*d,-.73,.04,1.72,5.68,3.32,base,d*.19,['22','32','12','22','11']);
      if(id==='astra'){
        // 薄荷色外卷和向内折的嫩叶状末梢。
        tip(4.64*d,-4.18,2.29,1.48,3.54,1.96,base,d*.27,['23','22','12','11']);
        tip(4.91*d,-6.11,2.35,1.46,1.84,1.88,light,-.5*d,['22','11']);
        back(d*4.09,-8.36,-3.43,2.47,4.14,2.68,base,d*.38,['221','232','122','110']);
      }else if(id==='glm'){
        tip(5.61*d,-3.57,.06,1.22,2.36,2.52,base,-d*.49,['3','2','0']);
        tip(d*5.16,-4.84,.39,1.12,1.55,1.94,shadow,-d*.26,['3','1']);
        back(d*4.72,-7.1,-3.58,2.46,3.89,2.44,base,d*.35,['22','32','12','11']);
      }
      if(id==='glm54'){
        back(d*2.42,-9.31,-4.26,2.23,4.73,2.14,base,-d*.26,['21','32','22','21','10']);
        back(4.52*d,-7.37,-2.71,2.34,7.99,2.77,base,-d*.19,['22','22','22','22','21','21','21','11']);
        back(5.32*d,-10.84,-2.73,1.55,3.68,2.19,shadow,d*.34,['22','21','10']);
        lock(4.72*d,.98,3.35,.44,5.96,.61,0x586294,d*.14,['2','3','1','2','1']);
        tip(4.59*d,-5.55,2.21,1.05,6.85,1.51,base,d*.13,['2','3','2','1','2','1']);
      }
      if(id==='kimi'||id==='neon'){
        const end=id==='neon'?0xba8af2:0xbec0fc;
        back(5.63*d,-3.75,-2.92,2.11,6.96,3.18,base,.39*d,['22','22','22','21','21','11']);
        back(6.13*d,-8.06,-3.37,2.26,3.82,2.71,end,-.4*d,['22','32','21','10']);
        if(id==='neon')back(5.63*d,-9.74,-3.38,1.77,2.84,2.3,0x9b7ed7,-d*.61,['22','32','11']);
        else tip(5.78*d,-5.71,1.72,1.35,2.53,1.84,light,-d*.27,['22','21','11']);
        back(1.92*d,-8.3,-3.98,2.68,4.45,2.47,base,d*.31,['222','222','221','211']);
        tip(4.96*d,-4.48,1.88,1.52,4.56,1.96,end,d*.39,['12','32','22','11']);
        tip(5.21*d,-7.18,1.68,1.14,2.06,1.57,base,-.45*d,['3','2','1']);
      }else if(id==='sonnet'){
        back(2.74*d,-7.59,-3.88,3.21,7.52,2.86,base,d*.12,['222','222','222','221','221','111']);
        back(4.85*d,-7.17,-2.91,2.17,6.67,2.81,base,d*.27,['12','23','22','12','11']);
        tip(4.81*d,-5.52,2.14,1.26,4.42,1.72,base,d*.28,['21','32','22','11']);
        tip(4.22*d,-4.93,2.58,.84,5.67,1.14,base,d*.08,['2','3','2','1']);
        const drop=hinge(d>0?'tasselA':'tasselB',d*4.18,1.61,4.31,4);
        drop(d*4.18,.61,4.31,.17,2.04,.24,brass);
        drop(d*4.18,-.61,4.31,.53,.54,.49,gold,.785);
        drop(d*4.18,-1.51,4.31,.59,1.51,.51,brass,0,['4','3','2']);
      }
    }else if(id==='deepseek'){
      lock(4.45*d,1.44,-.41,2.31,3.94,5.85,base,d*.21,['112','332','222','121']);
      tip(4.03*d,-1.93,2.08,2.29,3.79,2.58,base,-d*.35,['12','33','21','12']);
      tip(3.81*d,-4.14,2.17,1.47,2.01,2.46,base,d*.54,['23','21','11']);
      tip(3.95*d,-5.06,2.24,1.18,1.25,2.17,0xafaafa,-d*.52,['32','11']);
      bow(lock,4.44*d,.03,3.54,.89,cobalt,0x3477ef);
    }else{
      lock(4.67*d,.06,.04,2.51,4.96,4.53,base,.22*d,['212','332','221','123','210']);
      tip(4.51*d,-2.2,.01,2.41,3.45,4.29,base,-.59*d,['322','232','121','011']);
      tip(3.98*d,-3.14,2.27,1.65,2.37,1.75,base,-.79*d,['12','32','11']);
      lock(4.3*d,-.54,2.53,1.32,3.32,1.47,base,.37*d,['1','3','2','1']);
      if(id==='qwen'){
        lock(d*4.81,1.01,2.56,1.94,3.51,1.87,base,.23*d,['22','33','21','11']);
        for(let i=0;i<3;i++)tip(d*(4.64-.41*i),-1.62-i*.99,2.76,1.52,1.43,1.58,i===1?light:base,d*(i%2?.58:-.58),['32','21']);
      }
      if(wave){
        lock(5.53*d,1.94,1.34,2.39,1.54,2.49,light,d*.41,['23','11']);
        lock(5.73*d,-1.47,-1.43,1.57,3.98,3.62,base,d*.61,['22','33','21','12']);
        tip(5.65*d,-3.72,-1.26,2.04,2.14,3.66,base,-d*.58,['12','33','11']);
        tip(d*5.04,-4.49,-1.32,1.58,1.21,3.02,light,-.54*d,['22','11']);
        back(3.54*d,-3.31,-3.73,2.89,3.32,2.75,base,-d*.4,['121','232','121']);
      }
    }
  }
  // 后发上的缎带、发链和星坠跟随后发转动，头部转向时不脱离。
  if(id==='astra'||id==='kimi'){
    const satin=id==='astra'?jade:midnight;
    for(const d of [-1,1]){
      back(d*2.09,-1.56,-5.37,1.24,6.16,.64,satin,d*.34,['23','12','23','22','12','01']);
      back(d*2.97,-4.01,-5.76,1.24,.32,.24,id==='astra'?brass:white,d*.34);
    }
    bow(back,0,1.91,-5.52,1.94,satin,id==='astra'?brass:pearl);
    back(0,1.91,-6.88,1.03,1.03,.44,id==='astra'?0x79ecc4:0x968ee4,.785,['42','21']);
  }else if(id==='neon'||id==='sonnet'){
    back(0,1.08,-5.26,2.11,.21,.78,brass);
    for(const d of [-1,1]){
      for(let i=1;i<5;i++)back(d*(.49+i*.98),1.08+i*i*.12,-5.39,1.26,.21,.32,brass,d*i*.21);
      back(d*4.38,3.02,-4.97,.56,.56,1.09,brass,.785,['42','21']);
      back(d*2.45,1.51,-5.61,.61,.61,.31,pearl,.785);
    }
    if(id==='neon'){
      for(const a of [0,Math.PI/2])back(0,.74,-5.58,.47,3.91,.47,brass,a);
      back(0,.74,-5.78,1.81,1.81,.44,brass,.785);
      back(0,.74,-6.02,1.38,1.38,.27,0x9ecffb,.785,['42','21']);
    }else{
      back(0,.81,-5.61,1.45,1.45,.55,rust,.785,['32','21']);
      back(0,.81,-5.91,.88,.88,.31,brass,.785);
      back(0,-.73,-5.58,.23,1.62,.32,brass);
      back(0,-1.71,-5.62,.81,.81,.82,pearl,.785);
    }
  }else if(id==='glm54'){
    for(const d of [-1,1]){
      back(d*2.57,5.49,-5,5.41,.72,.52,0x29283d,.06*d,['22221','11211']);
      back(d*2.57,5.32,-5.29,5.37,.14,.17,0xbab8df,.06*d);
    }
    bow(back,0,5.39,-5.42,1.35,0x29283d,0xcbc9ed);
  }
  if(id==='doubao'){
    put(.27,7.61,3.55,4.73,1.86,1.77,base,.23,['12212','23322','12111']);
    put(-2.52,6.12,4.23,4.95,1.36,1.18,base,.72,['121211','222321','211110']);
    put(-1.13,7.92,4.02,3.98,.89,1.33,base,.21,['13322','22112']);
    return;
  }
  if(style.fringe){
    style.fringe(put);
    return style.adorn(T,p,part,blocks,hinge,back);
  }
  const sweep=style.sweep??({astra:-.36,qwen:.36,glm:.27,minimax:-.19,kimi:-.4,sol:-.15,neon:.04,sonnet:.08,haiku:.33})[id]??.19;
  if(id==='kimi'){
    // 短齐刘海衬出头箍，下缘只留一处斜缺口。
    put(.11,5.61,4.41,3.64,3.92,1.36,base,-.08,['1222','2332','2232','1211']);
    put(-.94,4.37,4.62,1.42,2.17,1.23,base,-.28,['23','22','11']);
    put(.91,4.58,4.61,1.27,1.91,1.19,light,.14,['2','2','1']);
  }else if(id==='astra'||id==='sonnet'||id==='haiku'){
    const d=id==='astra'?-1:1, angle=id==='sonnet'?.24:.43;
    put(-.19*d,5.93,4.32,2.62,3.97,1.47,base,d*angle,['122','332','232','211']);
    put(.72*d,4.28,4.64,1.41,2.12,1.13,base,d*.67,['32','22','11']);
    put(-1.31*d,5.71,4.54,1.19,2.78,1.19,light,-d*.34,['2','2','1']);
    put(-1.23*d,7.49,4.02,3.71,1.23,1.26,base,d*.25,['2232','1112']);
  }else{
    const split=id==='sol'||id==='glm54';
    put(.14,5.67,4.43,split?1.71:2.31,3.81,1.29,base,sweep,['122','332','222','211']);
    put(sweep*2,4.02,4.65,split?1.01:1.24,2.04,1.05,base,sweep*1.61,['3','2','1']);
    put(-sweep*3.31,7.57,4.16,3.78,1.37,1.12,base,sweep*.52,['2322','1211']);
    if(split)put(-sweep*6.3,4.98,4.45,1.48,2.81,1.31,base,-2.6*sweep,['23','22','11']);
  }

  if(style.adorn)return style.adorn(T,p,part,blocks,hinge,back);
  if(id==='sol'){
    bow(put,4.71,4.32,4.33,1.09,sage,0xa1d092);
    knot(T,head,true);
  }else if(id==='kimi'){
    // 头箍沿着发顶成弧，白色褶边交替向前错开一格。
    for(let i=-5;i<=5;i++){
      const a=i*.275;
      put(5.28*Math.sin(a),4.46+5.39*Math.cos(a),2.96,1.56,i%2?1.91:2.26,i%2?2.22:2.57,0xfff5ff,-a,['321','231','221','111']);
      put(4.97*Math.sin(a),4.46+4.58*Math.cos(a),4.16,1.55,.38,.49,0x9782bc,-a);
    }
    prism(T,head,put,hinge);
  }else if(id==='neon'){
    for(const d of [-1,1]){
      const ear=hinge(d>0?'tailL':'tailR',d*3.93,7.12,1.54,9);
      ear(4.24*d,8.28,1.38,3.23,3.11,2.68,base,d*.12,['12','32','21']);
      ear(5.16*d,9.77,1.48,1.99,2.54,2.29,base,-d*.17,['12','32','11']);
      ear(5.63*d,9.24,1.82,.93,5.01,2.31,shadow,-d*.17,['2','3','2','1']);
      ear(4.41*d,8.81,2.92,2.08,2.45,.62,0xf29ac5,-.22*d,['21','32','12']);
      ear(5.06*d,10.01,2.94,.87,1.38,.69,0xe297bf,-.21*d);
      ear(4.08*d,8.74,3.37,1.62,1.18,.47,pearl,.38*d);
      ear(3.89*d,9.99,2.69,5.73,.88,1.47,base,.69*d,['23221','11101']);
      ear(5.95*d,11.62,2.19,.87,.93,2.01,shadow,.58*d);
      put(5.52*d,4.49,.37,3.21,3.29,4.42,base,.14*d,['132','342','222','111']);
      put(5.78*d,4.46,2.48,2.93,2.62,1.39,base,.47*d,['332','211','121']);
      put(5.69*d,4.54,3.09,1.71,1.43,.65,0x9c85e0,-.43*d,['21','12']);
    }
    nova(T,head);
    gem(put,3.66,4.28,4.86,.48);
    const chain=hinge('tasselA',4.93,4.5,4.12,12);
    chain(5.01,2.14,4.12,.14,4.72,.16,brass);
    for(const h of [2.78,.11])gem(chain,5.04,h,4.22,.49);
  }else if(id==='sonnet'){
    put(-2.68,6.39,4.29,1.79,4.51,1.42,base,-.46,['21','33','22','11']);
    put(-3.14,4.06,4.51,1.12,2.35,1.17,base,.11,['2','2','1']);
    const ribbons=hinge('fringeA',5.17,5.78,3.76,4);
    for(const d of [-1,1]){
      ribbons(5.51+.56*d,3.33,3.77,1,5.63,.89,pearl,.16+d*.09,['3','2','1','2','1']);
      ribbons(5.33+.61*d,4.1,4.22,1.11,3.58,.66,0x35232a,.17+d*.18,['2','3','1']);
    }
    bow(put,5.11,5.66,4.49,.97,0x36232a,brass);
    daisy(put,4.31,6.83,5.11,1.84,0xc25424,0xffce6a);
  }else if(id==='haiku'){
    put(0,8.06,-.09,10.59,1.49,9.41,0xdbc4cb,.14,['12233221','11222211']);
    put(-.44,8.83,-.23,11.24,1.61,9.87,0xffeee7,.17,['22332221','12112221']);
    put(-.38,9.87,-.36,8.73,1.28,8.34,0xfff5ed,.14,['22333222','11122221']);
    put(-.09,10.55,-.38,5.61,.78,6.34,pearl,.13,['122221']);
    put(.88,11.13,-.17,1.56,.85,1.72,0xffddcc,.12);
    rosette(T,head);
  }else if(id==='astra'){
    bow(put,-5.01,5.46,3.91,1.45,jade,0x0e5a47);
    const ribbon=hinge('fringeB',-5.01,5.46,3.42,2);
    ribbon(-5.94,3.14,3.42,1.22,4.92,.74,jade,-.46,['1','2','3','2','1']);
    ribbon(-4.97,2.88,3.41,1.25,4.37,.7,jade,.13,['2','1','2','1']);
    put(4.72,4.61,1.74,.88,5.08,1.47,base,.22,['1','3','2','1']);
    put(5.38,2.09,1.73,.62,1.89,1.41,base,-.23,['2','1']);
    knot(T,head);
  }else if(id==='deepseek'){
    // 鲸鱼帽的下缘为白色，额前的小鲸鱼单独做凸面发夹。
    put(0,8.24,-.31,10.57,2.19,9.48,0x6474cf,0,['12322221','22121222','12222221']);
    put(0,9.38,-.21,8.64,1.35,8.62,0x808ee1,0,['12333221','22212222']);
    put(0,9.98,-.19,6.2,.66,6.94,0x929fe8,0,['233222']);
    put(0,8.35,4.37,9.54,1.84,1.14,0x6177d0,0,['22333222','12222221']);
    put(0,7.63,4.7,5.04,.92,.78,white,0,['22333222']);
    const tail=hinge('tail',2.99,9.86,.41,6);
    for(const d of [-1,1]){
      // 帽沿沿刘海收弧，鲸鱼眯眼，侧鳍只露一圈奶白滚边。
      put(d*3.38,7.35,4.62,2.14,.79,.82,white,-.32*d);
      put(d*4.6,6.99,4.26,1.28,.73,1.19,white,-.58*d);
      for(const s of [-1,1])put(3.24*d+s*.19,8.45,4.96,.5,.18,.14,0x243464,-s*.58);
      put(d*3.68,8.09,4.96,.51,.17,.12,0xffbdd4);
      put(d*5.36,6.36,.62,1.68,3.81,4.42,0x6e82d9,.78*d,['23','33','22','11']);
      put(d*5.32,6.03,.63,1.63,3.72,4.33,white,.78*d);
      put(5.23*d,7.81,-1.72,.33,.84,1.61,0x93c3ff,.15*d);
      tail(3.12+1.83*d,12.09+.25*d,.39,.73,1.06,1.19,0x91bfff,-.29*d);
      tail(3.08+.84*d,10.94,.38,2.36,1.47,1.83,0x677bd2,.72*d+.18,['233','122']);
      tail(3.08+1.65*d,11.68+.25*d,.39,1.17,.88,1.36,0x788cde,.54*d+.18);
    }
    whale(T,head);
  }else if(id==='qwen'){
    for(const d of [-1,1]){
      put(4.37*d,8.93,1.18,3.59,3.22,4.66,base,.07*d,['1232','3432','2321','1110']);
      put(4.37*d,10.41,1.23,2.36,1.26,3.35,base,.09*d,['332','221']);
      put(4.44*d,8.89,1.33,4.28,2.03,3.41,base,.04*d,['2322','2111']);
      put(4.37*d,8.97,3.62,2.73,2.42,1.17,base,.39*d,['132','232','121']);
      put(4.81*d,7.31,1.62,3.39,.88,4.54,violet,-.16*d);
      bow(put,5.62*d,6.74,2.61,1.02,violet,gold);
      const tassel=hinge(d>0?'tasselA':'tasselB',5.59*d,6.48,3.91,6);
      tassel(d*5.59,5.64,3.91,.31,2.29,.39,gold);
      tassel(d*5.59,5.01,3.92,.67,.71,.68,pearl,.78);
      tassel(d*5.59,4.32,3.9,.71,.53,.77,gold);
      tassel(d*5.59,3.17,3.94,.92,2.04,.89,violet,0,['21','32','21']);
      tassel(d*5.59,2.32,3.94,1.21,1.33,1.15,0xd883ee,0,['132','121']);
    }
    trinity(T,head);
  }else if(id==='glm'){
    bow(put,5.03,4.67,3.95,1.38,ink,0x605064);
    const ribbon=hinge('fringeA',5.03,4.67,3.61,1);
    ribbon(5.93,1.98,3.61,1.21,4.83,.78,ink,.36,['2','1','2','0']);
    put(-5.1,3.59,1.78,.62,5.27,1.09,base,-.26,['1','2','2','1']);
    sleepMask(T,head);
  }else if(id==='glm54'){
    // 侧展的猫耳随情绪转动，眼罩的蕾丝沿上下弧线起伏。
    for(const d of [-1,1]){
      const ear=hinge(d>0?'tailL':'tailR',4.11*d,6.96,.89,6);
      ear(5.03*d,6.44,1.15,3.21,3.02,2.96,base,-d*.32,['221','211','010']);
      ear(5.43*d,7.62,1.23,5.06,1.01,3.27,base,-d*.36,['23121','22110']);
      ear(6.22*d,5.59,1.29,3.91,.83,2.77,shadow,d*.57);
      ear(5.57*d,6.12,2.57,1.83,1.43,.67,0xd9cbe1,d*.41,['32','21']);
      ear(6.43*d,6.48,2.52,1.42,.67,.74,white,d*.3);
      ear(7.45*d,6.87,1.2,1.31,.68,2.91,shadow,-d*.14);
    }
    for(let i=-5;i<=5;i++){
      put(i*.59-.21,9.29-i*i*.042,4.72,.69,.67,.58,0xf7edff,.785-i*.11,['32','21']);
      put(i*.59-.21,6.99-.59*Math.sin(Math.abs(i)*.57),4.76,.64,.62,.49,white,.785+i*.11);
    }
    bow(put,4.8,5.41,3.8,1.13,0xe2dcee,0x4d4c72);
    const bells=hinge('tasselA',4.36,5.86,4.5,15);
    for(const d of [-1,1]){
      const x=4.67+.54*d, y=1.89+d*.35;
      bells(x,(y+5.91)/2,4.59,.21,5.91-y,.25,0x445483);
      bells(x,y,4.68,1.07,1.01,.98,0xbcb8d4,0,['343','232','101']);
      bells(x,y-.15,5.17,.29,.46,.17,0x3c374a);
      bells(x,y+.14,5.17,.99,.13,.16,white);
      bells(x,y-.69,4.68,.51,.48,.5,0x59638b,.785);
      bells(x,y-1.48,4.69,.39,1.35,.42,white,-d*.13,['3','2','1']);
    }
    sleepMask(T,head,true);
  }else{
    put(0,8.29,-.29,10.57,1.63,9.65,coral,.04,['12233221','11222211']);
    put(-.36,9.16,-.22,11.46,1.57,9.62,0xffe5ed,.09,['12233221','12222221']);
    put(-.1,10.01,-.31,9.4,1.19,8.02,0xffeff0,.08,['12332221','12222211']);
    put(.49,10.54,-.13,6.1,.84,6.49,0xffe2e7,.085,['12223221']);
    put(0,8.17,4.53,9.68,.66,1.24,coral,.04,['12233221','01111110']);
    put(0,7.78,4.61,9.55,.31,1.19,white,.04);
    put(-.11,9.31,4.42,8.51,1.82,1.01,0xffe7ed,.04,['22233222','12222221']);
    for(let i=-2;i<=2;i++){
      put(.49*i,9.33+.035*i,5.04,.34,1.7-Math.abs(i)*.45,.36,coral,.04);
      if(Math.abs(i)===2)put(.49*i+Math.sign(i)*.18,9.33+.125*i,5.05,.58,.28,.36,coral,.04);
    }
    for(const d of [-1,1]){
      put(5.41*d,5.16,2.97,2.98,1.11,1.45,base,-.41*d,['232','121']);
      put(6.55*d,4.23,2.99,.84,1.87,1.28,light,.13*d,['2','1']);
      put(5.94*d,3.51,3.01,1.46,.74,1.19,base,.31*d);
    }
    bow(put,-4.51,7.1,4.76,1.21,coral,0xf25279);
    flower(put,-4.52,7.1,5.53,.98,pearl);
    put(3.62,.73,4.39,.21,1.49,.22,gold);
    flower(put,3.61,.04,4.44,.76,0xffbcaa);
  }
  if(['deepseek','glm','sol','neon','haiku'].includes(id)){
    const y=id==='deepseek'?10:id==='haiku'?10.6:9.18;
    const curl=hinge('curl',-1.01,y,2.96,5);
    if(id==='deepseek')p.curl.position.x-=.79;
    curl(-1.67,y+.68,2.96,.52,2.22,.81,base,.72);
    curl(-1.48,y+1.87,2.96,1.85,.52,.8,base,.55);
    curl(-.12,y+2.16,2.97,1.51,.46,.8,light,-.14);
    curl(.69,y+1.62,2.97,.42,1.35,.71,base,.51);
  }
}

export {bow, flower, daisy, badge, knot, nova, rosette, whale};

export function createPlayer(T,mesh,p,part,plainBlocks,id,style=looks[id]){
  const blocks=pixelBlocks(plainBlocks,style.cool||id==='glm'||id==='glm54'||id==='doubao',
    [...style.hair,style.end,...(style.streaks||[])]);
  blouse(id,outfit(T,mesh,p,part,blocks,style),style);
  hair(T,id,p,part,blocks,style);
  return expression(T,p,plainBlocks,style.eyes);
}
