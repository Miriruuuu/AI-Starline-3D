// 鲸与兔：帽沿、发鳍和耳尖分开建，头部俯仰时保留眼睛和额前标志的空间。
import { look, W, ice, gold, blue, indigo, orange, frost, amber, aqua, eyes, pairs, silk, strand,
  lace, curl, bow, badge, whale } from './s8_wardrobe_base.js';

const navy=0x23284e, oceanBlue=0x385bc7, cornflower=0x7297e2, snow=0xf5f6ff, cloud=0xbad6ff;
const dark=0x261f2b, apricot=0xff9347, milk=0xfffaf0, ember=0xff6110, plum=0xfed8dd;
const deep=[0x364b8a,0x212957,0x7d8ed8], surf=[0x4264af,0x1e2f71,0x8aacfa];
const pearl=[0xfbf0ee,0xd6baba,0xfffffa], inkBlue=[0x26367b,0x8ab8ff];
const fluke={tail:'whale',tailColor:0x2e4388,tailTip:0x476ec2,cool:true};

// 前额的小尾针和冬帽顶的鲸尾使用同一轮廓。
function flukes(put,x,y,z,k,c){
  for(const d of pairs){
    put(x+d*.67*k,y+.42*k,z,1.69*k,1.13*k,.95*k,c,d*.57,['2332','2222','1121']);
    put(x+d*1.39*k,y+.69*k,z,1.02*k,.84*k,.89*k,c,d*.27,['332','221']);
    put(x+d*1.77*k,y+1.02*k,z,.46*k,.76*k,.62*k,c,-d*.39,['3','2']);
  }
  put(x,y-.39*k,z,.76*k,1.35*k,.88*k,c,0,['22','11','22']);
}
function fins(hinge,c,trim,satin=false){
  for(const d of pairs){
    const fin=hinge(d>0?'tailL':'tailR',4.93*d,3.16,.44,10);
    fin(5.92*d,2.99,.64,3.09,1.87,2.81,c,-d*.48,['1223','2332','2222','1111'],silk);
    fin(7.05*d,2.38,.72,2.54,1.14,2.39,c,-d*.25,['2332','2221','1211']);
    fin(8.14*d,2.32,.83,1.27,.67,1.58,c,d*.13,['32','21']);
    fin(6.54*d,2.02,1.42,2.51,.55,1.45,trim,-d*.31,['322','211']);
    if(satin)bow(fin,5.76*d,3.67,2.14,.67,0x6195c5,cloud);
  }
}
function pom(put,x,y,z,k,c=snow){
  put(x,y,z,1.61*k,1.13*k,1.32*k,c,.22,silk);
  put(x,y,z,1.13*k,1.61*k,1.38*k,c,.22,['232','222','121']);
}
function furBand(put,z,low){
  // 把毛边压成连贯的弧形，帽顶留给鲸鱼的眼睛，帽侧露出发鳍。
  for(let i=-5;i<=5;i++){
    const a=i*.285;
    put(5.42*Math.sin(a),4.25+5.36*Math.cos(a)+low,z,1.97,i%2?1.49:1.77,1.73,
      snow,-a,['2332','2222','1212'],['322','221','111']);
  }
}
function snowflake(put,x,y,z,k){
  for(let i=0;i<3;i++)put(x,y,z,k*.24,k*2.39,k*.23,snow,i*Math.PI/3);
  put(x,y,z+.16*k,.71*k,.71*k,.31*k,cloud,.785);
}
function hood(put,c,lining){
  put(0,7.62,-.59,11.18,2.21,10.39,c,0,['12333321','12222221','11122111']);
  put(0,9.03,-.22,9.76,1.65,9.66,c,0,['22333222','12222221']);
  put(0,9.98,-.64,7.62,.69,7.84,c,0,['233332','122221']);
  put(0,4.39,-4.72,10.87,6.64,2.39,c,0,['12233221','22222222','22222222','11222211','01222210']);
  put(0,1.38,-4.81,9.28,1.97,2.29,lining,0,['3222223','1222221','0111110']);
  for(const d of pairs){
    put(d*5.04,4.41,-.92,2.09,6.68,8.82,c,-.055*d,['32','22','22','21','12','11'],
      ['13333221','23222222','22222222','12222221','11122111']);
    put(d*5.29,4.21,3.68,1.38,6.37,1.42,lining,-.079*d,strand);
    put(d*5.01,1.37,-1.1,1.87,1.72,7.75,lining,-.17*d,['32','21'],['332223','222222','111211']);
  }
}
function droplets(hinge){
  const fountain=hinge('curl',-.14,10.12,.27,5);
  fountain(-.14,10.69,.27,.93,1.47,1.03,ice,.09);
  for(const d of pairs){
    const h=d>0?.55:0;
    fountain(d*.53,11.32+h*.45,.27,.83,1.96+h,1.11,ice,-d*.7,strand);
    fountain(d*1.31,11.87+h,.25,1.36,1.47,1.34,snow,d*.47,silk);
  }
}
function winterSleeves(arm,cuff){
  arm(0,-1.42,0,3.32,2.19,3.91,indigo,0,['2322','1221','1111']);
  snowflake(arm,0,-1.15,2.03,.76);
  cuff(0,-3.62,0,3.97,1.58,4.01,snow,0,['23232','22222','12121']);
}
function furShoes(put,d,y){
  put(0,y+.24,0,3.69,1.18,3.91,W,0,['232323','111211']);
  bow(put,0,y+.17,2.07,.63,cornflower,snow);
}
// 长发遮住了后腰的裙结。与头发同轴挂一对缎带，随发梢摆动。
function hairRibbon(back,c,knot){
  bow(back,0,2.37,-5.22,1.37,c,knot);
  for(const d of pairs){
    back(d*1.64,-.58,-5.53,.96,5.93,.42,c,d*.35,strand);
    back(d*2.33,-4.54,-5.55,1.12,2.63,.56,c,-d*.18,['32','21','12']);
  }
}
function mi(T,head,put,x,y,z,w,a){
  put(x,y,z-.46,.64*w,.55*w,.98,milk,a);
  const disc=[];
  for(let i=0;i<24;i++)disc.push([50+46*Math.cos(i*Math.PI/12),50+46*Math.sin(i*Math.PI/12)]);
  badge(T,head,x,y,z,w,a,disc,g=>{
    g.fillStyle='#ff720d';g.fillRect(0,0,100,100);
    g.fillStyle='white';g.fill(new Path2D('M19 70V30H48Q62 30 62 44V70H53V45Q53 39 47 39H28V70ZM36 70V46H45V70ZM70 70V30H79V70Z'));
  });
}
function rabbitEars(hinge,mode){
  for(const d of pairs){
    const ear=hinge(d>0?'tailL':'tailR',2.95*d,8.73,1.45,10);
    const mech=mode==='mech', drop=mode==='maid'||mode==='hood'&&d>0;
    if(drop){
      const bend=d>0?.21:-.16, lining=mode==='maid'?plum:apricot;
      ear(3.59*d,10.38,1.51,2.42,4.52,1.83,milk,-.51*d,silk);
      ear(3.75*d,10.74,2.37,1.39,3.23,.56,lining,-.51*d,strand);
      ear(4.94*d,12.04,1.74,2.22,2.22,2.06,milk,.31*d,['33','22','21']);
      ear(5.99*d,10.99+bend,1.99,2.72,3.42,1.87,milk,.79*d,['32','22','21']);
      ear(7.46*d,9.26+bend,1.98,2.28,2.51,1.74,milk,.56*d,['223','232','211']);
      ear(8.03*d,8.12+bend,1.96,1.51,1.28,1.39,milk,.34*d,['22','11']);
      ear(5.99*d,10.73+bend,2.87,1.49,3.18,.41,mode==='maid'?0xf7d7dd:0xffe3d6,.77*d,silk);
    }else{
      // 耳根内收，耳尖分两段变窄。耳根轴保留原来表情的耷拉和竖起。
      const angle=-.53*d, inner=mech?ember:apricot;
      ear(3.44*d,10.02,1.49,2.35,3.26,1.64,milk,angle,silk);
      ear(4.43*d,11.96,1.53,2.92,3.98,1.86,milk,-.41*d,['233','322','222','221'],strand);
      ear(5.16*d,13.69,1.49,2.15,1.97,1.65,milk,-.28*d,silk);
      ear(5.37*d,14.58,1.41,1.27,.97,1.14,milk,-.19*d,['32','21']);
      ear(4.36*d,11.78,2.45,1.88,3.81,.46,inner,-.44*d,['233','332','222','221','121']);
      ear(5.11*d,13.44,2.34,1.11,1.69,.4,inner,-.31*d,['32','22','12']);
      if(mech){
        ear(3.28*d,9.68,2.31,2.11,1.47,1.06,dark,angle,silk);
        if(d>0)ear(4.07*d,11.21,2.79,1.59,.49,.32,dark,angle);
        ear(3.31*d,9.72,2.91,.82,.71,.26,orange,angle,['32','21']);
      }
    }
  }
}
function sneakers(put,d,y){
  put(0,y-.79,2.65,3.45,.54,1.99,orange,0,['23332','11211']);
  put(0,y-.19,2.28,2.36,.89,.87,milk,.04*d);
  put(0,y+.08,2.64,2.03,.29,.37,orange,.13*d);
  put(0,y-.41,2.84,2.03,.26,.31,orange,-.13*d);
  put(1.63*d,y-.57,.44,.29,.71,2.45,orange);
}

export const ocean={
  dsbow:look(true,frost,eyes(aqua,'soft','bubble'),'braid',[snow,0x384896,gold,0x344ed0],'sailor','stripe',{
    cool:true,sweep:.3,long:true,end:0xc2c8f3,puff:0x435bc0,
    skirt:[0x273884,0x273884,0x3951a9,0x2846a0],
    // 肩上的小鲸鱼和袖子一起转，抬手时不穿过肩甲。
    cuff(arm,cuff,d){
      arm(d*.31,-.84,0,3.77,2.49,4.03,oceanBlue,0,['2332','2222','2111']);
      arm(d*.4,-1.87,.03,3.62,.58,4.12,snow,d*.11);
      arm(d*1.21,-.76,1.98,.58,.62,.3,snow,.24*d,['32','21']);
      arm(d*2.39,-1.39,-.63,1.39,2.47,2.03,blue,d*.63,silk);
      cuff(0,-2.81,0,3.59,.78,3.72,oceanBlue,0,['3322','2221']);
    },
    adorn({T,p,hinge,put,body,back}){
      curl(hinge,frost[0],snow);
      whale(T,p.head);
      flukes(put,-3.52,5.57,4.78,.74,oceanBlue);
      put(-3.52,4.98,4.85,.98,.41,.82,gold,0,['342','221']);
      body(0,8.39,3.46,1.24,1.24,.48,gold,.785,silk);
      body(0,8.39,3.74,.85,.85,.24,0xd5e5ff,.785,['43','21']);
      hairRibbon(back,0x354fc5,0x86a5ec);
    }
  }),

  dsmaid:look(true,deep,eyes([0x36559f,0x92defd],'soft','pearl'),'flow',[navy,0x364b87,0x252240,0x1f1c36],'maid','lace',{bangs:'part',
    ...fluke,sweep:-.22,train:3.64,end:0x7caadd,puff:snow,trim:snow,braid:0x5e74a2,
    skirt:[0x1c2144,0x263868,0x3a5798,0x96aed7],
    adorn({put,hinge,body,back}){
      curl(hinge,deep[0],deep[2],9.87);
      fins(hinge,navy,ice,true);
      lace(put,snow,0x99b3e6);
      bow(put,4.87,6.46,4.24,.95,0x5f9bce,cloud);
      body(0,8.48,3.47,1.02,1.27,.43,0xe8cb8a,.785);
      body(0,8.49,3.71,.74,.98,.29,0x739df5,.785,['43','22','11']);
      hairRibbon(back,snow,cornflower);
    }
  }),

  dswinter:look(false,deep,eyes(inkBlue,'round','star'),'wave',[navy,indigo,cloud,blue],'fur','lace',{bangs:'straight',
    ...fluke,sweep:.08,end:cornflower,cuff:winterSleeves,shoe:furShoes,tailTip:0x719ef1,
    adorn({put,hinge,body,back}){
      fins(hinge,deep[0],snow);
      furBand(put,3.34,.04);
      flukes(put,0,10.78,2.93,1.25,0x426cd2);
      put(3.97,7.29,4.33,1.95,1.95,.65,0x3b5b97,.785,silk);
      snowflake(put,3.97,7.29,4.83,1.14);
      bow(body,0,9.14,3.29,1.12,0x314590,gold);
      snowflake(body,0,9.18,3.96,.73);
      back(0,3.32,-4.92,9.53,.87,.71,snow,0,['322223','222222','112211']);
      flukes(back,0,5.22,-5.16,1.16,cloud);
      for(const d of pairs){
        const cord=hinge(d>0?'tasselA':'tasselB',5.22*d,5.36,3.75,8);
        cord(d*5.62,3.04,4.16,.39,4.91,.43,blue,d*.14);
        bow(cord,d*5.32,5,4.28,.83,oceanBlue,snow);
        pom(cord,d*6.01,.66,4.2,1.21);
        body(d*1.13,5.61,2.49,1.08,.62,.46,cloud,d*.31,silk);
      }
    }
  }),

  dscoat:look(false,[0x3e559d,0x243665,0x8eb3f2],eyes(aqua,'round','bubble'),'curl',[indigo,0x344994,ice,snow],'fur','stripe',{
    ...fluke,long:true,sweep:-.28,end:cornflower,cuff:winterSleeves,shoe:furShoes,
    tailColor:0x3b56a3,tailTip:0x537bc5,
    adorn({put,hinge,body}){
      hood(put,0x5473ce,0xb8cbf5);
      furBand(put,4.56,-1.53);
      droplets(hinge);
      flukes(put,0,7.48,-5.91,1.41,0x2d4f9e);
      for(const d of pairs){
        const fin=hinge(d>0?'tailL':'tailR',5.18*d,6.96,.07,4);
        fin(6.47*d,6.61,.71,3.18,1.69,2.89,0x4c70c2,-d*.48,silk);
        fin(7.78*d,6.01,.72,1.67,1.13,2.16,cornflower,-d*.34);
        fin(6.85*d,6.05,1.75,2.74,.54,.88,cloud,-d*.44);
        put(3.13*d,8.63,4.83,1.01,1.14,.67,0x172348,0,['42','22','21']);
        put(4.08*d,7.94,4.92,1.18,.46,.38,0xfe90ac);
        pom(put,5.72*d,1.23,3.84,1.04);
      }
      body(0,9.78,2.69,6.36,1.86,1.58,snow,0,silk);
      for(let i=-1;i<=1;i++)body(1.93*i,9.76,3.48,.96,1.84,.24,0x89b5f4,.1);
      for(const d of pairs){
        // 两条围巾一长一短，蓝条贴在整片浅色织物上。
        const y=d>0?6.68:7.23;
        body(1.56*d,y,3.25,1.81,5.38,.64,snow,d*.12,['122','222','322','221','111']);
        for(let i=-1;i<=1;i++)body((1.56-i*.23)*d,y+i*1.91,3.58,1.83,.93,.19,0x91b6ee,d*.12);
      }
    }
  }),

  dsstaff:look(false,surf,eyes([0x36589f,0x92defd],'soft','diamond'),'wave',[0xfff2da,0xe2ad76,0xc8894e,0xff9958],'hood','lace',{bangs:'side',
    ...fluke,end:0x70b3e7,sweep:.29,braid:0xffe0aa,tailTip:0x5093d2,
    skirt:[0x744233,0xb47c5c,0xe4ae78,0xf9dca6],
    cuff(arm,cuff){
      cuff(0,-3.66,0,3.91,1.26,4.02,0xffedcb,0,['332223','122221']);
      cuff(0,-1.92,1.73,1.39,1.39,.33,0xd88f49,.785,silk);
      cuff(0,-1.92,1.94,.84,.84,.25,milk,.785);
    },
    adorn({T,p,put,hinge,body}){
      curl(hinge,surf[0],surf[2]);
      fins(hinge,deep[0],cloud);
      put(3.51,5.98,4.62,1.88,.72,.86,0xb66f35,-.21);
      for(let i=0;i<4;i++)put(3.46,5.97,5.02,.55,3.33,.52,0xff8741,.12+i*.785,['3','2','1']);
      put(3.46,5.97,5.32,.97,.97,.48,0xffba73,.785);
      for(const d of pairs){
        body(d*1.03,8.85,3.12,.37,5.03,.33,0x9b532a,d*.41);
        body(d*1.61,9.71,2.86,3.52,1.57,.5,milk,d*.38,silk);
        body(d*2.29,5.56,2.38,.36,1.87,.33,0xe5b57a,-d*.38);
      }
      body(0,9.13,-2.67,7.11,4.46,3.11,milk,0,silk);
      body(0,6.73,3.06,.52,.66,.39,gold);
      badge(T,p.body,0,5.37,3.04,3.62,-.04,[[4,23],[96,23],[96,77],[4,77]],g=>{
        g.fillStyle='#995b2b';g.fillRect(0,0,100,100);
        g.fillStyle='#fff5da';g.fillRect(6,26,88,48);
        g.fillStyle='#512815';g.font='bold 24px Arial';g.textAlign='center';g.fillText('Claude',50,58);
      },0xa86631);
    }
  }),

  mimo:look(false,pearl,eyes([0xbb4d1c,0xffbd37],'cat','diamond'),'twin',[ember,dark,dark,orange],'jacket','stripe',{bangs:'straight',
    sweep:.13,end:0xf3d7d0,braid:dark,trim:W,skirt:[dark,0x201d27,0x302731,W],
    cuff(arm,cuff){
      arm(0,-1.91,0,3.51,.78,3.99,dark);
      arm(.12,-1.92,2.08,1.53,.94,.27,milk);
      arm(.12,-1.91,2.25,.96,.47,.16,orange);
      cuff(0,-3.86,0,4,.93,4.03,dark);
      for(const a of [-.79,.79])cuff(0,-2.25,1.93,.36,1.34,.26,dark,a);
    },
    shoe(put,d,y){
      sneakers(put,d,y);
      if(d>0){
        put(0,-1.74,0,3.11,4.58,3.38,dark,0,['1221','2222','2221','1221']);
        put(0,-.42,0,3.27,.85,3.75,dark,0,['2332','1121']);
      }else put(0,-.42,1.91,1.26,.57,.19,orange);
    },
    adorn({put,body,hinge,back}){
      curl(hinge,pearl[0],milk);
      rabbitEars(hinge,'mech');
      for(const a of [-.75,.75])put(3.39,5.49,5.09,.72,3.09,.51,ember,a,['3','2','1']);
      for(const d of pairs){
        const clasp=hinge(d>0?'tasselA':'tasselB',5.41*d,5.44,1.67,8);
        clasp(5.51*d,5.23,1.77,2.23,1.18,1.42,dark,d*.39,silk);
        clasp(5.62*d,5.34,2.6,.91,.7,.36,orange,d*.39);
        clasp(5.91*d,3.27,1.91,.68,4.6,.67,dark,d*.19,strand);
        clasp(6.55*d,3.52,1.53,.72,4.89,.59,orange,d*.37);
        // 橘色挑染留在同一段发片里，发尾处渐隐。
        for(let i=0;i<5;i++)back((6.71+.38*i+.57*Math.sin(i*1.53))*d,4.01-i*2.49,-.04-i*.32,
          .69-.055*i,3.05,.52,i<3?orange:apricot,d*(i%2?.61:-.23),['3','2','2','1']);
        body(1.64*d,7.17,2.69,.48,6.33,.37,dark,-d*.07,strand);
        body(1.24*d,9.72,2.81,2.73,1.45,.81,milk,d*.45,silk);
      }
      body(0,9.07,-2.51,6.49,3.59,2.33,snow,0,silk);
      body(0,6.98,-2.55,4.27,1.87,1.87,milk,0,['22232','12121']);
      body(0,5.29,-2.11,6.1,.74,.64,dark,0,['22222','11111']);
      body(0,7.16,2.69,2.84,5.52,.39,milk,0,silk);
      for(const d of pairs)body(.55*d,8.15,2.93,.32,2.86,.26,orange);
    }
  }),

  mimohood:look(false,[0xc58373,0x80565e,0xffc796],eyes(amber,'round','pearl'),'bob',[milk,milk,apricot,orange],'jacket','stripe',{
    shorts:true,sweep:.28,end:0xa2655c,braid:apricot,skirt:[milk,milk,milk,orange],bangs:'side',
    cuff(arm,cuff,d){
      arm(1.56*d,-1.48,.53,.58,4.21,1.49,apricot,0,strand);
      cuff(1.42*d,-1.69,.53,.58,3.18,1.56,apricot,0,strand);
    },
    shoe:sneakers,
    adorn({T,p,put,body,hinge}){
      hood(put,milk,0xffebdb);
      rabbitEars(hinge,'hood');
      curl(hinge,0xa36655,0xd69a7b,9.78);
      mi(T,p.head,put,3.16,6.1,5.04,3.18,.43);
      body(0,6.92,2.61,2.83,5.37,.39,apricot,0,['1221','3222','2222','2112']);
      body(0,9.83,-2.21,6.31,2.24,1.47,snow,0,silk);
      body(0,3.92,2.74,1.93,1.04,.56,orange,0,['3323','2221']);
      body(0,3.92,3.07,1.06,.54,.29,milk);
      for(const d of pairs){
        // 由耳垫、橙色网罩和浅色轴心组成，外层亮边兼顾侧面。
        body(1.79*d,9.71,2.67,2.57,2.13,1.42,snow,d*.38,silk);
        body(1.79*d,9.71,2.72,2.16,2.55,1.23,snow,d*.38,silk);
        body(1.82*d,9.59,3.34,1.64,1.65,.81,orange,d*.38,silk);
        body(1.82*d,9.59,3.38,1.51,1.51,.81,orange,d*1.17);
        body(1.82*d,9.59,3.87,.74,.77,.29,milk,d*.38);
        body(2.24*d,5.86,2.86,.38,1.98,.29,orange,-d*.44);
      }
    }
  }),

  mimomaid:look(false,[0xffede9,0xd3aeb7,0xfffbef],eyes([0xb16045,0xffbb82],'soft','pearl'),'flow',[milk,orange,ember,dark],'maid','lace',{bangs:'hime',
    sweep:-.08,end:0xe5bbb5,puff:W,braid:orange,train:.53,skirt:[dark,0xdf560e,0xff8516,milk],
    cuff(arm,cuff,d){
      bow(arm,.37*d,-2.31,2.01,.74,ember,apricot);
      cuff(0,-3.56,0,3.78,1.49,3.91,milk,0,['2332','2222','1221']);
      cuff(0,-2.94,0,3.88,.49,4.02,apricot);
    },
    adorn({T,p,put,hinge,body,back}){
      lace(put,milk,apricot);
      rabbitEars(hinge,'maid');
      mi(T,p.head,put,3.59,6.42,5.07,2.41,-.21);
      for(const d of pairs){
        const drape=hinge(d>0?'tasselA':'tasselB',5.39*d,4.96,3.33,8);
        drape(5.84*d,3.06,3.31,.86,4.18,.79,orange,d*.23,strand);
        bow(drape,5.46*d,4.9,3.91,.98,orange,ember);
      }
      body(0,8.42,3.45,.74,.76,.42,gold,.785,silk);
      hairRibbon(back,orange,milk);
    }
  })
};
