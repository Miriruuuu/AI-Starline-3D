// 星月组共用同一枚家徽，头冠、领针、肩章和发型按各自设定做轮廓。
import { W,ice,gold,ink,sky,indigo,jade,orange,silver,lilac,frost,green,amber,iris,twins,
  eyes,pairs,silk,strand,star,moon,ring,bun,ears,curl,bow,flower,knot,nova,look } from './s8_wardrobe_base.js';

// 金属明暗按折面铺开，织物用两三格宽的整块明暗，侧面的压边也要读得出来。
const metal=['1332','3421','2211'], satin=['2221','2332','1221','1110'], seam=['12321','12221','01110'];
const navy=0x232749, bronze=0xc48b4e, violet=0x9d93ce, pearl=0xfff3e1, forest=0x476b44;
function gem(put,x,y,z,r,c){
  put(x,y,z,r,r,.45,c,.785,['42','21']);
  put(x-r*.21,y+r*.23,z+.23,r*.22,r*.22,.16,W,.785);
}
function drop(hinge,d,x,y,z,c,length=2.15){
  const pendant=hinge(d>0?'tasselA':'tasselB',x,y,z,6);
  pendant(x,y-length*.5,z,.17,length,.17,c);
  gem(pendant,x,y-length,z,.66,c);
  pendant(x,y-length-.49,z,.24,.59,.22,c);
}
function globe(put,x,y,z,r){
  ring(put,x,y,z,r,r,gold,.19);
  for(const a of [0,.785])put(x,y,z,1.66*r,1.66*r,.4,0x5493c9,a,silk);
  put(x-.42*r,y+.23*r,z+.26,r*.53,r*.75,.22,0x87af68,.43);
  put(x+.44*r,y+.04*r,z+.29,r*.7,r*.53,.23,0xa0c869,-.42);
  put(x+.26*r,y-.37*r,z+.28,r*.38,r*.54,.18,0x598e58,-.27);
}
function sun(put,y,r){
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    put(-Math.sin(a)*r*.88,y+Math.cos(a)*r*.88,2.95,.21,r*.81,.25,bronze,a);
  }
  gem(put,0,y,3.15,r*1.25,gold);
  put(0,y,3.37,r*1.27,r*1.27,.22,0xffcb44,0,silk);
}
function leaf(put,x,y,z,d){
  put(x,y,z,.86,1.71,.64,forest,d*.82,['22','32','21','11']);
  put(x,y,z+.33,.14,1.56,.16,0x9bb764,d*.82);
}
function astral({T,p,put,body,hinge}){
  knot(T,p.head);
  bow(put,-5.17,5.16,4.37,1.33,0x17684f,gold);
  // 额冠两侧接入发带，背面的缎尾和卷发一起摆。
  const ribbon=hinge('fringeB',-5.18,5.14,3.84,2);
  ribbon(-5.94,3.46,3.69,1.11,4.03,.61,jade,-.4,satin);
  ribbon(-5.26,2.57,3.54,.87,4.59,.57,0x125942,-.12,strand);
  for(const d of pairs){
    put(d*4.76,6.94,.37,.67,.55,8.56,bronze,.06*d,metal,seam);
    put(d*2.47,7.64,4.91,4.99,.39,.37,bronze,-.32*d,metal);
    put(d*1.81,6.98,4.97,3.91,.19,.21,gold,.34*d);
    gem(put,2*d,7.78,5.12,.62,gold);
    star(body,2.45*d,8.22,2.57,.6,gold,jade);
    body(d*.59,6.36,2.47,.88,2.38,.4,jade,.27*d,satin);
    drop(hinge,d,4.58*d,2.37,4.35,gold,1.82);
  }
  dropStar(put,0,8.73,5.19,1.67);
  star(put,0,6.26,5.19,.87,gold);
  star(put,4.24,6.93,5.04,1,gold);
  bow(body,0,8.31,2.69,1.13,jade,gold);
  star(body,0,8.41,3.34,.78,gold,0x96dfb4);
}
function dropStar(put,x,y,z,r){
  for(const a of [-.75,.75])put(x,y,z,.3*r,1.66*r,.35*r,bronze,a);
  star(put,x,y,z+.24,r,gold,pearl);
}
function daylight({T,p,put,body,back}){
  knot(T,p.head,true);
  bow(put,4.86,4.56,4.22,.86,0x638545,gold);
  // 太阳冠从发际线外伸出，尖角在马尾发绳前收住。
  for(let i=-4;i<=4;i++){
    const a=i*.276,dx=Math.sin(a),dy=Math.cos(a),h=i%2?1.22:2.26;
    put(5.16*dx,5.12+4.12*dy,3.39,1.68,.8,1.23,bronze,-a,metal);
    put(5.8*dx,5.12+4.96*dy,3.44,.98,h,1.03,gold,-a,metal,seam);
    put((5.83+h*.48)*dx,5.12+(4.93+h*.48)*dy,3.47,.48,h*.62,.76,0xffdb69,-a,metal);
  }
  gem(put,0,9.12,4.2,1.28,gold);
  put(5.66,6.92,1.29,2.91,2.11,.76,0xe6b544,-.27,satin);
  put(6.48,6.05,1.33,1.45,2.38,.87,0xffd272,.29,strand);
  for(const d of pairs)for(let i=0;i<3;i++){
    body(d*(1.78+i*.42),8.96-i*.49,2.59,.32,.77,.27,gold,-d*.36);
  }
  back(7.09,3.64,.48,.76,5.31,.76,0xffc06e,.31,strand);
  back(8.1,-.89,-.21,.71,4.38,.67,0xffd06f,.11,strand);
  bow(body,0,8.03,2.67,1.04,orange,bronze);
  sun(body,8.14,.98);
}
function slumber({T,p,put,body,hinge}){
  // 发顶分三层隆起，蕾丝沿额头一圈起伏，原先的直窄帽檐会整个埋进刘海。
  put(0,7.96,-.25,10.81,3.21,9.7,0xb19ad7,0,seam,['23332','22322','21121']);
  put(0,9.3,-.41,9.33,2.49,8.77,0xc7a9e5,0,satin,seam);
  put(0,10.45,-.6,6.26,1.37,6.81,0xd5bcef,0,seam);
  for(let i=-4;i<=4;i++){
    const a=.347*i,x=Math.sin(a),y=Math.cos(a);
    put(5.19*x,4.47+5.09*y,3.46,2.72,2.63,2.77,0xbca0da,-a,satin,seam);
    const underPin=i===2||i===3;
    put(5.14*x,4.57+3.75*y+(i%2?.26:-.08),underPin?4.49:4.9,1.84,.79,.94,W,-a,silk);
  }
  for(const d of pairs){
    put(d*5.26,5.78,-.14,1.49,3.56,8.22,0xb49bd5,-d*.17,satin,seam);
    put(d*5.2,4.43,-.24,1.87,.78,7.69,ice,-d*.15,seam);
    bow(put,d*5.42,.56,4.24,.89,violet,W);
  }
  knot(T,p.head,true);
  moon(put,-3.23,8.69,5.28,1.32);
  for(const d of pairs){
    const ball=hinge(d>0?'tasselA':'tasselB',d*5.6,.4,4.34,4);
    ball(d*5.6,-1.16,4.34,.19,3.19,.22,violet);
    ball(d*5.6,-2.81,4.35,1.54,1.54,1.58,W,.79,silk);
    ball(d*5.6,-2.81,4.38,1.53,1.52,1.68,W,0,silk);
    star(body,d*2.4,6.08,2.31,.55,pearl);
  }
  bow(body,0,8,2.95,1.08,violet,gold);
  moon(body,.09,8.11,3.51,.7);
}
function earth({T,p,put,body,hinge}){
  knot(T,p.head,true);
  curl(hinge,silver[0],silver[2]);
  for(const d of pairs){
    // 两条枝叶从耳边向发旋汇拢。
    put(d*4.98,6.28,.22,.81,.79,8.8,forest,.08*d,seam);
    for(let i=0;i<5;i++){
      const a=.14+i*.316;
      leaf(put,5.14*d*Math.sin(a),5.18+3.83*Math.cos(a),4.47+.05*i,d*(i%2?.17:1.08));
    }
    body(d*1.98,6.38,2.35,.61,5.24,.32,0x76533e,.32*d,silk);
    body(d*2.06,6.06,2.58,.93,.96,.22,gold,.32*d);
    body(d*2.06,6.06,2.72,.57,.58,.16,0x553627,.32*d);
  }
  flower(put,-4.46,6.66,5.25,1.07,W);
  bow(put,4.75,4.62,4.38,1,forest,gold);
  bow(body,0,8.18,2.61,1.3,forest,gold);
  globe(body,0,8.23,3.35,1);
}
function starKimi({put,body}){
  // 发梢的黑结与前襟的浅色小披肩衬出 K 字发卡。
  for(const d of pairs){
    bow(put,5.68*d,.07,3.69,.99,0x39304e,0xa18ab4);
    body(d*1.89,9.02,2.48,2.72,2.05,.89,0xf5e9f1,.41*d,satin);
    body(d*2.6,8.84,2.91,.85,.85,.34,0xeac386,.78);
    body(d*.73,7.15,2.97,.81,2.14,.41,0x22203b,.34*d,strand);
  }
  moon(put,2.17,7.75,5.31,.99,0xada8c7);
  put(4.2,6.59,5.04,2.44,2.47,.7,ink,.23,silk);
  put(3.69,6.48,5.5,.37,1.79,.3,W,.21);
  for(const d of pairs)put(4.39,6.55+d*.44,5.5,1.37,.38,.31,W,.21+d*.68);
  gem(put,5.12,7.65,5.58,.44,sky);
  bow(body,0,8.42,3.1,1.02,navy,0x709dfa);
  for(let i=-4;i<=4;i++)body(.63*i,4.04+.033*i*i,2.31,.74,.18,.2,gold,i*.084);
  moon(body,1.94,3.54,2.6,.67);
  bow(body,0,8.55,-3.32,1.28,pearl,0xb79e73);
}
function cloud({T,p,put,body,hinge}){
  const c=0x8883db;
  ears(hinge,c,0xf7b6ca);
  curl(hinge,c,0xb9b6ff);
  nova(T,p.head);
  for(const d of pairs){
    bun(put,d*5.36,5.04,.57,c,0xe1ceff);
    for(let i=0;i<2;i++){
      const x=d*(7.29+i*1.49),y=6.48-2.38*i,z=-1.18-i*2.12;
      const c=i?0xf8b5d7:0x99c6f3;
      put(x,y,z,2.65,4.09,3.44,c,.23*d,satin,silk);
      put(x,y+.08,z,3.84,2.73,3.76,c,.23*d,['131','322','211'],seam);
      put(x-.57,y+.71,z+1.91,.84,.52,.33,W,.34);
      put(x,y-2.09,z,.85,.69,.76,i?0xcc77a3:0x7f8cd9,.78);
      put(x-d*.9,y-4,z,.19,4.52,.23,violet,-.41*d);
    }
    // 羽翅从背包带向上分成三束，外沿在长发以外。
    for(let i=0;i<3;i++)body((6.03+i*.55)*d,7.75+i*1.38,-2.81,1.49,4.58+i*.64,1.56,W,-d*(1.32-.26*i),strand,seam);
    body(3.94*d,7.13,-2.61,3.87,2.32,1.63,0xa7adf6,d*.52,silk);
    body(d*2.08,6.72,2.31,.76,6.75,.39,0x6a89de,0,silk);
    body(d*2.06,7.92,2.64,2.05,.89,.41,W,0,silk);
    body(d*2.23,8.38,2.53,1.2,.9,.48,W,.41,silk);
  }
  body(0,9.62,2.2,5.42,1.76,1.23,0xe4ebff,0,['13331','22322','11211'],seam);
  body(0,9.17,2.84,.46,2.73,.24,gold,0,strand);
  star(body,0,7.91,3.08,.99,gold,0xb383ff);
}
function club({T,p,put,body,hinge}){
  const c=0x6350b5,pink=0xfb57c8;
  ears(hinge,c,0xdf7ec8);
  curl(hinge,c,0x8e73d6);
  nova(T,p.head);
  for(const d of pairs){
    const lamp=d>0?pink:sky;
    bun(put,d*5.37,6.1,.18,c,pink);
    // 耳机的侧壳厚于发髻，耳罩正面露出一条高光。
    put(d*4.19,8.03,3.43,.52,1.56,.76,lamp,.77*d,silk);
    put(d*5.55,3.48,1.91,2.46,4.41,4.34,navy,0,satin,seam);
    put(d*6.22,3.43,1.99,.49,4.56,4.61,sky,0,silk,seam);
    put(d*6.65,3.43,1.94,.68,3.87,4.15,0x403260,0,silk,satin);
    put(d*7.02,3.43,1.94,.32,2.87,2.89,pink,0,silk,['332','222','112']);
    put(d*7.19,3.43,1.94,.29,1.16,1.21,ink);
    put(d*7.37,3.43,1.94,.18,.57,.62,sky);
    put(d*4.95,6.38,2.82,.82,5.19,1.19,navy,.14*d);
    put(d*3.33,8.47,2.83,3.34,.7,1.31,navy,.41*d);
    body(d*2.04,6.83,2.36,.62,6.86,.46,ink,d*.08,silk);
    body(d*2.12,8.61,2.55,.94,.86,.31,lamp);
    body(d*2.12,8.61,2.71,.52,.38,.08,navy);
    body(d*2.44,5.55,2.47,.42,2.77,.32,lamp,d*.5);
  }
  put(0,9.18,2.84,4.63,.74,1.26,navy,0,seam);
  put(0,9.24,3.47,3.38,.3,.28,0x875cca);
  star(body,0,7.71,2.89,1,pink,sky);
}
const rainbowColors=[0xffb568,0xffdd77,0xa2cf81,0x58bdeb];
function rainbow({T,p,put,body,hinge,back}){
  ears(hinge,0xff8566,0xffbca9);
  nova(T,p.head);
  const colors=rainbowColors;
  for(const d of pairs){
    for(let i=0;i<4;i++){
      // 同一段色带按发束的弧线下垂，外层比后脑内层高出半格。
      const x=[4.79,5.57,6.41,5.87][i];
      back(x*d,1.53-i*2.92,-1.42,2.66,4.37,3.86,colors[i],d*(i%2?.34:-.47),['22','22','21','11']);
      back(2.29*d,.18-i*3.08,-4.98,4.99,3.96,1.97,colors[i],d*(i%2?.23:.38),
        d>0?['12222','12222','12222','11222']:['22221','22221','22221','22211']);
    }
    put(d*3.91,3.02,3.99,1.19,2.28,1.33,0xffbe72,-d*.17,strand);
    put(d*4.29,1.03,3.73,1.46,2.67,1.62,0xffe381,.31*d,strand);
    body(d*2.71,5.55,2.31,.63,3.97,.36,d>0?0x4c6cca:0xfd5967,-.28*d,satin);
    body(d*1.04,6.54,2.59,.93,2.81,.52,gold,.47*d,strand);
  }
  gem(body,0,7.72,3.27,1.08,gold);
  body(0,7.61,3.57,.38,.44,.23,0x7a4419,.78);
}

// 龙翼在肩后向外展开。中段收起翼膜给尾尖留出一格，外缘才下垂。
function dragonWings(body,d,small){
  const reach=small?.81:1;
  const arc=[[5.19,9.45,2.55],[6.46,10.61,2.53],[7.61,11.82,3.18],[8.72,11.31,2.59],
    [9.88,10.47,3.64],[10.96,9.11,2.23],[11.78,7.64,2.18]];
  const rib=small?0xa89cd1:0x9889c7;
  body(4.42*d,8.17,-3.58,4.99,.87,2.52,rib,d*.56,seam);
  for(const [i,[x,top,h]] of arc.entries()){
    const u=(4.22+(x-4.22)*reach)*d,z=-4.34-i*.39;
    const a=(i<2?.75:i===2?.21:i===3?-.47:i===4?-.83:-1)*d;
    const height=small?h*.84:h,y=small?top-.35:top;
    body(u,y-height*.5,z,1.4*reach,height+.53,1.05,i%2?0xe0d9ff:0xc8c1ed,-.08*d,
      ['33','22','22','12'],strand);
    body(u,y,z,2.1*reach,.69,1.44,rib,a,seam,silk);
    if(i===2||i===4||i===6)body(u+.36*d,y-height*.49,z,.47,height+.99,1.27,rib,-.17*d,strand);
  }
  body(d*(small?7.06:7.63),small?11.79:12.23,-5.14,.84,1.77,1.39,ice,-d*.36,strand);
}
const porcelain=[0xe2e0fb,0x9993c8,0xfffaff];
const scale=0x9684bf;
function horns({put,body},small=false){
  const k=small?.79:1;
  // 双角贴着头骨，避免复用猫耳关节时因大幅摆动而撞到发卡和护目镜。
  const pieces=[[3.76,7.71,2.23,2.68,-.48],[4.67,9.11,2.03,2.26,-.31],
    [4.78,10.33,1.64,1.88,.16],[4.19,11.42,1.25,1.84,.49],[3.86,12.46,.78,1.43,.14]];
  for(const d of pairs){
    for(const [i,[cx,cy,w,h,angle]] of pieces.entries()){
      const x=(3.62+(cx-3.62)*k)*d,y=7.23+(cy-7.23)*k;
      const c=i===0?0xb0a1ca:i===1?0xc6b5e4:i===2?0xdbcdf8:0xf6edff;
      put(x,y,1.21,w*k,h*k,w*1.29*k,c,angle*d,['232','321','212','110'],satin);
      if(i===1||i===2)put(x,y-.54*k,1.21,(w+.13)*k,.34,(w*1.29+.14)*k,0xab9ace,angle*d,seam);
    }
    put(d*5.36,2.49,2.92,2.09,1.44,1.09,0xffd7c4,.37*d,silk);
    put(d*6.59,3.08,2.93,1.61,.79,.78,0xffe2cc,.48*d,silk);
    put(d*5.81,2.61,3.49,1.46,.41,.29,0xe2a596,.46*d);
    dragonWings(body,d,small);
  }
}
function formal(ctx,small){
  const {T,p,put,body,hinge}=ctx;
  horns(ctx,small);
  curl(hinge,porcelain[0],W,9.04);
  knot(T,p.head,true);
  for(const d of pairs){
    drop(hinge,d,5.56*d,2.28,3.73,scale,small?1.85:3.25);
    body(1.88*d,6.17,2.49,.91,4.09,.48,small?0xb7a2dc:0xaea2d6,-d*.28,strand);
    body(2.4*d,6.43,2.56,.82,4.37,.56,W,-d*.28,strand);
  }
  if(small){
    bow(body,0,8.36,3.03,1.16,0xc1b6ea,W);
    flower(put,-4.11,6.19,5.01,1.4,0x9c92cc);
    bow(put,-4.92,4.53,4.63,.87,0xc3bfea,W);
    gem(body,0,8.36,3.56,.87,0x7b6aa8);
  }else{
    for(const d of pairs){
      put(1.69*d,7.62,5.27,3.74,.24,.24,scale,.29*d,seam);
      gem(put,1.75*d,7.31,5.32,.54,0xa095d2);
    }
    gem(put,0,6.73,5.4,.98,0x9082c3);
    star(body,0,8.29,3.36,.94,ice,violet);
    gem(put,-3.87,6.19,4.92,1.13,0x9283bc);
  }
}
function dragonStar(ctx){
  const {T,p,put,body,hinge}=ctx;
  horns(ctx);
  knot(T,p.head,true);
  curl(hinge,porcelain[0],W);
  for(const d of pairs)drop(hinge,d,d*5.7,2.47,3.67,scale,2.81);
  star(put,-4.22,5.77,5.08,1.12,0x8d7bb0,ice);
  body(1.81,7.69,2.94,.24,4.47,.34,ice,-.5,strand);
  body(-2.09,6.01,2.53,1.36,.85,.39,ice,.25,satin);
  for(const [x,y,k] of [[2.72,9.19,.78],[.79,5.89,.52],[0,8.25,.74]]){
    star(body,x,y,3.21,k,ice,violet);
  }
}
function dragonDay(ctx){
  const {T,p,put,body,hinge}=ctx;
  horns(ctx);
  knot(T,p.head,true);
  drop(hinge,1,4.85,4.98,4.63,gold,3.64);
  // 偏光护目镜依前额斜向包住两侧。镜架、镜片、反光各占一个深度。
  for(const d of pairs){
    put(d*1.74,8.61,4.51,3.37,1.71,.91,navy,-d*.14,seam);
    put(d*1.74,8.61,5.04,3.06,1.42,.37,0xff9929,-d*.14,['1343','2331','2110']);
    put(d*1.68-.41,8.66,5.26,.47,1.19,.13,0xffe99e,-.46);
    put(d*3.63,8.25,3.46,.73,.67,2.77,navy,-d*.16,seam);
    put(d*4.08,7.89,1.41,.86,.69,2.53,navy,-d*.25,seam);
    body(d*2.09,7.84,2.81,2.11,.47,.26,W,-d*.45);
    body(d*2.22,7.12,2.76,2.05,.33,.21,ink,-d*.45);
  }
  put(0,8.62,4.51,.87,.46,.86,navy);
  sun(body,7.71,.87);
}
function dragonNight(ctx){
  const {T,p,put,body,hinge}=ctx;
  horns(ctx,true);
  knot(T,p.head,true);
  curl(hinge,lilac[0],W);
  moon(put,-3.4,6.49,5.31,1.06);
  for(const d of pairs){
    put(d*5.47,4.85,1.06,2.69,4.21,4.62,0x9d92ca,0,silk,satin);
    put(d*5.89,4.85,1.17,2.77,3.53,4.86,0xc0b7ec,0,['232','323','232'],seam);
    put(d*7.31,4.85,1.23,.39,2.51,3.16,bronze,0,seam,silk);
    put(d*7.55,4.85,1.23,.28,1.86,2.29,W,0,seam,satin);
    ring(put,d*6.08,4.81,3.72,.71,.86,gold,.24,10);
    gem(put,d*6.06,4.81,3.77,.72,pearl);
    drop(hinge,d,d*5.84,2.43,3.61,violet,1.39);
  }
  moon(body,.03,7.41,3.11,.77);
}
function dragonLand(ctx){
  const {T,p,put,body,hinge}=ctx;
  horns(ctx,true);
  knot(T,p.head,true);
  curl(hinge,lilac[0],W);
  for(let i=0;i<3;i++)leaf(put,-4.53+.52*i,5.51+.54*i,4.76+i*.13,(i%2?-.63:1.17));
  flower(put,-4.59,5.58,5.41,.59,0xf3a45c);
  drop(hinge,1,4.49,5.09,4.51,bronze,2.42);
  body(0,6.96,-3.91,6.57,6.16,2.87,forest,0,satin,seam);
  body(0,5.78,-5.31,5.68,3.06,1.22,0x8fa372,0,silk,seam);
  body(0,8.02,-5.32,6.45,2.47,1.56,0x788c54,0,['33233','12221','01110'],silk);
  for(const d of pairs){
    body(d*1.79,7.23,-6.07,.74,3.38,.43,0x523a31,0,strand);
    body(d*1.79,6.53,-6.32,1.07,.78,.26,bronze,0,metal);
    body(d*2.1,6.68,2.37,2.08,6.41,.64,0x819672,.05*d,silk);
    body(d*2.14,8.52,2.81,.72,4.28,.38,0x514236,.07*d);
    body(d*2.14,7.21,3.04,1.01,.82,.26,bronze);
    body(d*2.14,7.21,3.17,.59,.42,.17,0x534032);
  }
  body(0,5.59,2.82,6.29,.71,.33,0x4b3940);
  body(0,5.6,3.01,1.32,.86,.27,bronze);
  globe(body,1.98,8.86,3.23,.69);
}

const dragon={tail:'dragon',tailColor:0xd6cbed,tailTip:0x9c8bc3,cool:true};
export const stars={
  astrastar:look(true,[0xd4d7c7,0xa5ae9d,0xfffce8],eyes(green,'calm','diamond'),'wave',
    [pearl,navy,gold,jade],'cape','star',{sweep:-.35,sign:-1,end:0xc8ccb9,train:2.8,adorn:astral}),
  solsun:look(true,[0xf7e5d8,0xc79b77,0xfffbea],eyes(green,'soft','star'),'rider',
    [W,pearl,0xe99334,orange],'cape','star',{bangs:'part',long:true,end:0xffd183,train:1.1,sweep:.26,adorn:daylight}),
  luna:look(false,silver,eyes(green,'round','moon'),'puff',
    [0xabbbe5,0xc8c6ec,gold,violet],'fur','lace',{bangs:'straight',sweep:.29,end:0xc9c8db,adorn:slumber}),
  terra:look(false,silver,eyes(green,'round','leaf'),'braid',
    [0x314575,forest,bronze,forest],'cape','flower',{bangs:'side',sweep:.12,adorn:earth}),
  kimistar:look(false,lilac,eyes([0x485291,0xb7d2ff],'soft','moon'),'puff',
    [0x433a63,0x514b79,0xe5cba0,navy],'cape','star',{bangs:'hime',end:0xd2c3f3,sweep:-.26,train:3.3,trim:pearl,adorn:starKimi,
      cuff(arm,cuff){
        arm(0,-.96,0,3.69,2.73,4.09,0xf5e9f1,0,satin,seam);
        arm(0,-2.25,0,3.75,.45,4.18,0xd9bc93,0,seam);
        cuff(0,-2.48,0,3.57,.71,3.79,0x343054,0,seam);
      }}),
  heliumcloud:look(false,[0x9293e6,0x625fac,0xe2cafa],eyes(twins,'round','bubble',amber),'flow',
    [0xdedffb,0x9abafa,0xd6a86f,0xb697f2],'jacket','lace',{end:0xe4aef5,sweep:.12,cool:true,adorn:cloud}),
  neonclub:look(true,[0x6751b5,0x3a3171,0xbc81ef],eyes(twins,'cat','star',amber),'wave',
    [0x25233d,0x43356f,sky,0xe954bf],'jacket','stripe',{bangs:'straight',end:0xdd55af,trim:navy,sock:ink,sweep:.05,cool:true,adorn:club}),
  geminilong:look(true,[0xff9078,0xe96d65,0xffc797],eyes(iris,'soft','star'),'flow',
    [W,0x71bf94,gold,0xffc042],'sailor','stripe',{end:0x8bd4af,streaks:rainbowColors,sweep:-.19,adorn:rainbow,
      cuff(arm,cuff,d){
        const c=d>0?0x5971d9:0xe9655b;
        arm(0,-1.87,0,3.46,2.49,4.01,c,0,silk,satin);
        cuff(0,-1.78,0,3.47,3.36,3.71,c,0,silk,satin);
        for(const y of [-1.13,-2.21])cuff(0,y,1.97,.46,.46,.21,gold,.785);
      }}),
  dragon:look(true,porcelain,eyes([0x7b689e,0xecdffa],'calm','diamond'),'flow',
    [W,0xd7d3ff,0x8c77be,0x7b69ac],'royal','lace',{bangs:'side',...dragon,train:4,sweep:-.39,end:0xc8b7eb,adorn:ctx=>formal(ctx,false)}),
  dragonmini:look(false,frost,eyes([0x887da5,0xf2e9ff],'round','pearl'),'wave',
    [ice,W,0xb39ad4,0x9e90db],'maid','lace',{...dragon,train:1,sweep:.32,end:0xb3a9e5,adorn:ctx=>formal(ctx,true)}),
  dragonastra:look(true,porcelain,eyes(green,'calm','line'),'wave',
    [navy,0x323666,ice,0xb4acce],'blazer','star',{...dragon,bangs:'part',sweep:-.42,end:0xb7b3dc,sock:navy,adorn:dragonStar}),
  dragonsol:look(true,[0xffedf6,0xbf98bb,W],eyes([0x278842,0xccf27d],'cat','star'),'rider',
    [0xf47621,ink,0xffb632,gold],'jacket','stripe',{bangs:'part',...dragon,sweep:.21,end:0xe7b9db,shortSock:true,adorn:dragonDay,
      cuff(arm,cuff,d){
        arm(0,-1.08,0,3.51,.91,4.01,W,d*.23,seam);
        arm(0,-1.93,0,3.59,.57,4.1,navy,d*.19,seam);
        cuff(0,-2.14,0,3.61,.39,3.89,W);
      }}),
  dragonluna:look(false,lilac,eyes(green,'round','moon'),'bob',
    [0xc6b7f1,0xaba1dc,0xcc9860,0x7763b5],'fur','lace',{bangs:'straight',...dragon,sweep:.3,end:0xbaadde,adorn:dragonNight}),
  dragonterra:look(false,lilac,eyes([0x506538,0xd0e683],'round','leaf'),'braid',
    [0x445398,indigo,bronze,forest],'hood','check',{bangs:'side',...dragon,sweep:.12,sock:indigo,adorn:dragonLand})
};
