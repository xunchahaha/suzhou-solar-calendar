// 在合并材质前的默认模型上执行。输入、包围盒、定位点均为房间坐标（米）。
import {Box3, BufferGeometry, DoubleSide, Line3, Matrix4, Ray, Vector3} from 'three';
import {MeshBVH} from 'three-mesh-bvh';

const EPS=1e-6, EDGE=.0001, FLOOR=.001, GAP=.002, OVERLAP=.001;
const I=new Matrix4(), axes=['x','y','z'];
const mm=d=>+(d*1000).toFixed(2);
const coords=v=>v.toArray().map(x=>+x.toFixed(5));
const bounds=b=>[...coords(b.min),...coords(b.max)];
const label=a=>'#'+a.id+' '+a.zone+'·'+a.name;
const fixtures=new Set(['墙挂','悬吊','建筑']);
const layers=new Set(['room','lower','garden']);

// 对真实顶点施加层级变换。变换原几何的局部包围盒会高估斜杆、盆栽等物件的范围。
function partOf(mesh,zone,index) {
  const box=new Box3(), p=new Vector3(), g=mesh.geometry, attr=g.attributes.position;
  for(let i=0;i<attr.count;i++)box.expandByPoint(p.fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld));
  const faces=(g.index||attr).count/3;
  return {mesh,box,faces,zone,index};
}

// 按需建立独立的世界坐标树。MeshBVH 会重排索引，不能在渲染器共用的原几何上操作。
function tree(part) {
  if(part.bvh)return part.bvh;
  const g=new BufferGeometry(), src=part.mesh.geometry;
  g.setAttribute('position',src.attributes.position.clone().applyMatrix4(part.mesh.matrixWorld));
  if(src.index)g.setIndex(src.index.clone());
  g.boundingBox=part.box;
  g.boundsTree=part.bvh=new MeshBVH(g);
  return part.bvh;
}

function boxGap(a,b) {
  const x=Math.max(0,a.min.x-b.max.x,b.min.x-a.max.x);
  const y=Math.max(0,a.min.y-b.max.y,b.min.y-a.max.y);
  const z=Math.max(0,a.min.z-b.max.z,b.min.z-a.max.z);
  return Math.sqrt(x*x+y*y+z*z);
}

// 支承必须有实物面接近。用包围盒间距作为下界，绝不以架子的外包络充当层板。
function nearest(parts,others) {
  const pairs=[];
  let min=Infinity, best=null;
  for(const a of parts)for(const b of others){
    const d=boxGap(a.box,b.box);
    if(d<min){min=d;best={a,b}}
    if(d<=GAP+EPS)pairs.push({a,b});
  }
  if(!best)return null;
  let result=null;
  function probe({a,b}){
    const limit=result?.distance??Infinity;
    if(boxGap(a.box,b.box)>=limit)return;
    const t=tree(a),u=tree(b);
    if(a.box.intersectsBox(b.box)&&t.bvhcast(u,I,{intersectsTriangles:(x,y)=>x.intersectsTriangle(y)})){
      result={distance:0,part:b};
      return;
    }
    const hit=t.closestPointToGeometry(u.geometry,I,{},null,EPS,limit);
    if(hit)result={distance:hit.distance,point:hit.point,part:b};
  }
  for(const pair of pairs){
    probe(pair);
    if(result?.distance<=EPS)return result;
  }
  if(result?.distance<=GAP+EPS)return result;
  if(min>GAP+EPS)probe(best);
  // 只有确认脱离时才扩大搜索，以报告真实间距。
  for(const a of parts)for(const b of others){
    if(boxGap(a.box,b.box)>GAP+EPS)probe({a,b});
  }
  return result;
}

function overlaps(a,b){
  for(const axis of axes){
    if(Math.min(a.max[axis],b.max[axis])-Math.max(a.min[axis],b.min[axis])<=OVERLAP+EPS)return false;
  }
  return true;
}

// 穿透深度取两个实体公共部分内实测到的内切球直径。它是局部厚度的下限，
// 并非分离两个非凸物体所需的最小平移量。用双向射线的奇偶性排除空腔和贴面。
const line=new Ray(), dir=new Vector3(.37139,.71267,.59923).normalize();
function oddHits(bvh,p,sign){
  line.origin.copy(p);
  line.direction.copy(dir).multiplyScalar(sign);
  const hits=bvh.raycast(line,DoubleSide);
  if(hits.length<2)return hits.length===1;
  hits.sort((a,b)=>a.distance-b.distance);
  let count=0,last=-Infinity;
  for(const {distance} of hits)if(distance-last>EPS){count++;last=distance}
  return count%2===1;
}

function innerRadius(t,p,threshold) {
  if(!oddHits(t,p,1)||!oddHits(t,p,-1))return 0;
  const hit=t.closestPointToPoint(p,{},threshold);
  return hit?.distance??0;
}

function penetration(a,b) {
  const t=tree(a), u=tree(b);
  const box=a.box.clone().intersect(b.box);
  const center=box.getCenter(new Vector3());
  const size=box.getSize(new Vector3());
  const cap=Math.min(size.x,size.y,size.z);
  const r=(OVERLAP+EPS)/2;
  let best=null;
  function sample(p){
    if(!box.containsPoint(p))return;
    const threshold=best?best.depth/2:r;
    const first=innerRadius(t,p,threshold);
    if(first<=threshold)return;
    const second=innerRadius(u,p,threshold);
    if(second>threshold)best={point:p.clone(),depth:2*Math.min(first,second)};
  }
  sample(center);
  if(best?.depth>=cap-EPS)return best;

  // 三角面相交时从交线向两侧法向的角平分线取样。相切、共面和空腔均不会产生实心交叠。
  const edge=new Line3(), mid=new Vector3(), normal=new Vector3(), other=new Vector3();
  const point=new Vector3(), intersections=new Box3();
  let tested=0;
  t.bvhcast(u,I,{intersectsTriangles(l,h){
    if(!l.intersectsTriangle(h,edge,true)||edge.distanceSq()<EPS*EPS)return false;
    intersections.expandByPoint(edge.start).expandByPoint(edge.end);
    edge.getCenter(mid);
    l.getNormal(normal);h.getNormal(other);
    const s=1+normal.dot(other);
    if(s>1e-7&&(!best||tested<8)){
      normal.add(other).multiplyScalar((r+EPS)/s);
      sample(point.copy(mid).sub(normal));
      if(!best)sample(point.copy(mid).add(normal));
      tested++;
    }
    return best?.depth>=cap-EPS;
  }});
  if(!intersections.isEmpty()){
    const c=intersections.getCenter(mid);
    sample(c);
    sample(point.copy(c).lerp(center,.5));
  }
  // 单件完全没入另一实体时没有交线，且中空或弯曲小件的几何中心可能在其外。
  if(!best&&(a.box.containsBox(b.box)||b.box.containsBox(a.box))){
    const g=(a.box.containsBox(b.box)?u:t).geometry;
    const pos=g.attributes.position,idx=g.index, step=Math.max(1,Math.floor(idx.count/72));
    const va=new Vector3(),vb=new Vector3(),vc=new Vector3();
    for(let i=0;!best&&i<idx.count;i+=step*3){
      va.fromBufferAttribute(pos,idx.getX(i));
      vb.fromBufferAttribute(pos,idx.getX(i+1));
      vc.fromBufferAttribute(pos,idx.getX(i+2));
      mid.copy(va).add(vb).add(vc).multiplyScalar(1/3);
      normal.subVectors(vb,va).cross(vc.sub(va)).setLength(r+EPS);
      sample(point.copy(mid).sub(normal));
      if(!best)sample(point.copy(mid).add(normal));
    }
  }
  // 交线附近的首次命中只证明超过容差。沿最近面的内法线提高厚度下界，便于定位。
  for(let i=0;best&&best.depth<cap-EPS&&i<14;i++){
    const {point:p,depth}=best;
    const f=t.closestPointToPoint(p),g=u.closestPointToPoint(p);
    if(f.distance>g.distance*1.1)normal.subVectors(p,g.point);
    else if(g.distance>f.distance*1.1)normal.subVectors(p,f.point);
    else normal.subVectors(p,f.point).add(other.subVectors(p,g.point));
    sample(point.copy(p).add(normal.setLength(depth*.5)));
    if(best.depth===depth)sample(point.copy(p).add(normal.multiplyScalar(.25)));
    if(best.depth===depth)break;
  }
  return best;
}

function collect(root,report){
  const byId=new Map(), entries=[], construction=[];
  root.updateWorldMatrix(true,true);
  function visit(obj,zone,owner){
    const data=obj.userData;
    if(data.zone){
      zone={name:data.zone,layer:data.layer,count:0,faces:0,bounds:data.bounds};
      report.zones.push(zone);
      owner=null;
    }
    if(data.item){
      if(!zone||!layers.has(zone.layer)){
        report.errors.push('陈设未归入有效分区 · '+data.item);
        return;
      }
      owner={id:entries.length+1,name:data.item,zone:zone.name,layer:zone.layer,area:zone,
        faces:0,box:new Box3(),parts:[],ref:data.support};
      entries.push(owner);
      byId.set(obj.uuid,owner);
    }
    if(obj.isMesh&&obj.geometry.attributes.position){
      const part=partOf(obj,zone,owner?owner.parts.length+1:construction.length+1);
      if(zone)zone.faces+=part.faces;
      report.faces+=part.faces;
      if(!part.faces||!part.box.min.toArray().concat(part.box.max.toArray()).every(Number.isFinite)){
        report.errors.push('空网格或无效顶点 · '+(owner?label(owner):zone?.name||obj.name));
      }else if(owner){
        owner.parts.push(part);
        owner.box.union(part.box);
        owner.faces+=part.faces;
      }else if(zone)construction.push(part);
    }
    for(const child of obj.children)visit(child,zone,owner);
  }
  visit(root,null,null);
  const items=[];
  for(const a of entries){
    if(!a.faces){report.errors.push('无独立几何 · '+label(a));continue}
    a.area.count++;
    a.base=a.layer==='room'?0:-3.2;
    a.supporter=byId.get(a.ref);
    if(a.supporter){
      const seen=new Set([a]);
      for(let b=a.supporter;b;b=byId.get(b.ref)){
        if(seen.has(b)){report.errors.push('循环支承 · '+label(a));break}
        seen.add(b);
      }
    }
    const {id,name,zone,layer,faces}=a;
    const support=a.supporter?'#'+a.supporter.id+' '+a.supporter.name:a.ref;
    a.row={id,name,zone,layer,faces,bounds:bounds(a.box),support};
    report.items.push(a.row);
    items.push(a);
    if(layer==='room')report.room++;else report.gardenLower++;
  }
  return {items,construction};
}

function placement(a,corridor,report) {
  const region=a.area.bounds;
  if(!region||region.length!==6)report.errors.push('分区缺少范围 · '+a.zone);
  else {
    const sides=[];
    for(let i=0;i<3;i++){
      const low=region[i]-a.box.min[axes[i]],high=a.box.max[axes[i]]-region[i+3];
      if(low>EDGE+EPS)sides.push('西南下'[i]+mm(low)+' mm');
      if(high>EDGE+EPS)sides.push('东北上'[i]+mm(high)+' mm');
    }
    if(sides.length)report.errors.push('越区 · '+label(a)+' · '+sides.join('、'));
  }
  const floor=a.box.min.z-a.base;
  if(floor < -FLOOR-EPS)report.errors.push('低于地面 · '+label(a)+' · '+mm(-floor)+' mm');
  if(a.ref==='地面'&&floor>GAP+EPS)report.errors.push('悬空 · '+label(a)+' · 离地 '+mm(floor)+' mm');
  if(a.box.intersectsBox(corridor)&&a.parts.some(m=>m.box.intersectsBox(corridor)&&tree(m).intersectsBox(corridor,I))){
    report.errors.push('侵入铜线走廊 · '+label(a)+' · 范围 '+bounds(a.box).join(', '));
  }
}

function waterCheck(a,water,report){
  const center=a.box.getCenter(new Vector3());
  const down=new Ray(new Vector3(),new Vector3(0,0,-1));
  for(const {vessel,surface} of water){
    const b=surface.box,z=b.max.z;
    if(a.box.min.z<vessel.box.min.z-FLOOR||a.box.min.z>z+GAP+EPS)continue;
    if(a.ref==='水中'?a.box.max.z>z+GAP+EPS:a.box.max.z<z-GAP-EPS)continue;
    const inPool=(x,y)=>{
      down.origin.set(x,y,z+.01);
      return !!tree(surface).raycastFirst(down,DoubleSide);
    };
    if(!inPool(center.x,center.y))continue;
    // 从实物顶点垂直投射到有标记的水面网格，检查水中物体，允许水面外伸的花瓣。
    const p=new Vector3();
    const inside=a.parts.every(({mesh})=>{
      const v=mesh.geometry.attributes.position;
      for(let i=0;i<v.count;i++){
        p.fromBufferAttribute(v,i).applyMatrix4(mesh.matrixWorld);
        if(p.z<=z+GAP&&!inPool(p.x,p.y))return false;
      }
      return true;
    });
    if(!inside)continue;
    a.row.support=a.ref+' · #'+vessel.id+' '+vessel.name;
    return;
  }
  report.errors.push('脱离水域 · '+label(a)+' · '+a.ref);
}

function supportCheck(a,construction,ground,water,report) {
  if(a.ref==='水面'||a.ref==='水中')return waterCheck(a,water,report);
  let candidates,parts=a.parts;
  if(a.ref==='地面'){
    // 楼梯洞口处 z=0 不代表有砖。独立分区没有铺地时，仍由 placement 校核标高。
    candidates=ground[a.layer];
    if(!candidates.length||a.box.min.z>a.base+GAP+EPS||a.box.min.z<a.base-FLOOR-EPS)return;
    parts=parts.filter(m=>m.box.min.z<=a.base+GAP+EPS);
  }else if(a.ref==='悬吊'){
    parts=parts.filter(m=>m.box.max.z>=a.box.max.z-GAP-EPS);
    candidates=construction.filter(m=>m.box.max.z>=a.box.max.z-GAP-EPS);
  }else if(fixtures.has(a.ref))candidates=construction;
  else if(a.supporter)candidates=a.supporter.parts;
  else {report.errors.push('无有效支承物 · '+label(a));return}
  const contact=nearest(parts,candidates);
  if(contact)a.row.gapMm=mm(contact.distance);
  if(!contact||contact.distance>GAP+EPS){
    report.errors.push('悬空 · '+label(a)+' → '+a.row.support+' · '+
      (contact?'最小间隙 '+mm(contact.distance)+' mm，近点 '+coords(contact.point).join(', '):'无支承网格'));
  }
}

// 另行列出建筑接合位置，供检查安装件、柱脚、墙体、铺地等，避免把紧固点计为两件陈设。
function structureCheck(a,construction,report){
  const found=new Map();
  for(const n of construction){
    if(!overlaps(a.box,n.box))continue;
    for(const m of a.parts){
      if(!overlaps(m.box,n.box))continue;
      const hit=penetration(m,n);
      if(!hit)continue;
      const zone=n.zone.name;
      const current=found.get(zone);
      if(!current||current.depthMm<mm(hit.depth)){
        found.set(zone,{a:a.id,item:a.name,zone,meshA:m.index,meshB:n.index,
          material:n.mesh.material?.name,depthMm:mm(hit.depth),at:coords(hit.point)});
      }
    }
  }
  report.structure.push(...found.values());
}

function collide(a,b,report){
  if(!overlaps(a.box,b.box))return;
  report.checkedPairs++;
  let best=null;
  for(const m of a.parts)for(const n of b.parts){
    if(!overlaps(m.box,n.box))continue;
    report.checkedMeshes++;
    const hit=penetration(m,n);
    if(hit&&(!best||hit.depth>best.depth))best={...hit,m:m.index,n:n.index};
  }
  if(!best)return;
  const detail={a:a.id,b:b.id,meshA:best.m,meshB:best.n,depthMm:mm(best.depth),at:coords(best.point)};
  report.collisions.push(detail);
  report.errors.push('穿插 · '+label(a)+' ↔ '+label(b)+' · 局部厚度 ≥ '+detail.depthMm+
    ' mm，位置 '+detail.at.join(', ')+'，网格 '+best.m+'/'+best.n);
}

// quick 仅作清单和范围预览。单个分区开发时可用 minimums:false，完整自检默认验证件数。
export function audit(root,plan,{quick=false,minimums=true}={}){
  const report={items:[],zones:[],room:0,gardenLower:0,faces:0,errors:[],collisions:[],structure:[],
    checkedPairs:0,checkedMeshes:0,quick,toleranceMm:{zone:mm(EDGE),floor:mm(FLOOR),gap:mm(GAP),overlap:mm(OVERLAP)}};
  const {items,construction}=collect(root,report);
  const {x=2,d=6,ridge=4.6}=plan?.p||{};
  const corridor=new Box3(new Vector3(x-.38+EDGE,.6+EDGE,0),new Vector3(x+.38-EDGE,d+EDGE,ridge));
  for(const a of items)placement(a,corridor,report);
  if(minimums){
    if(report.room<170)report.errors.push('茶室陈设不足 170 件 · 实有 '+report.room+' 件');
    if(report.gardenLower<60)report.errors.push('天井及楼下陈设不足 60 件 · 实有 '+report.gardenLower+' 件');
  }
  if(!quick){
    const water=[];
    for(const vessel of items)for(const surface of vessel.parts){
      if(surface.mesh.userData.water)water.push({vessel,surface});
    }
    const floorParts=(layer,h)=>construction.filter(m=>m.zone.layer===layer&&
      Math.abs(m.box.max.z-h)<EPS&&m.box.min.z<h-EPS);
    const ground={room:floorParts('frame',0),lower:floorParts('lower',-3.2),garden:floorParts('garden',-3.2)};
    for(const a of items){
      supportCheck(a,construction,ground,water,report);
      structureCheck(a,construction,report);
    }
    for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++)collide(items[i],items[j],report);
  }
  return report;
}
