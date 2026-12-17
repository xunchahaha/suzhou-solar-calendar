import {rad,daylight,intercept,plus,purlinHit,sun,dot,clamp} from './sun.mjs';
export function copper(k,plan){
 const {zone,cyl,group,rod,ring,lathe,mat,tex,label}=k,{p,O,north,bend,winter}=plan;
 const g=zone('铜线与钉位',[-1,-1,-.08,p.w,p.d+.1,p.ridge],'metal');
 const bronze=mat('#bb701f',{metalness:.83,roughness:.32});
 const bright=mat('#ffbe5a',{metalness:.79,roughness:.19});
 const dark=mat('#613d20',{roughness:.88});
 const nail=mat('#cf7924',{metalness:.75,roughness:.32});
 const script=(g,str,x,y,h,z=.00068,color='#55341b')=>{
  const canvas=tex(384,160,(c,w,h)=>{
   c.font='bold 134px KaiTi, STKaiti, SimSun, serif';
   c.textBaseline='middle';c.textAlign='center';
   c.shadowColor='#ebd6ab';c.shadowOffsetY=3;c.shadowBlur=2;
   c.fillStyle=color;c.fillText(str,w/2,h*.528);
  });
  const m=mat('#ffffff',{map:canvas,transparent:true,alphaTest:.05,depthWrite:false});
  label(g,m,[x,y,z],h*2.4,h);
 };
 const base=group(g,O,[0,0,-p.angle*rad]);
 const len=winter.face==='地面'?winter.s:Math.hypot(bend[0]-O[0],bend[1]-O[1]);
 const spans=plan.opening?[[0,plan.opening[0]],[plan.opening[1],len]]:[[0,len]];
 for(const [start,end] of spans)if(end>start){
  rod(base,bronze,[0,start,-.001],[0,end,-.001],.003,.003,12);
  rod(base,bright,[0,start,.00177],[0,end,.00177],.00044,.00044,8);
 }
 ring(base,bronze,[0,0,.0009],.025,.0022);ring(base,bright,[0,0,.0009],.018,.0008);
 cyl(base,bronze,[0,0,.0009],.006,.003);
 script(base,'O',-.057,0,.041);
 if(p.fold&&winter.face==='北墙'){
  rod(g,bronze,[bend[0],p.d-.001,0],[bend[0],p.d-.001,winter.xyz[2]],.003);
 }
 for(const pin of plan.pins){
   const wall=pin.face==='北墙';
   if(!pin.valid)continue;
   const mark=group(g,pin.xyz,wall?[Math.PI/2,0,0]:[0,0,-p.angle*rad]);
   mark.name='钉 '+pin.names.join(' · ');
   cyl(mark,bronze,[0,0,-.028],.0039,.057,24);
   lathe(mark,nail,[0,0,0],[[0,0],[.012,0],[.013,.00082],[.013,.0025],[.01265,.00334],[.0119,.00379],[.008,.00455],[.004,.00487],[.0001,.005],[0,.005]],48);
   ring(mark,bright,[0,0,.00358],.01218,.00027,[0,0,0],48);
   ring(mark,dark,[0,0,.00401],.01069,.00013,[0,0,0],48);
   cyl(mark,dark,[0,0,.00493],.00054,.00023,12);
   pin.names.forEach((name,i)=>script(mark,name,(i===0?-1:1)*.068,0,.039));
 }
 if(plan.gap<0&&!['西墙','东墙'].includes(winter.face)){
  const warning=mat('#bd3c21',{emissive:'#b22910',emissiveIntensity:.48});
  ring(g,warning,[winter.xyz[0],p.d-.005,Math.max(.027,winter.xyz[2])],.098,.006,[Math.PI/2,0,0],56);
 }
 return g;
}
export function track(k,plan,date,probe){
 const z=k.zone('日迹',[0,0,0,plan.p.w,plan.p.d,.001],'metal');
 const p=plan.p,day=daylight(p,date);
 const m=k.mat('#e3bd78',{transparent:true,opacity:.61,depthWrite:false,emissive:'#9c632b',emissiveIntensity:.21});
 let last=null,length=0;
 for(let v=day.rise;v<=day.set;v+=3){
   const u=sun(p,date,v).dir,b=intercept(p,u);
   if(!b||b.face!=='地面'||dot(u,plan.N)<0||purlinHit(p,u,b.t)||plan.rafter!=null){last=null;continue}
   const now=[b.xyz[0],b.xyz[1],.001];
   if(probe&&probe(u,b.t)){last=null;continue}
   const toLine=p=>(p[0]-plan.O[0])*plan.north[1]-(p[1]-plan.O[1])*plan.north[0];
   if(last&&Math.min(Math.abs(toLine(now)),Math.abs(toLine(last)))>.12&&toLine(now)*toLine(last)>0){
    const delta=plus(now,last,-1),d=Math.hypot(...delta);
    let s=0;while(s<d-1e-8){
     const r=length%.066;
     const end=Math.min(d,s+Math.max(1e-7,(r<.034?.034:.066)-r));
     if(r<.034&&end-s>1e-5)k.rod(z,m,plus(last,delta,s/d),plus(last,delta,end/d),.00095,.00095,5);
     length+=end-s;s=end;
    }
   }
   last=now;
 }
 return z;
}

