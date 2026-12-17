import * as T from 'three';
import {vertex,fragment,postVert,postFrag,dustVertex,dustFragment} from './shaders.mjs';
import {batch,release,firstHit} from './batch.mjs';
import {disk,clamp,dot,intercept} from './sun.mjs';
import {kit} from './kit.mjs';
import {copper,track} from './calendar-model.mjs';
import * as House from './house.mjs';
import * as East from './east.mjs';
import * as West from './west.mjs';
import * as Garden from './garden.mjs';
import {audit} from './audit.mjs';
const V=(...a)=>new T.Vector3(...a),mx=()=>new T.Matrix4();
const depth=(w,h=w)=>new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType),minFilter:T.NearestFilter,magFilter:T.NearestFilter});
const ortho=d=>new T.OrthographicCamera(-d,d,d,-d,.00001,42);
const vec=(u,v)=>u.value.fromArray(v);
const txt=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);txt.needsUpdate=true;
function boundsOf(group){
  return new T.Box3().setFromObject(group)
}
function makePass(vert,frag,uniforms){
 return new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,depthTest:false,depthWrite:false});
}
export function theater(canvas,camera){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
 const scene=new T.Scene(),sky=new T.Scene(),air=new T.Scene();
 const depthMat=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});
 const main=depth(16),eyeDepth=depth(16),shadow=depth(3584),path=depth(512);
 main.samples=4;
 const skyDepth=depth(1536),hallDepth=depth(1024);
 const overhead=ortho(4);
 const windowDepth=[0,1,2,3].map(()=>depth(768));
 const sunCam=ortho(8),beamCam=ortho(.205),areaCam=new T.PerspectiveCamera(134,1,.028,18);
 const U={};
 for(const [key,value] of Object.entries({
  room:new T.Vector4(4,6,3.2,4.6),head:V(),sun:V(),H:V(),focus:V(),inside:0,nearSpot:0,diam:30,slope:.4667,solarRadius:disk,daylight:1,
  lit:1,airLength:5,airWide:0,runtime:0,invVP:mx(),sunProj:mx(),beamProj:mx(),screen:new T.Vector2(),visibleDepth:main.depthTexture,
  fromAbove:skyDepth.depthTexture,fromHall:hallDepth.depthTexture,aboveProj:mx(),sunlight:shadow.depthTexture,lightPath:path.depthTexture,cameraDepth:eyeDepth.depthTexture,renderedImage:main.texture,
  originSmoke:V(),originSteam:V(),fire:V(),lamps:[V(),V(),V()],flame:1,blank:0,baseBox:new T.Vector4(),floorZ:-3.68
 }))U[key]={value};
 for(let i=0;i<4;i++){U['area'+i]={value:mx()};U['soft'+i]={value:windowDepth[i].depthTexture}}
 const screenQuad=new T.Mesh(new T.PlaneGeometry(2,2),makePass(postVert,postFrag,U));
 screenQuad.frustumCulled=false;sky.add(screenQuad);
 const motes=new T.BufferGeometry();
 const random=kit().rand;
 let pts=[],seeds=[];
 for(let i=0;i<4900;i++){pts.push(i<3700?0:i<4300?1:2,0,0);seeds.push(random(),random(),random())}
 motes.setAttribute('position',new T.Float32BufferAttribute(pts,3));motes.setAttribute('seed',new T.Float32BufferAttribute(seeds,3));
 const dust=new T.Points(motes,new T.ShaderMaterial({uniforms:U,vertexShader:dustVertex,fragmentShader:dustFragment,transparent:true,depthTest:false,depthWrite:false}));
 dust.frustumCulled=false;air.add(dust);
 function surface(a,level){
   const s=a.map;
   if(s)s.updateMatrix();
   const transform=mx();if(s)transform.setFromMatrix3(s.matrix);
   const v={...U,layer:{value:level},mapped:{value:s?1:0},testAlpha:{value:a.alphaTest||0},mapImage:{value:s||txt},alpha:{value:a.opacity??1},uvMatrix:{value:transform},
    emit:{value:a.emissive?.clone().multiplyScalar(a.name==='lamp'?1:a.emissiveIntensity??1)||new T.Color(0)},hot:{value:a.name==='lamp'?1:a.name==='fire'?2:0},change:{value:V(1,1,1)}};
   return new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:v,side:T.DoubleSide,
    transparent:!!a.transparent,depthWrite:a.depthWrite,polygonOffset:a.polygonOffset,polygonOffsetUnits:a.polygonOffsetUnits,polygonOffsetFactor:a.polygonOffsetFactor,forceSinglePass:true});
 }
 let raw,model,plan,state,previous,viewZone='',lastInside=false;
 let full=true,animDirty=true,timeDirty=true,shapeDirty=true;
 const remove=names=>{for(const g of scene.children.slice())if(names.includes(g.name))release(g)};
 const add=g=>{const b=batch(g,surface);scene.add(b);return b};
 function setup(s,all=true){
   state=s;plan=s.plan;
   const {p}=plan;
   if(all){
    for(const g of scene.children.slice())release(g);
    raw=kit();
    House.build(raw,plan);
    const start=raw.root.children.length;
    const west=West.build(raw,plan),east=East.build(raw,plan),garden=Garden.build(raw,plan);
    const sx=p.w/4,sy=p.d/6;
    for(const z of raw.root.children.slice(start)){
      if(z.userData.layer==='garden')z.scale.x=sx;
      else z.scale.set(sx,sy,1);
      z.userData.bounds=z.userData.bounds.map((v,i)=>v*z.scale.getComponent(i%3));
    }
    model={east,west,garden};
    // Adjust hung objects when the measured roof changes. The eave overhang
    // stays .75 m even when the room depth changes.
    if(p.w!==4||p.d!==6||p.eave!==3.2||p.ridge!==4.6){
      const windowTrim=raw.root.getObjectByName('南窗绿植与竹帘');
      windowTrim.scale.y=1;
      for(const i of [1,4])windowTrim.userData.bounds[i]/=sy;
      // Lower pendant follows the closest floor joist, whose count is set by the depth.
      const pendant=raw.root.getObjectByName('竹篾吊灯'),joists=Math.ceil(p.d/.5);
      pendant.position.y=(Math.round(joists*2.25/6-.5)+.5)*6/joists;
      const rise=(p.eave+p.ridge)*.5-3.9;
      for(const [i,name] of ['东间六方宫灯','西间六方宫灯'].entries()){
        const zone=raw.root.getObjectByName(name);
        zone.position.z=rise;zone.userData.bounds[2]+=rise;zone.userData.bounds[5]+=rise;
        east.lamps[i][2]+=rise;
      }
      const roof=raw.root.getObjectByName('窗前画眉与风铃');
      const underside=s=>Math.max(.042,.192/Math.hypot(1,s)-.106)*Math.hypot(1,s);
      let minZ=Infinity,maxZ=-Infinity;
      for(const o of roof.children){
       const oldY=o.position.y;
       const y=oldY<0?oldY:oldY*sy;
       const target=plan.rafters.reduce((a,x)=>Math.abs(x-o.position.x*sx)<Math.abs(a-o.position.x*sx)?x:a);
       o.position.x=target/sx;o.position.y=y/sy;
       const delta=p.eave-3.2+plan.slope*y-(1.4/3)*oldY-underside(plan.slope)+underside(1.4/3);
       o.position.z+=delta;
       minZ=Math.min(minZ,delta);maxZ=Math.max(maxZ,delta);
      }
      const limits=roof.userData.bounds;
      limits[0]-=.13;limits[1]=-.69;limits[2]+=minZ;limits[3]+=.13;limits[5]+=maxZ;
    }
    const scale=point=>[point[0]*sx,point[1]*sy,point[2]];
    vec(U.originSmoke,scale(west.incense));
    vec(U.originSteam,scale(east.steam));
    vec(U.fire,scale(east.fire));
    for(let i=0;i<3;i++)U.lamps.value[i].fromArray(scale(east.lamps[i]));
    U.room.value.set(p.w,p.d,p.eave,p.ridge);
    U.baseBox.value.set((p.w-.3)*.5,(p.d-4.8)*.5,(p.w+1.5)*.5,(p.d+11.9/2)*.5);
    raw.root.children.forEach(add);
    s.zones=raw.root.children.filter(g=>g.userData.layer==='room'||['lower','garden'].includes(g.userData.layer)&&g.getObjectByProperty('isMesh',true)&&g.children.some(o=>o.userData.item||o.children.some(c=>c.userData.item))).map(g=>g.name);
   }else{
    const names=['南坡瓦面','南坡望砖'];remove(names);
    for(const g of raw.root.children.slice())if(names.includes(g.name))raw.root.remove(g);
    const count=raw.root.children.length;House.updateHole(raw,plan);
    raw.root.children.slice(count).forEach(add);
   }
   previous='';updateCopper();regenerate();shapeDirty=true;timeDirty=true;
 }
 function updateCopper(){
  remove(['铜线与钉位']);
  add(copper(kit(),state.plan));
  scene.updateMatrixWorld(true);
 }
 function regenerate(){
  const {p,O}=plan;
  U.H.value.set(p.x,O[1],p.h);U.diam.value=p.diam;U.slope.value=plan.slope;
  timeDirty=true;shapeDirty=true;full=true;
 }
 function show(east=false,depthPass=false,all=false){
  for(const g of scene.children){
    const layer=g.userData.layer;
    g.visible=all||!viewZone||viewZone===g.name;
    if(!east&&!viewZone){
      if(g.name==='上层东墙')g.visible=lastInside===1;
      if(g.name==='下层东墙')g.visible=lastInside===-1;
    }
    if(depthPass&&g.name==='日迹')g.visible=false;
    for(const o of g.children){
      o.visible=o.userData.source.visible&&!(depthPass&&o.material.transparent);
    }
  }
 }
 function timing(s,redrawTracks=true){
  state=s;plan=s.plan;
  const {p,O}=plan;
  const dir=U.sun.value.fromArray(s.sun.dir);
  const colorScale=clamp((s.sun.alt+6)/12,0,1);
  U.daylight.value=colorScale;U.solarRadius.value=disk/s.sun.au;
  const H=U.H.value.set(p.x,O[1],p.h);
  show(true,true,true);scene.updateMatrixWorld(true);
  if(s.date!==previous){
    const m=+s.date.slice(5,7)+(+s.date.slice(8)-1)/31;
    model.garden.season(m);
    for(const g of scene.children)for(const o of g.children){
     const a=o.userData.source;
     if(a.userData.seasonal||a.name?.startsWith('maple')){
       const c=a.color,b=o.userData.base;
       o.material.uniforms.change.value.set(c.r/(b.r||1),c.g/(b.g||1),c.b/(b.b||1));
       o.visible=a.visible;
     }
    }
    if(redrawTracks){
      remove(['日迹']);
      const z=track(kit(),plan,s.date,(u,t)=>{
       const q=firstHit(scene,H,V(...u).negate(),g=>g.userData.layer!=='metal');
       return q&&q.distance<t-.018;
      });add(z);
    }
    previous=s.date;
  }
  const can=s.sun.alt>0&&dot(s.sun.dir,plan.N)>.00001;
  const hit=can&&firstHit(scene,H,dir.clone().negate(),g=>g.name!=='日迹');
  U.focus.value.copy(hit?hit.point:H);
  U.airLength.value=hit?.distance||0;
  U.lit.value=hit&&hit.distance>.005?1:0;
  const face=hit?intercept(p,s.sun.dir)?.face:'';
  const surface=hit?.name==='茶室木构'&&Math.abs(hit.distance-(intercept(p,s.sun.dir)?.t||0))<.025?face:hit?.name;
  s.hit=hit?(Math.abs(hit.point.z)<.001?'地面':hit.name==='铜线与钉位'?(face==='地面'?'地面 · 铜线或钉帽':'北墙 · 铜线或钉帽'):surface):can?'未入室':'无直射';
  s.lightPoint=hit?hit.point.toArray():null;s.lightLength=hit?.distance||0;
  timeDirty=true;full=true;show();
 }
 function renderDepth(cam,rt,proj){
   cam.updateMatrixWorld(true);
   if(proj)proj.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
   renderer.setRenderTarget(rt);
   renderer.render(scene,cam);
 }
 function refresh(){
  const {p}=plan;
  scene.overrideMaterial=depthMat;
  if(timeDirty||shapeDirty){
   show(true,true,true);
   const target=V(p.w*.5,(p.d-4.3)*.5,.25);
   const distance=Math.max(7.79,(p.d+5.1)*.665);
   sunCam.left=sunCam.bottom=-distance;sunCam.right=sunCam.top=distance;sunCam.updateProjectionMatrix();
   sunCam.position.copy(target).addScaledVector(U.sun.value,20);sunCam.lookAt(target);
   renderDepth(sunCam,shadow,U.sunProj);
   beamCam.position.copy(U.H.value);beamCam.lookAt(U.H.value.clone().sub(U.sun.value));
   for(const g of scene.children)if(g.name==='南坡望砖'||g.name==='南坡瓦面')g.visible=false;
   renderDepth(beamCam,path,U.beamProj);
   show(true,true,true);
   if(shapeDirty){
    const m=Math.max(p.w,p.d)/2+.19;
    overhead.left=overhead.bottom=-m;overhead.right=overhead.top=m;overhead.updateProjectionMatrix();
    overhead.position.set(p.w*.5,p.d*.5,7);overhead.lookAt(p.w*.5,p.d*.5,0);
    for(const g of scene.children)g.visible=g.userData.layer==='room';
    renderDepth(overhead,skyDepth,U.aboveProj);
    for(const g of scene.children)g.visible=g.name==='一楼门厅';
    renderDepth(overhead,hallDepth);
    show(true,true,true);
    for(let i=0;i<4;i++){
     areaCam.position.set(p.w*(i%2?.74:.26),.045,i<2?1.26:2.24);
     areaCam.up.set(0,0,1);areaCam.lookAt(p.w*.5,p.d*.65,.95);
     renderDepth(areaCam,windowDepth[i],U['area'+i]);
    }
   }
  }
  timeDirty=shapeDirty=false;
  show(false,true);renderDepth(camera,eyeDepth);
  scene.overrideMaterial=null;
  show();
  renderer.setRenderTarget(main);
  renderer.render(scene,camera);
  renderer.setRenderTarget(null);full=false;
 }
 let lastFire=-1;
 function draw(time,force=false){
  const {p,slope}=plan;
  const head=U.head.value.copy(camera.position);
  const isIn=head.x>0&&head.x<p.w&&head.y>0&&head.y<p.d&&head.z<p.eave+Math.min(head.y,p.d-head.y)*slope&&head.z>-3.2;
  lastInside=isIn?(head.z>=0?1:-1):0;
  U.inside.value=isIn?1:0;U.nearSpot.value=1-T.MathUtils.smoothstep(head.distanceTo(U.focus.value),.26,1.16);
  U.airWide.value=isIn?0:T.MathUtils.smoothstep(head.distanceTo(U.H.value),2.4,14);
  U.runtime.value=time;U.flame.value=.89+.12*Math.cos(time*6)+.08*Math.sin(time*16.3);
  if(full||force||(time-lastFire>.15&&head.distanceTo(U.fire.value)<6)){
   lastFire=time;
   camera.near=Math.max(.006,Math.min(.58,Math.max(0,head.x-p.w-1,head.y-p.d-1,-head.x-1,-head.y-6,head.z-p.ridge-1)*.21));camera.updateProjectionMatrix();
   camera.updateMatrixWorld();
   U.invVP.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
   refresh();
  }
  renderer.autoClear=true;renderer.render(sky,camera);
  renderer.autoClear=false;
  if(!viewZone)renderer.render(air,camera);
  renderer.autoClear=true;
 }
 function resize(w,h){
  const r=Math.min(window.devicePixelRatio||1,1.6,Math.max(1,2350/w));
  renderer.setPixelRatio(r);renderer.setSize(w,h,false);
  renderer.getDrawingBufferSize(U.screen.value);
  main.setSize(...U.screen.value.toArray());eyeDepth.setSize(...U.screen.value.toArray());
  full=true;
 }
 function isolate(z){viewZone=z;U.blank.value=z?1:0;U.lit.value=z?0:(state.lightLength>.005?1:0);show();full=true;return z?boundsOf(scene.children.find(g=>g.name===z)):null}
 function onChange(){full=true}
 function check(){
   const r=audit(raw.root,plan);
   r.params=plan.p;
   return r;
 }
 return {renderer,scene,model:()=>model,bounds:()=>boundsOf(scene),draw,resize,setup,timing,isolate,check,onChange,updateCopper,regenerate,U};
}

