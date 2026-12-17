import test from 'node:test';
import assert from 'node:assert/strict';
import {sun,calendar,utc8,defaults,daylight,radius,disk,plan,rad,eps,normal,dot,intercept,frame,purlinHit} from './sun.mjs';
const near=(x,y,t=1e-8)=>assert.ok(Math.abs(x-y)<t,x+' vs '+y);
test('NREL SPA Golden 2003-10-17 12:30:30 MST reference',()=>{
 const res=sun({...defaults,lat:39.742476,lon:-105.1786},'2003-10-18',210.5);
 near(90-res.alt,50.11162,.006);near(res.az,194.34024,.006)
});
test('香港天文台 2026 年历 · 四个节气时刻 ±90 s',()=>{
 const a=calendar();
 for(const [i,d,h,m] of [[11,'06-21',16,25],[20,'11-07',17,52],[21,'11-22',15,23],[23,'12-22',4,50]])near(a[i].t,utc8('2026-'+d,60*h+m),90000);
});
test('全年日出落 / 真正午 / 方位',()=>{
 for(const e of calendar()){
  const d=daylight(defaults,e.date);
  near(sun(defaults,e.date,d.noon).az,180);
  near(sun(defaults,e.date,d.rise).geo,-.833,1e-7);
  near(sun(defaults,e.date,d.set).geo,-.833,1e-7);
  assert.ok(sun(defaults,e.date,d.noon-30).dir[0]>0);
 }
 near(daylight(defaults,'2026-11-07').noon,701.1291,.001);
});
test('13钉 / 24节气 / 不随年份变动 / 两至及分点解析解',()=>{
 const a=plan(),b=plan({year:2028});
 assert.equal(a.pins.length,13);assert.equal(new Set(a.pins.flatMap(q=>q.names)).size,24);
 assert.deepEqual(a.pins.map(x=>x.xyz),b.pins.map(x=>x.xyz));
 near(a.O[1],.75);
 for(const [i,d] of [[0,eps],[6,0],[12,-eps]])near(a.pins[i].s,3.55*Math.tan(rad*(31.31-d)));
 assert.deepEqual(a.pins[9].names,['立春','立冬']);
});
test('南偏东时真北向房间东侧偏转，偏差按展开长度计',()=>{
 const p=plan({angle:8});for(const v of p.pins){
 near(v.xyz[0],2+Math.sin(8*rad)*v.s);near(v.xyz[1],.75+Math.cos(8*rad)*v.s);
 for(const a of v.deviations){
 const b=intercept(p.p,sun(p.p,a.date,a.noon).dir);
 near((b.xyz[1]-.75)/Math.cos(8*rad)-v.s,a.delta);
 }}
});
test('斜板孔像和太阳盘，正交截面解析式与极限',()=>{
 const p=defaults,t=5,u=[0,0,1],x=[1,0,0],y=[0,1,0],N=frame(p).N;
 near(radius(p,u,t,u,x),.015+t*disk);
 near(radius(p,u,t,u,y),.015*N[2]+t*disk);
 const a=plan(),v=a.winter,alpha=(90-31.31-eps)*rad;
 near(v.size[1],(.03*Math.sin(alpha+Math.atan(a.slope))+2*p.h*disk/Math.sin(alpha))/Math.sin(alpha));
 near(a.gap,p.d-v.xyz[1]-v.size[1]/2);
});
test('临界按远端，折线与侧墙，遮挡与椽子',()=>{
 const c=plan().critical;near(plan({h:c}).gap,0);
 assert.ok(plan({h:c+.001}).gap<0);assert.ok(plan({diam:50}).critical<c);
 const a=plan({h:3.7,fold:true});assert.equal(a.winter.face,'北墙');near(a.winter.xyz[2],3.7-(6-a.O[1])/Math.tan((31.31+eps)*rad));
 near(a.lineLength,6-a.O[1]+a.winter.xyz[2]);
 assert.ok(!plan({h:3.7}).winter.valid);assert.equal(plan({angle:28}).winter.face,'东墙');
 assert.equal(plan().warnings.length,0);assert.ok(plan({x:plan().rafters[4]}).rafter);
 assert.ok(plan({h:3.9}).pins.some(q=>q.blocked));assert.ok(!purlinHit(defaults,[0,0,1],3.55));
});
test('非正午斜入射，独立枚举孔边投影极值',()=>{
 const p={...defaults,angle:7},u=normal([.42,-.58,.66]),v=normal([.35,.55,0]),N=frame(p).N;
 let mx=-Infinity;
 for(let i=0;i<10000;i++){
 const a=i*Math.PI/5000,b=[Math.cos(a),Math.sin(a)*N[2],-Math.sin(a)*N[1]];
 mx=Math.max(mx,(dot(b,v)-b[2]/u[2]*dot(u,v))*.015);
 }
 near(radius(p,u,0,[0,0,1],v),mx,1e-8);
});
test('向东试孔命中楼梯洞口时，保留理论值并阻止无地坪钉位',()=>{
 const a=plan({x:3.111});
 assert.ok(a.opening&&a.warnings.some(s=>s.includes('楼梯洞口')));
 near(a.opening[0],3.62-.75);near(a.opening[1],4.74-.75);
 assert.equal(a.pins[9].valid,false);
 assert.equal(a.pins[9].blocked,false);assert.ok(!plan().opening);
});
