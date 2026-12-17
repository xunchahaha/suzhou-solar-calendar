// 南天井与一楼。所有陈设以各自地坪为零，坐标单位为米。
export function build(k,plan) {
  const {T,group,box,cyl,ball,ring,rod,sweep,lathe,mesh,label,tex,mat,item,zone,rand}=k;
  const {PI,sin,cos,max,min,abs,hypot,pow}=Math, tau=PI*2;
  const H=-3.2, yard=zone('南天井',[-.89,-5.05,H,4.02,-.175,2.83],'garden'),
    hall=zone('一楼门厅',[0,0,H,4,6,-.17],'lower');
  const court=group(yard,[0,0,H]), room=group(hall,[0,0,H]);
  const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
  const shift=(p,a,d,z=0)=>[p[0]+cos(a)*d,p[1]+sin(a)*d,p[2]+z];
  const xyz=(p,u,x,v,y,w,z)=>p.map((a,i)=>a+u[i]*x+v[i]*y+w[i]*z);
  const V=a=>new T.Vector3(...a);
  const up=[0,0,1], flat=[PI/2,0,0];
  const sides=[-1,1];
  function geom(parent,m,pts,tris) {
    if(!pts.length)return;
    let g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));
    g.setIndex(tris.flat()); g.computeVertexNormals();
    g.setAttribute('uv',new T.Float32BufferAttribute(pts.flatMap(([x,y,z])=>[x+.25*y,z+.25*y]),2));
    return mesh(parent,m,g);
  }
  // 椭圆截面的放样，用于人物、鱼身与枝叶基部。
  function contour(p,m,path,n=14) {
    const verts=[],idx=[];
    for(const [x,y,z,a,b] of path) {
      let base=verts.length;
      for(let i=0;i<n;i++) {
        const A=tau*i/n;
        verts.push([x+a*cos(A),y+b*sin(A),z]);
        let q=base+i,r=base+(i+1)%n;
        if(base)idx.push(q-n,r-n,q,q,r-n,r);
      }
    }
    let tail=verts.length-n;
    for(let j=2;j<n;j++)idx.push(0,j,j-1,tail,tail+j-1,tail+j);
    return geom(p,m,verts,idx);
  }
  function patina(color,streaks=false){
    const map=tex(512,512,(ctx,w,h)=>{
      ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
      for(let i=0;i<21500;i++) {
        ctx.fillStyle='rgba(74,68,53,'+(.035+rand()*.13)+')';
        ctx.fillRect(rand()*w,rand()*h,.45+rand()*2,.45+rand()*1.6);
      }
      if(streaks){
        for(let i=0;i<420;i++){
          let x=rand()*w,y=rand()>.22?0:h,dy=(y?-1:1)*pow(rand(),2)*(y?75:255);
          let grad=ctx.createLinearGradient(x,y,x,y+dy);
          grad.addColorStop(0,'rgba(100,87,68,'+(.03+rand()*.12)+')');
          grad.addColorStop(1,'rgba(100,87,68,0)');
          ctx.fillStyle=grad;
          ctx.fillRect(x,y,1+rand()*11,dy);
        }
      }
    });
    return mat(color,{roughness:.86,map,bumpMap:map,bumpScale:.0012});
  }
  const milk=patina(0xe6e0d3,true), ash=patina(0x959890),
    mica=mat(0x838a85), lime=mat(0x65685d), shale=mat(0x454d4b,{roughness:.84}),
    granite=patina(0xb2afa0), mud=mat(0x44382b),
    greens=[0x516149,0x667647,0x384f39].map(c=>mat(c,{side:T.DoubleSide})),
    bark=mat(0x584134), reed=mat(0x758456), fresh=mat(0x9a9a57),
    pine=mat(0x334f42,{roughness:.31}), persimmon=mat(0xbb542c),
    amber=mat(0xc9914b,{roughness:.5}), porcelain=mat(0xe5e0d1,{roughness:.19});

  // 乌砖缝、青石长板和卵石梅花铺地。花心沿入户正轴。
  box(court,shale,[1.94,-2.295,-.008],[4.12,4.23,.005],0);
  for(let j=0;j<9;j++){
    let y=-.18-(j+.5)*.47;
    for(let i=0;i<5;i++){
      let l=max(-.12,-.12+(i-(j%2)*.5)*1.03),r=min(4,-.12+(i+1-(j%2)*.5)*1.03);
      if(r-l<.01)continue;
      box(court,[ash,'stone',ash,mica][(j+i*3)%4],[(l+r)/2,y,-.005],[r-l-.006,.465,.01],.003);
    }
  }
  const med=group(court,[2.06,-2.57,0]);
  cyl(med,shale,[0,0,.001],.648,.003,72);
  ring(med,lime,[0,0,.0016],.634,.009,[0,0,0],72);
  const jadePebble=mat(0xa3aca5), lightPebble=mat(0xd6ccb8);
  for(let j=0;j<=12;j++){
    const R=j*.049,N=max(1,Math.round(tau*R/.045));
    for(let i=0;i<N;i++){
      const a=(i+j*.5)*tau/N, petal=cos(a*5-.2);
      let m=R<.06?amber:j===12||j===2?lightPebble:j===11||j===3?shale:
        (R < .325+petal*.126 ? lightPebble : R<.375+petal*.126 ? shale:rand()>.32?lime:jadePebble);
      ball(med,m,[R*cos(a),R*sin(a),.003],[.023,.019+rand()*.003,.0055],[0,0,a+.4*(rand()-.5)],6);
    }
  }
  // 粉墙为带真实洞口的挤出面。空窗、门圈、瓦垄均可投影。
  function wall(len,x,y,angle,moon) {
    const p=group(court,[x,y,0],[0,0,angle]),zh=moon?2.51:2.41;
    const c=moon?2.23:2.21,r=moon?1.025:.559,zc=moon?1.048:1.335;
    const arch=new T.Shape();
    arch.moveTo(0,0);arch.lineTo(len,0);arch.lineTo(len,zh);arch.lineTo(0,zh);arch.closePath();
    const hole=new T.Path(); hole.absarc(c,zc,r,0,tau,true);arch.holes.push(hole);
    let face=new T.ExtrudeGeometry(arch,{depth:.162,curveSegments:42,bevelEnabled:false});
    const uv=face.attributes.uv,at=face.attributes.position;
    for(let i=0;i<at.count;i++)uv.setXY(i,at.getX(i)/len,at.getY(i)/zh);
    mesh(p,milk,face,[0,.081,0],flat);
    let surround=new T.Shape(),gap=new T.Path();
    surround.absarc(0,0,r+.101,0,tau,false);
    gap.absarc(0,0,r-.004,0,tau,true);surround.holes.push(gap);
    // 月洞门下部随地坪收口
    let rim=new T.ExtrudeGeometry(surround,{depth:.191,bevelEnabled:true,bevelThickness:.006,bevelSize:.005,bevelSegments:1,curveSegments:42});
    let rp=rim.attributes.position;
    for(let i=0;i<rp.count;i++)rp.setY(i,max(-zc,rp.getY(i)));
    mesh(p,shale,rim,[c,.0955,zc],flat);
    for(let s of sides){
      const Y=s*.1;
      ring(p,lime,[c,Y,zc],r+.014,.009,flat,72);
      if(!moon)ring(p,ash,[c,Y,zc],r+.079,.012,flat,60);
      for(let i=0;i<24;i++){
        const a=tau*i/24,h=zc+(r+.05)*sin(a);
        if(h<.06)continue;
        box(p,ash,[c+(r+.05)*cos(a),Y,h],[.065,.005,.005],0,[0,-a,0]);
      }
    }
    // 冰梅漏窗，五瓣花芯与辐射的套菱格，开口后留空。
    if(!moon){
      function ray(A,d,Y=0){return [c+cos(A)*d,Y,zc+sin(A)*d]}
      ring(p,ash,[c,0,zc],r-.016,.022,flat,48);
      ring(p,lime,[c,0,zc],.057,.013,flat,20);
      for(let i=0;i<5;i++){
        const a=PI/2+i*tau/5,b=a+PI/5;
        ring(p,ash,ray(a,.13),.077,.014,flat,20);
        for(let s of sides){
          const vertex=ray(a+s*PI/5,.282);
          rod(p,ash,ray(a,.199),vertex,.017,.017,6);
          rod(p,ash,vertex,ray(a,.416),.017,.017,6);
          rod(p,ash,ray(a,.416),ray(a+s*PI/11,.533),.017,.017,6);
        }
        rod(p,ash,ray(b,.123),ray(b,.545),.013,.013,6);
      }
    }
    for(let [l,h] of moon?[[0,c-.74],[c+.74,len]]:[[0,len]]){
      box(p,ash,[(l+h)/2,0,.125],[h-l,.202,.25],.007);
      box(p,lime,[(l+h)/2,0,.262],[h-l,.206,.026],.004);
      for(let i=l+.62;i<h;i+=.64)box(p,lime,[i,0,.122],[.005,.205,.244],0);
    }
    box(p,'tile',[len/2,0,zh],[len,.238,.064],.007);
    box(p,ash,[len/2,0,zh+.049],[len,.307,.045],.008);
    const N=Math.round(len/.16);
    for(let s of sides){
      box(p,shale,[len/2,s*.09,zh+.105],[len,.251,.044],.006,[-s*.385,0,0]);
      for(let i=0;i<N;i++){
        const X=(i+.5)*len/N;
        rod(p,'tile',[X,0,zh+.178],[X,s*.2,zh+.095],.05,.043,10);
        cyl(p,shale,[X,s*.2,zh+.091],.047,.023,12,flat);
        ball(p,lime,[X,s*.215,zh+.091],[.021,.005,.021],[0,0,0],6);
        if(i)box(p,shale,[i*len/N,s*.196,zh+.034],[.045,.018,.045],0,[0,PI/4,0]);
      }
    }
    box(p,'tile',[len/2,0,zh+.213],[len,.094,.056],.01);
    if(moon){
      box(p,'cut',[len+.004,0,zh/2],[.016,.163,zh],0);
      box(p,'cut',[len+.004,0,.138],[.016,.206,.276],0);
      box(p,'cut',[len+.004,0,zh+.032],[.016,.239,.125],0);
    }
  }
  wall(4.12,-.12,-4.315,0,true);
  wall(4.05,-.039,-.183,-PI/2,false);
  for(let i=0;i<2;i++)box(court,ash,[2.11,-4.552-i*.268,.007],[1.28,.26,.035],.007);
  box(court,granite,[2.11,-4.311,.027],[1.32,.243,.054],.009);

  // 西邻只露一角起翘的坡屋面。墙下留出漏窗的借景。
  {
    const p=group(court,[-.504,-3.78,0]);
    box(p,milk,[-.105,0,1.428],[.493,1.28,2.856],.003);
    for(let j=0;j<3;j++)box(p,'wood',[.232,0,2.828-j*.059],[.15,1.33,.033],.004);
    // 邻屋的望砖贴合两端起翘的屋面，瓦下有封檐板。
    const pts=[],sides=[];
    for(let j=-10;j<=10;j++){
      let h=pow(abs(j)/10,5)*.148;
      for(let n=0;n<=4;n++){
        let d=n*.25,index=pts.length;
        pts.push([-.348+.682*d,j*.08,3.238-.34*d+h*d*d]);
        if(n&&j>-10)sides.push(index-6,index-5,index,index-6,index,index-1);
      }
    }
    geom(p,shale,pts,sides);
    box(p,'tile',[0,0,3.032],[.747,1.604,.073],.006,[0,.456,0]);
    box(p,'blackwood',[-.315,0,3.238],[.079,1.612,.116],.003);
    box(p,'wood',[-.088,0,2.879],[.481,1.319,.083],.006);
    for(let j=-5;j<=5;j++){
      let h=pow(abs(j)/5,5)*.148;
      let x=.348,y=j*.151;
      rod(p,'wood',[-x,y,3.156],[x,y,2.814+h],.029,.031,8);
      for(let i=0;i<4;i++){
        const a=i/4,b=a+.257;
        rod(p,'tile',[-x+.682*a,y,3.249-.34*a+h*a*a],[-x+.682*b,y,3.249-.34*b+h*b*b],.057,.05,10);
      }
      cyl(p,'tile',[.343,y,2.905+h],.056,.019,14,[0,PI/2,0]);
      cyl(p,ash,[.353,y,2.905+h],.028,.004,12,[0,PI/2,0]);
      if(abs(j)===5)sweep(p,shale,[[-.328,y,3.386],[0,y,3.224],[.279,y,3.143],[.38,y,3.218]],[.062,.051,.04,.013],11,7);
    }
    box(p,shale,[-.32,0,3.348],[.088,1.712,.16],.009);
  }
  for(let wall=0;wall<2;wall++)for(let i=0;i<104;i++){
    const t=.247+rand()*3.87;
    if(wall&&t>1.355&&t<2.89) continue;
    ball(court,greens[i%3],wall?[t-.12,-4.206+rand()*.058,.008]:[.08+rand()*.037,-t,.008],
      [.039+rand()*.05,.036+rand()*.044,.006+rand()*.038],[0,0,0],6);
  }
  // 靠墙收一弯种植池，以自然叠石沿边，树穴和竹根留在同一片土里。
  {
    const bed=new T.Shape(),end=-3.954;
    bed.moveTo(.054,-.381);
    bed.lineTo(.054,end);
    bed.bezierCurveTo(1.147,-4.084,.841,-3.225,.994,-3.03);
    bed.bezierCurveTo(1.011,-2.901,.996,-2.534,1.172,-2.312);
    bed.bezierCurveTo(1.493,-2.135,1.476,-1.879,1.231,-1.635);
    bed.bezierCurveTo(.904,-1.291,.993,-1.139,1.029,-.902);
    bed.bezierCurveTo(1.123,-.301,.648,-.427,.054,-.381);
    bed.closePath();
    mesh(court,mud,new T.ShapeGeometry(bed,11),[0,0,.0008]);
    const clear=(x,y,r)=>hypot(x-.621,y+2.809)>.318+r &&
      hypot(x-.604,y+3.546)>.174+r && hypot(x-.614,y+.929)>.126+r &&
      hypot(x-1.015,y+1.94)>.241+r && hypot(x-1.235,y+2.78)>.211+r;
    const edge=bed.getSpacedPoints(59);
    for(let i=0;i<59;i++){
      const o=edge[i];
      let [x,y]=o.toArray(),next=edge[i+1];
      if(x<.121||!clear(x,y,.113))continue;
      let a=Math.atan2(next.y-y,next.x-x);
      let z=.039+.037*cos(i*1.842),width=.066+.016*sin(i*1.947);
      ball(court,i%3===0?shale:i%3===1?'rock':lime,[x,y,.031],[.085,width,.039+z*.55],[0,.19*cos(i*2.23),a],8);
      for(let j=-1;j<2;j++)
        ball(court,greens[(1+j+i)%3],shift([x-.015,y,.031],a,.057*j),[.057,.065,.029+.012*j],[0,0,a],6);
    }
    for(let i=0;i<46;i++){
      const x=.164+((i*47)%39)/39*.474,y=-.546-(i*.369)%3.27;
      if(!clear(x,y,.154))continue;
      ball(court,greens[(i*7)%3],[x,y,.016],[.141,.143,.029+.011*sin(i*2.4)],undefined,6);
      if(i%3)continue;
      for(let l=0;l<13;l++){
        const a=l*2.4+i*3.9;
        blade(court,greens[l%3],[x,y,.026],a,.144+.029*cos(l*2.39),.116+.08*cos(l*3.26),.012,.104,4);
      }
    }
    for(let i=0;i<21;i++){
      const a=i*2.4;
      ball(court,greens[i%3],shift([1.015,-1.94,.016],a,.354+.027*sin(i*29.32)),
        [.076,.083,.021+.011*cos(a)],undefined,6);
    }
  }
  // 庭枫。先定主干与侧枝的势，再让小枝由节间沿两侧展开。
  // 叶片用带浅折痕的七裂几何面，冬季按枝梢分批落叶，保留细枝的剪影。
  const maples=Array.from({length:7},(_,i)=>mat(0xaa4b2c,{roughness:.69,side:T.DoubleSide,name:'maple'+i}));
  maples.forEach(m=>m.userData.seasonal=true);
  function season(m){
    maples.forEach((M,i)=>{
      const q=i/6;
      M.visible=m>3.29+.68*q && m<11.97+.64*q;
      const u=(a,b)=>min(1,max(0,(m-a)/(b-a)));
      const hue=(c)=>new T.Color(c);
      M.color.set(0xb0bc69).lerp(hue(0x779544),u(3.5,5.3))
         .lerp(hue(0x396239),u(5.3,7.9))
         .lerp(hue(0xa49535),u(9.3+q*.58,10.1+q*.43))
         .lerp(hue(0xe77932),u(10.05+q*.4,10.69+q*.6))
         .lerp(hue(0xc3351f),u(10.43+q*.94,11.11+q*.72))
         .lerp(hue(0x903322),u(11.26,12.4))
         .multiplyScalar(.61+.57*((i*3)%7)/6);
    });
  }
  season(11.2);
  {
    const tree=item(court,'鸡爪槭',[1.015,-1.94,0]);
    tree.scale.z=.969;
    const main=[[0,0,0],[0,0,.29],[.094,-.08,.92],[-.066,.014,1.78],[.195,.09,2.48],[.06,.03,3.43],[.325,-.123,4.15],[.27,-.02,4.83],[.51,.13,5.32]];
    sweep(tree,bark,main,[.135,.102,.078,.067,.056,.045,.031,.022,.009],38,10);
    for(let i=0;i<7;i++){
      let a=i*.9;
      sweep(tree,bark,[[.006,0,.36],shift([0,0,.091],a,.105),shift([0,0,.01],a,.254)],[.035,.048,.009],6,6);
    }
    // 每项记录起枝点、折点、枝冠中心、延伸半径。
    const sprays=[
      [3,[.415,-.17,2.46],[.784,-.1,3.184],.475],
      [3,[-.288,-.31,2.5],[-.302,-.65,3.643],.334],
      [4,[.187,.434,3.19],[.373,.841,3.789],.49],
      [4,[-.227,.422,3.66],[-.285,.591,4.521],.379],
      [4,[.55,-.37,3.465],[.875,-.65,4.41],.485],
      [5,[.83,.218,3.935],[1.257,.355,4.48],.508],
      [5,[-.159,-.156,4.109],[-.315,-.264,5.071],.375],
      [6,[.073,-.623,4.579],[.172,-.893,4.861],.475],
      [6,[.511,.45,4.814],[.618,.844,5.172],.478],
      [6,[.719,-.431,4.974],[.975,-.309,5.298],.493],
      [7,[.034,.244,5.181],[.095,.328,5.397],.514],
      [7,main[8],[.472,.046,5.593],.474]
    ];
    const leaves=maples.map(()=>[[],[]]);
    let stems=[],faces=[];
    function twig(p,t,r,b) {
      const n=V(t).sub(V(p)).normalize(),u=n.clone().cross(V([.106,.009,1])).normalize(),v=n.clone().cross(u);
      let id=stems.length;
      for(let j=0;j<4;j++){
        const w=u.clone().multiplyScalar(cos(j*PI/2)).addScaledVector(v,sin(j*PI/2));
        stems.push(V(p).addScaledVector(w,r).toArray(),V(t).addScaledVector(w,b).toArray());
        const a=id+2*j,c=id+(2*j+2)%8;
        faces.push(a,c,a+1,a+1,c,c+1);
      }
    }
    function leaf(P,a,tilt,L,bank) {
      const [verts,idx]=leaves[bank],start=verts.length;
      const u=[cos(a)*cos(tilt),sin(a)*cos(tilt),sin(tilt)],v=[-sin(a),cos(a),0];
      let ref=xyz(P,u,L*.32,v,0,up,.005);
      verts.push(ref);
      for(let j=0;j<14;j++){
        const b=(j-6)*PI/9;
        let d=j===13?-.001:j%2 ? .27 : .68-.029*abs(j-6);
        verts.push(j===13?P:xyz(ref,u,L*d*cos(b),v,L*d*sin(b),up,-L*(.071+.091*abs(sin(b)))*d));
        idx.push(start,start+1+j,start+1+(j+1)%14);
      }
    }
    let knot=0;
    for(let [j,elbow,C,R] of sprays){
      const A=main[j],knee=mix(A,elbow,.57); knee[2]+=.088;
      const B=mix(elbow,C,.75);
      sweep(tree,bark,[A,knee,elbow,B,C],[.037-j*.0028,.033-j*.0025,.016,.012,.007],12,7);
      for(let i=0;i<11;i++){
        const a=(++knot)*2.39996323, root=mix(elbow,C,.22+.76*i/11);
        const tip=shift(C,a,R*(.45+.49*rand()),.176+rand()*.16-(i%4)*.145);
        const node=shift(mix(root,tip,.58),a+.5,.075,.075);
        twig(root,node,.009,.005);twig(node,tip,.005,.002);
        for(let d=0;d<4;d++){
          const p=d<2?mix(root,node,.5+.43*d):mix(node,tip,.47+.51*(d-2));
          const dir=a+(d%2?1:-1)*(.84+rand()*.55);
          const ext=shift(p,dir,.125+rand()*.052,.052+rand()*.1);
          twig(p,ext,.0031,.0008);
          const t=(i+d*2+j)%7;
          for(let l=0;l<3;l++){
            const pos=mix(p,ext,.26+l*.37);
            for(let side of sides)
              leaf(pos,dir+side*(1.36-l*.39+rand()*.24),rand()*1.02-.664,.094+.058*rand(),t);
          }
        }
      }
    }
    geom(tree,bark,stems,faces);
    leaves.forEach(([p,t],i)=>geom(tree,maples[i],p,t));
  }
  // 单叶沿叶脉拱垂，芭蕉的裂叶沿侧脉收尖。
  function blade(p,m,O,a,d,z,w,bow,n=6,split=false) {
    const pts=[],idx=[],stem=[];
    for(let j=0;j<=n;j++){
      const t=j/n,c=shift(O,a,d*t,z*t+bow*sin(PI*t));
      let r=w*pow(max(.005,sin(PI*t)),split?.52:.83);
      const crease=(split?(j%2?.029:.011):.014)*r/w;
      stem.push(c);
      for(let s of [-1,0,1]){
        let rr=split&&s&&j>1&&j<n-1&&rand()<.075 ? r*.3:r;
        pts.push(shift(c,a+PI/2,rr*s,abs(s)*(-crease)+s*rr*sin(t*3.9)*.17));
      }
      if(j)for(let a=0;a<2;a++){
        let b=j*3+a;idx.push(b-3,b,b-2,b-2,b,b+1);
      }
    }
    geom(p,m,pts,idx);
    if(split)sweep(p,fresh,stem,[.012,.009,.002],10,4);
  }
  {
    const banana=item(court,'芭蕉',[.614,-.929,0]);
    ball(banana,reed,[0,0,.032],[.108,.099,.032],undefined,12);
    for(let i=0;i<11;i++){
      const a=i*2.4;
      const start=[.054*cos(a),.054*sin(a),.004];
      const R=cos(a)>.45?.84:.47;
      const S=shift(start,a,R*.39,.68+i*.052);
      sweep(banana,i%2?reed:fresh,[start,[start[0]*1.6,start[1]*1.6,S[2]*.66],S],[.037,.024,.012],9,7);
      blade(banana,greens[i%3],S,a,.54*R,i*.084-.222,.11+rand()*.06,.29,16,true);
    }
  }
  {
    const bamboo=item(court,'一丛紫竹',[.604,-3.546,0]);
    bamboo.scale.set(.612,.731,1);
    ball(bamboo,lime,[0,0,.026],[.232,.231,.026],undefined,12);
    for(let k=0;k<8;k++){
      const a=k*2.4, h=2.18+rand()*1.47,r=.015+rand()*.011;
      const foot=shift([0,0,.004],a,.053+k*.019), top=shift(foot,a,.104+rand()*.126,h);
      const stem=k%2?lime:reed;
      rod(bamboo,stem,foot,top,r,.009,8);
      for(let i=1;i<=12;i++){
        const L=1-pow(1-i/12,1.25),p=mix(foot,top,L);
        cyl(bamboo,fresh,p,(1-L)*r+.009*L+.003,.009,8);
        if(i<4||rand()>.78)continue;
        const dir=a+3.14*i+.21*rand();
        const end=shift(p,dir,.122+rand()*.08,.112+rand()*.136);
        rod(bamboo,stem,p,end,.005,.0012,4);
        for(let j=0;j<7;j++){
          const P=mix(p,end,.33+.109*j),turn=dir+(j%2?1:-1)*(.62+rand()*.62);
          blade(bamboo,greens[(k+i+j)%3],P,turn,.118+rand()*.097,rand()*.219-.195,.019,.042,3);
        }
      }
    }
  }
  // 太湖石用等值面四面体剖分。洞由三条贯穿岩体的侵蚀通道切出。
  {
    const rock=item(court,'太湖石',[.621,-2.809,0]);
    const v=[],f=[],samples=[],M=20,N=18,P=35;
    function surface([X,Y,Z]){
      const A=X+.081*sin(Z*6.1+1.9)+.027*sin(Z*19.4+Y*7);
      const B=Y+.039*sin(8*Z+1.92)+.028*sin(17*X);
      const outer=min(
        hypot(A/.233,B/.154,(Z-.371)/.56)-1,
        hypot((A-.079)/.186,(B-.029)/.192,(Z-.751)/.403)-1,
        hypot((A+.054)/.175,(B+.08)/.132,(Z-.914)/.275)-1
      );
      const crease=.105*sin(39*A-6*Z)*cos(27*B+13*Z)+.073*cos(47*Z+33*B+12*A);
      const hole=min(hypot((Y+.029+.147*X)/.092,(Z-.398-.39*X)/.152)-1,
          hypot((Y-.026+.211*X)/.094,(Z-.876-.39*X)/.12)-1,
          hypot((X+.081+.14*Y)/.067,(Z-.677-.22*Y)/.11)-1);
      return max(outer+crease,-hole+.3*crease,-Z*8);
    }
    for(let i=0;i<=M;i++)for(let j=0;j<=N;j++)for(let n=0;n<=P;n++){
      const pos=[(i/M-.5)*.852,(j/N-.5)*.692,n/P*1.325-.025];
      samples.push({pos,val:surface(pos)});
    }
    const A=(N+1)*(P+1),B=P+1;
    for(let i=0;i<M;i++)for(let j=0;j<N;j++)for(let n=0;n<P;n++) {
      const start=A*i+B*j+n;
      for(let [a,b] of [[1,B],[B,1],[A,B],[B,A],[1,A],[A,1]]){
        const pos=[],neg=[];
        for(let key of [0,a,a+b,A+B+1]){
          const u=samples[start+key];(u.val<0?neg:pos).push(u);
        }
        if(!neg.length||!pos.length)continue;
        const crossing=[];
        for(let u of neg)for(let w of pos){
          let p=mix(u.pos,w.pos,u.val/(u.val-w.val));p[2]=max(.001,p[2]);crossing.push(p);
        }
        const [p,q,r]=crossing, normal=V(q).sub(V(p)).cross(V(r).sub(V(p)));
        let s=v.length;
        v.push(...crossing);
        const right=normal.dot(V(pos[0].pos).sub(V(p)))>0;
        f.push(s,s+(right?1:2),s+(right?2:1));
        if(crossing.length===4)f.push(s+3,s+(right?2:1),s+(right?1:2));
      }
    }
    geom(rock,'rock',v,f).scale.z=1.065;
    ball(rock,lime,[0,0,.04],[.294,.222,.04],[0,0,.33],12);
  }
  {
    const p=item(court,'石灯笼',[1.235,-2.78,0]);
    lathe(p,ash,[0,0,0],[[0,0],[.201,0],[.21,.018],[.205,.083],[.185,.098],
      [.153,.107],[.14,.131],[.116,.144],[.078,.194],[.066,.363],[.099,.403],
      [.125,.418],[.16,.44],[.194,.452],[.192,.49],[.186,.5],[0,.5]],8);
    cyl(p,'ivory',[0,0,.624],.111,.245,6);
    for(let i=0;i<6;i++){
      const a=i*PI/3;
      box(p,ash,[.132*cos(a),.132*sin(a),.623],[.046,.044,.25],.005,[0,0,a]);
      for(let h of [.515,.731])box(p,lime,shift([0,0,h],a+PI/6,.117),[.019,.132,.018],.002,[0,0,a+PI/6]);
    }
    lathe(p,granite,[0,0,.741],[[0,0],[.17,0],[.251,.027],[.254,.045],[.204,.053],
      [.138,.081],[.094,.122],[.067,.149],[0,.149]],6);
    lathe(p,ash,[0,0,.88],[[0,0],[.074,0],[.068,.039],[.035,.044],[.049,.067],[.036,.09],[0,.131]],12);
  }
  function plant(p,n,pos,r,h,m,support='地面'){
    const o=item(p,n,pos,support);
    lathe(o,m,[0,0,0],[[.54*r,0],[.59*r,h*.09],[.552*r,.13*h],[.71*r,.17*h],
      [.914*r,.81*h],[r,.88*h],[r,h],[r*.86,h],[r*.84,h*.84],[0,h*.84]],20);
    cyl(o,mud,[0,0,h*.854],r*.834,h*.031,20);
    for(let i=0;i<30;i++){
      const a=i*2.399,h0=shift([0,0,h*.866],a,rand()*.35*r);
      blade(o,greens[i%3],h0,a,.3*r+rand()*r*1.08,(rand()*.29+.02)*r*6,.118*r,.118+rand()*.077,5);
    }
    return o;
  }
  plant(court,'菖蒲盆景',[1.179,-3.794,0],.189,.222,'clay');
  plant(court,'白釉兰盆',[1.231,-3.347,0],.132,.178,porcelain);
  plant(court,'青釉水仙盆',[3.532,-.453,0],.157,.193,pine);

  // 深青釉荷缸。水面上铺睡莲，朱白、浅黄、丹顶三尾锦鲤藏在叶片的空隙里。
  {
    const p=item(court,'深青釉水缸',[3.407,-1.16,0]);
    lathe(p,pine,[0,0,0],[[0,0],[.261,0],[.269,.019],[.267,.049],[.309,.083],
      [.36,.173],[.397,.298],[.42,.432],[.428,.539],[.441,.546],[.438,.571],[.434,.578],
      [.408,.578],[.403,.559],[.395,.476],[.379,.335],[.332,.192],[.245,.077],[0,.077]],42);
    ring(p,shale,[0,0,.54],.431,.008,undefined,36);
    ring(p,reed,[0,0,.52],.423,.003,undefined,36);
    const wet=mat(0x83b89d,{metalness:.29,roughness:.105,transparent:true,opacity:.27,depthWrite:false}),
      glint=mat(0xcfdfd3,{roughness:.14,metalness:.12,transparent:true,opacity:.36,depthWrite:false});
    cyl(p,mat(0x214139),[0,0,.361],.38,.019,40);
    mesh(p,wet,new T.CircleGeometry(.401,54),[0,0,.523]).userData.water=true;
    for(let j=0;j<4;j++){
      const a=1.3*j;
      mesh(p,glint,new T.RingGeometry(.073+j*.022,.075+j*.022,33,1,a,2.27),[.123,-.116,.524]);
    }
    function koi(name,x,y,angle,m,mark) {
      const body=item(p,'锦鲤·'+name,[x,y,.461],'水中');
      body.rotation.z=angle;
      const tail=group(body,[0,0,0],[0,PI/2,0]);
      contour(tail,m,[[0,-.028,-.11,.009,.006],[0,-.015,-.07,.012,.012],[0,0,-.015,.024,.022],
        [0,0,.034,.029,.03],[0,.002,.063,.023,.024],[0,.004,.086,.014,.012],[0,.002,.09,.006,.009]],10);
      ball(body,mark,[.053,0,.023],[.023,.019,.006],[0,.28,0],9);
      ball(body,mark,[.002,.009,.019],[.024,.015,.007],[0,-.09,.36],8);
      for(let s of sides){
        ball(body,m,[-.125,-.028+s*.014,.003],[.036,.011,.006],[0,0,-s*.62+.13],8);
        ball(body,m,[.013,s*.032,-.004],[.028,.01,.006],[0,0,-s*.57],8);
        ball(body,'charcoal',[.067,s*.017,.012],[.004,.004,.004],undefined,6);
      }
    }
    koi('红白',.169,.074,-1.194,porcelain,'red');
    koi('绯',-.02,-.188,.348,persimmon,porcelain);
    koi('浅黄',-.178,.007,2.095,amber,'ivory');
    const waterlily=item(p,'睡莲',[0,0,.524],'水面');
    for(let [x,y,r,a] of [[-.12,.181,.079,1],[.013,.183,.092,-.87],[-.2,-.168,.057,.523],[-.228,.081,.072,2.44],[.216,.202,.062,-2.561],[.098,.297,.048,-1]]) {
      const pad=group(waterlily,[x,y,0],[0,0,a]);
      mesh(pad,greens[1],new T.CircleGeometry(r,24,.17,tau-.35));
      for(let i=0;i<8;i++)rod(pad,fresh,[0,0,.001],shift([0,0,.001],(i+.52)*PI/4,.91*r),.0013,.0004,4);
    }
    const blossom=group(waterlily,[-.069,.248,.007]);
    for(let i=0;i<15;i++){
      const a=i*2.4;
      ball(blossom,i<9?porcelain:0xe7bea9,shift([0,0,.013+i*.0014],a,.033-i*.00089),
        [.041,.015,.006],[0,-.427-i*.052,a],8).rotation.order='ZYX';
    }
    ball(blossom,amber,[0,0,.039],[.018,.018,.016],undefined,9);
  }
  {
    const t=item(court,'青石圆桌',[3.16,-2.908,0]);
    lathe(t,ash,[0,0,0],[[0,0],[.253,0],[.27,.018],[.269,.071],[.225,.092],[.185,.11],[.164,.159],[.134,.202],[.134,.542],[.185,.619],[.227,.634],[.244,.663],[0,.663]],10);
    lathe(t,granite,[0,0,.66],[[0,0],[.375,0],[.426,.027],[.429,.084],[.416,.097],[0,.097]],38);
    for(let [x,y,s] of [[3.211,-3.702,'南'],[3.488,-2.165,'北']]){
      const seat=item(court,'鼓式石凳·'+s,[x,y,0]);
      lathe(seat,granite,[0,0,0],[[0,0],[.153,0],[.171,.017],[.172,.04],[.15,.054],[.183,.101],
        [.206,.226],[.183,.354],[.15,.398],[.169,.405],[.172,.449],[.164,.461],[0,.461]],20);
      for(let h of [.108,.34])for(let i=0;i<14;i++)
        ball(seat,ash,shift([0,0,h],tau*i/14,.186),[.01,.01,.01],undefined,6);
    }
    const tray=item(t,'八角竹茶盘',[-.041,-.032,.757],t);
    lathe(tray,'bamboo',[0,0,0],[[0,0],[.192,0],[.211,.016],[.212,.031],[.2,.031],[.192,.015],[0,.015]],8);
    const ewer=item(tray,'素陶茶壶',[-.071,.012,.015],tray);
    lathe(ewer,'clay',[0,0,0],[[0,0],[.037,0],[.041,.009],[.064,.025],[.069,.041],[.067,.071],[.048,.092],[.044,.107],[.027,.115],[.011,.116],[.014,.13],[0,.135]],20);
    sweep(ewer,'clay',[[0,.047,.041],[0,.097,.057],[-.002,.121,.099]], [.024,.017,.009],9,7);
    sweep(ewer,'clay',[[0,-.052,.029],[0,-.102,.049],[0,-.095,.084],[0,-.05,.087]],.008,11,6);
    ring(ewer,'blackwood',[0,0,.099],.046,.0019,undefined,18);
    for(let s of sides){
      const c=item(tray,'素白品杯·'+(s<0?'南':'北'),[.082,.056*s,.015],tray);
      lathe(c,porcelain,[0,0,0],[[.021,0],[.022,.006],[.029,.013],[.036,.037],[.037,.05]],18,.004);
    }
  }
  // 模型人只示尺度，不进入器物清单。面向庭枫，抬头看向二楼。
  {
    const p=group(court,[2.215,-1.117,0],[0,0,1.957]),m='figure';
    for(let s of sides){
      let d=.122*s;
      const leg=group(p,[d,.067*s,0],[0,0,s*.155]);
      contour(leg,m,[[0,.037,0,.049,.127],[0,.036,.025,.054,.134],[0,.023,.069,.055,.11],[0,0,.123,.048,.065]]);
      contour(leg,m,[[0,0,.102,.071,.069],[0,0,.128,.074,.076],[0,0,.323,.076,.078],
        [-.011*s,.023,.489,.078,.079],[-.035*s,-.051*s,.786,.085,.108],[-.042*s,-.06*s,.936,.09,.11]]);
    }
    contour(p,m,[[0,0,.812,.197,.134],[0,0,.846,.196,.13],[0,.004,1.015,.173,.106],
      [0,.016,1.221,.164,.11],[0,.018,1.359,.188,.115],[0,.027,1.427,.173,.097],[0,.023,1.487,.068,.077]]);
    contour(p,m,[[0,.031,1.447,.059,.059],[0,.048,1.56,.053,.061]]);
    const head=group(p,[0,.061,1.62],[.179,.08,.017]);
    contour(head,m,[[0,.057,-.094,.034,.049],[0,.013,-.064,.069,.082],[0,.003,.006,.083,.102],
      [0,-.006,.074,.079,.099],[0,-.009,.103,.061,.079],[0,-.009,.121,.036,.049],[0,-.009,.126,.014,.021]],18);
    ball(head,m,[0,-.095,.018],[.061,.052,.061]);
    ball(head,m,[0,.096,-.006],[.014,.017,.026],[-.27,0,0]);
    for(let s of sides){
      ball(head,m,[.078*s,.01,.001],[.013,.017,.023]);
      const arm=[[.143*s,.03,1.38],[.191*s,.033,1.351],[.215*s,.009,1.216],[.208*s,.015,1.105],[.136*s,.135,1.082],[s*.056,.158,1.095+s*.024]];
      sweep(p,m,arm,[.06,.065,.058,.058,.059,.055],16,12);
      ball(p,m,arm.at(-1),[.058,.05,.052]);
      ball(p,m,[.016*s,.162,1.095+.026*s],[.056,.032,.03],[0,-.25,.06]);
    }
  }
  // 门厅西侧为碗橱和备茶案，北面置罗汉榻。门口至东侧楼梯保留通道。
  function legwork(p,w,d,z,m='wood',bars=true) {
    const x=w/2-.063,y=d/2-.063;
    box(p,m,[0,0,z-.027],[w,d,.054],.009);
    box(p,'oak',[0,0,z-.066],[w-.061,d-.061,.026],.005);
    for(let s of sides){
      for(let t of sides){
        box(p,m,[s*x,t*y,(z-.05)*.5],[.068,.068,z-.05],.007);
        box(p,'blackwood',[s*x,t*y,.036],[.071,.071,.061],.004);
        if(bars)sweep(p,m,[[s*x,t*(y-.024),z-.28],[s*x,t*(y-.057),z-.182],[s*x,t*(y-.137),z-.131]],[.017,.021,.018],7,6);
      }
      box(p,m,[s*x,0,z-.111],[.043,2*y,.091],.005);
      box(p,m,[0,s*y,z-.111],[2*x,.043,.091],.005);
      if(bars){
        box(p,m,[s*x,0,.174],[.04,2*y,.04],.004);
        box(p,m,[0,s*y,.218],[2*x,.041,.038],.004);
      }
    }
  }
  function lock(p,x,y,z,r) {
    const u=group(p,[x,y,z]);
    cyl(u,'brass',[.003,0,0],r,.007,18,[0,PI/2,0]);
    cyl(u,'bronze',[.011,0,0],r*.34,.016,12,[0,PI/2,0]);
    ring(u,'brass',[.019,0,-r*.338],r*.625,.004,[0,PI/2,0],15);
  }
  function ware(p,n,where,m,r,h,shape,decor) {
    const o=item(p,n,where,p);
    lathe(o,m,[0,0,0],shape.map(([a,b])=>[r*a,h*b]),23,.005);
    if(decor)for(let [a,b] of decor)ring(o,'blue',[0,0,h*b],r*a,.0024,undefined,22);
    return o;
  }
  const bowl=[[.48,0],[.492,.117],[.441,.159],[.592,.221],[.746,.374],[.928,.722],[1,1]],
    bottle=[[.54,0],[.568,.048],[.521,.091],[.81,.162],[1,.31],[.992,.407],
      [.893,.491],[.5,.602],[.328,.69],[.293,.879],[.464,.988],[.459,1]],
    pot=[[.58,0],[.59,.034],[.53,.054],[.829,.154],[.97,.357],[1,.629],[.911,.761],[.604,.853],[.501,.938],[.55,1]];
  function teaJar(p,n,pos,m,r,h,lid='oak'){
    const j=item(p,n,pos,p);
    lathe(j,m,[0,0,0],[[0,0],[r*.751,0],[r*.81,h*.069],[r*.934,h*.11],
      [r,h*.215],[r,h*.743],[r*.891,h*.823],[r*.65,h*.876],[r*.65,h*.92],[0,h*.92]],20);
    lathe(j,lid,[0,0,0],[[0,h*.898],[r*.823,h*.896],[r*.81,h*.948],[r*.677,h*.965],
      [r*.19,h*.965],[r*.23,h*1.027],[r*.16,h*1.048],[0,h*1.048]],18);
    ring(j,amber,[0,0,h*.776],r*.971,.0028,undefined,18);
    return j;
  }
  function woven(p,n,pos,w,d,h,m){
    const o=item(p,n,pos,p);
    box(o,m,[0,0,h*.467],[w,d,h*.934],.014);
    box(o,m,[0,0,h*.914],[w+.01,d+.01,h*.172],.005);
    for(let a of [-1,1])box(o,'bamboo',[0,0,a*h*.283+h*.424],[w+.006,d+.006,.01],.003);
    lock(o,w/2+.006,0,h*.502,.027);
    return o;
  }
  function book(p,n,pos,w,d,h,m){
    let b=item(p,n,pos,p);
    box(b,'paper',[0,0,h/2],[w-.006,d-.008,h-.003],.002);
    for(let t of [0,h-.002])box(b,m,[0,0,t+.001],[w,d,.002],.0006);
    for(let i=0;i<4;i++){
      const y=(i-1.5)*d*.274;
      rod(b,'ivory',[-w*.5,y,-.00002],[-w*.5,y,h],.0015,.0015,5);
    }
    box(b,'paper',[w*.277,d*.14,h+.0006],[w*.188,d*.512,.0012],0);
    return b;
  }
  {
    const p=item(room,'榆木碗橱',[.341,4.778,0]);
    for(let s of sides){
      for(let u of sides)box(p,'wood',[.232*u,.803*s,.991],[.067,.066,1.982],.007);
      box(p,'oak',[.005,.801*s,1.051],[.431,.034,1.787],.004);
      box(p,'wood',[.257,.379*s,.451],[.032,.737,.568],.005);
      box(p,'oak',[.267,.379*s,.452],[.018,.615,.436],.004);
      box(p,'wood',[.282,.378*s,.844],[.046,.732,.136],.006);
      box(p,'oak',[.302,.378*s,.844],[.01,.663,.093],.003);
      lock(p,.308,.378*s,.844,.043);
      for(let q of sides)box(p,'brass',[.277,.704*s,.451+q*.215],[.009,.091,.042],.003);
      lock(p,.277,.083*s,.492,.052);
    }
    box(p,'blackwood',[-.241,0,1.042],[.027,1.594,1.802],.004);
    box(p,'wood',[0,0,1.967],[.604,1.748,.072],.009);
    for(let z of [.158,.761,.963,1.391,1.931])box(p,'wood',[0,0,z-.021],[.537,1.605,.042],.005);
    for(let s of sides)box(p,'wood',[.256,.248*s,1.446],[.041,.045,.963],.003);
    for(let j=0;j<3;j++){
      teaJar(p,['白瓷茶罐','青釉米罐','深釉食罐'][j],[.016,(j-1)*.483,.963],
        [porcelain,'celadon',pine][j],[.131,.172,.15][j],[.24,.351,.306][j]);
    }
    ware(p,'青花折沿碗',[.032,-.489,1.391],porcelain,.151,.147,bowl,[[.982,.956],[.96,.867]]);
    ware(p,'豆青长颈瓶',[0,-.102,1.391],'celadon',.099,.351,bottle);
    const pitcher=ware(p,'褐釉双耳罐',[0,.136,1.391],'clay',.091,.197,pot);
    for(let s of sides)sweep(pitcher,'clay',[[0,.082*s,.118],[0,.12*s,.141],[0,.09*s,.159],[0,.052*s,.167]],.009,7,6);
    let stack=woven(p,'竹篾方盒·下',[0,.517,1.391],.31,.319,.141,'cane');
    woven(stack,'竹篾方盒·上',[0,0,.141],.304,.313,.118,'cane');
    woven(p,'棕漆衣箱',[0,-.217,2.003],.433,.792,.276,'wood');
    plant(p,'陶盆吊兰',[0,.516,2.003],.148,.153,'clay',p);
  }
  {
    const desk=item(room,'备茶案',[.377,2.547,0]);
    legwork(desk,.619,1.914,.858);
    box(desk,'oak',[0,0,.269],[.479,1.716,.024],.005);
    woven(desk,'竹编茶箱',[0,-.439,.281],.389,.65,.334,'cane');
    woven(desk,'朱漆小食盒',[0,.023,.281],.301,.228,.193,'red');
    teaJar(desk,'粗陶贮水罐',[0,.47,.281],pine,.187,.361,pine);
    const e=ware(desk,'青瓷执壶',[-.026,-.632,.858],'celadon',.121,.296,pot);
    sweep(e,'celadon',[[0,.097,.127],[0,.159,.181],[0,.205,.299]], [.037,.03,.018],10,9);
    sweep(e,'celadon',[[0,-.105,.104],[0,-.158,.187],[0,-.144,.217],[0,-.056,.256]],.014,11,8);
    const basin=ware(desk,'白地青花大水盂',[.023,-.051,.858],porcelain,.224,.154,bowl,[[.989,.961],[.974,.897],[.926,.721]]);
    for(let i=0;i<18;i++){
      const a=i*tau/18;
      ball(basin,'blue',shift([0,0,.084],a,.187),[.003,.013,.023],[0,.623,a],7).rotation.order='ZYX';
    }
    teaJar(desk,'竹盖青瓷罐',[.01,.673,.858],'celadon',.117,.226,'bamboo');
    const linen=item(desk,'方巾·本色',[-.057,.345,.858],desk);
    box(linen,'cloth',[0,0,.022],[.311,.219,.044],.015);
    let next=item(linen,'方巾·黛蓝',[0,0,.044],linen);
    box(next,0x4a5f63,[0,0,.02],[.296,.206,.04],.013);
    for(let y of [.065,.077])box(next,'cloth',[0,y,.039],[.28,.004,.003],.001);
    const scroll=item(room,'墨竹图横披',[0,2.556,1.834],'墙挂');
    const paper=tex(1024,512,(ctx,w,h)=>{
      ctx.fillStyle='#e6d5b0';ctx.fillRect(0,0,w,h);
      function stroke(x,y,r,a,len,col){
        ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.fillStyle=col;
        ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(r,len*.335,0,len);
        ctx.quadraticCurveTo(-r,len*.462,0,0);ctx.fill();ctx.restore();
      }
      for(let n=0;n<8;n++){
        const a=rand()*.982-.472,x=rand()*w*.64,y=h+23;
        const col='rgba(47,55,42,'+(.29+rand()*.462)+')';
        let u=x,v=y;
        for(let j=0;j<6;j++){
          let xx=u+121*sin(a),yy=v-121*cos(a);
          ctx.lineWidth=10-j;ctx.strokeStyle=col;
          ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(xx,yy);ctx.stroke();
          ctx.fillStyle=col;ctx.fillRect(xx-(12-j)*.57,yy-2,16-j,6);
          let s=(j+n)%2?1:-1;u=xx;v=yy-6;
          ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u+s*128,v-71);ctx.stroke();
          for(let i=0;i<9;i++){
            const t=rand();stroke(u+128*t*s,v-t*71,11+rand()*11,(rand()*2.4-2.9)*s,63+rand()*81,col);
          }
        }
      }
      ctx.fillStyle='#484536';ctx.font='46px KaiTi,STKaiti,serif';
      Array.from('清風徐來').forEach((a,i)=>ctx.fillText(a,911,77+i*55));
      ctx.fillStyle='#98311c';ctx.fillRect(925,269,27,27);
      ctx.fillStyle='#efcda5';ctx.font='20px KaiTi,serif';ctx.fillText('竹',928,290);
    });
    box(scroll,'wood',[.016,0,0],[.032,1.642,.847],.006);
    box(scroll,'cloth',[.034,0,0],[.009,1.564,.773],.004);
    label(scroll,mat(0xffffff,{map:paper}),[.039,0,0],1.4,.692,'east');
  }
  {
    const table=item(room,'榉木饭桌',[1.876,2.277,0]);
    legwork(table,1.126,.903,.782,'oak');
    const wovenMat=item(table,'细蔺桌旗',[0,.012,.782],table);
    box(wovenMat,'cane',[0,0,.003],[1.096,.43,.006],.002);
    for(let s of sides)for(let i=0;i<3;i++)
      box(wovenMat,i%2?'cloth':'blackwood',[s*(.463+i*.009),0,.006],[.004,.42,.001],.0003);
    const fruit=item(wovenMat,'髹漆果盘',[-.021,0,.006],wovenMat);
    lathe(fruit,'red',[0,0,0],[[0,0],[.119,0],[.119,.006],[.161,.012],[.189,.046],
      [.188,.053],[.178,.053],[.143,.019],[0,.019]],26);
    for(let i=0;i<5;i++){
      const a=2*PI*i/5,r=.041+rand()*.006;
      const orange=item(fruit,'洞庭橘·'+(i+1),[.09*cos(a),.09*sin(a),.019],fruit);
      ball(orange,i%2?persimmon:amber,[0,0,r*.886],[r,r,.886*r],undefined,12);
      rod(orange,reed,[0,0,r*1.65],[.002,.003,r*1.974],.0025,.003,6);
      if(i%2)blade(orange,greens[1],[.002,.003,r*1.954],a,.038,-.013,.009,.006,4);
    }
    for(let i=0;i<2;i++) {
      const c=ware(wovenMat,'青瓷小盏·'+(i?'西':'东'),[i?-.348:.326,i?-.028:.071,.006],'celadon',.05,.061,bowl);
      cyl(c,'tea',[0,0,.037],.036,.002,18);
    }
    book(table,'家用账簿',[.302,-.309,.782],.255,.197,.027,0x385369);
    for(let s of sides){
      let chair=item(room,s<0?'藤面椅·南':'藤面椅·北',[1.854,2.277+s*.754,0]);
      chair.rotation.z=s<0?0:PI;
      legwork(chair,.498,.449,.453,'wood',false);
      box(chair,'cane',[0,0,.454],[.411,.352,.018],.009);
      for(let t of sides){
        box(chair,'wood',[.187*t,0,.146],[.034,.343,.033],.005);
        box(chair,'wood',[0,.162*t,.109],[.384,.036,.034],.005);
        sweep(chair,'wood',[[t*.189,-.168,.415],[t*.193,-.189,.57],[t*.207,-.207,.718],[t*.207,-.192,.925]],.023,9,7);
      }
      sweep(chair,'wood',[[-.245,-.174,.927],[-.186,-.195,.915],[0,-.238,.917],[.186,-.195,.915],[.245,-.174,.927]],[.021,.028,.031,.028,.021],13,8);
      for(let i=-2;i<=2;i++){
        let x=i*.065;
        sweep(chair,'oak',[[x,-.162,.441],[x,-.182,.636],[x,-.241,.778],[x,-.236+.47*x*x,.912]],.011,7,6);
      }
    }
    const lamp=item(room,'竹篾吊灯',[1.886,2.25,2.857],'悬吊');
    cyl(lamp,'brass',[0,0,-.014],.053,.034,18);
    cyl(lamp,'blackwood',[0,0,-.138],.007,.242,8);
    const l=group(lamp,[0,0,-.62]);
    lathe(l,'paper',[0,0,0],[[0,0],[.104,0],[.183,.071],[.211,.182],[.202,.241],[.151,.333],[.086,.39],[0,.39]],20);
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      sweep(l,'bamboo',[[.108,0],[.184,.071],[.211,.182],[.203,.241],[.151,.333],[.086,.39]]
        .map(([r,z])=>shift([0,0,z],a,r)),.005,10,5);
    }
    for(let z of [.001,.39])cyl(l,'wood',[0,0,z],.111,.043,18);
    ring(l,'brass',[0,0,-.024],.086,.007,undefined,18);
  }
  {
    const bench=item(room,'藤席罗汉榻',[1.824,5.453,0]);
    legwork(bench,1.868,.857,.474);
    for(let s of sides){
      box(bench,'wood',[.891*s,0,.607],[.048,.806,.273],.012);
      box(bench,'oak',[.891*s,0,.747],[.065,.825,.032],.008);
      for(let k=0;k<2;k++){
        const x=(.157+.257*k)*s;
        box(bench,'oak',[x,.365,.648],[.019,.036,.369],.003);
      }
    }
    box(bench,'wood',[0,.378,.65],[1.771,.029,.377],.006);
    box(bench,'wood',[0,.373,.844],[1.836,.06,.058],.008);
    box(bench,'cane',[0,-.022,.474],[1.68,.712,.022],.008);
    const bottomMat=item(bench,'靛青榻垫',[0,-.024,.485],bench);
    box(bottomMat,0x43605d,[0,0,.038],[1.694,.71,.076],.034);
    for(let s of sides){
      let pillow=item(bottomMat,s<0?'绸枕·西':'绸枕·东',[s*.687,.044,.076],bottomMat);
      cyl(pillow,'cloth',[0,0,.104],.104,.514,20,flat);
      for(let t of sides) {
        ring(pillow,'red',[0,t*.235,.104],.102,.003,flat,17);
        cyl(pillow,'cane',[0,t*.254,.104],.096,.016,18,flat);
      }
    }
    let magazine=book(bottomMat,'绀蓝封套书',[.251,-.095,.076],.183,.278,.028,0x263b4a);
    magazine.rotation.z=-.251;
    const cabinet=item(room,'门边矮柜',[3.317,.462,0]);
    legwork(cabinet,.92,.464,.547,'oak',false);
    for(let s of sides){
      box(cabinet,'wood',[0,s*.152,.285],[.824,.033,.383],.005);
      box(cabinet,'wood',[s*.38,0,.286],[.036,.313,.378],.006);
      box(cabinet,'oak',[.19*s,.174,.269],[.322,.015,.268],.004);
      const handle=group(cabinet,[s*.098,.183,.288],[0,0,PI/2]);lock(handle,0,0,0,.034);
    }
    const hat=item(cabinet,'竹编草帽',[.144,0,.547],cabinet);
    lathe(hat,'cane',[0,0,0],[[.192,0],[.205,.007],[.2,.019],[.134,.026],[.111,.041],[.093,.126],[.036,.147],[0,.151]],28,.006);
    ring(hat,'blackwood',[0,0,.051],.109,.009,undefined,21);
    plant(cabinet,'素烧盆春兰',[-.233,-.012,.547],.111,.121,'clay',cabinet);
    let pair=item(room,'门内草席',[2.037,.534,0]);
    box(pair,'cane',[0,0,.004],[1.161,.634,.008],.003);
    for(let s of sides){
      box(pair,'wood',[0,s*.286,.008],[1.122,.018,.003],.001);
      let shoe=item(room,s>0?'布履·右':'布履·左',[3.472+s*.101,.968,0]);
      shoe.rotation.z=s*.142;
      contour(shoe,'rock',[[0,0,0,.052,.131],[0,0,.018,.059,.135]]);
      contour(shoe,'charcoal',[[0,0,.018,.056,.134],[0,.005,.037,.056,.128],
        [0,.017,.062,.051,.11],[0,.036,.072,.038,.092]]);
      ball(shoe,'cloth',[0,.067,.074],[.033,.056,.004],undefined,10);
    }
    const stand=item(room,'花几',[.522,.747,0]);
    legwork(stand,.52,.523,.866,'blackwood');
    plant(stand,'粉青釉蕙兰盆',[0,0,.866],.218,.248,'celadon',stand);
    ware(stand,'竹筒',[-.154,.187,.866],'bamboo',.032,.119,[[1,0],[1,.037],[1,.956],[.97,1]]);
  }
  return {season};
}
