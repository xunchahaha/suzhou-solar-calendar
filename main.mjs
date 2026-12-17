import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {calendar,daylight,plan,defaults,sun,date8,clamp,utc8,clock,intercept,rad} from './sun.mjs';
import {drawings} from './drawing.mjs';
import {ui} from './ui.mjs';
import {theater} from './render.mjs';

const V=(...a)=>new T.Vector3(...a);
const canvas=document.getElementById('scene'),query=new URLSearchParams(location.search);
const number=(name,def)=>query.has(name)&&isFinite(+query.get(name))?+query.get(name):def;
const params={...defaults,year:Number(date8(Date.now()).slice(0,4))};
for(const k of Object.keys(params))if(k!=='fold')params[k]=number(k,params[k]);
params.year=clamp(Math.trunc(params.year),1901,2099);
params.fold=query.get('fold')==='1';
const initial=query.get('date')||query.get('term')||'立冬';
const iso=(str,year)=>calendar(year).find(v=>v.name===str)?.date||(/^\d{4}-\d\d-\d\d$/.test(str)&&isFinite(utc8(str))?date8(utc8(str)):calendar(year)[20].date);
const initialDate=iso(initial,params.year);params.year=+initialDate.slice(0,4);
function norm(p){
 p.w=clamp(p.w,3,7);p.d=clamp(p.d,4,10);p.eave=clamp(p.eave,2.75,4);p.ridge=clamp(p.ridge,Math.max(3.3,p.eave+.351),6);
 p.lat=clamp(p.lat,24,50);p.lon=clamp(p.lon,73,135);p.angle=clamp(p.angle,-35,35);
 p.diam=clamp(p.diam,5,80);
 const k=2*(p.ridge-p.eave)/p.d,b=k/Math.hypot(1,k)*p.diam/2000;
 p.x=clamp(p.x,p.diam/2000,p.w-p.diam/2000);p.h=clamp(p.h,p.eave+b,p.ridge-b);
 return p;
}
const names='全貌 茶室 天井 铜线 光柱 铜钉 茶席 条案 书案 博古 侧光 仰望 院望 屋檐'.split(' ');
const aliases='all room garden line beam pin tea altar desk shelf side roof entrance eaves'.split(' ');
const camName=a=>names.includes(a)?a:names[aliases.indexOf(a)]||names[+a-1]||names[0];
const initialView=camName(query.get('cam')||query.get('view')||query.get('camera')||'全貌');
const state={plan:plan(norm(params)),date:initialDate,camera:initialView,hide:query.get('hide')==='1'||query.get('ui')==='0',playing:'',zones:[],zone:'',hit:''};
const camera=new T.PerspectiveCamera(30,1,.008,118);camera.up.set(0,0,1);camera.position.set(15,3,5);
const controls=new OrbitControls(camera,canvas);
controls.minDistance=.04;controls.maxDistance=72;controls.zoomSpeed=1.02;controls.rotateSpeed=.54;
controls.screenSpacePanning=true;controls.zoomToCursor=true;
let manual=false,playingStart,firstDay,keeptime,locked=true;
const theater3d=theater(canvas,camera);
controls.addEventListener('change',theater3d.onChange);
controls.addEventListener('start',()=>{manual=true});
const api={get:()=>state,date,minute,play,camera:go,param,download,isolate};
const display=ui(api);
const minutesOf=t=>{
 if(t==='noon'||t==='正午'||t==null||t==='')return state.day.noon;
 if(typeof t==='number')return clamp(t,0,1439.999);
 const [h,m=0,s=0]=t.split(':').map(Number);
 return isFinite(h+m+s)?clamp(h*60+m+s/60,0,1439.999):state.day.noon;
};
function setDay(d,m){
 state.date=d;state.day=daylight(state.plan.p,d);state.minute=minutesOf(m);
 state.sun=sun(state.plan.p,d,state.minute);
}
function light(refresh=true){
 state.sun=sun(state.plan.p,state.date,state.minute);
 theater3d.timing(state,refresh);display.update(state);
}
function stop(){
 if(state.playing){state.playing='';display.update(state)}
}
function date(str,noon=false){
 stop();
 const d=iso(str,state.plan.p.year);
 if(+d.slice(0,4)!==state.plan.p.year)state.plan=plan({...state.plan.p,year:+d.slice(0,4)});
 const old=state.minute;
 setDay(d,noon||locked?'noon':old);locked=noon||locked;
 light();if(!manual&&['铜钉','铜线'].includes(state.camera))pose(state.camera);
}
function minute(m){
 stop();
 state.minute=minutesOf(m);locked=Math.abs(state.minute-state.day.noon)<1/120;
 if(locked)state.minute=state.day.noon;
 light(false);
}
function play(mode){
 if(mode===state.playing||!mode){stop();return}
 state.playing=mode;playingStart=performance.now();firstDay=state.date;keeptime=-1;
 if(mode==='day'){state.minute=state.day.rise;light(false)}
 display.update(state);
}
function animate(now){
 if(state.playing==='day'){
   const f=Math.min(1,(now-playingStart)/24000);
   const m=T.MathUtils.lerp(state.day.rise,state.day.set,f);
   state.minute=Math.abs(m-state.day.noon)<6?state.day.noon:m;
   light(false);locked=false;
   if(f===1)stop();
 }else if(state.playing==='year'){
   const jan=utc8(state.plan.p.year+'-01-01');
   const total=(utc8((state.plan.p.year+1)+'-01-01')-jan)/86400000;
   const step=Math.min(total,Math.floor((now-playingStart)/100));
   if(step!==keeptime){
    keeptime=step;const index=((utc8(firstDay)-jan)/86400000+step)%total;
    setDay(date8(jan+index*86400000),'noon');locked=true;
    light();
    if(!manual&&['铜钉','铜线'].includes(state.camera))pose(state.camera);
   }
   if(step===total)stop();
 }
}
function param(patch){
 stop();const p=norm({...state.plan.p,...patch});
 const change=Object.keys(p).filter(k=>p[k]!==state.plan.p[k]);if(!change.length)return;
 const all=change.some(x=>['w','d','eave','ridge','angle'].includes(x));
 state.plan=plan(p);
 setDay(state.date,locked?'noon':state.minute);
 theater3d.setup(state,all);light();
 if(state.zone)theater3d.isolate(state.zone);
 if(!manual&&!state.zone)pose(state.camera);
}
function go(name){
 if(state.zone){state.zone='';theater3d.isolate('');light()}
 manual=false;state.camera=camName(name);
 pose(state.camera);display.update(state);
}
function isolate(zone){
 state.zone=zone;manual=false;
 const bounds=theater3d.isolate(zone);
 if(bounds)fitBox(bounds,V(1,.36,.47),.78);else pose(state.camera);
 display.update(state);
}
function frameSpace(){
 const panel=innerWidth>760?document.querySelector('#ui.open:not([hidden]) #panel')?.offsetWidth||0:0;
 const bottom=state.hide?0:(document.querySelector('#timeline')?.offsetHeight||120);
 return {panel,bottom,w:Math.max(160,innerWidth-panel),h:innerHeight-bottom};
}
function viewport(fov){
 const {panel,bottom}=frameSpace();
 camera.fov=fov;camera.aspect=innerWidth/innerHeight;camera.clearViewOffset();
 camera.setViewOffset(innerWidth,innerHeight,panel*.5,bottom*.5,innerWidth,innerHeight);
 camera.updateProjectionMatrix();
}
function position(eye,target,fov){
 viewport(fov);camera.position.copy(eye);controls.target.copy(target);
 controls.update();camera.updateMatrixWorld(true);theater3d.onChange();
}
function fitBox(bounds,dir,padding=.91,points=null){
 const {w,h}=frameSpace(),center=bounds.getCenter(V()),look=dir.normalize();
 const right=V().crossVectors(V(0,0,1),look).normalize(),top=V().crossVectors(look,right);
 let corners=points||[];
 if(!points)for(let j=0;j<8;j++)corners.push(V(j&1?bounds.max.x:bounds.min.x,j&2?bounds.max.y:bounds.min.y,j&4?bounds.max.z:bounds.min.z));
 const scale1=Math.tan(15*rad)*padding*w/innerHeight,scale2=Math.tan(15*rad)*padding*h/innerHeight;
 let dist=0;
 for(let i=0;i<7;i++){
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
  for(const c of corners){
   const q=c.clone().sub(center),z=q.dot(look);
   const x=q.dot(right),y=q.dot(top);
   l=Math.min(l,x-z*scale1);r=Math.max(r,x+z*scale1);
   b=Math.min(b,y-z*scale2);t=Math.max(t,y+z*scale2);
  }
  center.addScaledVector(right,(r+l)*.5);center.addScaledVector(top,(t+b)*.5);
  dist=Math.max((r-l)*.5/scale1,(t-b)*.5/scale2);
 }
 position(center.clone().addScaledVector(look,dist),center,30)
}
function pose(name){
 const {plan:{p,O,north,pins},day}=state,sx=p.w/4,sy=p.d/6;
 const d=V(1,.366,.327);
 const shot=(a,b,f=35)=>{const {h,w}=frameSpace();
  const add=(h/innerHeight)*Math.min(1,w/h/1.38);
  position(V(...a),V(...b),2*Math.atan(Math.tan(f*.5*rad)/add)/rad)};
 const scale=([x,y,z])=>[x*sx,y>=0?y*sy:y,z];
 const close=(a,b,f)=>shot(scale(a),scale(b),f);
 const top=[p.x,O[1],p.h],noon=intercept(p,sun(p,state.date,day.noon).dir).xyz;
 const at=(s,t,z)=>[noon[0]+north[1]*s+north[0]*t,noon[1]-north[0]*s+north[1]*t,noon[2]+z];
 if(name==='全貌'){
    const bounds=theater3d.bounds();
    const verts=[];
    for(const g of theater3d.scene.children){
      if(g.name.includes('东墙')||g.userData.layer==='metal')continue;
      for(const mesh of g.children){
       const pos=mesh.geometry.attributes.position;
       for(let i=0;i<pos.count;i+=Math.max(1,Math.floor(pos.count/350)))verts.push(V().fromBufferAttribute(pos,i));
      }
    }
    fitBox(bounds,d,.906,verts);
 }else if(name==='茶室'){
    const points=[];
    for(const x of [0,p.w])for(const [y,z] of [[0,-.08],[p.d,-.08],[-.5,p.eave+.14],[p.d+.21,p.eave+.14],[p.d*.5,p.ridge+.32]])points.push(V(x,y,z));
    fitBox(new T.Box3().setFromPoints(points),d,.947,points);
 }else if(name==='天井')close([11.1,-7.32,5.48],[1.77,-2.26,-.49],34);
 else if(name==='铜线'){
    const reach=Math.max(.44,Math.min(noon[1]-.15,2.3));
    shot(at(.12,-reach,.735),at(0,.01,.023),41);
 }else if(name==='光柱'){
    shot([p.x-.15,p.d-.24,1.07],[p.x,O[1]+.16,p.h-.19],38);
 }else if(name==='铜钉'){
    if(noon[2]>.02)shot(at(.059,-.32,.16),at(0,0,0),34);
    else shot(at(.016,-.112,.352),at(0,.007,.002),31);
 }else if(name==='茶席')close([4.415,1.776,1.49],[3.22,2.466,.793],34);
 else if(name==='条案')close([1.89,2.32,1.49],[.22,2.96,1.431],70);
 else if(name==='书案')close([1.95,2.23,1.76],[.761,1.132,.78],40);
 else if(name==='博古')close([2.45,5.015,1.335],[.205,4.87,1.146],57);
 else if(name==='侧光')shot([Math.min(p.w-.2,p.x+1.65),(O[1]+noon[1])*.5+.38,p.h*.54],[p.x,(O[1]+noon[1])*.5,p.h*.52],29);
 else if(name==='仰望')shot([p.x+.125,O[1]+.56,p.h-1.25],top,56);
 else if(name==='院望')close([2.96,-3.64,.56],[1.96,.83,1.59],53);
 else if(name==='屋檐')close([5.44,-2.62,3.43],[3.14,-.51,3.04],34);
}
function resize(){
 theater3d.resize(innerWidth,innerHeight);
 if(!manual&&!state.zone)pose(state.camera);else viewport(camera.fov);
}
function start(){
 setDay(initialDate,query.get('time')||'noon');locked=state.minute===state.day.noon;
 theater3d.setup(state);light();resize();
 if(state.zones.includes(query.get('zone')))isolate(query.get('zone'));
 theater3d.draw(0,true);
 window.addEventListener('resize',resize);
 window.addEventListener('keydown',e=>{
   if(e.key.toLowerCase()==='h'&&!e.target.matches('input,select,textarea'))hide(!state.hide);
 });
 requestAnimationFrame(()=>{
   display.ready();window.ready=true;
   requestAnimationFrame(loop);
 });
}
function hide(value){state.hide=value;display.update(state);resize()}
let frames=0;
const frozen=query.has('still')?+query.get('still'):null;
function loop(t){
 animate(t);
 theater3d.draw(frozen??t*.001);frames++;
 requestAnimationFrame(loop)
}
function pinAt(x,y){
 if(state.zone)return null;
 const p=V();let best=null,d=Infinity;
 for(const q of state.plan.pins){
   if(!q.valid)continue;
   p.fromArray(q.xyz).project(camera);
   if(p.z>1||p.z< -1)continue;
   const dist=Math.hypot((p.x+1)*innerWidth*.5-x,(1-p.y)*innerHeight*.5-y);
   if(dist<d&&dist<Math.max(10,innerHeight*.016/camera.position.distanceTo(V(...q.xyz))/Math.tan(camera.fov*rad*.5)/2)){
    best=q;d=dist;
   }
 }
 return best;
}
let down;
canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
canvas.addEventListener('pointermove',e=>{
 const q=e.buttons?null:pinAt(e.clientX,e.clientY);
 canvas.style.cursor=q?'pointer':e.buttons?'grabbing':'grab';display.tooltip(q,e.clientX,e.clientY);
});
canvas.addEventListener('pointerleave',()=>display.tooltip(null));
canvas.addEventListener('click',e=>{
 if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>4)return;
 const q=pinAt(e.clientX,e.clientY);
 if(q){const other=q.deviations.find(t=>t.date!==state.date);date((other||q.deviations[0]).date,true)}
});
function save(blob,filename){
 const a=document.createElement('a');a.download=filename;a.href=URL.createObjectURL(blob);a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
function download(ext){
 const base='知时斋_'+state.date+'_';
 if(ext==='png'){
  theater3d.draw(frozen??performance.now()/1000,true);
  canvas.toBlob(b=>save(b,base+(state.zone||state.camera)+'_'+clock(state.minute).replaceAll(':','')+'.png'));return;
 }
 if(ext==='audit'){
  const r=theater3d.check();
  save(new Blob([JSON.stringify(r,null,2)],{type:'application/json'}),base+'模型自检.json');return;
 }
 const all=drawings(state.plan),types={svg:'image/svg+xml',csv:'text/csv;charset=utf-8',dxf:'application/dxf',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
 save(new Blob([all[ext]],{type:types[ext]}),base+(ext==='csv'||ext==='xlsx'?'铜钉坐标':'放样图')+'.'+ext);
}
window.lightCalendar={...api,hide,check:theater3d.check,frames:()=>frames,views:names,controls,camera3d:camera,engine:theater3d,render:(t=2)=>theater3d.draw(t,true)};
start();
