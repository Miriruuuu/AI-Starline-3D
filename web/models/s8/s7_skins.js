// 舞台和模型仓库共用 S8 骨架。旧卡的模型编号在目录层转换。
import { resolveModel } from './cast-models.mjs';
import { createGemini } from './s8_gemini.js';
import { createPlayer } from './s8_cast.js';
import { wardrobe } from './s8_wardrobe.js';

// 同一组方块合批，发饰只写一次，五官逐帧更新。
function blocks(T,parent,n,name){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.9}),n);
  mesh.name=name;mesh.frustumCulled=false;parent.add(mesh);
  const tile=new T.Object3D(),color=new T.Color();
  function put(x,y,z,w,h,d,c,angle=0){
    if(mesh.count>=n)throw new Error(name+' 超出方块容量 '+n);
    tile.position.set(x,y,z);tile.scale.set(w,h,d);tile.rotation.z=angle;
    tile.updateMatrix();
    mesh.setMatrixAt(mesh.count,tile.matrix);mesh.setColorAt(mesh.count++,color.set(c));
  }
  mesh.count=0;
  return {mesh,put};
}

export function disposeSkin(skin){
  const resources=new Set();
  skin.mesh.removeFromParent();
  skin.mesh.traverse(o=>{
    if(!o.isMesh)return;
    if(o.isInstancedMesh)o.dispose();
    resources.add(o.geometry);
    for(const material of [].concat(o.material)){
      resources.add(material);
      if(material.map)resources.add(material.map);
    }
  });
  for(const resource of resources)resource.dispose();
}

export async function createSkin(T,slot,modelId){
  const model=resolveModel(slot,modelId,globalThis.S7Replay?.relay);
  if(!model)throw new Error('未登记的角色模型 '+(modelId||slot));
  const id=model.key;
  const mesh=new T.Group(),pieces={};
  function part(name,parent,x,y,z){
    const p=new T.Group();p.name=name;p.position.set(x,y,z);parent.add(p);
    pieces[name]=p;return p;
  }
  const body=part('body',mesh,0,0,0);
  part('head',body,0,12,0);
  const build=id==='gemini'?createGemini:createPlayer;
  const detail=build(T,mesh,pieces,part,blocks,id,wardrobe[id]);
  const seat=.235,headY=seat+new T.Box3().setFromObject(mesh).max.y;
  return {mesh,pieces,seat,headY,detail,key:id};
}
