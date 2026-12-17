import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const palette={
 wood:['#753f24',.42,0,1],oak:['#a4683d',.43,0,1],pale:['#dbaf7c',.52,0,1],blackwood:['#492818',.38,0,1],
 bamboo:['#d2984c',.5,0,1],cane:['#c8a371',.66,0,4],brass:['#de9e48',.31,.77,5],bronze:['#63725a',.52,.6,3],
 iron:['#424340',.42,.75,3],silver:['#b5b6b3',.3,.84,5],paper:['#f4e5c9',.78,0,4],wall:['#fff8e7',.93,0,2],
 cut:['#362f2b',.78,0,7],tile:['#525861',.6,0,3],brick:['#9fa29c',.42,0,6],stone:['#b4afa2',.78,0,3],rock:['#69685e',.89,0,3],
 jade:['#9ebe9a',.26],celadon:['#9dc3b4',.2],white:['#fff8ed',.2],blue:['#244876',.32],clay:['#994520',.76,0,3],
 red:['#ad3221',.42],cloth:['#e8d8b8',.88,0,4],green:['#709145',.7],tea:['#b96017',.21],gold:['#ebb659',.23,.84,5],
 charcoal:['#332e2b',.8,0,3],ivory:['#ffefd4',.49],figure:['#fffdf4',.69]
};
const zero=[0,0,0],up=new T.Vector3(0,0,1);
function vec(p){return new T.Vector3(...p)}
function place(parent,o,pos=zero,rot=zero){o.position.fromArray(pos);o.rotation.set(rot[0]??0,rot[1]??0,rot[2]??0);parent.add(o);return o}
export function kit(root=new T.Group()){
 let seed=527;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const cache=new Map(),geoCache=new Map();
 function mat(color,opts){
   if(color?.isMaterial)return color;
   if(!opts&&cache.has(color))return cache.get(color);
   const [c,r=.55,m=0,id=0]=palette[color]||[color];
   const a=new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,...opts});
   a.userData.kind=id;
   if(!opts){cache.set(color,a);a.name=String(color)}
   return a;
 }
 function tex(w,h,draw){
  const c=document.createElement('canvas'); c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const a=new T.CanvasTexture(c);a.colorSpace=T.SRGBColorSpace;a.anisotropy=8;return a;
 }
 function group(parent,pos,rot){return place(parent,new T.Group(),pos,rot)}
 function zone(name,bounds,layer='room'){
  const g=group(root);g.name=name;g.userData={zone:name,layer,bounds};return g;
 }
 function item(parent,name,pos,support='地面'){
  const g=group(parent,pos);g.name=name;g.userData={item:name,support:support?.uuid||support};return g;
 }
 function mesh(parent,material,geometry,pos,rot){
  const obj=new T.Mesh(geometry,Array.isArray(material)?material.map(m=>mat(m)):mat(material));
  obj.castShadow=obj.receiveShadow=true;
  return place(parent,obj,pos,rot)
 }
 function reuse(key,fn){let g=geoCache.get(key);if(!g){g=fn();geoCache.set(key,g)}return g}
 function box(p,m,c,d,b=.005,r){
  b=Math.min(b,Math.min(...d)*.45);
  const g=reuse('b'+[...d,b],()=>b>0?new RoundedBoxGeometry(...d,1,b):new T.BoxGeometry(...d));
  const a=mesh(p,m,g,c,r);a.userData.axis=d.indexOf(Math.max(...d));return a;
 }
 function cyl(p,m,c,r,h,n=24,rot,top=r){
  return mesh(p,m,reuse('c'+[r,h,n,top],()=>new T.CylinderGeometry(top,r,h,n).rotateX(Math.PI/2)),c,rot)
 }
 function ball(p,m,c,d,r,n=16){
  const o=mesh(p,m,reuse('s'+n,()=>new T.SphereGeometry(1,n,Math.max(4,Math.round(n*.64)))),c,r);
  o.scale.fromArray(d);return o;
 }
 function ring(p,m,c,R,r,rot,n=32){
  return mesh(p,m,reuse('r'+[R,r,n],()=>new T.TorusGeometry(R,r,8,n)),c,rot)
 }
 function rod(p,m,a,b,r,t=r,n=10){
  const v=vec(b).sub(vec(a));
  const o=cyl(p,m,vec(a).lerp(vec(b),.5).toArray(),r,v.length(),n,zero,t);
  o.quaternion.setFromUnitVectors(up,v.normalize());return o;
 }
 function sweep(p,m,points,radii,n=16,sides=8){
  const path=new T.CatmullRomCurve3(points.map(vec)),g=new T.TubeGeometry(path,n,1,sides,false),v=g.attributes.position;
  for(let i=0;i<=n;i++){
    const f=path.getUtoTmapping(i/n),c=path.getPoint(f);
    const a=Array.isArray(radii)?f*(radii.length-1):0,j=Math.min(Math.floor(a),radii.length-2);
    const r=Array.isArray(radii)?T.MathUtils.lerp(radii[j],radii[j+1],a-j):radii;
    for(let l=0;l<=sides;l++){
     const k=i*(sides+1)+l;
     const t=new T.Vector3().fromBufferAttribute(v,k).sub(c).multiplyScalar(r).add(c);
     v.setXYZ(k,t.x,t.y,t.z);
    }
  }
  g.computeVertexNormals();return mesh(p,m,g);
 }
 function lathe(p,m,c,profile,n=32,t=0){
   const g=reuse('l'+[...profile.flat(),n,t],()=>{
    let a=profile.slice();
    if(t>0){
      const [r,h]=a.at(-1),b=a[0][1],l=Math.min(r*.45,t*.5);
      const inside=a.slice(0,-1).reverse().filter(v=>v[1]>b+t&&v[0]>t).map(([x,y])=>[x-t,y]);
      a=[[0,b],...a,[r-l,h+l],[r-2*l,h],...inside,[Math.max(a[0][0]-t,0),b+t],[0,b+t]];
    }
    return new T.LatheGeometry(a.map(q=>new T.Vector2(...q)),n).rotateX(Math.PI/2)
   });
   return mesh(p,m,g,c)
 }
 function label(p,m,c,w,h,face='up'){
  const z={east:Math.PI/2,south:0,north:Math.PI,west:-Math.PI/2};
  const a=mesh(p,m,reuse('p'+[w,h],()=>new T.PlaneGeometry(w,h)),c);
  if(face!=='up'){a.rotation.order='ZXY';a.rotation.z=z[face];a.rotation.x=Math.PI/2}
  return a
 }
 return {root,T,rand,group,zone,item,mesh,box,cyl,ball,ring,rod,sweep,lathe,mat,tex,label};
}

