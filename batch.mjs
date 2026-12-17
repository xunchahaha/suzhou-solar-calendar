// Static batches: one indexed draw for each compatible surface in each zone.
// Per-vertex finish/roughness + object-space grain, and triangle provenance for picking.
import * as T from 'three';
import {acceleratedRaycast,MeshBVH,CENTER} from 'three-mesh-bvh';
const layerId={shell:0,frame:1,room:1,garden:2,lower:3,metal:1,table:4};
const v=new T.Vector3(),n=new T.Vector3(),normal=new T.Matrix3();
export function batch(zone,make){
 zone.updateWorldMatrix(true,true);
 const group=new T.Group(),sets=new Map();
 group.name=zone.name;group.userData={...zone.userData};
 zone.traverse(o=>{
  if(!o.isMesh||!o.geometry.attributes.position)return;
  const mats=Array.isArray(o.material)?o.material:[o.material],g=o.geometry;
  if(!g.attributes.normal)g.computeVertexNormals();
  const ranges=mats.length>1?g.groups:[{start:0,count:g.index?.count??g.attributes.position.count,materialIndex:0}];
  for(const r of ranges){
   const a=mats[r.materialIndex];if(!a||!r.count)continue;
   const animated=a.name==='fire'||a.name==='lamp'||a.name?.startsWith('maple')||a.userData?.seasonal;
   const key=[a.map?.uuid||'',a.transparent,a.opacity,a.alphaTest,animated?a.uuid:'',a.emissive?.getHex(),a.emissiveIntensity,a.depthWrite,a.visible===false,a.polygonOffset].join(':');
   if(!sets.has(key))sets.set(key,{a,list:[],vc:0,ic:0});
   const set=sets.get(key);
   set.list.push({o,a,g,r});set.vc+=g.attributes.position.count;set.ic+=r.count;
  }
 });
 for(const {a,list,vc,ic} of sets.values()){
  const pos=new Float32Array(vc*3),nor=new Float32Array(vc*3),uv=new Float32Array(vc*2),tint=new Float32Array(vc*3);
  const finish=new Float32Array(vc*3),fiber=new Float32Array(vc*2);
  const idx=vc>=65535?new Uint32Array(ic):new Uint16Array(ic);
  const parts=[];
  let f=0,b=0;
  for(const {o,a,g,r} of list){
   const p=g.attributes.position,h=g.attributes.normal,u=g.attributes.uv,col=a.color||new T.Color(1,1,1),vcAttr=g.attributes.color;
   normal.getNormalMatrix(o.matrixWorld);
   const ax=o.userData.axis??2,kind=a.userData.kind||0;
   const off=(b%317)*.17;
   for(let j=0;j<p.count;j++){
    const offset=(j+b)*3,at=(j+b)*2;
    v.fromBufferAttribute(p,j);
    fiber[at]=v.getComponent(ax)+off;
    fiber[at+1]=v.getComponent((ax+1)%3)+v.getComponent((ax+2)%3)*.923+off*.38;
    v.applyMatrix4(o.matrixWorld).toArray(pos,offset);n.fromBufferAttribute(h,j).applyNormalMatrix(normal).toArray(nor,offset);
    if(u){uv[at]=u.getX(j);uv[at+1]=u.getY(j)}
    tint[offset]=col.r;tint[offset+1]=col.g;tint[offset+2]=col.b;
    if(vcAttr&&a.vertexColors){tint[offset]*=vcAttr.getX(j);tint[offset+1]*=vcAttr.getY(j);tint[offset+2]*=vcAttr.getZ(j)}
    finish[offset]=a.roughness??.62;finish[offset+1]=a.metalness||0;finish[offset+2]=kind;
   }
   for(let l=r.start;l<r.start+r.count;l++)idx[f++]=b+(g.index?g.index.getX(l):l);
   let ancestor=o;while(ancestor&&!ancestor.userData.item)ancestor=ancestor.parent;
   parts.push([f/3,ancestor?.name||o.name||zone.name]);b+=p.count;
  }
  const g=new T.BufferGeometry();for(const [key,data,d] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['tint',tint,3],['finish',finish,3],['fiber',fiber,2]])g.setAttribute(key,new T.BufferAttribute(data,d));
  g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingBox();g.computeBoundingSphere();
  const obj=new T.Mesh(g,make(a,layerId[zone.userData.layer]??0));obj.userData={parts,source:a,base:a.color?.clone()};
  obj.name=zone.name;obj.visible=a.visible;obj.renderOrder=a.transparent?1:0;
  group.add(obj)
 }
 return group;
}
export function release(group){
 group.removeFromParent();group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();o.material.uniforms?.mapImage?.value?.dispose()}})
}
export function firstHit(scene,origin,dir,filter=()=>true){
 const caster=new T.Raycaster(origin,dir,.00003,25),out=[];
 const box=new T.Box3();const pt=new T.Vector3();
 for(const group of scene.children){
  if(!group.visible||!filter(group)||group.userData.layer==='table') continue;
  for(const obj of group.children){
   if(!obj.visible||obj.material.transparent&&!obj.material.depthWrite)continue;
   const g=obj.geometry;
   box.copy(g.boundingBox).applyMatrix4(obj.matrixWorld);
   if(!caster.ray.intersectBox(box,pt))continue;
   if(g.index.count>13000&&!g.boundsTree){
     g.boundsTree=new MeshBVH(g,{strategy:CENTER,indirect:true,maxLeafTris:12});obj.raycast=acceleratedRaycast;
   }
   caster.firstHitOnly=true;
   obj.raycast(caster,out)
  }
 }
 out.sort((a,b)=>a.distance-b.distance);
 const hit=out[0]; if(!hit)return null;
 const o=hit.object;
 hit.name=o.userData.parts.find(v=>v[0]>hit.faceIndex)?.[1]||o.name;
 return hit;
}
