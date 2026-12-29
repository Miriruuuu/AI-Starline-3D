// 剧场与特别造型。首饰、假领和肩带分别跟随头、身体和手臂，不随发梢一起晃动。
import { W, ice, gold, ink, sky, blue, indigo, red, blonde, milk, amber, aqua, green, twins,
  eyes, pairs, silk, strand, star, moon, ring, glasses, beret, bun, batWings, ears, curl,
  bow, flower, daisy, rosette, look } from './s8_wardrobe_base.js';

const peach=[0xf7b293,0xc06b57,0xffdbc4], rust=0xb45a3e, cream=0xffe9cd;
const jet=0x211e30, velvet=0x433344, wine=0x891e3c, brass=0xd29955;
const lemon=0xffca0d, lime=0x45dd42, cobalt=0x164cdf;
const cloud=[0xb4ddff,0x759fef,0xedfaff], candy=0xffabdd;
const satin=['12321','23321','22211','12221','11211'], rib=['23232','12221','11211'];

function eclipse(put,x,y,z,k,c){
  ring(put,x,y,z,k,k,c,.38*k,14);
  put(x,y,z+.2,.29*k,k*3.38,.32,c,-.73,['3','2','1']);
}

function buckle(put,x,y,z,c){
  put(x,y,z,1.29,.86,.33,c,0,['333','212','221']);
  put(x,y,z+.19,.81,.39,.16,jet);
}

function platformBoot(put,d,y){
  put(0,y+.82,0,3.31,2.89,3.8,jet,0,['11221','12121','12221','11211']);
  for(const delta of [.16,1.66])put(0,y+delta,2.02,3.35,.53,.32,velvet,0,['32322','11211']);
  buckle(put,.74*d,y+.83,2.23,0xb5a8c3);
  if(d<0)for(const r of [-1.38,-2.79])put(0,r,0,3.08,.77,3.39,ice);
}

// 左偏的双层羽饰，宽边帽让出眼睛，猫耳从帽檐下探出。
function cavalierHat(put){
  put(.12,9.14,-.37,8.26,3.61,7.99,red,.22,['1222221','1233221','1222211','0111110']);
  put(-.21,10.87,-.43,7.36,.79,7.19,red,.22,['332221','122221']);
  put(.11,8.51,-.36,8.29,.54,8.16,gold,.22,['12333221','12222111']);
  put(0,7.83,.18,15.84,.71,10.69,red,.28,['22332221','11122211']);
  put(0,8.19,.22,15.89,.23,10.83,gold,.28,['22343222']);
  for(const d of pairs){
    put(d*7.74,7.99+d*2.19,.08,1.86,.79,8.57,red,.28+d*.46,silk);
    // 三层耳廓收尖，帽檐从耳后穿过。
    put(d*4.26,7.87+d*.69,5.03,2.47,2.55,1.38,0xffb768,d*.32,silk);
    put(d*4.71,8.93+d*.69,5.19,1.27,2.29,1.16,blonde[0],d*.38,strand);
    put(d*4.36,7.94+d*.69,5.82,1.26,1.98,.36,0xf89e7d,d*.39,['32','21','11']);
    put(d*3.96,7.41+d*.69,6.07,1.05,.97,.37,cream,-d*.33);
  }
  for(let j=0;j<2;j++){
    for(let i=0;i<6;i++){
      const a=i*.52-.18,r=4.4-j*1.59;
      const x=-5.93+Math.cos(a)*r,y=8.39+Math.sin(a)*r;
      put(x,y,1.99+j*1.95,2.11-i*.19,2.74-j*.73,1.34,j?cream:W,a+.27,['2332','3321','2211','1221']);
    }
  }
  bow(put,-5.33,7,4.12,1.52,red,gold);
  put(-.41,9.54,4.28,2.42,2.18,.48,brass,.22);
  put(-.41,9.54,4.58,2.09,1.89,.28,red,.22);
  for(const d of pairs){
    put(-.41+.7*d,9.54+.14*d,4.77,.34,1.59,.19,W,.2);
    put(-.47+.34*d,9.69+.06*d,4.8,.39,1.05,.2,W,.2-.74*d);
  }
}

// 法棍剑插在背带上，避免参与键盘和鼠标的手臂动作。
function baguette(body){
  body(-4.9,5.1,-4.74,.74,9.65,.91,0x782e28,.43,strand);
  body(-5.69,6.67,-4.76,4.82,.59,1.12,brass,.43,['233332','122211']);
  body(-5.69,6.67,-4.79,1.42,1.48,1.53,gold,.43,silk);
  body(-5.69,6.67,-3.99,.79,.79,.21,red,.78);
  body(-3.91,2.82,-4.71,1.05,1.32,1.12,gold,.43,silk);
  body(-3.67,3.48,-3.41,1.14,1.45,2.96,0x79363a,.43,silk);
  body(-8.2,12.04,-4.78,1.84,10.77,1.64,0xe88b38,.43,['1232','1332','1232','1221'],silk);
  body(-10.49,17.04,-4.78,1.26,1.66,1.31,0xf19d4c,.43,silk);
  for(const d of pairs)for(let i=0;i<5;i++)body(-6.49-.87*i,8.29+1.89*i,-4.78+d*.83,1.37,.55,.18,0xffdc90,-.11,['32','21']);
}

function headband(put){
  put(0,8.03,3.62,9.34,1.19,1.86,W,0,['333333','222222','111111']);
  for(const d of pairs){
    put(4.81*d,7.02,2.82,.84,2.89,1.51,W,d*.59);
    put(1.09+d*2.05,9.96-d*.49,3.59,4.16,1.86,1.36,W,d*.67-.23,['33332','22321','11221']);
    put(1.36+d*3.65,10.84-d*.92,3.6,2.44,1.29,1.24,W,d*.32-.19,rib);
  }
  put(1.1,8.87,4.11,1.88,1.57,1.68,W,-.38,silk);
}

function arona(pro){
  return look(false,cloud,eyes(aqua,'round',pro?'pearl':'star'),'sidebraid',
    [pro?W:blue,pro?ice:W,pro?blue:0x5cb9ff,pro?sky:W],'sailor','stripe',{
      cool:true,end:candy,sweep:.37,sign:-1,sleeve:blue,puff:blue,trim:pro?blue:0x73c1ff,
      skirt:[blue,0x214a9b,0x4889e7,W],shortSock:true,braid:pro?sky:W,
      cuff(arm,cuff){
        arm(0,-1.61,0,3.57,.52,4.09,pro?sky:ice,0,rib);
        cuff(0,-3.77,0,4.03,1.71,4.01,W,0,['22332','33332','22222','12221']);
        cuff(0,-3.64,0,4.08,.35,4.12,pro?cobalt:0x50aeec);
      },
      adorn({put,body,back}){
        headband(put);
        // 低过一只眼的斜刘海和粉色内层。
        put(1.98,3.44,4.59,2.42,5.1,1.42,cloud[0],.22,['1221','3332','2322','2222','2122','1121']);
        put(3.24,3.26,4.48,1.53,4.21,1.28,cloud[0],-.15,strand);
        put(1.18,2.23,4.88,1.1,2.41,1.11,cloud[0],.51,['32','22','21','11']);
        for(const d of pairs){
          back(2.45*d,-1.75,-3.49,4.56,2.81,2.91,cloud[0],.12*d,['21121','23222','12212','11121']);
          back(2.11*d,-2.77,-3.2,4.39,1.69,2.37,candy,.22*d,['21221','23212','12211']);
          back(4.17*d,-2.31,-1.55,1.92,2.49,2.55,candy,-.32*d,silk);
        }
        if(!pro){
          bow(body,0,8.28,3.21,1.34,W,sky);
          return;
        }
        // 护目镜的银边在鼻梁处抬高，避免正面读成第二副平光眼镜。
        put(0,7.41,5.41,7.65,.86,.97,jet,0,['333333','122221']);
        put(0,6.81,5.84,2.39,1.58,.86,jet,0,silk);
        put(0,6.94,6.29,1.93,.96,.28,0x8caeed);
        for(const d of pairs){
          put(4.91*d,6.36,.25,.93,1.34,9.73,velvet,0,rib);
          put(4.52*d,6.11,5.24,1.18,1.85,1.12,0xc4b8d9,-.07*d,silk);
          put(2.47*d,6.29,5.36,3.78,2.81,1.21,jet,-.13*d,silk);
          put(2.43*d,6.29,6.03,3.34,2.24,.27,0xc2bfd6,-.13*d);
          put(2.39*d,6.27,6.25,2.98,1.84,.23,0x8caeed,-.13*d,['01122','12231','23222','33321']);
          put(2.39*d-.54,6.39,6.39,.47,1.73,.13,W,-.48);
        }
        ring(body,0,8.58,3.55,.45,.45,blue,.18,8);
      }
    });
}

export const theatre={
  opus:look(true,peach,eyes(amber,'soft','leaf'),'low',[cream,0xbf7751,brass,rust],'jacket','check',{
    sweep:.33,end:0xffc9a7,trim:W,braid:cream,
    cuff(arm,cuff,d){
      arm(.76*d,-.97,1.91,1.27,2.71,.35,cream,0,['322','232','123','232','321']);
      cuff(0,-3.59,0,4.02,1.51,4.04,cream,0,rib);
      cuff(1.04*d,-3.56,2.12,.61,.59,.24,brass,.785);
    },
    adorn({T,p,put,body,hinge}){
      beret(put,cream,0xffdcba,.14);
      rosette(T,p.head);
      // 低束侧发，栗色缎带在肩侧与发束相接。
      const pony=hinge('tasselA',5.26,.72,1.31,10);
      pony(5.47,1.23,.69,3.1,4.71,3.58,peach[0],.26,satin);
      pony(6.64,-2.24,1.14,3.18,4.68,3.62,peach[0],.36,satin);
      pony(6.97,-5.47,1.28,2.72,4.21,3.03,peach[0],-.16,['2212','2321','2221','1221','1211']);
      pony(6.24,-7.21,1.09,1.84,2.22,2.76,0xe48d71,-.54,strand);
      bow(pony,5.48,.43,3.68,1.25,rust,0xce744f);
      bow(body,0,8.96,2.94,1.17,rust,0xcd794d);
      for(let i=0;i<4;i++){
        body(1.43,4.78+i*1.18,2.57,.46,.46,.29,gold,.785);
        for(const d of pairs)body(2.39*d,5.01+i*1.09,2.53,.29,1.22,.16,cream,d*(i%2?.41:-.41));
      }
    }
  }),
  fable:look(true,[0xf0af95,0xb4695b,0xffdcba],eyes([0x96553c,0xffbb76],'calm','line'),'wave',
    [cream,rust,gold,0x8d4133],'cape','flower',{bangs:'side',
      end:0xe38a71,train:2.7,sweep:-.39,trim:0xffdaa1,
      adorn({put,body,hinge}){
        glasses(put,0xa86833);
        bun(put,5.37,4.02,-2.74,peach[0],gold);
        put(5.21,5.47,3.47,4.49,.37,.49,brass,.29,['23332','12111']);
        const ribbon=hinge('tasselA',4.81,4.97,3.14,3);
        for(const d of pairs)ribbon(5.74+.63*d,1.52,2.93,.81,7.27-.41*d,.54,cream,.19+.16*d,strand);
        daisy(put,4.71,5.29,4.68,1.89,gold,brass);
        daisy(put,4.71,5.29,5.15,1.51,0xd96321,0xc5551a);
        daisy(body,0,8.43,3.41,1.29,gold,0xffe1a3);
        for(const d of pairs)body(1.91*d,8.79,2.69,2.73,.63,.29,brass,.36*d,['24342','12121']);
      }
    }),
  grok:look(true,blonde,eyes(aqua,'cat','moon'),'twin',[jet,velvet,brass,wine],'royal','lace',{bangs:'part',
    end:0xffc288,train:3.42,trim:0xab2348,sock:0x483748,sweep:-.2,
    skirt:[jet,0x6b2338,0x362639,jet],
    shoe(put,d,y){
      put(0,y+1.17,0,3.32,3.76,3.79,jet,0,satin);
      put(0,y+2.91,0,3.46,.47,3.91,wine,0,rib);
      put(.84*d,y+2.48,2.04,.77,.77,.39,gold,.785);
      for(const a of pairs)put(a*.63,y+.83,2.05,1.98,.37,.34,brass,a*.55);
    },
    adorn({put,body,back}){
      batWings(body,wine,jet,1.04);
      for(const d of pairs){
        bow(put,5.82*d,5.84,2.25,1.43,jet,wine);
        // 束发外缘绕到肩后，露出蝙蝠翼的红色衬面。
        back(d*6.78,2.92,.17,1.93,4.44,1.23,blonde[0],.25*d,satin);
        back(d*7.51,-.67,-.49,1.71,4.38,1.31,blonde[0],-.31*d,satin);
        back(d*8.23,-7.11,-2.37,2.21,3.18,1.92,0xffbe81,-.61*d,strand);
        put(4.21*d,8.4,1.76,1.17,3.14,1.37,jet,-d*.53,silk);
        put(4.89*d,9.47,1.76,.67,1.67,.97,brass,-d*.34);
        for(let i=0;i<3;i++){
          const x=d*(.92+i*1.36);
          put(x,9.65,2.22,1.32-i*.14,1.68-i*.18,1.21,jet,.78);
          put(x,10.63-i*.18,2.25,.47,.65,.55,gold,.78);
        }
      }
      put(0,8.69,1.46,9.16,1.32,4.62,jet,0,['333333','212212','111111']);
      put(0,9.21,1.47,9.18,.36,4.71,brass,0,['233323']);
      moon(put,-.58,11.37,2.24,1.97);
      eclipse(put,0,9.49,3.98,.96,gold);
      star(put,1.09,10.96,2.28,.84);
      bow(body,0,8.61,2.97,1.09,wine,jet);
      eclipse(body,0,8.69,3.81,.52,gold);
      for(const d of pairs)body(1.38*d,4.53,2.61,2.93,.31,.21,brass,d*.32,['23232']);
    }
  }),
  grokclassic:look(false,[0xffe0b6,0xca8867,0xffefd4],eyes([0x395593,0x96e0ff],'soft','pearl'),'ringlet',
    [velvet,0x494355,0xa298b1,jet],'shirt','lace',{bangs:'straight',
      end:0xf6c798,sock:jet,trim:W,shoe:platformBoot,
      cuff(arm,cuff,d){
        arm(0,-1.97,0,3.6,.76,3.99,jet,0,rib);
        arm(.86*d,-1.89,2.05,.81,.81,.29,0xa298b1,.785);
        cuff(0,-3.59,0,4.1,1.59,4.06,jet,0,rib);
        buckle(cuff,.52*d,-3.55,2.13,0xc6bcd5);
      },
      adorn({put,body,hinge}){
        curl(hinge,blonde[0],blonde[2]);
        for(const d of pairs){
          bow(put,5.66*d,4.91,2.87,1.57,jet,velvet);
          put(d*6.03,2.35,2.53,1.12,3.53,.46,velvet,.33*d,strand);
          body(1.21*d,6.29,2.42,.38,4.22,.32,jet,-.08*d,strand);
        }
        for(let i=0;i<2;i++)put(2.91,6.05+.64*i,5.16,3.34,.27,.3,jet,.37);
        ring(put,3.95,6.86,5.35,1.33,1.33,W,.86);
        eclipse(put,3.95,6.86,5.68,1.3,0x59556b);
        for(let i=0;i<3;i++)buckle(body,0,4.24+i,2.71,ice);
        for(const d of pairs)for(let i=0;i<3;i++)body((.63+i*.19)*d,6.93+i*.83,2.59,1.1,.91,.67,W,.62*d,silk);
        bow(body,0,8.95,3.32,.62,jet,0x8e7e89);
      }
    }),
  mistral:look(true,[0xffbc69,0xcf6739,0xffe2a1],eyes(amber,'cat','diamond'),'flow',
    [cream,red,gold,red],'royal','lace',{
      end:0xcd3b45,train:3.86,sweep:.04,trim:0xf7af46,tail:'cat',tailColor:0xffb461,tailTip:0xc7273b,
      skirt:[red,0xedc79c,cream,red],
      adorn({put,body}){
        cavalierHat(put);
        baguette(body);
        bow(body,0,9.26,3.03,1.24,red,brass);
        star(body,0,9.25,3.75,.74,gold,0xe83216);
        for(const d of pairs){
          body(2.12*d,5.45,2.24,1.66,3.42,.54,red,-d*.14,silk);
          body(1.39*d,5.48,2.62,.22,3.81,.33,gold,-d*.14);
        }
        ring(body,-2.67,4.72,2.85,.53,.59,gold,.28,8);
        body(-2.67,3.08,2.95,.32,2.55,.31,gold);
        for(const y of [1.97,2.58])body(-2.37,y,2.98,.73,.31,.36,brass);
      }
    }),
  longcat:look(true,[0xf5faff,0xb3badf,0xfffef5],eyes(green,'cat','leaf'),'high',
    [lemon,W,jet,lemon],'jacket','stripe',{bangs:'side',
      end:0xdce8fa,tail:'cat',tailColor:jet,tailTip:lime,trim:W,braid:jet,sock:jet,sweep:-.13,
      skirt:[jet,0xdad8ee,W,lime],
      adorn({put,body,hinge,back}){
        ears(hinge,lime,W);
        bow(put,5.18,6.97,2.89,1.42,jet,lemon);
        for(const a of [-.78,.78])put(4.09,4.27,4.47,.48,1.65,.53,lemon,a);
        flower(put,-4.36,4.76,4.41,.81,jet);
        // 单侧高马尾的白色外轮廓和绿色挑染共用发根。
        back(5.19,6.32,-.73,3.16,3.24,4.34,jet,.38,silk);
        for(const [x,y,z,a,w] of [[6.54,5.76,-1.11,.43,3.42],[7.47,2.64,-1.64,.09,3.34],
          [7.18,-.41,-2.22,-.28,3.04],[6.92,-3.27,-2.94,.11,2.63],[7.86,-5.82,-3.28,.58,2.32]]){
          back(x,y,z,w,4.26,3.57,0xf3f8ff,a,satin);
          back(x+.42,y,z+1.77,.81,4.1,.43,lime,a,strand);
        }
        back(9.37,-6.81,-3.37,1.49,2.27,2.85,lime,1.04,silk);
        back(6.43,4.95,2.06,.86,4.21,.72,lemon,.49,strand);
        for(const d of pairs){
          body(3.01*d,8.87,-1.78,2.56,3.96,2.65,lemon,.48*d,silk);
          body(1.68*d,6.35,2.59,.57,5.32,.21,jet,-d*.15,strand);
          body(1.94*d,4.67,2.74,1.62,.38,.31,W,d*.41);
        }
        body(0,7.03,2.67,1.12,2.69,.35,lemon,.06,silk);
        body(0,5.55,2.68,.84,.84,.36,lemon,.785);
        body(0,7.99,-2.69,6.18,4.3,1.94,lemon,0,['233332','322223','112211','211112','122221']);
        body(0,6.02,-3.75,5.33,.46,.36,jet);
      },
      shoe(put,d,y){
        put(0,-.78,0,3.29,.69,3.72,lemon);
        put(0,y+.24,0,3.45,2.45,3.98,W,0,silk);
        put(0,y+.98,0,3.47,.67,4.06,lemon);
        for(const a of [.38,-.38])put(0,y+.23,2.14,2.9,.39,.23,jet,a);
        put(0,y-1.34,2.59,3.49,1.17,2.07,W,0,silk);
      }
    }),
  muse:look(true,milk,eyes([0x1843b0,0x64bfff],'round','bubble'),'bob',
    [W,cobalt,cobalt,0x7ba7ff],'jacket','stripe',{
      shorts:true,shortSock:true,trim:0x98bbff,braid:cobalt,end:0x467dff,sweep:.32,
      skirt:[cobalt,blue,W,W],
      adorn({put,body,hinge,back}){
        glasses(put,jet);
        ears(hinge,milk[0],0xffb6b4);
        curl(hinge,milk[0],milk[2]);
        for(const d of pairs){
          for(let i=0;i<3;i++)back((1.14+1.92*i)*d,-1.86+.19*i,-3.92+i*.66,2.53,3.36,3.36,
            i===1?0x365fdb:cobalt,d*(i%2?.24:-.38),['1122','2332','1221','1111']);
          back(d*5.38,-1.62,-.78,2.51,3.14,3.72,cobalt,-d*.37,satin);
          back(d*6.32,-2.39,-.62,1.79,2.31,3.12,0x3261e5,-d*.94,silk);
          ring(put,3.56+.76*d,5.87+.19*d,5.04,.76,.66,cobalt,.39,10);
          body(2.56*d,6.24,2.54,.29,5,.26,cobalt,-d*.19);
          body(2.37*d,9.53,2.36,1.56,2.54,.72,W,-.44*d,silk);
        }
        body(0,3.93,2.64,6.31,.91,.29,jet);
        buckle(body,0,3.95,2.85,ice);
      },
      cuff(arm,cuff,d){
        arm(1.18*d,-1.05,.04,1.42,2.94,4.08,cobalt,-d*.29,silk);
        arm(1.58*d,-1.91,.13,1.43,.43,4.14,W,-d*.29);
        cuff(0,-3.6,0,3.98,1.43,4.11,cobalt,0,silk);
        cuff(.63*d,-1.55,1.79,.47,2.36,.47,cobalt);
        buckle(cuff,.64*d,-1.45,2.03,ink);
      },
      shoe(put,d,y){
        put(0,y+.49,0,3.12,1.79,3.52,W,0,rib);
        put(0,y-.74,2.29,3.46,1.43,2.89,cobalt,0,['2332','1211','2222']);
        put(1.57*d,y-.09,1.2,.44,.61,3.61,jet);
        put(1.81*d,y-.11,.62,.21,.79,.78,W,.785);
      }
    }),
  xiaochun:look(true,[0xffacc5,0xc8598a,0xffe5df],eyes(twins,'round','star'),'wave',
    [velvet,W,ink,0xff8cb0],'sailor','stripe',{bangs:'hime',
      end:0xec81ae,sock:jet,trim:0xff8fb0,skirt:[jet,ink,velvet,0xffb6ce],
      cuff(arm,cuff){
        arm(0,-1.77,0,3.54,.72,4.01,ink,0,rib);
        cuff(0,-3.63,0,3.99,1.64,4.04,ink,0,satin);
        cuff(0,-3.64,0,4.04,.46,4.11,0xff92b2);
      },
      adorn({put,body,hinge}){
        beret(put,velvet,W,-.054);
        put(0,7.92,4.68,5.94,.71,.54,ice,-.054,['333332','222221']);
        for(const d of pairs){
          const wing=hinge(d>0?'tailL':'tailR',d*2.64,8.71,4.59,7);
          wing(d*3.53,6.99,4.79,1.68,5.22,1.58,velvet,.55*d,satin);
          for(let i=0;i<3;i++){
            wing((5.11+i*.61)*d,3.82+i*.52,4.41-i*.21,1.24,5.72-i*.84,1.38,0x573651,(.29+i*.26)*d,satin);
            wing((4.58+i*.38)*d,5.66+i*.41,5.18-i*.11,1.18,4.27-.43*i,.84,velvet,(.51+i*.23)*d,strand);
          }
        }
        put(-4.18,3.94,5.78,1.84,1.79,.74,wine,.78,silk);
        put(-4.18,3.94,6.17,1.71,1.71,.44,0xcc325a,.11,['1221','2332','1122','1221']);
        put(-4.18,3.94,6.49,.89,.87,.39,0xff577b,.78,['21','32']);
        body(0,11.04,1.14,3.67,.65,1.67,jet);
        body(0,10.95,2.12,.52,.52,.34,0xff85ab,.785);
        body(0,6.11,2.86,1.48,3.47,.45,0xff85ab,.1,satin);
        body(.14,4.52,2.87,1.06,1.08,.51,0xe8799d,.785);
      }
    }),
  ling:look(false,[0x273b8c,0x141852,0x567cec],eyes(aqua,'cat','star'),'wave',
    [W,indigo,sky,cobalt],'blazer','diamond',{bangs:'straight',
      cool:true,end:0x53b9ff,sock:indigo,braid:blue,
      cuff(arm,cuff,d){
        arm(1.21*d,-.82,1.78,.61,2.89,.37,blue,-.17*d,strand);
        cuff(0,-3.69,0,4.02,1.52,4.11,indigo,0,['2322','2222','1111']);
        cuff(0,-3.64,2.13,2.17,.56,.25,0x4bddff,0,['3443','2222']);
      },
      adorn({put,body,hinge}){
        put(0,8.37,3.31,8.29,.84,1.71,ice,0,silk);
        put(0,8.34,4.18,2.74,1.31,.57,W);
        put(0,8.37,4.57,1.94,.72,.42,cobalt);
        put(0,8.37,4.79,1.58,.45,.21,sky);
        for(const d of pairs){
          const tip=hinge(d>0?'tailL':'tailR',d*2.11,8.03,3.98,10);
          tip(2.53*d,9.48,3.78,.52,2.98,.59,indigo,-d*.39);
          tip(3.93*d,10.95,3.78,.52,2.54,.61,indigo,-d*1.27);
          tip(5.76*d,10.8,3.78,.46,1.97,.59,indigo,d*1.02);
          tip(6.56*d,10.01,3.78,1.79,1.79,1.79,cobalt,.24*d,['1221','2322','2233','1221']);
          tip(6.56*d,9.62,3.96,1.84,1.09,1.63,sky,.24*d,['1232','2343','1332']);
          tip(6.56*d-.36,10.39,4.66,.54,.55,.37,W);
          put(d*4.17,7.35,3.58,.83,3.52,1.65,ice,.85*d);
          put(d*5.23,5.82,3.81,3.21,1.63,.71,cobalt,.49*d,['11122','12233','22221']);
          put(d*6.17,6.32,4.27,1.63,1.59,.31,sky,.49*d,['2334','2212','1122']);
          put(d*4.17,5.93,4.6,2.38,1.23,.51,ice,-d*.68);
          put(d*4.17,5.93,4.9,1.47,.61,.33,sky,-d*.68);
          put(3.81*d,4.61,4.62,.86,.86,.51,cobalt,.785,silk);
          body(2.63*d,5.64,2.49,.31,2.36,.26,cobalt,-d*.17);
        }
        ring(body,0,10.33,2.93,.61,.56,sky,.29,6);
      }
    }),
  xing:look(false,[0x303d99,0x20204e,0x7193ff],eyes([0x4c33a0,0x80efff],'round','star'),'flow',
    [W,blue,gold,cobalt],'sailor','star',{bangs:'side',
      end:0x5e96ff,cool:true,trim:0xffdd89,sweep:-.34,
      adorn({put,body,T,p}){
        // 星轨只用一圈方截面，避免一排方块在侧面互相交错闪烁。
        const orbit=new T.Mesh(new T.TorusGeometry(6.62,.31,4,24),
          new T.MeshStandardMaterial({color:0x8fcfff,roughness:.43,flatShading:true}));
        orbit.rotation.order='ZXY';
        orbit.rotation.set(1.46,0,.17);
        orbit.position.y=9.37;
        p.head.add(orbit);
        star(put,4.81,9.71,4.59,1.32);
        for(const d of pairs){
          put(d*5.14,2.52,.99,1.58,3.74,3.51,indigo,.09*d,silk);
          put(d*5.95,2.56,1.11,.88,3.06,3.08,W,.09*d,silk);
          put(d*6.52,2.54,1.12,.47,2.18,2.23,cobalt,.09*d);
          put(d*6.79,2.54,1.12,.13,1.06,1.09,sky);
        }
        for(const y of [4.96,5.75])put(3.27,y,5.07,3.57,.38,.35,gold,.43);
        star(put,3.81,5.87,5.36,1.51,gold,cobalt);
        bow(put,-5.57,5.06,3.05,1.76,W,blue);
        bow(put,-5.61,5.17,3.86,1.31,blue,gold);
        put(-5.97,6.08,4.47,.58,2.41,.78,brass,.46);
        put(-6.47,6.92,4.51,2.93,1.02,1.57,ice,.55,['33332','12221','01110']);
        put(-6.88,7.64,4.53,.35,1.82,.47,gold,.55);
        put(-7.29,8.45,4.63,.64,.64,.61,sky,.785);
        star(body,0,8.58,3.58,.91,gold,sky);
      }
    }),
  arona:arona(false),
  aronapro:arona(true)
};
