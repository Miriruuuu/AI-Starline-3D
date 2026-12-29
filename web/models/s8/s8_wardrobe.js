import {stars} from './s8_wardrobe_stars.js';
import {theatre} from './s8_wardrobe_theatre.js';
import {ocean} from './s8_wardrobe_ocean.js';
import {look, W, ice, gold, ink, sky, blue, indigo, rose, silver, aqua, amber, eyes, pairs,
  silk, strand, star, ring, beret, bun, curl, bow, flower, badge} from './s8_wardrobe_base.js';

const cloud=[0xc5dcff,0x7f9fe0,0xf2ffff], lapis=[0x454ba3,0x21255d,0x787cde], pearl=0xfdf5e9;
const violet=0x7967c5, steel=0x363954, navy=0x232957, brass=0xd5a465;
const disk=Array.from({length:32},(_,i)=>[50+47*Math.cos(i*Math.PI/16),50+47*Math.sin(i*Math.PI/16)]);
const hex=[[50,2],[92,26],[92,74],[50,98],[8,74],[8,26]];

function wave(g){
  g.fillStyle='#1e47d8'; g.fillRect(0,0,100,100);
  g.fillStyle='#13bbff'; g.fill(new Path2D('M0 26 Q8 -10 60 0 C112 7 91 82 60 76 Q26 71 32 25Z'));
  g.fillStyle='white'; g.fill(new Path2D('M0 30 Q18 -9 50 0 C87 12 69 43 52 49 Q30 57 46 97 C15 82 57 36 26 29 Q13 20 0 52Z'));
  g.fillStyle='#9edaff';g.fill(new Path2D('M2 33 Q13 -6 49 4 C67 13 54 41 42 45 Q38 13 2 33'));
}
function steps(g){
  g.fillStyle='#22243b';g.fillRect(0,0,100,100);
  g.fillStyle='#fff';for(let i=0;i<3;i++)g.fillRect(17+i*21,59-i*21,23,23);
}
function cube(T,p,x,y,z,mini){
  badge(T,p.head,x,y,z,mini?3.21:2.84,.21,hex,g=>{
    g.fillStyle='#364cca';g.fillRect(0,0,100,100);
    g.fillStyle=mini?'#fdf8ff':'#d2eaff';
    g.fill(new Path2D(mini?'M22 32L50 16L76 31L41 51V83L22 72Z M54 56L78 42V70L54 84Z':
      'M50 12L80 30L50 47L20 30Z M16 38L45 55V88L16 71Z M84 38L55 55V88L84 71Z'));
  },0x8aaaff);
}
function orbit(put,x,y,z,r){
  const palette=[0x65e5ff,0x42bbff,0x376cff,0x443ad9,0x935be5,0xb087f0,0x66b6f4,0x74faf9];
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    put(x+Math.sin(a)*r,y+Math.cos(a)*r,z,.52*r,.42*r,.38*r,palette[i>>1],-a);
  }
}

// 髋关节作为座椅原点，轮组与脚踏不跟着上身摇摆。在剧场中替换当前席位的固定椅。
function wheelchair(p,part,blocks,T){
  const chair=part('wheelchair',p.body.parent,0,0,0);
  const frame=blocks(T,chair,32,'wheelchair:frame').put;
  p.footA.rotation.x=p.footB.rotation.x=-1.47;
  p.kneeA.rotation.x=p.kneeB.rotation.x=1.47;
  frame(0,-2.49,1.23,10.26,1.19,8.22,navy,0,silk);
  frame(0,3.02,-3.44,10.48,10.96,1.16,navy,0,['112211','122221','223322','111111']);
  frame(0,3.12,-4.07,8.85,8.14,.27,blue,0,silk);
  frame(0,-10.01,6.83,8.23,.59,6.51,steel,0,silk);
  for(const d of pairs){
    frame(d*5.02,2.24,-3.97,.63,15.87,.69,0xabbde7);
    frame(d*5.02,9.96,-5.18,.87,1.04,3.27,navy);
    frame(d*4.96,-2.92,1.43,.77,.95,9.36,steel);
    frame(d*4.51,-6.18,5.28,.53,7.41,.69,steel);
    frame(d*5.06,-.02,4.09,.65,4.78,.68,0x9bb4da);
    frame(d*5.16,2.39,.49,1.34,.69,7.96,navy,0,['22','11'],['1233321','1222211']);
    frame(d*5.16,2.54,4.32,1.27,.52,.56,blue);
    frame(d*4.98,-3.35,5.5,.81,.81,.47,brass,.785,['43','21']);
    frame(d*3.87,-9.73,6.72,.53,.38,6.34,0x8faedc);
    frame(d*5.03,-6.35,5.24,.64,7.61,.64,0x9cb4cf);
    const rim=part('wheel'+(d>0?'A':'B'),chair,6.03*d,-4.71,-.29);
    rim.rotation.y=d*Math.PI*.5;
    const wheel=blocks(T,rim,64,'wheelchair:wheel').put;
    for(let i=0;i<8;i++)wheel(0,0,-.13,10.86,.15,.2,0xbbd7fe,i*Math.PI/8);
    ring(wheel,0,0,0,5.95,5.95,steel,.97,22);
    ring(wheel,0,0,.38,5.19,5.19,0x91bbff,.42,22);
    wheel(0,0,0,1.84,1.84,1.67,blue,.785,silk);
    wheel(0,0,.83,.98,.98,.37,W,.785);
    for(const e of pairs)wheel(e*4.39,0,.67,.43,1.72,.34,brass,0,['3','2','1']);
    const caster=part('caster'+(d>0?'A':'B'),chair,4.96*d,-9.76,5.69);
    caster.rotation.y=d*Math.PI*.5;
    const end=blocks(T,caster,10,'wheelchair:caster').put;
    ring(end,0,0,0,1.09,1.09,steel,.56,8);end(0,0,0,1.45,1.45,.86,0x7897c5,.785);
  }
}

const ensemble={
  hunyuan:look(false,cloud,eyes(aqua,'round','star'),'bob',[W,0x82baff,blue,sky],'cape','stripe',{
    sweep:-.29,end:0x50c9ff, cool:true,shortSock:true,
    adorn({T,p,put,body,hinge}){
      const loop=hinge('curl',0,8.43,.79,18);
      for(let i=0;i<=12;i++){
        const a=-.3+i*.39;
        loop(-2.44+2.62*Math.cos(a),9.38+1.3*Math.sin(a)+.6*Math.cos(a),.91,.72,1.32,.69,i<8?cloud[0]:sky,Math.atan2(2.62*Math.sin(a),1.3*Math.cos(a)-.6*Math.sin(a)));
      }
      bow(put,4.9,5.63,4.47,1.15,W,blue);
      for(const d of pairs){
        put(4.98+d*.47,3.91,4.44,1.12,3.75,.54,W,.31+d*.11,silk);
        put(5.4+d*.73,2.28,4.48,1.11,.39,.65,sky,.31+d*.11);
      }
      badge(T,p.head,4,5.89,5.09,2.82,.19,disk,wave);
      const kink=hinge('tasselA',5.47,1.44,1.25,6);
      kink(5.56,.69,1.49,1.86,1.52,2.81,W,.44,silk);
      kink(6.36,-.98,1.44,2.51,3.12,2.86,cloud[0],.53,strand);
      kink(6.56,-2.81,1.66,2.15,2.4,2.59,0x72baff,-.52,strand);
      kink(5.84,-3.87,1.8,1.58,1.32,1.84,sky,-.44);
      kink(5.19,-4.26,1.83,1.1,1.03,1.46,0x72ddff,-.72);
      for(const d of pairs){
        body(1.96*d,8.74,2.66,2.97,.46,.34,W,d*.37);
        body(1.13*d,6.39,2.68,1.03,2.67,.48,0x53b8ee,d*.44,['23','22','11']);
        body(1.53*d,5.41,2.72,1.05,.62,.44,ice,d*.44);
      }
      bow(body,0,8.54,2.95,1.2,W,blue);
      badge(T,p.body,0,8.47,3.51,1.71,0,disk,wave);
    }
  }),
  step:look(true,[0xc1def9,0x7d96c0,0xf1faff],eyes([0x385890,0x9ce0ff],'calm','diamond'),'flow',
    [W,0x282537,ink,ink],'shirt','diamond',{bangs:'side',
    train:2.7,trim:ice,sleeve:ink,puff:0xffdfd3,shoulder:0xffdfd3,sock:0x493e59,sweep:.39,
    cuff(arm,cuff,d){
      arm(0,-2.69,0,3.77,1.69,4.15,ink,-d*.21,silk);
      arm(.77*d,-2.59,2.23,.91,.91,.32,W,.785);
      arm(.77*d,-2.59,2.39,.57,.57,.24,ink,.785);
      cuff(0,-3.19,0,4.31,2.26,4.03,ink,0,strand);
      cuff(0,-4.18,0,4.39,.41,4.11,ice);
    },
    adorn({T,p,put,body,hinge}){
      curl(hinge,cloud[0],cloud[2]);
      badge(T,p.head,3.91,6.46,4.98,2.46,.05,disk,steps);
      for(const d of pairs){
        put(4.94+d*.59,4.56,4.43,.84,4.73,.61,d>0?W:ink,.3+d*.09,silk);
        body(d*1.39,3.76,2.48,.56,.56,.25,ice,.785);
        body(d*.63,7.24,3.02,.51,3.3,.39,ink,d*.19);
      }
      // 黑缎长裙的双层腰封，银链沿侧腰逐节收起。
      body(0,4.11,2.21,6.37,1.31,.47,ink,0,['123321','112211']);
      for(const d of pairs){
        body(d*2.24,7.09,2.27,1.68,4.42,.43,0x423853,-d*.18,['23','22','21','11']);
        body(d*2.18,8.47,2.57,.56,3.66,.39,ice,-d*.49);
        body(d*2.04,3.41,2.63,1.59,.25,.24,0xa7bfd6,d*.34);
      }
      body(0,3.93,2.64,1.02,1.02,.39,ice,.785,['43','21']);
      body(0,3.93,2.9,.57,.57,.21,ink,.785);
      body(0,10.87,0,3.83,1.45,3.79,ink,0,silk);
      body(0,8.56,3.38,.88,.88,.41,ice,.785,['32','21']);
    }
  }),
  stepsailor:look(false,silver,eyes([0x4c43b2,0xbebdff],'soft','pearl'),'long',
    [navy,0x384684,sky,W],'sailor','stripe',{bangs:'straight',
    cool:true,sweep:-.27,sock:navy,braid:W,
    adorn({T,p,put,body}){
      beret(put,navy,blue,-.11);
      put(-.27,8.1,4.88,9.91,.33,.45,W,-.11);
      badge(T,p.head,-.09,8.88,5.15,2.2,-.11,[[1,8],[95,8],[95,90],[1,90]],steps);
      bow(put,-4.99,7,2.48,1.15,navy,sky);
      for(const d of pairs)put(-5.76+d*.35,4.59,2.83,.56,4.06,.42,d>0?sky:blue,-.32+d*.1);
      badge(T,p.body,0,8.15,3.34,1.09,0,[[1,1],[99,1],[99,99],[1,99]],steps);
      for(const d of pairs){
        body(d*1.79,9.21,2.71,.31,3.71,.28,sky,-d*.64);
        body(d*.61,6.59,2.65,.79,2.72,.52,sky,d*.23,['23','22','11']);
        body(d*.82,5.77,2.91,.82,.34,.27,W,d*.23);
        put(d*4.11,8.88-.45*d,4.45,.64,.64,.54,brass,.67,['43','21']);
      }
      body(1.99,6.21,2.23,1.71,1.38,.31,blue,0,['33','12','21']);
    }
  }),
  ernie:look(true,lapis,eyes([0x5650ab,0xbddeff],'soft','pearl'),'long',
    [0x394996,ice,blue,indigo],'maid','lace',{
    cool:true,sock:W,puff:blue,sweep:-.3,sign:-1,train:2.61,drape:true,
    adorn({T,p,part,blocks,put,body,hinge,back}){
      curl(hinge,lapis[0],lapis[2]);
      cube(T,p,3.89,5.82,5.04,false);
      for(let i=0;i<3;i++){
        put(4.64+.45*i,6.44+.64*i,4.42,1.2,2.23-.26*i,.51,i===1?ice:0x738df4,-.67,['23','22','11']);
      }
      body(0,8.21,3.28,1.31,1.31,.41,brass,.785,['43','21']);
      body(0,8.21,3.53,.84,.84,.29,0x415ce8,.785,['42','21']);
      for(let i=0;i<4;i++)back(5.32+i*.45,3.19-i*2.77,-.71,1.84,3.59,3.47,lapis[0],.28,strand);
      for(let i=0;i<4;i++)back(5.94+i*.45,3.26-i*2.79,1.08,.39,3.58,.43,0xd34150,.22);
      for(const d of pairs){
        flower(put,d*4.66,.78,3.72,.58,W);
        body(2.18*d,7.71,2.29,.36,5.67,.39,ice,d*.17);
      }
      wheelchair(p,part,blocks,T);
    }
  }),
  erniedetective:look(false,[0x93a1dd,0x575598,0xd7e2ff],eyes(amber,'round','bubble'),'bob',
    [0xfff5ef,0x4c4767,brass,0x302d4b],'shirt','check',{bangs:'straight',
    sweep:.31,puff:0x8199d6,braid:W,skirt:[0x64413b,0x45405b,0x554f71,0x413546],
    adorn({T,p,put,body}){
      const plaid=['221221','332332','112112','221221','112112'];
      for(const d of pairs){
        bun(put,d*4.27,8.11,.38,0x8e96cd,W);
        bow(put,5.23*d,6.88,2.74,1.07,W,ice);
        body(3.01*d,8.92,1.92,2.54,4.29,1.11,0x8093ca,.31*d,plaid);
        body(3.51*d,7.13,2.32,2.73,.39,.57,W,d*.31);
        body(2.46*d,8.78,2.49,.74,.74,.49,brass,.785,silk);
        body(.97*d,4.28,2.47,.41,.41,.31,gold);
      }
      cube(T,p,3.43,6.74,5.03,true);
      body(0,8.44,-2.34,7.22,4.37,.79,0x8295cc,0,plaid);
      body(.31,6.69,2.93,.59,7.62,.34,0x966e61,.76,strand);
      body(3.53,3.38,2.87,3.28,2.91,1.38,0x905c53,.05,silk);
      body(3.49,3.84,3.49,3.24,1.47,.44,0xb27d66,.05,silk);
      body(3.5,3.47,3.82,.72,.77,.26,brass,.05,['43','21']);
      body(3.5,3.12,3.71,.41,1.57,.27,0x6b4340,.05);
      for(const d of pairs)body(3.51+d*1.22,3.84,3.74,.33,.33,.18,gold,.05);
      ring(body,-2.48,5.01,3.23,1.08,1.08,brass,.24,8);
      body(-2.48,5.01,3.17,1.93,1.87,.13,0xaac6ef,.16,['122','223','232']);
      body(-2.88,5.44,3.33,.32,.73,.19,W,-.63);
      body(-1.34,3.48,3.22,.44,1.97,.4,0x8c554c,.62);
    }
  }),
  seed:look(true,[0xaa86f1,0x7650c4,0xe2cbff],eyes([0x7547c7,0xffbbfa],'cat','star'),'rider',
    [W,0xcfc8ff,0x2961b5,0x58dff8],'shirt','diamond',{bangs:'part',
    shortSock:true,end:0x71d5ed,shoulder:0xffdeca,puff:0xffdeca,sign:-1,sweep:-.24,trim:0xceeafa,
    cuff(arm,cuff,d){
      arm(0,-2.68,0,3.78,.83,3.95,violet,.2*d,silk);
      cuff(0,-3.68,0,4.26,1.29,4.12,sky,.16*d,silk);
      cuff(0,-3.36,0,4.39,1.14,4.25,W,.16*d,silk);
    },
    adorn({put,body,hinge}){
      curl(hinge,0x9c68f1,0xcda5ff);
      orbit(put,5.39,6.57,2.38,1.65);
      put(5.62,7.79,1.43,1.28,2.91,1.62,0x7fdfeb,-.58,['32','22','11']);
      put(6.44,8.57,1.33,1.37,1.16,1.61,0xa38ce8,-.38,['33','21']);
      put(-3.31,4.53,4.72,.97,3.13,.49,0x75dcff,-.08,strand);
      for(const d of pairs){
        body(.84*d,8,3.06,.36,6.68,.35,blue,-d*.21);
        body(3.7*d,2.17,-2.21,3,3.29,1.81,violet,d*.43,silk);
        body(4.96*d,-.85,-2.36,2.36,5.69,1.15,d>0?sky:violet,d*.41,silk);
        body(5.91*d,-3.17,-2.39,1.91,2.63,1.12,d>0?0x5bb4f0:0xa285ed,d*.31,strand);
        body(6.41*d,-4.69,-2.42,1.19,1.96,.92,W,d*.29);
        body(5.25*d,-1.19,-1.78,.53,5.51,.37,d>0?0xa2f5f6:0xe9c7ff,d*.41);
      }
      orbit(body,-1.27,8.23,3.38,.89);
      body(.86,5.58,3.29,1.89,2.49,.37,ice,.1,silk);
      orbit(body,.85,5.86,3.59,.53);
      body(.92,4.96,3.6,1.26,.23,.17,0x4b5abf,.1);
    }
  }),
  qwenhat:look(true,[0x878bd0,0x4c4b8a,0xcacbf2],eyes([0x6850ab,0xe0c0ff],'soft','diamond'),'sidebraid',
    [pearl,0x414270,brass,0x6b74c5],'royal','lace',{
    long:true,train:1.61,sign:-1,sweep:.29,sleeve:indigo,puff:pearl,trim:0xf2e4d8,
    adorn({put,body,hinge}){
      put(-1.73,8.29,.13,9.82,1.31,9.72,pearl,.31,['12233221','21122112'],['12333221','21112111']);
      put(-1.82,8.61,.13,9.92,.37,9.89,brass,.31);
      for(let i=0;i<3;i++)put(-1.96+i*1.13,9.03+i*.36,4.63,.63,.63,.35,i===1?pearl:gold,1.09,['43','21']);
      put(-1.58,9.17,-.01,7.96,1.48,8.73,navy,.31,silk);
      put(-1.48,9.89,-.42,5.91,.86,7.61,indigo,.31,silk);
      put(-1.43,9.69,4.34,6.04,.19,.38,brass,.31);
      bow(put,-4.48,6.64,4.71,1.41,W,brass);
      star(put,-3.86,7.16,5.33,1.74,brass,0x686abe);
      flower(put,-3.86,7.16,5.98,.81,W);
      for(const d of pairs){
        const tassel=hinge(d>0?'tasselA':'tasselB',d*4.89,2.17,4.26,6);
        tassel(4.89*d,1.2,4.31,.21,2.17,.27,brass);
        tassel(4.89*d,.03,4.33,.79,.79,.57,gold,.785);
        tassel(4.9*d,-.96,4.36,.76,1.78,.73,0x5267a4,0,['32','22','11']);
        tassel(4.9*d,-1.52,4.34,.94,.41,.81,brass);
        body(d*2.29,8.53,2.86,.82,.82,.42,brass,.785,['43','21']);
        for(let j=0;j<3;j++)body(d*.47,5.07+1.15*j,2.45,.87,.2,.31,brass,d*.21);
      }
    }
  }),
  minimaxpress:look(true,[0xf69371,0xb25656,0xffc58e],eyes([0xb23649,0xffab79],'soft','bubble'),'curl',
    [0xffefdf,0x9d5452,0xd15360,rose],'blazer','check',{bangs:'side',
    sweep:-.36,sign:-1,end:0xf97b94,sock:0x573348,trim:pearl,puff:0xffdfcd,
    adorn({put,body,hinge}){
      beret(put,0xffebdf,0xd9606d,.015);
      put(0,7.71,4.41,8.87,.46,2.86,0xab454d,.015,silk);
      put(0,7.99,4.51,8.54,.22,3.08,0xfa8890,.015);
      bow(put,-4.59,7.47,4.58,1.08,rose,0x9c3046);
      for(let i=-3;i<=3;i++)put(.34*i,9.32,4.82,.26,2.14-Math.abs(i)*.53,.67,0xf34b63,.02);
      for(const d of pairs){
        const ear=hinge(d>0?'tasselA':'tasselB',d*4.21,1.34,3.48,3);
        ear(d*4.21,.21,3.52,.21,2.29,.23,gold);
        starDrop(ear,d*4.21,-.91,3.56);
        body(d*.93,7.78,3.11,.34,6.39,.28,rose,-d*.27);
      }
      // 采访证上缘的夹子、领边小麦克风和帽檐滚边。
      put(0,7.64,5.81,8.61,.29,.46,0x753951,.015);
      body(-2.23,8.37,2.97,.79,1.21,.48,steel,-.36,['32','21','10']);
      body(-2.11,8.78,3.07,.89,.83,.63,ink,-.36,['32','21']);
      body(.12,6.36,3.63,1.01,.63,.37,brass,.07,['32','21']);
      body(.12,5.29,3.41,2.76,2.13,.32,pearl,.07,silk);
      body(.07,5.94,3.6,2.67,.48,.23,rose,.07);
      body(-.54,5.11,3.61,1.02,.95,.25,0xffab8c,.07);
      for(let i=0;i<2;i++)body(.68,5.39-.42*i,3.61,.92,.16,.27,0x915656,.07);
    }
  })
};

function starDrop(put,x,y,z){
  put(x,y,z,.87,.87,.66,rose,.785,['32','21']);
  put(x-.09,y+.11,z+.31,.29,.29,.21,W,.785);
}

export const wardrobe={...stars,...theatre,...ensemble,...ocean};
