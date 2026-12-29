// S8 Gemini。关节沿用舞台的肩、肘和髋部坐标。
const skin=0xffdecf, white=0xfff9f6, shade=0xd7cfe8, navy=0x383568, hem=0x25213e;
const pink=0xff879d, rose=0xe4597c, peach=0xffaf87, butter=0xffd689;
const mint=0x89d9c9, sky=0x75b9ed, blue=0x7677d5, gold=0xffb733;

// 每个方块占三块 8×8 的贴图区域，分别画正背面、侧面和顶底。0 最深，2 本色，4 高光。
// 贴图只在建模时绘制一次，保留原有实例批次，五官不参与。
export function pixelBlocks(blocks,coolHair=false,hairTones=[]){
  return (T,parent,n,name)=>{
    const {mesh,put}=blocks(T,parent,n,name);
    const data=new Uint8Array(24*8*n*4);
    const map=new T.DataTexture(data,24,8*n);
    map.colorSpace=T.SRGBColorSpace;
    map.magFilter=map.minFilter=T.NearestFilter;
    map.repeat.set(1/24,1/(8*n));
    map.needsUpdate=true;
    const sizes=new T.InstancedBufferAttribute(new Float32Array(n*4),4);
    const caps=new T.InstancedBufferAttribute(new Float32Array(n*2),2);
    mesh.geometry.setAttribute('paintSize',sizes);
    mesh.geometry.setAttribute('capSize',caps);
    mesh.material.map=map;
    mesh.material.onBeforeCompile=shader=>{
      // 抗锯齿边缘用三角形内的采样点，避免读到相邻方块的像素。
      for(const stage of ['vertex','fragment']){
        const chunk='uv_pars_'+stage;
        shader[stage+'Shader']=shader[stage+'Shader'].replace('#include <'+chunk+'>',
          T.ShaderChunk[chunk].replace('varying vec2 vMapUv;', 'centroid varying vec2 vMapUv;'));
      }
      shader.vertexShader='attribute vec4 paintSize; attribute vec2 capSize;\n'+shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
        bool sideFace = abs(normal.x) > 0.5;
        bool capFace = abs(normal.y) > 0.5;
        vec2 size = capFace ? capSize : sideFace ? paintSize.zw : paintSize.xy;
        vec2 pixel = vec2(capFace ? 16.0 : sideFace ? 8.0 : 0.0, float(gl_InstanceID)*8.0);
        pixel += mix(vec2(0.01), size-0.01, vec2(uv.x,1.0-uv.y));
        vMapUv = (mapTransform * vec3(pixel,1.0)).xy;`);
    };
    function tile(i,x,rows,palette){
      for(const [v,row] of rows.entries())for(let u=0;u<row.length;u++){
        const c=palette[row[u]], j=((8*i+v)*24+x+u)*4;
        data[j]=c>>16;data[j+1]=c>>8;data[j+2]=c;data[j+3]=255;
      }
    }
    // 同批贴片在模型坐标里分层。相交的花瓣、领结等既要错开正面，也要错开背面。
    const faces=[];
    const hair=name.startsWith('hair:');
    function paint(x,y,z,w,h,d,c,a=0,front=['2'],side,cap){
      const r=Math.hypot(w,h)*.5;
      const near=faces.filter(f=>Math.hypot(f.x-x,f.y-y)<r+f.r);
      while(near.some(f=>Math.abs(f.front-z-d/2)<.012||Math.abs(f.back-z+d/2)<.012))d+=.032;
      faces.push({x,y,r,front:z+d/2,back:z-d/2});
      const base=new T.Color(c), tint=(to,k)=>base.clone().lerp(new T.Color(to),k).getHex();
      // 发饰也在头部批次里。只给发色使用窄色阶，主发色沿角色自己的暗部和亮部过渡。
      const dark=(k,b)=>base.clone().multiplyScalar(k).lerp(new T.Color(0x342447),b).getHex();
      const glint=coolHair?0xa4bced:0xffdab9;
      const lock=hair&&hairTones.includes(c), main=c===hairTones[0];
      const palette=c===skin?[0xd58e82,0xf4bfae,skin,0xffe8db,0xfff3eb]:
        lock?[dark(.68,.025),main?tint(hairTones[1],.37):dark(.84,.012),c,
          main?tint(hairTones[2],.46):tint(glint,.045),
          main?tint(hairTones[2],.81):tint(coolHair?0xdaeaff:0xfff7e1,.1)]:
        [dark(.41,.23),dark(.71,.09),c,
          hair?tint(glint,coolHair?.13:.16):base.clone().multiplyScalar(1.23).lerp(new T.Color(0xffefd6),.022).getHex(),
          tint(hair&&coolHair?0xdaeaff:0xfff7e1,.41)];
      // 横切面独立铺色，发冠的分缝与侧面的发流沿不同方向走。
      if(!side){
        if(lock&&d>4&&w<3.5&&h>2)side=['122221','122221','122211','112211'];
        else if(hair&&d>4&&w<3.5&&h>2)side=['112221','233221','221212','121101'];
        else if(d>3&&w<1.1)side=['221','112'];
        else side=front;
      }
      if(!cap){
        if(lock&&w>5&&d>4)
          cap=['122221','122221','223322','233322','232222','122221'];
        else if(lock)cap=['2'];
        else if(hair&&c!==skin&&w>5&&d>4)
          cap=['112211','222321','232221','223322','222232','122221'];
        else if(w>=2.4&&d>=2.4&&c!==skin)cap=['122','232','221'];
        else cap=['2'];
      }
      const i=mesh.count;
      tile(i,0,front,palette);tile(i,8,side,palette);tile(i,16,cap,palette);
      caps.setXY(i,cap[0].length,cap.length);
      sizes.setXYZW(i,front[0].length,front.length,side[0].length,side.length);
      put(x,y,z,w,h,d,0xffffff,a);
    }
    return {mesh,put:paint};
  };
}

// 让额头阴影顺着刘海收尖，脸颊和下巴与脸共用一个表面。
export function faceBlock(put){
  put(0,3.5,0,7,7,7,skin,0,
    ['0000000','1111111','1111111','1122211','1222221','2223222','2222222'],
    ['000','011','111','111','112','122','122']);
}

export function createGemini(T,mesh,p,part,plainBlocks){
  const blocks=pixelBlocks(plainBlocks,false,[pink,rose,0xffc0ac,peach,butter,mint,sky,blue,0xffa5ac]);
  const top=outfit(T,mesh,p,part,blocks,{skirt:[navy,0x535293,0x7776bc,hem],border:'sailor'});
  top(0,11.17,0,3,2.66,3,skin,0,['111','121','222']);
  top(0,7.95,0,6.23,5.81,4.06,white,0,['111111','211112','121121','122221','221122','112211'],['1111','1211','1221','2222','1211','1111']);
  top(0,4.49,0,5.73,2.89,3.72,shade,0,['112211','123321','011110']);
  top(0,3.54,0,6.16,1.24,4.18,navy,0,['122221','011110']);
  top(0,1.52,0,6.63,2.87,4.08,hem);
  for(const d of [-1,1]){
    top(1.66*d,9.76,2.06,3.19,1.72,.42,mint,d*.57,['4444','2222','1111']);
    top(1.69*d,9.41,2.31,3.09,.22,.16,white,d*.57);
    top(2.16*d,6.67,2.1,.24,4.76,.3,gold,-d*.21);
    top(1.09*d,8.41,2.35,1.98,1.48,.76,gold,d*.27,d>0?['233','122','211']:['332','221','112']);
    top(.79*d,6.91,2.28,1.12,2.53,.56,butter,d*.37,['11','22','32']);
  }
  top(0,8.15,2.76,1.19,1.16,.77,0xffd467,0,['42','21']);
  top(0,8.15,3.13,.64,.64,.24,0xffecb2,.785,['43','21']);
  top(0,8.97,-2.14,6.2,3.64,.45,mint,0,['333333','222222','222222','111111']);
  top(0,7.7,-2.4,6.11,.29,.18,white);
  top(0,5.66,2.06,.49,.49,.26,gold,0,['3','1']);
  top(0,3.55,2.14,1.08,1.08,.32,gold,Math.PI/4,['32','21']);
  top(0,3.55,2.32,.52,.52,.17,mint,Math.PI/4);
  hair(T,p,part,blocks);
  return expression(T,p,plainBlocks);
}

// 仅缝合相邻的褶片，腰口和下摆都不封底。坐姿时腰圈留在原位，前摆铺在腿上，后摆收在膝后。
function pleatedSkirt(T,skirt,style){
  const [waist,fold,panel,hem]=style.skirt;
  const {border,trim=white}=style;
  const lace=border==='lace', plaid=border==='plaid';
  const outline=[];
  for(const d of [1,-1]){
    for(let i=-4;i<=4;i++)outline.push([d*i*.206,d*(i%2?.91:1)]);
    outline.push([d,.75*d],[d*.965,0],[d,-.75*d]);
  }
  const colors=[], positions=[[],[],[]], levels=[0,.34,.53,.62,.73,.78,.85,.9,.94,1];
  function point(i,t,a){
    const [u,v]=outline[i], x=u*(3.29+(lace?2.04:plaid?1.43:1.74)*t);
    const bend=Math.sin(a), c=Math.cos(a);
    if(!t)return [x,.38,2.26*v];
    // 腰部过渡圈让前后片分开弯折，避免整条裙子跟着腿转进身体。
    const hip=[x,-1.93+bend*(2.43*v-1.09),2.59*v+.38*bend];
    // 轮椅长裙顺着膝盖转折，前片垂到脚踝上方，后片在坐垫边缘收住。
    if(style.drape && bend && t>.34){
      const q=Math.max(0,(t-.62)/.38), knee=6.25*bend;
      const front=v>0, z=knee+2.68*v, y=-3.03-6.25*c;
      const lap=[x, y+(front?2.57:1.84)*v, z-.98];
      if(t<.62)return hip.map((n,j)=>n+(lap[j]-n)*(t-.34)/.28);
      return [x,lap[1]-q*(front?6.84:2.2),lap[2]+Math.min(1,q*4)*1.18+.27*q*v];
    }
    // 花边和星芒下缘直接做进褶片，随坐姿一起收起。
    const scallop=lace&&i%2===0?.28:border==='star'&&i%4===0?.56:0;
    // 坐下时沿大腿铺到膝上，滚边越过膝盖才下折。前后片保持分离。
    if(bend&&v>0){
      const thigh=style.medium?6.25:4.29;
      const lap=[x,-3.03-thigh*c+2.44*v*bend,thigh*bend+2.44*v*c+1.92];
      if(t<=.78)return hip.map((n,j)=>n+(lap[j]-n)*(t-.34)/.44);
      const over=(t-.78)/.22, drop=1.43+scallop+Math.min(2,style.train||0);
      return [x,lap[1]-over*drop,lap[2]+.36*over];
    }
    const reach=(style.medium?4.55:3.69)+(style.train||0)*(1-bend)-1.22*bend*Math.max(0,-v)+scallop*Math.max(0,(t-.78)/.22);
    const end=[x,-3.03-reach*c+2.99*v*bend,reach*bend+2.99*v*c];
    return hip.map((n,j)=>n+(end[j]-n)*(t-.34)/.66);
  }
  const poses=[0,.96,1.46].map(angle=>outline.map((_,i)=>levels.map(t=>point(i,t,angle))));
  const dark=new T.Color(waist), base=new T.Color(panel), light=new T.Color(trim);
  for(let i=0;i<outline.length;i++){
    const j=(i+1)%outline.length;
    for(let row=1;row<levels.length;row++){
      const a=row-1,b=row;
      const apron=style.apron && i>=1 && i<7 && row<=7;
      const col=new T.Color(i%2?fold:panel);
      if(i%2)col.lerp(base,.28);
      if(apron)col.set(i%2?0xdcd3f6:white);
      else if(row===1)col.lerp(dark,.47);
      else if(plaid){
        if(i%4===1||i%4===2)col.lerp(dark,.46);
        if(row===3||row===7)col.lerp(dark,.58);
        if(row===5)col.lerp(light,.34);
      }
      if(row===9)col.set(lace?trim:hem);
      if(row===8||row===6&&border==='sailor')col.set(lace?hem:trim);
      if(row===7&&lace)col.lerp(light,i%2?.27:.72);
      if(row===7&&border==='star')col.set(gold);
      // 前片抬起后仍有压褶明暗，裙腰收暗，缎边随折线断开。
      if(row===2&&!apron)col.lerp(dark,.17);
      if(!apron&&border==='diamond'&&((row===5&&i%4===1)||(row===6&&i%4===2)))col.set(trim);
      if(row===7&&lace&&i%4===2)col.set(trim);
      if(i%2)col.multiplyScalar(row>=6?.73:.82);
      else if(row>=3&&row<7)col.multiplyScalar(1.08);
      for(const [k,t] of [[i,a],[i,b],[j,b],[j,b],[j,a],[i,a]]){
        for(let n=0;n<poses.length;n++)positions[n].push(...poses[n][k][t]);
        colors.push(col.r,col.g,col.b);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions[0],3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.morphAttributes.position=positions.slice(1).map(a=>new T.Float32BufferAttribute(a,3));
  geo.computeVertexNormals();
  const cloth=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,roughness:.91}));
  cloth.name='pleats';
  skirt.add(cloth);
  skirt.fit=angle=>{
    const seated=T.MathUtils.clamp((angle-.96)/.5,0,1);
    cloth.morphTargetInfluences[0]=T.MathUtils.clamp(angle/.96,0,1)-seated;
    cloth.morphTargetInfluences[1]=seated;
  };
}

// 以髋为原点。两档共用七格脸，分别设置骨长，衣袖单独缩放，避免屈肘时拉斜手掌。
export function outfit(T,mesh,p,part,blocks,style){
  const [navy,,,hem]=style.skirt;
  const {trim=white,sock=white,edge=gold,medium}=style;
  const neck=medium?11.8:11.52, upper=medium?4.65:4, fore=medium?6.7:6;
  const thigh=medium?6.25:4.29, shin=medium?8.65:6.19;
  mesh.scale.setScalar(medium?.04:.041);
  p.head.position.y=neck;
  const top=blocks(T,p.body,48,'blouse');
  top.mesh.scale.y=neck/12;
  if(!style.shorts)pleatedSkirt(T,part('skirt',mesh,0,3.03,0),style);

  for(const d of [-1,1]){
    const side=d>0?'A':'B', band=style.sleeve??(d>0?0x657bcf:0xf56c83);
    const arm=part('arm'+side,p.body,d*(medium?4:3.9),medium?9.35:9.02,0);
    const upperSleeve=blocks(T,arm,style.cuff?16:4,'sleeve');
    const sleeve=upperSleeve.put;
    // 袖子和饰物成组收窄，肩肘本身不缩放，转动时不把手臂拉斜。
    upperSleeve.mesh.scale.set(medium?.82:.77,upper/4,medium?.86:.79);
    sleeve(0,-.69,0,2.9,4.49,3.35,style.shoulder??white,0,['1221','2332','2221','1211']);
    sleeve(0,-.79,0,3.43,2.37,3.89,style.puff??shade,0,['2332','3221','1211'],['12221','23322','22221','12111']);
    sleeve(0,-2.64,0,3.19,1.36,3.72,style.braid??band,0,['1221','0100'],['12221','01110']);
    sleeve(0,-3.75,0,2.77,1.66,3.1,band,0,['121','112']);
    const elbow=part('elbow'+side,arm,0,-upper,0);
    arm.upperLength=upper;
    arm.foreLength=fore;
    const lowerSleeve=blocks(T,elbow,style.cuff?13:6,'cuff');
    const cuff=lowerSleeve.put;
    lowerSleeve.mesh.scale.set(medium?.78:.73,fore/6,medium?.84:.78);
    // 上袖已覆盖肘轴。弯肘时小臂背侧只需少量搭接，避免凸出一块勾住发梢。
    cuff(0,-1.65,0,2.98,3.38,3.12,band,0,['1121','1221','1221','2211'],['1211','1222','2322','1212','1112']);
    cuff(0,-2.64,0,3.46,1.48,3.64,band,0,['1221','1110']);
    cuff(0,-3.25,0,3.67,.68,3.8,edge,0,['1321']);
    cuff(0,-3.99,0,3.88,.96,3.94,trim,0,['1211','2332','1221'],['1121','2232','1211']);
    const palmDepth=3.56;
    arm.palmHalf=palmDepth*lowerSleeve.mesh.scale.z/2;
    cuff(0,-5.14,0,2.96,1.72,palmDepth,skin,0,['111','222','221']);
    cuff(1.72*d,-2.55,0,.34,.85,.85,gold,Math.PI/4,['32','21']);
    style.cuff?.(sleeve,cuff,d);
    arm.flex=angle=>{arm.bend=angle;elbow.rotation.x=-angle;};
    // 坐姿前臂朝前搭在膝上。轮椅款的手收进扶手内侧。
    arm.rest=breath=>{
      const pitch=(medium?-.05:.045)+.025*breath;
      arm.rotation.set(-pitch,-(p.wheelchair?.31:.22)*d,-.045*d);
      arm.flex((medium?1.61:1.51)-pitch+.018*breath);
    };
    arm.flex(0);
    const leg=part('foot'+side,mesh,d*1.83,0,0);
    blocks(T,leg,1,'thigh').put(0,-thigh/2,0,3.14,thigh+1.52,3.57,skin,0,['000','000','111','111','222','222','221']);
    if(style.shorts){
      const pants=blocks(T,leg,3,'shorts').put;
      pants(0,-.61,0,3.65,4.35,4.68,white,0,['1221','2321','2211','1221']);
      pants(d*1.78,-.61,0,.29,4.41,4.71,edge);
      pants(.83*d,-1.76,2.38,2.31,.34,.22,edge,d*.84);
    }
    const knee=part('knee'+side,leg,0,-thigh,0);
    const shoe=blocks(T,knee,18,'sock').put;
    const short=style.shortSock, rim=short?-3.86:-.47;
    if(short)shoe(0,-1.51,0,2.93,5.48,3.18,skin,0,['111','221','222','222','221']);
    shoe(0,1-shin/2+rim/2,0,2.98,shin-.54+rim,3.22,sock,0,['1111','1221','2221','2321','2221','1211']);
    shoe(0,rim,0,3.21,.86,3.63,sock,0,['2332','1221']);
    shoe(0,rim-.37,0,3.24,.23,3.68,style.braid??shade);
    // 鞋跟、鞋面与前掌分层，侧面保留弓部缺口。
    shoe(0,1.33-shin,.12,3.32,1.87,3.88,navy,0,['2222','1221','0110'],['11112','22211','11100']);
    shoe(0,1.01-shin,2.55,3.37,1.21,1.98,navy,0,['2321','2211','1100'],['221','211','110'],['1122','2332','2221']);
    shoe(0,.245-shin,1.93,3.41,.49,3.29,hem);
    shoe(0,.245-shin,-1.05,3.39,.49,1.61,hem);
    shoe(0,.53-shin,.87,3.42,.25,5.42,hem,0,['2222','1111']);
    shoe(0,2.36-shin,1.67,3.29,.56,.72,navy,0,['23321','12111']);
    shoe(1.48*d,2.35-shin,0,.34,.62,3.44,navy);
    if(style.shoe)style.shoe(shoe,d,2.35-shin);
    else shoe(1.15*d,2.36-shin,2.06,.62,.62,.29,gold,.785,['43','21']);
  }
  return top.put;
}

// 末梢以发束中段为支点，静止时仍用原模型的头部坐标。
export function strandTip(T,part,blocks,lock,side,x,y,z){
  const tip=part('tip'+side,lock,x-lock.position.x,y-lock.position.y,z-lock.position.z);
  const tiles=blocks(T,tip,6,'hair:tip'+side);
  tiles.mesh.position.set(-x,-y,-z);
  return tiles.put;
}

function hair(T,p,part,blocks){
  const {head}=p;
  const put=blocks(T,head,40,'hair:locks').put;
  function hinge(name,x,y,z,n){
    const joint=part(name,head,x,y,z),tiles=blocks(T,joint,n,'hair:'+name);
    tiles.mesh.position.set(-x,-y,-z);
    return tiles.put;
  }
  // 七格脸。脸颊两侧和发际线下只留一层暖色阴影。
  faceBlock(put);
  put(0,7.32,0,9.35,1.61,8.76,rose,0,['11222211','12222221']);
  put(0,8.29,0,8.12,1.13,7.51,pink,0,['22233222','12222221']);
  put(0,9,0,5.6,.69,5.7,0xffa5ac,0,['222222','222222']);
  put(0,7.93,3.66,6.1,1.38,1.91,pink,0,['223322','122221']);
  const back=hinge('hairback',0,4,-3.3,14);
  back(0,5.42,-3.92,9.11,4.7,1.72,pink,0,['11222211','12222221','12333321','12344221','12222221']);
  back(0,2.61,-4.04,9.51,2.58,1.82,butter,0,['12222221','12222221','11222211']);
  back(0,.46,-4.21,9.76,2.11,1.86,mint,0,['12222221','11222211']);
  back(0,-1.14,-3.92,9.21,1.62,1.79,sky,0,['12222221','11122111']);
  for(const d of [-1,1]){
    // 后脑彩虹弧向鬓边分成两绺，发梢回钩到辫子内侧。
    back(2.91*d,1.87,-4.65,2.58,3.03,1.02,peach,-d*.26,['231','222','111']);
    back(3.54*d,.21,-4.74,2.32,2.16,.93,mint,d*.24,['232','221','112']);
    back(3.26*d,-1.48,-4.42,1.86,2.42,1.33,sky,-d*.32,['23','22','11']);
    back(1.68*d,-1.58,-4.63,1.24,1.83,.94,sky,d*.22,['3','2','1']);
    // 耳廓用两根斜方条勾出，留一整块浅色耳毛和深色耳尖。
    const ear=hinge(d>0?'tailL':'tailR',3.62*d,7.4,1.93,9);
    ear(d*4.11,7.41,1.77,2.89,3.56,2.19,rose,-.18*d);
    ear(d*5.17,9.48,1.82,1.51,2.27,2.1,rose,-.16*d);
    ear(d*5.58,8.39,2,.9,6.59,1.99,pink,-.18*d,['0','1','2','2','2','1']);
    ear(d*4.12,8.65,2.94,2.49,1.56,.82,white,-.42*d,['222','121']);
    ear(d*5.06,9.26,2.96,1.12,1.41,.85,white,-.42*d);
    ear(d*3.7,9.43,2.34,5.99,1.04,2.32,peach,.74*d,d>0?['123210']:['012321']);
    ear(d*6.01,11.53,2.32,1.16,1.11,2.47,0x924169,.74*d);
    // 额发贴着眼睛上沿分开，两侧各留一缕长鬓发。
    put(3.98*d,5.53,-.22,2.17,4.28,7.55,pink,.09*d,['11','22','12','10'],
      ['11222211','12222221','12333321','12233221','11222211']);
    put(4.26*d,2.71,-.18,2.23,2.48,7.72,butter,-.11*d,['22','11'],['12222221','12222221','11222211']);
    put(4.14*d,.83,-.14,2.18,1.67,7.63,mint,-.09*d,['22','11'],['22233222','11122111']);
    put(3.12*d,5.9,3.88,2.64,3.83,1.28,pink,d*.18,d>0?['221','342','221','110']:['122','243','122','011']);
    put(3.72*d,4.49,3.86,1.67,1.97,1.43,peach,d*.21,['22','10']);
    put(2.65*d,5.02,4.04,1.3,2.53,1.45,peach,d*.28,['3','2','1']);
    put(2.91*d,4.08,4.12,1.22,1.07,1.41,butter,d*.28,['1']);
    put(1.12*d,5.9,4.28,1.14,3.39,1.54,pink,d*.17,['2','3','2','1']);
    put(1.12*d,4.48,4.34,1.07,2.04,1.53,peach,-d*.15,['2','0']);
    const fringe=hinge(d>0?'fringeA':'fringeB',3.86*d,3.36,3.67,3);
    fringe(3.86*d,2.01,3.67,1.03,3.24,1.19,butter,-d*.066,['1','3','2','1']);
    fringe(3.75*d,-.06,3.71,1.04,1.16,1.24,mint,d*.07,['3','2']);
    fringe(3.96*d,-1.28,3.69,.98,1.63,1.16,sky,d*.21,['2','1']);
    const braid=hinge(d>0?'lockA':'lockB',4.55*d,2.4,.16,10);
    braid(5.01*d,1.31,.29,2.62,3,4.13,mint,d*.27,['112','233','121']);
    braid(5.25*d,-.33,.41,2.72,1.84,4.24,sky,-.28*d,['122','011']);
    const tip=strandTip(T,part,blocks,d>0?p.lockA:p.lockB,d>0?'A':'B',5.41*d,-1.01,.15);
    tip(5.84*d,-2.03,-.52,2.38,2.65,3.92,sky,d*.55,['011','232','121']);
    tip(6.12*d,-3.67,-1.04,2.44,2.17,3.54,blue,-.34*d,['232','122','110']);
    tip(5.65*d,-4.61,-1.03,1.58,1.37,2.71,blue,-.61*d,['22','11']);
    for(const e of [-1,1])braid(5.23*d+e*.69,-.66,2.54,1.45,1.42,.94,gold,.31*e,['32','21']);
    braid(5.23*d,-.67,2.93,.77,.83,.72,butter,0,['4','2']);
  }
  put(0,5.74,4.26,2.06,3.18,1.41,peach,0,['22','44','22','21']);
  put(-.21,4.07,4.63,1.46,2.19,1.21,butter,.48,['32','22','11']);
  put(.31,3.47,4.71,1.36,.95,1.17,butter,-.63);
  // 四色发夹与一根弯起的呆毛。
  const curl=hinge('curl',-.7,9,1,4);
  curl(-.89,9.71,1,.48,1.86,.89,rose,.42);
  curl(-.64,10.64,1.01,1.64,.49,.86,pink,.5);
  curl(.62,10.94,1.02,1.32,.47,.81,pink,-.14);
  curl(1.4,10.4,1.03,.45,1.34,.72,peach,.36);
  starClip(T,head);
}

function starClip(T,head){
  // 按立绘的四个内弧勾白边，正面从中心向四个尖角分色。
  const shape=new T.Shape();
  shape.moveTo(1.55,0);
  shape.quadraticCurveTo(.28,.28,0,1.55);
  shape.quadraticCurveTo(-.28,.28,-1.55,0);
  shape.quadraticCurveTo(-.28,-.28,0,-1.55);
  shape.quadraticCurveTo(.28,-.28,1.55,0);
  const rim=new T.ExtrudeGeometry(shape,{curveSegments:4,depth:.52,bevelSize:.12,bevelThickness:.11,bevelSegments:1});
  const clip=new T.Mesh(rim,new T.MeshStandardMaterial({color:0xfff6ff,roughness:.55}));
  clip.position.set(3.48,6.34,4.43);
  clip.rotation.y=.1;
  head.add(clip);
  const points=shape.getPoints(4), face=new T.CircleGeometry(1,points.length-1);
  const colors=[], tones=[0x5749f9,0x8965fa,0xff305e,0xff8561,0xffb22c,0xa5da70,0x18c6a5,0x398bff];
  face.attributes.position.setZ(0,.79);
  new T.Color(0xffc6c6).toArray(colors);
  points.forEach(({x,y},i)=>{
    face.attributes.position.setXYZ(i+1,x,y,.63);
    new T.Color(tones[Math.floor(i/2)%8]).lerp(new T.Color(tones[Math.ceil(i/2)%8]),(i%2)*.5).toArray(colors,3*(i+1));
  });
  face.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  face.computeVertexNormals();
  clip.add(new T.Mesh(face,new T.MeshStandardMaterial({vertexColors:true,roughness:.47})));
}

export function expression(T,p,blocks,eyes){
  const {mesh,put}=blocks(T,p.head,40,'speech:expression');
  const {light=0x82dfff,dark=0x7854c5,ink=0x462e58,slant=0,height=1.86,width=1.42,lash=.64,glint,shape}=eyes??{};
  const round=shape==='round', soft=shape==='soft', cat=shape==='cat', calm=shape==='calm';
  const pupilWidth=cat?.34:round?.57:soft?.51:.45;
  function irisColors({dark,light}){
    return {dark,light,pupil:new T.Color(ink).lerp(new T.Color(dark),.27).getHex(),
      reflection:new T.Color(light).lerp(new T.Color(white),.48).getHex()};
  }
  const first=irisColors({dark,light}), second=eyes?.other?irisColors(eyes.other):first;
  // 在静止骨架上量每侧发梢、耳朵和垂饰的真实长度，避免把短发当成长卷发推开。
  function extent(joint,up=false){
    if(!joint)return 0;
    const tiles=joint.children[0];
    if(!tiles?.isInstancedMesh||!tiles.count)return 0;
    tiles.computeBoundingBox();
    const box=tiles.boundingBox;
    return up?box.max.y+tiles.position.y:-box.min.y-tiles.position.y;
  }
  for(const joint of [p.tipA,p.tipB,p.tasselA,p.tasselB,p.fringeA,p.fringeB]){
    if(joint)joint.userData.length=extent(joint);
  }
  for(const ear of [p.tailL,p.tailR]){
    if(ear)ear.userData.flex=extent(ear,true)>5?.68:1;
  }
  for(const lock of [p.lockA,p.lockB])lock.userData.restZ=lock.position.z;
  // 方块从脸内穿出。眼白、虹膜、瞳孔和高光分别随眼睑收拢。
  function px(x,y,w,h,c,layer=0,a=0){
    const z=3.55+.023*layer;
    put(x,y,(3.4+z)/2,w,h,z-3.4,c,a);
  }
  function pose(feel,k,side,beat,accent=1){
    mesh.count=0;
    const giggle=feel==='giggle', doubt=feel==='doubt', wink=feel==='wink', bashful=feel==='bashful';
    const sparkle=feel==='sparkle', focused=feel==='focused';
    const hello=feel==='welcome'||wink, joy=feel==='happy'||giggle, proud=feel==='smug', think=feel==='thinking';
    const wow=feel==='shocked', mad=feel==='angry', down=feel==='sad'||feel==='awkward'||bashful;
    const sleep=feel==='sleepy', dry=feel==='speechless', hungry=feel==='drool';
    const seated=-(p.footA.rotation.x+p.footB.rotation.x)/2;
    p.skirt?.fit(seated);
    for(const d of [-1,1]){
      const left=d>0, near=d===side;
      const {light,dark,pupil,reflection}=left?second:first;
      if(feel==='idle'){
        const lock=left?p.lockA:p.lockB;
        lock.position.z=lock.userData.restZ;
        (left?p.fringeA:p.fringeB)?.rotation.set(0,0,0);
        (left?p.tipA:p.tipB).rotation.set(0,0,0);
        (left?p.tasselA:p.tasselB)?.rotation.set(0,0,-.74*p.head.rotation.z);
      }
      (left?p.kneeA:p.kneeB).rotation.x=-(left?p.footA:p.footB).rotation.x;
      const ear=left?p.tailL:p.tailR;
      const perk=down||sleep?-.27:joy||hello?.07+beat*(near?.14:.03):think?near?.1:-.18:wow?.17:0;
      if(ear){
        ear.rotation.z=d*ear.userData.flex*(.09*Math.tanh(.15*this.look)+k*perk);
        ear.rotation.x=k*beat*(near?.13:-.05);
      }
      const x=d*(round?2.09:cat?2.21:2.16);
      const smile=hello?(near?Math.min(1,beat*1.4):0):giggle?Math.min(1,beat*2):joy?Math.min(1,accent*accent*1.75):0;
      const blink=1-(1-this.blink*(hello?1-k:1))*(1-k*smile);
      const half=k*(doubt?(near?-.08:.48):focused?.19:bashful?.32:sparkle?-.1:
        sleep?.85:dry?.53:proud?.27:think&&!near?.12:wow?-.14:0);
      const opening=height*(1-half)*(1-blink), bottom=1.98-.49*opening;
      const tilt=d*(slant*(mad||down||doubt?1-k:1)+k*(doubt?(near?-.2:.12):focused?.1:mad?.25:down?-.21:think&&near?-.12:0));
      // 用实际开度同步切换眼球和闭眼线，避免眼睑下漏出细条虹膜。
      const closed=opening<=height*.28;
      if(!closed){
        // 双眼共用视线偏移，主高光都在左上，副光都在右下，避免向鼻梁聚拢。
        const dx=.31*Math.tanh(this.look*.14+side*k*(doubt?.84:bashful?-.74:think?.26:down?-.21:0));
        const iris=x+dx, w=width-(wow?.33*k:0)-.34*Math.abs(dx);
        // 上下看时虹膜靠近眼睑的一端被遮住，眼白和眼线保持原位。
        const h=opening*(1-.17*Math.abs(this.lookY)), y=bottom+Math.max(0,this.lookY)*opening*.17;
        // 圆眼下缘收一格，杏眼眼尾收尖，细长眼保留平直的下眼睑。
        const inset=round?.17:soft?.12:cat?.08:0;
        px(x,bottom+opening*(.51+inset/2),2.04,opening*(.96-inset),0xfff8fa);
        px(iris,y+h*(.53+inset/2),w,h*(.91-inset),dark,1);
        px(iris,y+h*(.29+inset/2),w-.05,h*(.48-inset),light,2);
        px(iris,y+h*.63,w*pupilWidth,h*(cat?.65:calm?.46:.54),pupil,3);
        px(iris,y+h*.126,w*(round?.69:.57),h*(inset?.23:.17),reflection,4);
        if(h>.62){
          const gx=iris-w*.20,gy=y+h*.73;
          if(sparkle&&k>.25){
            const size=Math.min(w,h)*(.48+.38*beat)*k;
            px(iris,y+h*.54,size,size*.29,0xffcf54,5);
            px(iris,y+h*.54,size*.29,size,0xffeb8c,6);
            px(iris,y+h*.54,size*.4,size*.4,white,7,.785);
          }else if(glint==='bubble'){
            px(gx,gy,.48,.47,white,5);
            px(iris+w*.27,y+h*.24,.23,.21,white,5);
          }else if(glint==='moon'){
            px(gx,gy,.31,.28,white,5);
            px(iris+w*.22,y+h*.3,.38,.17,0xffe6bd,5,.32);
          }else if(glint==='pearl'){
            px(gx,gy,.37,.36,white,5,.785);
            px(iris+w*.26,y+h*.54,.15,.16,0xffe7ad,5);
          }else if(glint==='diamond'){
            px(gx,gy,.42,.42,white,5,.785);
            px(iris+w*.27,y+h*.24,.21,.21,0xffefb9,5,.785);
          }else if(glint==='star'){
            px(gx,gy,.61,.21,white,4);
            px(gx,gy,.21,.59,white,5);
          }else if(glint==='line')px(gx,y+h*.7,.44,.2,white,5);
          else if(glint==='leaf')px(gx,gy,.42,.31,white,5,-.34);
          else px(gx,gy,.42,.39,white,5);
        }
        if(hungry&&k>.1){
          px(iris,y+h*.48,.84*k,.23,gold,6);
          px(iris,y+h*.48,.23,.89*k,gold,7);
        }
      }
      if(closed&&giggle&&smile>.8){
        for(const e of [-1,1])px(x,2.02+.36*e,1.61,.31,ink,5+e,e*d*.52);
      }else if(closed){
        const arch=calm?.18:round?.61:cat?.32:.42;
        for(const e of [-1,1])px(x+e*.52,2.03,1.24,.32,ink,5+e,-e*smile*arch);
      }else{
        const lid=bottom+opening-.08;
        if(round||soft){
          px(x,lid+lash*.42,round?1.62:1.83,lash,ink,8,tilt);
          px(x-.87*d,lid-.06-tilt*d,.44,.47,ink,9,tilt);
          px(x+.91*d,lid-.12+tilt*d,.52,round?.77:.62,ink,9,tilt);
          if(soft)px(x+1.07*d,lid+.16+tilt*d,.52,.21,ink,10,tilt+d*.32);
        }else{
          px(x-.06*d,lid+lash*.45,2.13,lash,ink,8,tilt);
          px(x+.96*d,lid+(calm?.09:-.05)+tilt*d,.52,calm?.51:.73,ink,9,tilt);
          if(cat||glint==='star')px(x+1.03*d,lid+.34+tilt*d,.62,.33,ink,10,tilt+d*.52);
          if(cat&&opening>.93)px(x+.82*d,bottom+.25,.4,.14,ink,8,.31*d);
        }
      }
      px(x+d*.42,.84,.88,.2,0xffb6ac);
      if((down||joy||hello)&&k>.15)px(x+d*.42,.81,.96,.32*k,0xff9b9c,1);
      if((bashful||giggle)&&k>.2)for(const e of [-1,1])px(x+d*.39+e*.2,.82,.1,.44*k,rose,2,-.33);
      if(near&&feel==='awkward'&&k>.28){
        const y=1.73-.58*beat;
        px(d*3.12,y,.37*k,.52*k,0x75cfff,10);
        px(d*3.12,y+.25*k,.16*k,.33*k,0xb0f2ff,11);
      }
    }
    const v=this.voice, gap=v*(.57+(joy?.21*k:0))+k*(wow?.32:think?.1:0);
    if(gap<.12){
      const rise=k*(bashful?.1:down||mad?-.87:dry||doubt||focused?-.4:proud?.16:0);
      for(const d of [-1,1])px(.128*d,.52,.325,.096,0xce666f,1+d,d*(.42+rise));
    }else{
      const w=.44+v*.47+k*(giggle?.47:joy||hello?.28:wow||doubt?-.18:0);
      px(0,.55,w,gap,0x9b3f55);
      if(gap>.31)px(0,.55-gap*.22,w*.76,gap*.42,0xff858b,1);
    }
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
  }
  // 对近 0.8 秒的头部角位移叠加欠阻尼弹簧响应。发根较硬，发梢响应更慢。
  function hair(t,index,age=0,sample,now,weight=1){
    let dx=0,dy=0,dz=0,tx=0,ty=0,tz=0,swing=0,last=now;
    for(let i=1;age>0&&i<=16;i++){
      const s=.05*i, prior=sample(Math.max(0,age-s));
      const x=(prior.x-last.x)*weight,y=(prior.y-last.y)*weight,z=(prior.z-last.z)*weight;
      const lag=s-.025;
      const root=Math.exp(-8*lag)*(Math.cos(16*lag)+.5*Math.sin(16*lag));
      const end=Math.exp(-5*lag)*(Math.cos(10*lag)+.5*Math.sin(10*lag));
      dx+=root*x;dy+=root*y;dz+=root*z;
      tx+=end*x;ty+=end*y;tz+=end*z;
      swing+=end*((prior.tilt||0)-(last.tilt||0))*weight;
      if(age<=s)break;
      last=prior;
    }
    const {x,z}=p.head.rotation, phase=1.74*index+t*2.62;
    const limit=(value,max)=>max*Math.tanh(value/max);
    for(const d of [-1,1]){
      const lock=d>0?p.lockA:p.lockB,tip=d>0?p.tipA:p.tipB;
      const wind=Math.sin(phase+d*.81), flow=T.MathUtils.clamp(tip.userData.length/4,.53,1.13);
      lock.rotation.set(limit(-.49*x+.54*dx+.42*d*dy+.028*wind,.21),.47*dy,
        limit(-.5*z+.66*dz+.28*dy+d*.03+.02*wind,.21));
      tip.rotation.set(limit(-.24*x+.75*tx+.48*d*ty+.05*wind,.26),.34*ty,
        limit(-.28*z+.71*tz+.48*ty+.049*Math.sin(phase-.84+d*.7),.27));
      tip.rotation.x=(tip.rotation.x+.22*Math.max(0,d*swing))*flow;
      tip.rotation.z*=flow;
      const ear=d>0?p.tailL:p.tailR;
      if(ear)ear.rotation.y=ear.userData.flex*limit(.44*ty+.17*tx+.034*wind,.14);
      const tassel=d>0?p.tasselA:p.tasselB;
      if(tassel){
        const sway=T.MathUtils.clamp(tassel.userData.length/4,.45,1);
        tassel.rotation.set(limit(-x+sway*(tx+d*ty),.28),0,limit(-z+sway*(tz+ty+.031*wind),.35));
      }
      const fringe=d>0?p.fringeA:p.fringeB;
      if(fringe)fringe.rotation.set(limit(-.26*x+.28*tx,.12),0,limit(-.32*z+.26*tz,.15));
    }
    p.hairback.rotation.set(limit(-.45*x+.53*dx+.022*Math.sin(phase),.15),
      limit(dy+.32*ty,.24),limit(-.4*z+.64*dz-.33*ty,.18));
    if(p.curl)p.curl.rotation.set(.5*tx,.44*ty,limit(-.65*z+tz+.6*ty+.078*Math.sin(phase*1.5),.32));
    if(p.tail){
      const kind=p.tail.userData.kind;
      const flick=kind==='whale'?.13*Math.sin(phase*.68):kind==='cat'?.16*Math.sin(phase*1.18):.08*Math.sin(phase);
      p.tail.rotation.z=limit(.76*tz+.67*ty+flick,.29);
    }
  }
  // 肩、肘、手腕换算到头部坐标。在键鼠解算之后做接触修正，不依赖上一次渲染的姿势。
  const inverse=new T.Quaternion(), shoulder=new T.Vector3(), elbow=new T.Vector3(), wrist=new T.Vector3();
  const strand=new T.Vector3(), segment=new T.Line3(), nearest=new T.Vector3();
  function contact(){
    inverse.copy(p.head.quaternion).invert();
    const local=v=>v.sub(p.head.position).applyQuaternion(inverse).divideScalar(p.head.scale.x);
    const pressure=(a,b,point,radius)=>{
      segment.set(a,b).closestPointToPoint(point,true,nearest);
      return 1-T.MathUtils.smoothstep(nearest.distanceTo(point),1,radius);
    };
    for(const d of [-1,1]){
      const arm=d>0?p.armA:p.armB, joint=d>0?p.elbowA:p.elbowB;
      const lock=d>0?p.lockA:p.lockB, tip=d>0?p.tipA:p.tipB;
      lock.position.z=lock.userData.restZ;
      const length=tip.userData.length, flow=T.MathUtils.clamp(length/3.6,.48,1);
      shoulder.copy(arm.position);
      elbow.copy(joint.position).applyQuaternion(arm.quaternion).add(shoulder);
      wrist.set(0,-5.2*arm.foreLength/6,0).applyQuaternion(joint.quaternion).applyQuaternion(arm.quaternion).add(elbow);
      local(shoulder);local(elbow);local(wrist);
      // 鬓发被上臂推向肩外，袖口抬高时发梢顺势滑到臂后。
      strand.copy(tip.position).applyQuaternion(lock.quaternion).add(lock.position);
      const touch=pressure(shoulder,elbow,strand,4.6);
      const lift=T.MathUtils.smoothstep(elbow.y-shoulder.y,-3.8,.2);
      const push=pressure(elbow,wrist,strand,5.4);
      const back=(.22*touch+.35*lift+.19*push)*flow;
      const out=(.27*touch+.09*push)*flow;
      // 贴着太阳穴往后滑，避免发束只能向两边翘起。转头会改变左右肩相对发根的位置。
      lock.position.z-=flow*Math.min(1.28,.45*touch+.48*lift+.41*push+Math.max(0,-shoulder.z)*.32);
      lock.rotation.x+=back;
      lock.rotation.z+=d*out;
      tip.rotation.x-=.78*back;
      tip.rotation.z-=d*.75*out;
      strand.set(0,-length*.74,0).applyQuaternion(tip.quaternion).add(tip.position).applyQuaternion(lock.quaternion).add(lock.position);
      tip.rotation.x+=flow*.56*pressure(shoulder,elbow,strand,4.45);
      const tassel=d>0?p.tasselA:p.tasselB;
      if(tassel){
        strand.copy(tassel.position);strand.y-=.79*tassel.userData.length;
        tassel.rotation.x+=.5*pressure(elbow,wrist,strand,4.8);
      }
      const fringe=d>0?p.fringeA:p.fringeB;
      if(fringe){
        strand.copy(fringe.position);strand.y-=.83*fringe.userData.length;
        const brush=pressure(elbow,wrist,strand,5.9);
        fringe.rotation.z+=d*.16*brush;
        fringe.rotation.x+=.98*brush;
      }
    }
  }
  return {mesh,pose,hair,contact,look:0,lookY:0,voice:0,blink:0};
}
