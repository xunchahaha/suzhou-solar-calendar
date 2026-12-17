// 测量坐标 x东 y北 z上。日历日固定 UTC+8，不读取系统时区。
import {SearchSunLongitude} from 'astronomy-engine';
export const defaults={w:4,d:6,eave:3.2,ridge:4.6,angle:0,lat:31.31,lon:120.62,x:2,h:3.55,diam:30,fold:false,year:2026};
export const rad=Math.PI/180, eps=23.439291111, disk=Math.tan(0.26656*rad);
const {sin,cos,tan,atan2,asin,sqrt,abs,min,max,hypot}=Math;
export const clamp=(a,b,c)=>max(b,min(c,a));
const wrap=a=>(a%360+360)%360;
export const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
export const plus=(a,b,k=1)=>a.map((x,i)=>x+k*b[i]);
export const normal=a=>a.map(x=>x/hypot(...a));
export const terms='小寒 大寒 立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至'.split(' ');
export const date8=t=>new Date(t+28800000).toISOString().slice(0,10);
const calendars=new Map();
export function calendar(year=2026){
  if(calendars.has(year))return calendars.get(year);
  const start=Date.UTC(year,0,1)-28800000;
  const a=terms.map((name,i)=>{
    const lon=(285+i*15)%360;
    const t=SearchSunLongitude(lon,new Date(start+(i*15-2)*86400000),20).date.getTime();
    const day=Math.floor((t-start)/86400000);
    return {name,i,lon,t,date:date8(t),day};
  });
  calendars.set(year,a);return a;
}
export const utc8=(day,m=0)=>Date.parse(day+'T00:00:00+08:00')+m*60000;
export function clock(m){
 const s=Math.round(m*60+86400)%86400;
 return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':');
}
// NOAA / Meeus Ch.25: apparent longitude, obliquity, eccentricity, EoT in minutes.
export function ephemeris(ms){
 const T=(ms/86400000-10957.5)/36525;
 const L=rad*wrap(280.46646+T*(36000.76983+T*0.0003032));
 const M=rad*wrap(357.52911+T*(35999.05029-0.0001537*T));
 const e=0.016708634-T*(0.000042037+0.0000001267*T);
 const C=rad*((1.914602-T*(0.004817+0.000014*T))*sin(M)+(0.019993-0.000101*T)*sin(2*M)+0.000289*sin(3*M));
 const om=rad*(125.04-1934.136*T);
 const lambda=L+C-rad*(.00569+.00478*sin(om));
 const ob=rad*(eps-T*(46.815+T*(.00059-.001813*T))/3600+.00256*cos(om));
 const y=tan(ob/2)**2;
 const eq=4/rad*(y*sin(2*L)-2*e*sin(M)+4*e*y*sin(M)*cos(2*L)-.5*y*y*sin(4*L)-1.25*e*e*sin(2*M));
 return {dec:asin(sin(ob)*sin(lambda))/rad,eq,au:1.000001018*(1-e*e)/(1+e*cos(M+C)),lambda:wrap(lambda/rad)};
}
export function refract(el){
 const t=tan(el*rad);
 return (el>85?0:el>5?58.1/t-.07/t**3+.000086/t**5:el>-.575?1735+el*(-518.2+el*(103.4+el*(-12.79+.711*el))):-20.772/t)/3600;
}
export function sun(p,day,minute){
 const {dec,eq,au}=ephemeris(utc8(day,minute)),lat=p.lat*rad;
 const ha=(minute+eq+4*p.lon-1200)*rad/4;
 const e=-cos(dec*rad)*sin(ha), n=cos(lat)*sin(dec*rad)-sin(lat)*cos(dec*rad)*cos(ha);
 const geo=asin(clamp(sin(lat)*sin(dec*rad)+cos(lat)*cos(dec*rad)*cos(ha),-1,1))/rad;
 const alt=geo+refract(geo), az=wrap(atan2(e,n)/rad);
 const b=(az+p.angle)*rad;
 return {dec,eq,geo,alt,az,au,ha:ha/rad,dir:[sin(b)*cos(alt*rad),cos(b)*cos(alt*rad),sin(alt*rad)]};
}
export function daylight(p,day){
 const time=sign=>{
   let t=1200-4*p.lon;
   for(let k=0;k<5;k++){
     const {dec,eq}=ephemeris(utc8(day,t)),f=p.lat*rad,d=dec*rad;
     const H=Math.acos(clamp((sin(-.833*rad)-sin(f)*sin(d))/(cos(f)*cos(d)),-1,1))/rad;
     t=1200-4*p.lon-eq+sign*4*H;
   }
   return t;
 };
 return {noon:time(0),rise:time(-1),set:time(1)};
}
// Stairwell cutout is shared by the floor mesh and the setting-out checks.
export const stairwell=p=>({west:p.w*.76,east:p.w*.975,south:p.d*3.62/6,north:p.d*4.74/6});
export function frame(p){
 const slope=2*(p.ridge-p.eave)/p.d;
 const O=[p.x,(p.h-p.eave)/slope,0], north=[sin(p.angle*rad),cos(p.angle*rad),0];
 const N=normal([0,-slope,1]);
 const step=p.w/(2*Math.round(p.w/.44));
 const rafters=Array.from({length:Math.round(p.w/step)},(_,i)=>(i+.5)*step);
 const purlins=[0,.25,.5,.75,1].map(k=>({y:k*p.d,z:p.eave+min(k,1-k)*p.d*slope-.192,r:.106}));
 return {slope,O,north,N,rafters,purlins,rw:.066};
}
// Support of [projection of circular aperture + solar disk] after oblique projection.
// u points toward sun. v in receiving plane. Adjoint projects v into u-perp.
export function radius(p,u,t,faceNormal,v,au=1){
 const a=plus(v,faceNormal,-dot(v,u)/dot(faceNormal,u));
 const N=normal([0,-2*(p.ridge-p.eave)/p.d,1]);
 return p.diam/2000*sqrt(max(0,dot(a,a)-dot(a,N)**2))+t*disk/au*hypot(...a);
}
export function intercept(p,u){
 const {O}=frame(p);
 if(u[2]<=0)return null;
 let t=p.h/u[2],face='地面',n=[0,0,1];
 for(const [i,k,name] of [[0,0,'西墙'],[0,p.w,'东墙'],[1,p.d,'北墙'],[1,0,'南墙']]){
   if(abs(u[i])<1e-10)continue;
   const d=(O[i]-k)/u[i];
   if(d>=0&&d<t){t=d;face=name;n=i===0?[1,0,0]:[0,1,0]}
 }
 const xyz=plus([p.x,O[1],p.h],u,-t).map(x=>abs(x)<1e-9?0:x);
 return {xyz,t,n,face};
}
export function purlinHit(p,u,t){
 const {O,purlins}=frame(p);
 return purlins.some(({y,z,r})=>{
  const a=O[1]-y,b=p.h-z;
  const l=clamp((a*u[1]+b*u[2])/(u[1]**2+u[2]**2||1),0,t);
  return hypot(a-l*u[1],b-l*u[2])<r;
 });
}
function point(p,dec,real=false,au=1){
 const {O,north}=frame(p);
 const a=90-p.lat+dec, alt=rad*(a+(real?refract(a):0));
 const u=[-north[0]*cos(alt),-north[1]*cos(alt),sin(alt)];
 const hit=intercept(p,u);
 if(!hit) throw Error('冬至无正午日照，请核对纬度');
 const {t,n,face,xyz}=hit, ground=face==='地面';
 const a1=ground?[north[1],-north[0],0]:n[1]?[1,0,0]:[0,1,0];
 const a2=ground?north:[0,0,1];
 const size=[a1,a2].map(v=>2*radius(p,u,t,n,v,au));
 const distance=p.h/tan(alt),s=hypot(xyz[0]-O[0],xyz[1]-O[1])+xyz[2];
 const gap=p.d-O[1]-north[1]*distance-radius(p,u,p.h/u[2],[0,0,1],[0,1,0],au);
 return {dec,xyz,face,size,s,gap,distance,blocked:purlinHit(p,u,t),valid:ground||face==='北墙'&&p.fold,dir:u};
}
export function plan(overrides={}){
 const p={...defaults,...overrides};
 const {O,north,N,slope,rafters,purlins,rw}=frame(p);
 const events=calendar(p.year);
 const pins=Array.from({length:13},(_,i)=>{
  const indices=i===0?[11]:i===12?[23]:[11-i,11+i];
  const dec=asin(sin(eps*rad)*cos(i*15*rad))/rad;
  const v=point(p,dec);
  const deviations=indices.map(j=>{
    const {date}=events[j],{noon}=daylight(p,date),{dec,au}=sun(p,date,noon);
    const actual=point(p,dec,true,au);
    return {date,noon,delta:actual.s-v.s,xyz:actual.xyz,face:actual.face};
  });
  return {id:i+1,names:indices.map(j=>terms[j]),...v,deviations};
 });
 const winter=pins[12],summer=pins[0],gap=winter.gap;
 // At fixed pitch the far-Y support is affine in h. The aperture term is
 // constant; only the hole location, central projection and solar blur vary.
 const [,uy,uz]=winter.dir;
 const gapRate=1/slope-uy/uz+disk*hypot(1,uy/uz)/uz;
 const critical=p.h+gap/gapRate;
 const limit=min((p.d-O[1])/north[1],abs(north[0])<1e-10?Infinity:(north[0]>0?p.w-O[0]:-O[0])/north[0]);
 const bend=plus(O,north,limit);
 const lineLength=winter.valid?winter.s:limit;
 const warnings=[];
 const stairs=stairwell(p);
 let a=0,b=min(limit,winter.distance);
 for(const [v,k,lo,hi] of [[O[0],north[0],stairs.west,stairs.east],[O[1],north[1],stairs.south,stairs.north]]){
  if(abs(k)<1e-10){if(v<lo||v>hi)b=-1;continue}
  const f=(lo-v)/k,g=(hi-v)/k;
  a=max(a,min(f,g));b=min(b,max(f,g));
 }
 const opening=a<b?[a,b]:null;
 if(opening)warnings.push('铜线穿过楼梯洞口，需调整孔位 · 距 O '+Math.round(a*1000)+'–'+Math.round(b*1000)+' mm');
 for(const q of pins){
   const [x,y]=q.xyz;
   q.overStairs=q.face==='地面'&&hypot(x-clamp(x,stairs.west,stairs.east),y-clamp(y,stairs.south,stairs.north))<.013;
   if(q.overStairs){q.valid=false;warnings.push(q.names.join('/')+' 钉帽落入楼梯洞口，禁钉')}
 }
 if(gap<0&&winter.face!=='东墙'&&winter.face!=='西墙')warnings.push('冬至光斑触及北墙'+(p.fold?'，已展开墙段':'，请降低孔高或折线上墙'));
 const side=pins.filter(q=>q.face==='东墙'||q.face==='西墙');
 if(side.length)warnings.push('光线先到侧墙，以下钉位不可放样 · '+side.map(q=>q.names.join('/')).join('、'));
 const blocked=pins.filter(q=>q.blocked);
 if(blocked.length)warnings.push('桁条挡光 · '+blocked.map(q=>q.names.join('/')).join('、'));
 const sep=rw/2+p.diam/2000;
 const rafter=rafters.find(x=>abs(p.x-x)<sep);
 if(rafter!=null){
  const dx=[rafter-sep-p.x,rafter+sep-p.x].filter(d=>p.x+d>=p.diam/2000&&p.x+d<=p.w-p.diam/2000).sort((a,b)=>abs(a)-abs(b))[0];
  warnings.push('孔压椽子 · 向'+(dx>0?'东':'西')+'至少移 '+Math.ceil(abs(dx)*1000)+' mm');
 }
 if(p.h-p.eave<p.diam/2000*slope/hypot(1,slope)||p.ridge-p.h<p.diam/2000*slope/hypot(1,slope))warnings.push('孔缘超出南坡室内范围');
 for(const q of pins)if(q.face==='地面'&&Math.min(q.xyz[0],p.w-q.xyz[0],q.xyz[1],p.d-q.xyz[1])<.013||q.face==='北墙'&&q.xyz[2]<.013){
   q.valid=false;warnings.push(q.names.join('/')+' 钉帽跨越墙脚或墙边，须移孔');
 }
 return {p,O,north,N,slope,rafters,purlins,rw,pins,summer,winter,bend,critical,gap,lineLength,warnings,rafter,opening};
}
