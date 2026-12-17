import {stairwell} from './sun.mjs';
// 节气光历 · 苏州老宅。全屋按实测净尺寸构造，室内西南墙角为原点。
const {PI,sin,cos,min,max,ceil,floor,hypot,atan,abs}=Math;
const tau=2*PI, upright=[PI/2,0,0], alongX=[0,PI/2,0];
const ground=-3.2, baseTop=ground-.01;
// 断面有实体厚度，避免远观时背后的构件透出。
const slice=.008;
const kiln=['#46505a','#505962','#59626a','#525c65','#4f5760'];
const clay=['#a79a89','#998e7f','#afa28f','#a39786','#a09282'];

// 重复的瓦、望砖按材质一次写进几何，避免每块瓦占用一个 Object3D。
function solids(k,parent){
  const bank=new Map();
  function face(material,a,b,c,d){
    let buf=bank.get(material);
    if(!buf){buf={v:[],idx:[]};bank.set(material,buf)}
    const at=buf.v.length/3;
    buf.v.push(...a,...b,...c);buf.idx.push(at,at+1,at+2);
    if(d){buf.v.push(...d);buf.idx.push(at,at+2,at+3)}
  }
  function finish(){
    const {T}=k;
    for(const [m,{v,idx}] of bank){
      const g=new T.BufferGeometry(),uv=new Float32Array(2*v.length/3);
      for(let i=0,j=0;i<v.length;i+=3){uv[j++]=v[i]+.17*v[i+1];uv[j++]=v[i+1]+v[i+2]}
      g.setAttribute('position',new T.Float32BufferAttribute(v,3));
      g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(idx);
      g.computeVertexNormals();k.mesh(parent,m,g);
    }
  }
  return {face,finish};
}

// 在坡面的局部坐标里施工。Y 顺坡，Z 垂直于望砖，孔板下皮 Z=0。
function pitch(plan,south){
  const {p:{ridge,d},slope}=plan;
  const a=atan(slope)*(south?1:-1),c=cos(a);
  const wing=south?.75:.31;
  const len=(d/2+wing-.019)/c-.117*slope;
  const sign=south?-1:1;
  return {a,c,len,sign,wing,origin:[0,d/2,ridge]};
}

// 每个被开口碰到的实体分成至多四段。瓦面真实断开，椽和桁保持原状。
function notch(x0,x1,y0,y1,hole,put){
  if(x0>=x1||y0>=y1)return;
  if(!hole||hole.x0>=x1||hole.x1<=x0||hole.y0>=y1||hole.y1<=y0){
    put(x0,x1,y0,y1);return;
  }
  const a=max(x0,hole.x0),b=min(x1,hole.x1),c=max(y0,hole.y0),d=min(y1,hole.y1);
  if(x0<a)put(x0,a,y0,y1);
  if(b<x1)put(b,x1,y0,y1);
  if(y0<c)put(a,b,y0,c);
  if(d<y1)put(a,b,d,y1);
}

function aperture(k,plan,inner,outer,hole){
  const {group,lathe,cyl,box,ring,mat}=k;
  const {x,y,x0,x1,y0,y1}=hole,r=plan.p.diam/2000;
  const frame=group(inner,[x,y,0]),cap=group(outer,[x,y,0]);
  const patina=mat('#9d7141'),n=64;
  const rim=max(.056,r+.023),bell=.151;
  // 下面一道无限薄的精确圆口。上层做喇叭状采光斗，外缘搭在瓦面上。
  const skin=solids(k,frame);
  const edge=[],mouth=[],throat=[];
  const left=x0-x,right=x1-x,low=y0-y,high=y1-y;
  for(let i=0;i<n;i++){
    const t=tau*i/n,u=cos(t),v=sin(t),j=i%(n/4)/(n/4);
    const a=right-left,b=high-low;
    const [X,Y]=i<n/4?[right,low+j*b]:i<n/2?[right-j*a,high]:
      i<3*n/4?[left,high-j*b]:[left+j*a,low];
    // 斗口沿方形周线等距布点，喉口沿真正的圆等角度布点。
    const ca=(u+v)*Math.SQRT1_2,sa=(v-u)*Math.SQRT1_2;
    edge.push([X,Y,0]);mouth.push([X,Y,bell]);throat.push([r*ca,r*sa,0]);
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    skin.face(patina,throat[i],throat[j],edge[j],edge[i]);
    skin.face('bronze',throat[j],throat[i],mouth[i],mouth[j]);
    skin.face('iron',edge[i],edge[j],mouth[j],mouth[i]);
  }
  skin.finish();
  // 立口外侧的泛水和内侧螺丝均让开光孔。
  for(const ix of [left,right])box(cap,'bronze',[ix,(high+low)/2,bell],[.029,high-low+.027,.011],.003);
  for(const iy of [low,high])box(cap,'bronze',[(left+right)/2,iy,bell],[right-left-.028,.029,.011],.003);
  ring(frame,'brass',[0,0,-.0028],rim,.003,[0,0,0],40);
  ring(frame,'brass',[0,0,-.001],r+.003,.0013,[0,0,0],48);
  for(let i=0;i<8;i++){
    const a=(i+.5)*tau/8;
    cyl(frame,'brass',[(rim-.008)*cos(a),(rim-.008)*sin(a),-.0025],.0026,.005,10);
  }
}

function covering(k,plan,south){
  const {zone,group}=k,{p:{d,w,ridge,eave,x},O,slope}=plan;
  const {origin,a,c,len,sign,wing}=pitch(plan,south);
  const ext=[-.34,south?-.83:d/2-.19,eave-wing*slope-.16,w+.035,south?d/2+.26:d+.42,ridge+.23];
  const prefix=south?'南坡':'北坡';
  const outer=group(zone(prefix+'瓦面',ext,'shell'),origin,[a,0,0]);
  const inner=group(zone(prefix+'望砖',ext,'frame'),origin,[a,0,0]);
  const roof=solids(k,outer),deck=solids(k,inner);
  const start=-.27;
  const hole=south?{x,y:(O[1]-d/2)/c}:null;
  if(hole){
    const r=plan.p.diam/2000;
    Object.assign(hole,{x0:max(start,x-.196),x1:min(w,x+.196),
      y0:hole.y-.182,y1:min(max(.013,r),hole.y+.182)});
    aperture(k,plan,inner,outer,hole);
  }
  // 望砖留细灰缝，背铺整层灰泥。两坡的底面交于实测净屋脊。
  function panel(m,x0,x1,v0,v1,low,high){
    const a=[x0,v0,low],b=[x1,v0,low],c=[x1,v1,low],d=[x0,v1,low];
    const e=[x0,v0,high],f=[x1,v0,high],g=[x1,v1,high],h=[x0,v1,high];
    deck.face(m,d,c,b,a);deck.face(m,e,f,g,h);
    deck.face(m,a,b,f,e);deck.face(m,b,c,g,f);
    deck.face(m,c,d,h,g);deck.face(m,d,a,e,h);
  }
  notch(start,w,min(0,sign*len),max(0,sign*len),hole,(x0,x1,v0,v1)=>panel('#756c5e',x0,x1,v0,v1,.028,.042));
  const rows=ceil(len/.33),dx=w/plan.rafters.length,dy=len/rows;
  for(let i=-2;i<=plan.rafters.length;i++){
    const l=max(start,dx*(i-.5)+.001),r=min(w,dx*(i+.5)-.001);
    for(let j=0;j<rows;j++){
      const y=sign*(j+.5)*dy;
      const m=clay[(i*i+3*j+j*i+23)%clay.length];
      notch(l,r,y-dy/2+.0015,y+dy/2-.0015,hole,(x0,x1,v0,v1)=>panel(m,x0,x1,v0,v1,0,.028));
    }
  }
  deck.finish();
  // 板瓦为凹槽，筒瓦覆于接缝，坡下端互相搭接。每块瓦上下表面、侧壁和端口均封闭。
  const nx=Math.round((w-start-.084)/.178),ny=ceil(len/.217);
  const bw=(w-start-.045)/nx,run=len/ny;
  for(let i=0;i<=2*nx;i++){
    const cover=i%2===0,mid=start+.045+i*bw/2;
    const half=cover?.045:bw/2+.0002,n=cover?7:5;
    const arc=t=>cover?.083+.039*Math.sqrt(max(0,1-t*t)):.053+.029*t*t;
    for(let j=0;j<ny;j++){
      const along=(ny-j)*run,lo=sign*along,hi=sign*(along-run-(j===ny-1?.001:.035));
      const m=kiln[(4*i+3*j+i*j+j*j)%kiln.length];
      notch(max(start,mid-half),min(w,mid+half),min(lo,hi),max(lo,hi),hole,(x0,x1,v0,v1)=>{
        const band=(x,v)=>[x,v,arc((x-mid)/half)+.011*(1-abs(v-lo)/abs(hi-lo))];
        const inside=([x,y,z])=>[x,y,z-.011];
        let a=band(x0,v0),d=band(x0,v1),e=inside(a),h=inside(d);
        roof.face(m,h,e,a,d);
        for(let t=1;t<=n;t++){
          const x=x0+t*(x1-x0)/n;
          const b=band(x,v0),c=band(x,v1),f=inside(b),g=inside(c);
          roof.face(m,a,b,c,d);roof.face(m,h,g,f,e);
          roof.face(m,e,f,b,a);roof.face(m,g,h,d,c);
          if(t===n)roof.face(x1>=w-.0001?'cut':m,f,g,c,b);
          a=b;d=c;e=f;h=g;
        }
      });
    }
  }
  roof.finish();
  // 断面单独封色，露出望砖、灰背与筒瓦各层的轮廓。
  k.box(outer,'cut',[w+slice/2,sign*len/2,.0415],[slice,len,.083],0);
}

export function updateHole(k,plan){covering(k,plan,true)}

// 以 XZ 为正立面的薄雕件，原点位于向南的一面。
function carving(k,p,m,xyz,points,thickness,bevel=.002){
  const {T}=k;
  const g=new T.ExtrudeGeometry(new T.Shape(points.map(q=>new T.Vector2(...q))),
    {depth:thickness,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1});
  return k.mesh(p,m,g,[xyz[0],xyz[1]+thickness,xyz[2]],upright);
}

function tilesAndRidge(k,plan,roof,frame){
  const {group,box,cyl,ring,sweep,rod}=k;
  const {p:{w,d,ridge,eave},purlins,rafters,rw,slope}=plan;
  const dark='#343d46',edge='#858989',grey='#626d74';
  for(const {y,z,r} of purlins){
    cyl(frame,'wood',[(w-.246)/2,y,z],r,w+.246,24,alongX).name='桁条';
    cyl(roof,'cut',[w+slice/2,y,z],r,slice,24,alongX);
    cyl(roof,'blackwood',[-.249,y,z],r+.006,.018,24,alongX);
  }
  for(const south of [true,false]){
    const {origin,a,c,sign,wing,len}=pitch(plan,south);
    const p=group(frame,origin,[a,0,0]),skin=group(roof,origin,[a,0,0]);
    // 椽下皮与圆桁相切，椽宽和间隔同放样计算用的框架。
    const h=max(.042,.192*c-.106);
    for(const x of [-.19,...rafters]){
      box(p,'oak',[x,sign*len/2,-h/2],[rw,len,h],.004).name='椽子';
      box(p,'wood',[x,sign*(len+.007),-h/2],[rw+.001,.016,h+.001],.002);
      cyl(p,'oak',[x,sign*(len+.016),-h/2],.016,.004,10,upright);
    }
    const X=(w-.27)/2;
    box(p,'wood',[X,sign*(len-.263),-h-.031],[w+.27,.087,.063],.005);
    box(skin,'blackwood',[X,sign*len,.009],[w+.27,.028,.049],.004);
    box(skin,'cut',[w+slice/2,sign*(len-.263),-h-.031],[slice,.087,.063],0);
    box(skin,'cut',[w+slice/2,sign*len,.009],[slice,.028,.049],0);
    // 侧梢封边，上扣灰脊与三道出线。
    box(skin,'tile',[-.266,sign*len/2,.046],[.092,len,.177],.008);
    for(const [z,r,m] of [[.141,.035,dark],[-.023,.015,edge],[.04,.012,grey]])
      cyl(skin,m,[-.286,sign*len/2,z],r,len,10,upright);
    // 瓦当、莲瓣滴水与砚边细圈，最南外缘严格落在 y=-.75m。
    const nx=Math.round((w+.27-.084)/.178),dx=(w+.27-.045)/nx;
    const y=south?-wing:d+wing;
    const ends=group(roof,[0,y-sign*.023,eave-wing*slope],[0,0,south?0:PI]);
    const side=south?1:-1;
    const tip=[[-.084,.088],[.084,.088],[.084,.04],[.062,.025],[.041,.011],
      [.012,-.022],[0,-.032],[-.012,-.022],[-.041,.011],[-.062,.025],[-.084,.04]];
    for(let i=0;i<nx;i++){
      const x=side*(-.225+i*dx);
      const row=group(ends,[x,0,.095]);
      cyl(row,'tile',[0,.017,0],.054,.051,16,upright);
      cyl(row,grey,[0,-.009,0],.048,.008,16,upright);
      cyl(row,dark,[0,-.0135,0],.037,.003,16,upright);
      cyl(row,edge,[0,-.015,0],.009,.004,10,upright);
      for(let j=0;j<5;j++){
        const a=tau*j/5;
        rod(row,grey,[.012*sin(a),-.014,.012*cos(a)],[.03*sin(a),-.014,.03*cos(a)],.007,.003,5);
      }
      const drip=group(ends,[x+side*dx/2,0,0]);
      carving(k,drip,'tile',[0,.0005,0],tip,.039,0);
      carving(k,drip,grey,[0,-.005,0],[[-.061,.068],[.061,.068],[.057,.045],[.027,.024],
        [0,-.009],[-.027,.024],[-.057,.045]],.006,0);
      for(let j=-1;j<=1;j++)
        rod(drip,dark,[j*.01,-.006,.018],[j*.038,-.006,.052],.0025,.006,5);
    }
  }
  // 正脊压住两坡接缝，端头用逐层出挑的瓦片收成微翘脊头。
  const center=(w-.305)/2,span=w+.305;
  for(const [z,dy,h,m] of [[.098,.248,.088,'tile'],[.163,.205,.05,dark],
    [.227,.154,.09,'tile'],[.269,.182,.035,grey]]){
    box(roof,m,[center,d/2,ridge+z],[span,dy,h],.006);
    box(roof,'cut',[w+slice/2,d/2,ridge+z],[slice,dy,h],0);
  }
  const n=ceil(span/.214);
  for(let j=0;j<n;j++){
    const dx=span/n;
    cyl(roof,kiln[j%5],[center-span/2+dx*(j+.5),d/2,ridge+.283],.093,dx-.002,16,alongX);
    cyl(roof,grey,[center-span/2+dx*(j+.05),d/2,ridge+.283],.096,.016,16,alongX);
  }
  for(const side of [-1,1]){
    const head=group(roof,[side<0?-.296:w-.008,d/2,ridge],[0,0,side<0?PI:0]);
    carving(k,head,dark,[-.015,-.099,0],[[-.34,.226],[0,.186],[0,.56],[-.052,.54],
      [-.091,.456],[-.18,.392],[-.29,.36]],.198,.006);
    for(const s of [-1,1]){
      const y=s*.11;
      sweep(head,grey,[[-.39,y,.322],[-.24,y,.35],[-.109,y,.412],[-.055,y,.503],[-.023,y,.578]],.019,16,6);
      ring(head,'tile',[-.117,y,.321],.048,.011,upright,12);
      cyl(head,edge,[-.117,y,.321],.014,.019,10,upright);
      rod(head,'tile',[-.266,y,.288],[-.153,y,.287],.01,.024,8);
    }
    sweep(head,'tile',[[-.38,0,.328],[-.257,0,.35],[-.119,0,.411],[-.055,0,.49],
      [-.034,0,.565]],[.088,.089,.087,.065,.043],14,10);
    box(head,'tile',[-.073,0,.523],[.107,.202,.044],.007,[0,.45,0]);
  }
}

function plaster(k){
  const {tex,mat}=k;
  let seed=1707;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const map=tex(768,768,(ctx,w,h)=>{
    const m=ctx.createLinearGradient(0,0,0,h);
    for(const [a,c] of [[0,'#c2bdaf'],[.06,'#ece6d7'],[.27,'#fffdf7'],[.78,'#f8f7ef'],[.94,'#e9e4d8'],[1,'#c2baa5']])
      m.addColorStop(a,c);
    ctx.fillStyle=m;ctx.fillRect(0,0,w,h);
    for(let i=0;i<600;i++){
      const x=rand()*w,y=rand()<.72?0:h,s=y>0?-1:1;
      const height=5+rand()**4*(s>0?210:75),width=1+rand()**3*7;
      const g=ctx.createLinearGradient(0,y,0,y+s*height);
      g.addColorStop(0,'rgba(61,49,31,.105)');g.addColorStop(1,'rgba(61,49,31,0)');
      ctx.fillStyle=g;ctx.fillRect(x,y,width,s*height);
    }
    for(let i=0;i<5500;i++){
      const x=rand()*w,y=rand()*h;
      ctx.fillStyle='rgba(97,92,75,.068)';ctx.fillRect(x,y,1+rand(),rand()*2+.4);
    }
  });
  return mat('wall',{map});
}

// 窗扇由抱框、抹头、夹堂板与格心组成，圆形开光内的木棂逐根裁去。
function lattice(k,frame,w){
  const {box,group,cyl,ring,rod,mat,T}=k;
  const glass=mat('#bcdad8',{roughness:.19,metalness:.23,transparent:true,opacity:.065,depthWrite:false,side:T.DoubleSide});
  const side=.23,dx=(w-side*2)/4;
  const c=(.86+2.62)/2;
  const along=(p,m,x0,x1,y,z,t,d=.027)=>{
    if(x1>x0)box(p,m,[(x0+x1)/2,y,z],[x1-x0,d,t],0);
  };
  const vert=(p,m,x,y,z0,z1,t,d=.027)=>{
    if(z1>z0)box(p,m,[x,y,(z0+z1)/2],[t,d,z1-z0],0);
  };
  for(const x of [side-.035,w-side+.035]){
    box(frame,'wood',[x,-.059,c],[.071,.146,1.76],.004).name='抱框';
    box(frame,'oak',[x,-.137,c],[.039,.016,1.76],.004);
  }
  for(let i=0;i<4;i++){
    const x=side+dx*(i+.5),p=group(frame,[x,-.05,c]);
    const ww=dx-.074,hh=1.416,R=min(.238,ww*.33);
    for(const s of [-1,1]){
      box(p,'wood',[s*(dx-.038)/2,0,0],[.036,.067,1.76],.003);
      box(p,'oak',[s*(dx-.066)/2,.015,0],[.01,.047,1.756],.002);
      box(p,'wood',[0,0,s*.855],[ww,.065,.05],.003);
      box(p,'wood',[0,0,s*.724],[ww,.055,.032],.002);
      box(p,'oak',[0,0,s*.785],[ww,.024,.091],.003).name='夹堂板';
      box(p,'wood',[0,.016,s*.785],[ww-.043,.011,.058],.004);
      box(p,'wood',[0,-.016,s*.785],[ww-.043,.011,.058],.004);
      for(const u of [-1,1]){
        const z=s*.785;
        rod(p,'oak',[u*ww*.44,.024,z],[u*ww*.28,.024,z],.003,.003,6);
        box(p,'oak',[u*.096,.023,z],[.025,.007,.025],0,[0,PI/4,0]);
      }
    }
    const columns=max(4,Math.round(ww/.136)),rows=max(8,Math.round(hh/(ww/columns)));
    for(let j=1;j<columns;j++){
      const u=ww*(j/columns-.5);
      if(abs(u)<R){
        const a=Math.sqrt(R*R-u*u);
        vert(p,'wood',u,.001,a,hh/2,.017);vert(p,'wood',u,.001,-hh/2,-a,.017);
      }else vert(p,'wood',u,.001,-hh/2,hh/2,.017);
    }
    for(let j=1;j<rows;j++){
      const z=hh*(j/rows-.5);
      if(abs(z)<R){
        const a=Math.sqrt(R*R-z*z);
        along(p,'wood',-ww/2,-a,0,z,.017);along(p,'wood',a,ww/2,0,z,.017);
      }else along(p,'wood',-ww/2,ww/2,0,z,.017);
    }
    // 一粗一细两道圆边和八个短如意头。光从中间完整穿过。
    ring(p,'wood',[0,0,0],R,.014,upright,40);
    ring(p,'oak',[0,0,0],R-.033,.0065,upright,40);
    for(let j=0;j<8;j++){
      const a=tau*j/8;
      box(p,'wood',[(R-.019)*cos(a),.001,(R-.019)*sin(a)],[.031,.02,.02],0,[0,-a,0]);
    }
    const latch=dx*.5*(i%2===0?1:-1);
    box(p,'bronze',[latch*.962,.037,-.307],[.029,.01,.09],.004);
    cyl(p,'brass',[latch*.962,.048,-.292],.01,.021,10,upright);
    ring(p,'brass',[latch*.962,.056,-.313],.019,.0027,upright,12);
    const pane=box(p,glass,[0,-.021,0],[ww,.003,hh],0);
    pane.name='旧窗玻璃';pane.castShadow=false;
  }
}

function entry(k,lower,w){
  const {box,cyl,ring,group}=k;
  const mid=w/2,half=.18*w,z=ground;
  const opening=half*2;
  box(lower,'stone',[mid,-.101,z+.025],[opening,.199,.05],.008);
  box(lower,'wood',[mid,-.086,z+2.51],[w,.187,.148],.008);
  // 门扇分向两侧收起，保留完整门洞。
  for(const s of [-1,1]){
    const jamb=mid+s*(half+.048);
    box(lower,'wood',[jamb,-.09,z+1.219],[.096,.182,2.438],.004);
    const wid=min(half,mid-half-.185);
    const p=group(lower,[mid+s*(half+wid*.5),-.222,z+.046]);
    for(const a of [-1,1])box(p,'wood',[a*(wid-.068)/2,0,1.1825],[.068,.073,2.365],.005);
    for(const level of [.045,.77,2.31])
      box(p,'wood',[0,0,level],[wid-.136,.07,.09],.004);
    box(p,'oak',[0,0,.404],[wid-.136,.046,.632],.005);
    box(p,'wood',[0,-.029,.404],[wid-.191,.017,.562],.006);
    box(p,'paper',[0,.019,1.54],[wid-.136,.014,1.45],.002);
    for(let i=-1;i<=1;i++)box(p,'wood',[i*(wid-.136)/4,0,1.54],[.021,.03,1.45],.002);
    for(let j=1;j<=8;j++)box(p,'wood',[0,-.008,.815+1.45*j/9],[wid-.136,.026,.021],.002);
    const latch=-s*(wid-.073)/2;
    cyl(p,'bronze',[latch,-.046,.888],.048,.02,14,upright);
    ring(p,'brass',[latch,-.073,.859],.045,.006,upright,16);
    cyl(p,'brass',[latch,-.065,.901],.014,.036,12,upright);
  }
  const tw=opening+.19;
  for(let i=0;i<=14;i++)box(lower,'wood',[mid+(i/14-.5)*tw,-.146,z+2.79],[.03,.047,.411],.002);
  for(let j=0;j<4;j++)
    box(lower,'wood',[mid,-.146,z+2.578+.137*j],[tw+.032,.048,.031],.002);
}

function walls(k,plan,frame,lower,shell,east,eastBelow){
  const {box}=k;
  const {p:{w,d,eave,ridge},slope}=plan;
  const stucco=plaster(k);
  const cut=(p,y,z,dy,h)=>box(p,'cut',[w+slice/2,y,z],[slice,dy,h],0);
  // 南北檐墙的室内面与室外粉墙分别受光，净面落在 y=0 和 y=d。
  function strip(p,x0,x1,y0,y1,z0,z1,bottom=false){
    if(z1<=z0||x1<=x0)return;
    const dx=x1-x0,dy=y1-y0,h=z1-z0,x=(x0+x1)*.5,z=(z0+z1)*.5;
    const front=y1<=0,sign=front?-1:1;
    const inFace=front?y1:y0;
    box(shell,stucco,[x,inFace+sign*(dy+.011)/2,z],[dx,dy-.011,h],0);
    box(p,bottom?'#e8dcc0':'wall',[x,inFace+sign*.0055,z],[dx,.011,h],0);
    if(x1===w)cut(shell,(y0+y1)/2,z,dy,h);
  }
  for(const south of [true,false]){
    // 檐口标高取内皮。墙厚范围内的上缘沿屋面降低，不让粉墙从瓦沟探出。
    const edgeHeight=eave-.18*slope,y=south?0:d,outerY=south?-.18:d+.18;
    const wedge=solids(k,frame);
    const a=[0,y,edgeHeight],b=[0,outerY,edgeHeight],c=[0,y,eave];
    const A=[w,y,edgeHeight],B=[w,outerY,edgeHeight],C=[w,y,eave];
    if(south){
      wedge.face('wall',a,c,C,A);wedge.face('wall',b,B,C,c);
      wedge.face('wall',a,A,B,b);wedge.face('wall',a,b,c);wedge.face('cut',A,C,B);
    }else{
      wedge.face('wall',a,A,C,c);wedge.face('wall',b,c,C,B);
      wedge.face('wall',a,b,B,A);wedge.face('wall',a,c,b);wedge.face('cut',A,B,C);
    }
    wedge.finish();
    if(!south){
      strip(frame,0,w,d,d+.18,0,edgeHeight);
      strip(lower,0,w,d,d+.18,ground,0,true);
    }else{
      strip(frame,0,w,-.18,0,0,.794);
      strip(frame,0,w,-.18,0,2.78,edgeHeight);
      for(const x0 of [0,w-.16])strip(frame,x0,x0===0?.16:w,-.18,0,.86,2.62);
      const half=.18*w;
      strip(lower,0,w/2-half,-.18,0,ground,0,true);
      strip(lower,w/2+half,w,-.18,0,ground,0,true);
      strip(lower,w/2-half,w/2+half,-.18,0,ground+3,0,true);
    }
    for(const [z,h,b,m] of [[ground+.123,.246,.213,'rock'],[ground+.262,.033,.224,'stone'],[-.183,.16,.195,'wood']]){
      const y0=south?-b/2:d+b/2;
      const dx=south?w*.32:w;
      const spans=south?[dx*.5,w-dx*.5]:[w*.5];
      for(const x of spans)box(shell,m,[x,y0,z],[dx,b,h],.004);
      cut(shell,y0,z,b,h);
    }
    if(!south){
      // 正中留白，铜线折墙的轨迹不被踢脚与横枋遮挡。
      const width=w*.385;
      for(const x of [width/2,w-width/2])
        box(frame,'wood',[x,d-.004,.0525],[width,.008,.105],.002);
      box(lower,'wood',[w/2,d-.004,ground+.083],[w,.008,.166],.003);
    }
    // 前后檐共用的联系枋。
    const z=south?2.7:eave-.39,dy=south?.253:.168,center=south?-.056:d+.007;
    box(frame,'wood',[w/2,center,z],[w,dy,.16],.006);
    cut(shell,center,z,dy,.16);
  }
  box(frame,'oak',[w/2,.018,.827],[w,.424,.066],.006).name='窗槛';
  cut(shell,.018,.827,.424,.066);
  for(const [z,m,dy,h] of [[.766,'wood',.027,.054],[.697,'oak',.012,.01],[.054,'wood',.016,.108]]){
    box(frame,m,[w/2,dy/2,z],[w,dy,h],.002);cut(shell,dy/2,z,dy,h);
  }
  // 整块山墙包含三角山尖。外层保留雨痕，内层留给字画。
  for(const right of [true,false]){
    const p=right?east:frame,q=right?eastBelow:lower,skin=right?east:shell;
    const sign=right?1:-1,x=right?w:0;
    const H=eave-.18*slope;
    box(skin,stucco,[x+sign*.096,(d)/2,H/2],[.168,d+.36,H],0);
    box(p,'wall',[x+sign*.006,d/2,H/2],[.012,d+.36,H],0);
    box(q,stucco,[x+sign*.09,d/2,ground/2],[.18,d+.36,-ground],0);
    const top=solids(k,p),u=x-.18*(right?0:1),v=u+.18;
    const a=[u,-.18,H],b=[u,d+.18,H],c=[u,d/2,ridge];
    const A=[v,-.18,H],B=[v,d+.18,H],C=[v,d/2,ridge];
    top.face('wall',c,b,a);top.face('wall',A,B,C);top.face('wall',a,A,C,c);
    top.face('wall',c,C,B,b);top.face('wall',a,b,B,A);top.finish();
    box(p,'wood',[x-sign*.004,d/2,.0525],[.008,d,.105],.002);
    box(q,'wood',[x-sign*.004,d/2,ground+.083],[.008,d,.166],.002);
    box(q,'rock',[x+sign*.107,d/2,ground+.123],[.214,d+.41,.246],.006);
    box(q,'stone',[x+sign*.112,d/2,ground+.262],[.224,d+.44,.033],.004);
  }
  lattice(k,frame,w);entry(k,lower,w);
}

function timber(k,plan,frame,lower,east,eastBelow){
  const {box,cyl,group,ring,rod,lathe,sweep}=k;
  const {p:{w,d,eave},purlins}=plan;
  const middle=purlins[1].z-.106-.184,crown=purlins[2].z-.106;
  // 浅坡实测时压低五架梁，为三架梁下的瓜柱留出高度。
  const main=min(eave-.395,middle-.212),low=main-.114,high=main+.114;
  for(const right of [false,true]){
    const p=right?east:frame,q=right?eastBelow:lower,x=right?w-.13:.13;
    for(const front of [true,false]){
      const sign=front?1:-1,y=front?.10:d-.10;
      for(const below of [false,true]){
        const g=group(below?lower:frame,[x,y,below?ground:0]);
        const h=below?2.866:low;
        lathe(g,'stone',[0,0,0],[[0,0],[.126,0],[.129,.014],[.129,.035],[.12,.043],[.11,.046],
          [.104,.059],[.107,.069],[.119,.086],[.119,.11],[.103,.133],[.1,.148],[.112,.153],[.112,.166],[0,.166]],16).name='柱础';
        cyl(g,'rock',[0,0,.052],.111,.013,16);
        cyl(g,'wood',[0,0,(h+.166)/2],.09,h-.166,20,[0,0,0],.082).name='檐柱';
        for(const [z,r,t,m] of [[.179,.096,.026,'blackwood'],[h-.104,.091,.012,'oak'],[h-.079,.099,.031,'wood']])
          cyl(g,m,[0,0,z],r,t,16);
        box(g,'wood',[0,0,h-.031],[.196,.195,.064],.007);
      }
      // 云头挂落取向沿前后檐，四隅各一，梁端留透空的卷草。
      const corbel=group(frame,[x,y,low-.004],[0,0,right?PI:0]);
      carving(k,corbel,'wood',[0,-.036,0],[[.069,0],[.608,0],[.608,-.054],[.551,-.079],
        [.45,-.084],[.317,-.111],[.243,-.151],[.202,-.202],[.18,-.281],[.15,-.315],[.073,-.315]],.072,.004);
      sweep(corbel,'wood',[[.096,0,-.376],[.182,0,-.36],[.252,0,-.236],[.346,0,-.17],
        [.47,0,-.142],[.554,0,-.146],[.60,0,-.087],[.555,0,-.052]],.018,17,7);
      ring(corbel,'oak',[.169,0,-.296],.045,.013,upright,14);
      for(const a of [-1,1])sweep(corbel,'oak',[[.115,.036*a,-.224],[.208,.036*a,-.114],
        [.34,.036*a,-.070],[.54,.036*a,-.042]],.0055,10,6);
      rod(corbel,'wood',[.442,0,-.043],[.445,0,-.152],.014,.009,7);
    }
    box(q,'wood',[x,d/2,-.265],[.192,d-.024,.149],.005);
    box(p,'wood',[x,d/2,main],[.196,d+.265,.228],.007).name='五架梁';
    box(p,'oak',[x,d/2,low+.025],[.204,d+.243,.019],.003);
    for(const r of [1,3]){
      const y=purlins[r].y,H=middle-high-.02;
      box(p,'wood',[x,y,high+H/2],[.153,.167,H],.006).name='瓜柱';
      for(const z of [high+.025,middle-.026])box(p,'oak',[x,y,z],[.178,.257,.052],.004);
      for(const dir of [-1,1])
        rod(p,'wood',[x,y+dir*.074,middle-.103],[x,y+dir*.38,high+.023],.042,.05,8);
    }
    box(p,'wood',[x,d/2,middle+.092],[.17,d/2+.366,.184],.006).name='三架梁';
    const base=middle+.184;
    box(p,'wood',[x,d/2,(base+crown)/2],[.15,.157,crown-base],.006).name='脊瓜柱';
    box(p,'oak',[x,d/2,crown-.037],[.183,.316,.077],.006);
    for(const s of [-1,1])rod(p,'wood',[x,d/2+s*.04,crown-.095],[x,d/2+s*.405,base+.024],.048,.057,8);
  }
}

// 楼板开洞和木梯、栏杆都共用这一组平面坐标。
function staircase(k,plan,upper,lower,shell){
  const {p:{w,d}}=plan;
  const {group,box,cyl,lathe,rod}=k;
  const {west,east,south,north}=stairwell(plan.p);
  const hole={x0:west,x1:east,y0:south,y1:north};
  const bottom=ground;
  function slab(parent,m,x0,x1,y0,y1,z,h,b=0){
    box(parent,m,[(x0+x1)/2,(y0+y1)/2,z-h/2],[x1-x0,y1-y0,h],b);
  }
  // 向上是青灰金砖，向下是铺在木楞上的木楼板。
  notch(0,w,0,d,hole,(x0,x1,y0,y1)=>{
    slab(lower,'wood',x0,x1,y0,y1,-.095,.085,.002);
    slab(upper,'#6e7069',x0,x1,y0,y1,-.017,.078);
  });
  slab(lower,'#72695e',0,w,0,d,bottom-.007,.003);
  const tone=['#a7aaa4','#a3a8a6','#aeb1a9','#acafaa','#9fa6a4'];
  const bricks=tone.map(color=>k.mat('brick',{color,roughness:.43}));
  const size=.5,nx=ceil(w/size),ny=ceil(d/size);
  for(let i=0;i<nx;i++){
    for(let j=0;j<ny;j++){
      const x0=i*size+.0013,x1=min((i+1)*size,w)-.0013;
      const y0=j*size+.0013,y1=min((j+1)*size,d)-.0013;
      if(x1<=x0||y1<=y0)continue;
      const m=bricks[(i*19+j*3+i*j+j*j)%bricks.length];
      notch(x0,x1,y0,y1,hole,(a,b,c,e)=>slab(upper,m,a,b,c,e,0,.017,.002));
      slab(lower,'brick',x0,x1,y0,y1,bottom,.007,.0016);
    }
  }
  for(let j=0;j<ny;j++){
    const y=(j+.5)*d/ny,wide=y+.066<south||y-.066>north;
    const length=wide?w:west;
    box(lower,'wood',[length/2,y,-.26],[length,.13,.16],.005);
    if(wide)box(shell,'cut',[w+slice/2,y,-.26],[slice,.13,.16],0);
  }
  for(const x of [west-.037,east+.037])box(lower,'wood',[x,(south+north)/2,-.253],[.074,north-south,.146],.004);
  box(shell,'cut',[w+slice/2,d/2,-.09],[slice,d,.18],0);
  box(shell,'cut',[w+slice/2,d/2,bottom-.006],[slice,d,.012],0);
  // 旧宅单跑陡梯，抽去踢板以容脚尖，两侧斜梁承托。
  const xmid=(west+east)/2,width=east-west;
  const start=d*2.98/6,n=14,h=-bottom/n,run=(north-start)/(n-1);
  for(let j=0;j<n-1;j++){
    const y=start+j*run,z=bottom+(j+1)*h;
    box(lower,'oak',[xmid,y+run/2+.008,z-.022],[width-.01,run+.066,.044],.005);
    box(lower,'wood',[xmid,y-.018,z-.049],[width-.015,.016,.017],.003);
  }
  const endWest=north-.167,endEast=north-.075;
  for(const x of [west+.046,east-.046]){
    const rise=(n-1)*h,L=north-start;
    box(lower,'wood',[x,(start+north)/2,bottom+rise/2+.04],[.078,hypot(rise,L),.115],.006,[atan(rise/L),0,0]);
    // 梯段扶手进入楼板开洞之内，避开上口栏杆。
    const left=x<west+.1,tip=left?endWest:endEast;
    const a=[x,start,bottom+.84],b=[x,tip-.048,.69];
    rod(lower,'oak',a,b,.027,.027,10);
    rod(lower,'oak',b,[left?west-.036:east+.036,tip,.766],.027,.027,10);
    for(let j=0;j<n;j+=3){
      const y=start+j*run,z=bottom+(j+1)*h;
      if(y<b[1])rod(lower,'wood',[x,y,z-.012],[x,y,a[2]+(b[2]-a[2])*(y-start)/(b[1]-start)],.019,.019,8);
    }
  }
  // 楼梯口北端留整扇通行宽度，其余三面用攒接花格封护。
  function post(x,y){
    box(upper,'wood',[x,y,.409],[.064,.064,.818],.004);
    for(const [z,w,h] of [[.039,.085,.078],[.797,.082,.039]])box(upper,'oak',[x,y,z],[w,w,h],.004);
    lathe(upper,'wood',[x,y,.817],[[0,0],[.041,0],[.041,.011],[.025,.021],[.022,.03],
      [.037,.041],[.044,.063],[.037,.085],[.021,.107],[.005,.137],[0,.142]],12).name='莲苞望柱';
    cyl(upper,'brass',[x,y,.836],.032,.007,12);
    for(let i=0;i<6;i++){
      const a=i*tau/6;
      rod(upper,'oak',[x+.041*cos(a),y+.041*sin(a),.871],[x+.027*cos(a),y+.027*sin(a),.911],.006,.002,5);
    }
  }
  function rail(x,y,length,a){
    const p=group(upper,[x,y,0],[0,0,a]);
    for(const [z,h,wide,m] of [[.156,.039,.042,'wood'],[.698,.039,.042,'wood'],[.766,.054,.059,'oak']])
      box(p,m,[length/2,0,z],[length-.058,wide,h],.004);
    const count=max(3,Math.round(length/.22)),dx=length/count;
    for(let j=1;j<count;j++){
      box(p,'wood',[j*dx,0,.429],[.023,.024,.524],.002);
    }
    for(let j=0;j<count;j++){
      const x=(j+.5)*dx;
      const up=[[x-dx/2,0,.418],[x,0,.589],[x+dx/2,0,.418],[x,0,.247]];
      for(let i=0;i<4;i++)rod(p,'wood',up[i],up[(i+1)%4],.009,.009,6);
      for(const s of [-1,1])box(p,'oak',[x,0,.418+s*.222],[.018,.018,.1],0);
    }
  }
  for(const x of [west-.036,east+.036]){
    const tip=x<west?endWest:endEast;
    for(const y of [south-.009,tip])post(x,y);
    rail(x,south-.009,tip-south+.009,PI/2);
  }
  rail(west-.036,south-.009,width+.072,0);
}

function plinth(k,plan){
  const {p:{w,d,angle}}=plan;
  const {box,cyl,ring,group,zone,tex,mat,label}=k;
  const x=w+.60,y=d+.55;
  const p=zone('木座与铭牌',[-.90,-5.35,-3.68,x+.025,y,-3.185],'shell');
  const cx=(x-.90)/2,cy=(y-5.35)/2,W=x+.90,D=y+5.35;
  for(const [z0,z1,shrink,b,m] of [
    [-3.68,-3.643,.083,.012,'blackwood'],[-3.643,-3.598,.014,.011,'pale'],
    [-3.598,-3.585,.029,.004,'wood'],[-3.585,-3.258,0,.017,'pale'],
    [-3.258,-3.249,.016,.003,'oak'],[-3.249,baseTop,0,.011,'pale']]){
    box(p,m,[cx,cy,(z0+z1)/2],[W-2*shrink,D-2*shrink,z1-z0],b);
  }
  // 嵌入式拉丝铜牌，文字依东视面由南向北排列。
  const z=-3.42;
  const plate=tex(2048,256,(ctx,W,H)=>{
    const gradient=ctx.createLinearGradient(0,0,0,H);
    for(const [t,c] of [[0,'#c3a065'],[.34,'#f1d39a'],[.73,'#d2ab69'],[1,'#b18449']])
      gradient.addColorStop(t,c);
    ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H);
    for(let i=0;i<H;i++){
      ctx.fillStyle='rgba(93,64,30,'+(.03+.028*sin(i*1.29))+')';ctx.fillRect(0,i,W,1);
    }
    ctx.fillStyle=ctx.strokeStyle='#402918';ctx.lineWidth=3;
    ctx.strokeRect(21,17,W-42,H-34);ctx.lineWidth=1;ctx.strokeRect(28,24,W-56,H-48);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 122px KaiTi, STKaiti, serif';
    [...'节气光历'].forEach((ch,i)=>ctx.fillText(ch,210+i*146,134));
    ctx.fillRect(822,70,3,116);
    ctx.font='bold 79px KaiTi, STKaiti, serif';ctx.fillText('苏州老宅 · 二楼茶室',1228,135);
    ctx.fillRect(1645,70,3,116);
    ctx.font='bold 84px SimSun, Georgia, serif';ctx.fillText('1∶30',1802,135);
  });
  box(p,'wood',[x-.002,cy,z],[.009,2.347,.302],.005);
  box(p,'brass',[x+.004,cy,z],[.011,2.32,.29],.004);
  label(p,mat('#ffffff',{map:plate,roughness:.36,metalness:.28}),[x+.01,cy,z],2.308,.285,'east');
  for(const s of [-1,1]){
    cyl(p,'brass',[x+.014,cy+s*1.081,z],.016,.009,14,alongX);
    box(p,'bronze',[x+.019,cy+s*1.081,z],[.001,.019,.003],0,[s*.4,0,0]);
  }
  const compass=group(p,[w+.304,d*.71,baseTop],[0,0,-angle*PI/180]);
  cyl(compass,'wood',[0,0,.002],.218,.006,48);
  cyl(compass,'brass',[0,0,.005],.21,.005,48);
  const dial=tex(512,512,(ctx,W,H)=>{
    ctx.translate(W/2,H/2);ctx.fillStyle='#e8d4ab';ctx.fillRect(-256,-256,W,H);
    ctx.strokeStyle=ctx.fillStyle='#453320';
    for(let i=0;i<72;i++){
      ctx.fillRect(i%9===0?-2:-1,-242,i%9===0?4:2,i%9===0?23:11);
      ctx.rotate(tau/72);
    }
    ctx.beginPath();ctx.arc(0,0,211,0,tau);ctx.lineWidth=2;ctx.stroke();
    ctx.font='bold 62px KaiTi, STKaiti, serif';ctx.textAlign='center';ctx.fillText('北',0,-140);
    for(let j=0;j<2;j++){
      for(let s of [-1,1]){
        ctx.fillStyle=j===0?(s===1?'#9d331d':'#b9543a'):(s===1?'#92785b':'#413329');
        ctx.beginPath();ctx.moveTo(0,-133);ctx.lineTo(s*29,0);ctx.lineTo(0,0);ctx.fill();
      }
      ctx.rotate(PI);
    }
    ctx.fillStyle='#442d16';ctx.fillRect(-194,-1,388,2);
    ctx.font='bold 30px Georgia,serif';ctx.fillText('S',0,178);
  });
  k.mesh(compass,mat('#ffffff',{map:dial,roughness:.56,metalness:.17}),
    new k.T.CircleGeometry(.191,48),[0,0,.008]);
  ring(compass,'brass',[0,0,.009],.191,.009,[0,0,0],48);
  cyl(compass,'brass',[0,0,.013],.0085,.012,14);
}

export function build(k,plan){
  const {p:{w,d,ridge}}=plan;
  const lower=k.zone('门厅木构',[-.25,-.32,baseTop-.002,w+.04,d+.26,.90],'lower');
  const frame=k.zone('茶室木构',[-.31,-.84,-.1,w+.01,d+.38,ridge+.02],'frame');
  const shell=k.zone('粉墙与脊饰',[-.38,-.85,baseTop-.01,w+.05,d+.42,ridge+.65],'shell');
  const east=k.zone('上层东墙',[w-.245,-.18,0,w+.18,d+.18,ridge],'frame');
  const eastBelow=k.zone('下层东墙',[w-.245,-.23,ground,w+.23,d+.23,0],'lower');
  plinth(k,plan);
  walls(k,plan,frame,lower,shell,east,eastBelow);
  timber(k,plan,frame,lower,east,eastBelow);
  staircase(k,plan,frame,lower,shell);
  tilesAndRidge(k,plan,shell,frame);
  covering(k,plan,false);
  updateHole(k,plan);
}
