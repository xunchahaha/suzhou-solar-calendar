/* 东间。所有尺寸均为米，局部坐标从各器物的支承面起算。 */
export function build(k, plan) {
  const {T,zone,item,group,mat,box,cyl,lathe,mesh,ball,rod,sweep,label,tex}=k
  const {sin,cos,PI}=Math, tau=2*PI, Z=[0,0,1], O=[0,0,0]
  const turned=(g,a)=>{g.rotation.z=a;return g}
  const V=p=>new T.Vector3(...p)
  const rose=mat(0x552318,{roughness:.30}), ink=mat(0x271d1d,{roughness:.24})
  const clay=mat(0x8d412c,{roughness:.8}), slip=mat(0xb05536,{roughness:.88})
  const leaf=mat(0x476642,{roughness:.67,side:T.DoubleSide}), sprout=mat(0x8c9a52,{roughness:.6,side:T.DoubleSide})
  const fern=mat(0x244937,{roughness:.72,side:T.DoubleSide}), lin=mat(0xb79e73,{roughness:.92})
  const honey=mat(0xe3a744,{roughness:.54}), indigo=mat(0x17445d,{roughness:.35}), soil=mat(0x483328,{roughness:1})
  const water=mat(0x67887e,{roughness:.09,metalness:.35})
  const furnace=mat(0xb8451f,{emissive:0xfe4808,emissiveIntensity:.85})
  const silk=mat(0xffdfa0,{emissive:0xff9839,emissiveIntensity:.02})
  furnace.name='fire'; silk.name='lamp'
  const lamps=[]
  function rim(p,m,point,r,b=.001,n=24,axis=Z){
    const g=mesh(p,m,new T.TorusGeometry(r,b,b<r*.085?4:5,n),point)
    g.quaternion.setFromUnitVectors(V(Z),V(axis).normalize()); return g
  }
  function disk(p,m,r,h,z,x=0,y=0,n=32){return cyl(p,m,[x,y,z+h*.5],r,h,n)}
  function roundFoot(p,m,r,h=.006) {
    return lathe(p,m,O,[[r*.79,h],[r*.79,.001],[r*.84,0],[r*.96,0],[r,.001],[r,h],[r*.79,h]],24)
  }
  function ware(p,m,foot,profile,wall=.003,n=32){
    roundFoot(p,m,foot,profile[0][1])
    lathe(p,m,O,profile,n,wall)
    const [r,z]=profile.at(-1);rim(p,m,[0,0,z],r-wall/2,wall*.5,n)
    return p
  }
  function dish(p,m,r,h=.017){
    const f=.42*r
    ware(p,m,f,[[.46*r,.004],[.68*r,.004],[.74*r,.007],[.86*r,.61*h],[.95*r,.82*h],[r,h]],.0025)
    rim(p,'gold',[0,0,h+.0003],r-.0015,.0007)
  }
  function cap(p,m,z,r,h,knob){
    lathe(p,m,O,[[0,z],[r*.96,z],[r,z+.0018],[r,z+h*.17],[r*.93,z+h*.29],[r*.8,z+h*.55],[r*.58,z+h*.8],[r*.29,z+h*.96],[0,z+h]],32)
    if(knob)lathe(p,m,O,[[0,z+h-.001],[knob*.65,z+h-.001],[knob*.54,z+h+knob*.42],[knob,z+h+knob],[knob*.84,z+h+knob*1.36],[knob*.4,z+h+knob*1.56],[0,z+h+knob*1.6]],24)
  }
  // 双层管壁和切向圆唇，留出壶嘴孔。
  function pipe(p,m,path,r,w){
    let t=new T.CatmullRomCurve3(path.map(V)), steps=24,n=14
    for(let layer=0;layer<2;layer++){
      const tube=new T.TubeGeometry(t,steps,1,n,false),a=tube.attributes.position,b=tube.attributes.normal
      for(let i=0;i<=steps;i++){
        const point=t.getPointAt(i/steps),u=i/steps*(r.length-1),j=Math.min(r.length-2,Math.floor(u)),R=r[j]+(r[j+1]-r[j])*(u-j)-w*layer
        for(let l=0;l<=n;l++){
          const f=i*(n+1)+l
          a.setXYZ(f,point.x+b.getX(f)*R,point.y+b.getY(f)*R,point.z+b.getZ(f)*R)
        }
      }
      if(layer){
        const indices=tube.index.array
        for(let i=0;i<indices.length;i+=3)[indices[i],indices[i+1]]=[indices[i+1],indices[i]]
        tube.computeVertexNormals()
      }
      mesh(p,m,tube)
    }
    rim(p,m,path.at(-1),r.at(-1)-w/2,w/2,n,t.getTangentAt(1).toArray())
  }
  function groundMat(p,title,x,y,w,h,motif){
    const carpet=item(p,title,[x,y,0])
    const map=tex(512,768,(c,W,H)=>{
      c.fillStyle=motif?'#ddc6a4':'#e8d8b8';c.fillRect(0,0,W,H)
      for(let j=0;j<H;j+=3){
        c.fillStyle='rgba(90,55,28,.15)';c.fillRect(0,j,W,1)
        c.fillStyle='rgba(255,255,222,.21)';c.fillRect(0,j+1,W,1)
      }
      for(let i=0;i<W;i+=5){c.fillStyle='rgba(111,80,40,.08)';c.fillRect(i,0,1,H)}
      const inset=(n,b,s)=>{c.strokeStyle=s;c.lineWidth=b;c.strokeRect(n,n,W-2*n,H-2*n)}
      inset(5,10,'#8b6144');inset(13,3,'#836e4c');inset(33,2,'#956f51');inset(37,1,'#956f51')
      c.strokeStyle=motif?'#576963':'#b79766';c.lineWidth=2
      for(let d=0;d<4;d++){
        const L=d%2?H:W
        for(let i=21;i<L-12;i+=13){
          c.beginPath();c.moveTo(i-7,17);c.lineTo(i,27);c.lineTo(i+7,17);c.stroke()
        }
        c.translate(L,0);c.rotate(PI/2)
      }
      if(motif)for(let j=0;j<13;j++)for(let i=0;i<8;i++){
        const x=i*53+64+(j%2)*14,y=j*53+63
        c.strokeStyle='#c9ad85';c.lineWidth=1.4
        for(let u=0;u<4;u++){
          c.save();c.translate(x,y);c.rotate(PI*u*.5);c.beginPath();c.moveTo(0,0);c.lineTo(10,-5);c.lineTo(14,0);c.lineTo(10,5);c.closePath();c.stroke();c.restore()
        }
      }
    })
    box(carpet,lin,[0,0,.0035],[w,h,.007],.003)
    label(carpet,mat(0xffffff,{map,roughness:1}),[0,0,.0072],w-.004,h-.004)
    return carpet
  }
  function table(p,w,d,h,m='wood',s=.05){
    const X=w/2-s*1.14,Y=d/2-s*1.14,H=h-.056
    box(p,m,[0,0,h-.017],[w,d,.034],.006)
    box(p,'blackwood',[0,0,h-.038],[w-.012,d-.012,.008],.003)
    box(p,m,[0,0,h-.049],[w-.028,d-.028,.014],.003)
    for(let a of [-1,1])for(let b of [-1,1]){
      const x=a*X,y=b*Y
      box(p,m,[x,y,H/2],[s,s,H],.005)
      box(p,'bronze',[x,y,.012],[s+.002,s+.002,.024],.003)
      box(p,m,[x,y,.034],[s+.004,s+.004,.018],.005)
      box(p,m,[x,y,H-.081],[s+.004,s+.004,.013],.003)
      sweep(p,m,[[x-a*.122,y,H-.018],[x-a*.095,y,H-.047],[x-a*.057,y,H-.054],[x-a*.035,y,H-.095],[x,y,H-.127]],.011,10,6)
      sweep(p,m,[[x,y-b*.111,H-.014],[x,y-b*.068,H-.049],[x,y-b*.05,H-.073],[x,y,H-.118]],.011,8,6)
    }
    for(let a of [-1,1]){
      box(p,m,[0,a*Y,H-.022],[2*X,.026,.044],.005)
      box(p,m,[a*X,0,H-.022],[.026,2*Y,.044],.005)
      box(p,m,[a*X,0,.119],[s*.59,2*Y,s*.64],.005)
      box(p,'brass',[0,a*(Y+.013),H-.014],[2*X-s,.0015,.0025],.0006)
    }
    box(p,m,[0,0,.119],[2*X,.026,.032],.005)
    for(let x of [-1,1])box(p,m,[x*(X-.103),0,H-.053],[.022,d-.124,.024],.004)
  }
  const carpetZone=zone('茶席',[2.40,1.29,0,3.98,3.58,1.57])
  const rug=groundMat(carpetZone,'浅赭回纹编席',3.183,2.433,1.548,2.258,true)
  const low=(name,x,y)=>item(carpetZone,name,[x,y,.0072],rug)
  const desk=low('榉木束腰茶桌',3.05,2.4)
  table(desk,1.104,.738,.7428,'oak',.048)
  const runner=item(carpetZone,'乌丝缀边竹茶席',[3.05,2.4,.75],desk)
  const bambooMap=tex(1024,512,(c,w,h)=>{
    for(let i=0;i<128;i++){
      c.fillStyle=['#bd985e','#c7a675','#d1ae75','#c09d67','#d2ae79'][i*7%5];c.fillRect(i*8,0,8,h)
      c.fillStyle='#997548';c.fillRect(i*8,0,1,h);c.fillStyle='#e1c396';c.fillRect(i*8+1,0,1,h)
    }
    for(let y of [5,16,26,482,492,503]){c.fillStyle='#634d39';c.fillRect(0,y,w,3)}
  })
  box(runner,'cane',[0,0,.003],[1.04,.61,.006],.002)
  label(runner,mat(0xffffff,{map:bambooMap,roughness:.76}),[0,0,.0061],1.038,.608)
  for(let s of [-1,1])box(runner,ink,[s*.516,0,.004],[.009,.61,.008],.003)
  function onTea(name,x,y){return item(carpetZone,name,[x,y,.7561],runner)}
  function stool(p,shade) {
    lathe(p,shade,O,[[0,.005],[.12,.005],[.133,0],[.143,0],[.149,.009],[.143,.024],[.14,.045],[.152,.082],[.17,.136],[.18,.208],[.176,.26],[.162,.32],[.142,.376],[.142,.398],[.153,.408],[.154,.417],[.149,.423],[0,.423]],40)
    for(let [r,z,t] of [[.144,.024,.004],[.155,.093,.004],[.151,.352,.004],[.145,.394,.004],[.15,.412,.004]])rim(p,'blue',[0,0,z],r,t,36)
    for(let i=0;i<9;i++){
      const a=i*tau/9,u=group(p,O,[0,0,a])
      for(let z of [.118,.327])ball(u,'ivory',[.165,0,z],[.006,.009,.009],O,8)
      const badge=group(u,[.179,0,.222],[0,PI/2,0])
      rim(badge,'blue',O,.036,.002,18);rim(badge,'gold',O,.033,.001,18)
      disk(badge,ink,.030,.003,-.002,0,0,18)
      for(let q of [-1,1])sweep(badge,shade,[[-.027,q*.012,.003],[-.014,.001,.003],[.009,q*.012,.003],[.027,-q*.012,.003]],.0045,8,5)
    }
    disk(p,'cane',.136,.008,.423);rim(p,lin,[0,0,.43],.132,.004)
  }
  const seat=low('南席青瓷镂空绣墩',3.066,1.628),guest=low('北席青瓷镂空绣墩',3.137,3.126)
  stool(seat,'celadon');stool(guest,'celadon')

  // 茶器。金线只压在唇沿，青花的草叶随器腹环绕。
  function cobalt(p,r,z,s=1,N=7,m='blue'){
    for(let i=0;i<N;i++){
      const u=group(p,[0,0,z],[0,0,tau*i/N])
      for(let a of [-1,1])ball(u,m,[r,.004*s*a,.001*s],[.0012*s,.003*s,.009*s],[-.55*a,0,0],6)
      ball(u,m,[r,0,.01*s],[.0011*s,.0027*s,.0031*s],O,8)
    }
  }
  const saucer=onTea('乌金釉壶承',3.085,2.349)
  dish(saucer,ink,.098,.019)
  rim(saucer,'bronze',[0,0,.007],.056,.0012,40)
  const pot=turned(item(saucer,'紫砂西施壶',[0,0,.0065],saucer),1.28)
  ware(pot,clay,.033,[[.035,.006],[.043,.008],[.054,.017],[.061,.03],[.063,.041],[.061,.053],[.056,.062],[.046,.071],[.036,.077],[.031,.079],[.031,.083]],.0035,48)
  cap(pot,clay,.083,.034,.013,.0096)
  rim(pot,'clay',[0,0,.084],.033,.0015,40)
  disk(pot,ink,.0015,.0006,.11135)
  pipe(pot,clay,[[.047,0,.038],[.068,0,.047],[.08,0,.064],[.095,0,.079],[.105,0,.082]],[.017,.014,.01,.008,.009],.0026)
  sweep(pot,clay,[[-.036,0,.072],[-.064,0,.074],[-.085,0,.081],[-.1,0,.075],[-.105,0,.057],[-.098,0,.039],[-.073,0,.029],[-.055,0,.028]],[.006,.006,.006,.0067,.007,.007,.006,.009],30,10)
  const coverBase=onTea('描金盖碗托',3.274,2.367)
  dish(coverBase,'white',.071,.019);rim(coverBase,'blue',[0,0,.008],.038,.0014)
  const gai=item(coverBase,'青花兰草盖碗',[0,0,.0065],coverBase)
  ware(gai,'white',.026,[[.027,.009],[.033,.011],[.042,.019],[.049,.031],[.054,.045],[.056,.056],[.059,.061]],.0028,40)
  rim(gai,'blue',[0,0,.0575],.0566,.001,40);rim(gai,'gold',[0,0,.061],.058,.001,40)
  for(let i=0;i<9;i++){
    const u=group(gai,O,[0,0,tau*i/9])
    for(let a of [-1,1])sweep(u,'blue',[[.039,0,.016],[.046,.002,.026],[.051,.006*a,.037],[.053,.014*a,.051]],[.0005,.0015,.001,.0003],8,5)
    for(let j=0;j<4;j++)ball(u,'blue',[.051,.002*cos(j*1.57),.037+.002*sin(j*1.57)],[.001,.0017,.002],O,7)
  }
  const lid=item(gai,'青花盖碗盖',[0,0,.0553],gai)
  cap(lid,'white',0,.054,.018,0)
  for(let [r,h] of [[.052,.0045],[.045,.009],[.022,.0164]]) rim(lid,'blue',[0,0,h],r,.0012,32)
  lathe(lid,'white',O,[[0,.016],[.012,.016],[.011,.022],[.013,.028],[.018,.032],[.018,.034],[.015,.034],[.009,.029],[.007,.023],[0,.023]],32)
  rim(lid,'gold',[0,0,.034],.017,.0009)
  const lidRest=onTea('青瓷莲蓬盖置',3.291,2.494)
  ware(lidRest,'celadon',.018,[[.021,.004],[.024,.008],[.017,.019],[.018,.027],[.029,.034],[.032,.039]],.003,24)
  for(let j=0;j<8;j++)ball(lidRest,'jade',[.024*cos(j*PI/4),.024*sin(j*PI/4),.036],[.004,.004,.005],O,8)
  const pour=turned(onTea('粉青公道杯',3.098,2.525),-.12)
  ware(pour,'celadon',.028,[[.029,.005],[.047,.014],[.054,.033],[.053,.051],[.045,.067],[.043,.078],[.046,.083]],.003)
  sweep(pour,'celadon',[[-.042,0,.072],[-.076,0,.078],[-.085,0,.054],[-.075,0,.028],[-.047,0,.022]],.0057,18,8)
  pipe(pour,'celadon',[[.044,0,.056],[.05,0,.065],[.056,0,.079],[.061,0,.083]],[.011,.01,.008,.007],.002)
  disk(pour,'tea',.048,.002,.046)
  const sieve=item(pour,'细边银丝茶漏',[0,0,.082],pour)
  ware(sieve,'silver',.016,[[.018,-.026],[.031,-.022],[.036,-.014],[.039,0],[.049,.001],[.05,.003]],.0013,26)
  for(let n=-5;n<=5;n++)for(let i of [0,1]){
    const v=.0032*n,l=Math.sqrt(.018**2-v*v)
    rod(sieve,'iron',i?[v,-l,-.024]:[-l,v,-.024],i?[v,l,-.024]:[l,v,-.024],.0005,.0005,5)
  }
  box(sieve,'brass',[0,.066,.003],[.012,.046,.003],.0015)
  rim(sieve,'brass',[0,.092,.003],.007,.002,12)
  const cups=[[3.002,2.164],[3.205,2.164],[2.95,2.625],[3.238,2.616]]
  cups.forEach(([x,y],i)=>{
    const holder=onTea('荷叶杯托 · '+(i+1),x,y)
    dish(holder,i%2?'celadon':'jade',.048,.012)
    const cup=item(holder,'甜白品茗杯 · '+(i+1),[0,0,.0065],holder)
    ware(cup,'white',.0155,[[.018,.004],[.022,.006],[.026,.011],[.028,.02],[.0305,.032],[.0325,.036]],.002,28)
    rim(cup,'gold',[0,0,.036],.0315,.0008)
    rim(cup,'blue',[0,0,.031],.0304,.0007)
    disk(cup,'tea',.02735,.001,.0253,0,0,32)
    rim(cup,'tea',[0,0,.0265],.027,.00065)
  })
  const caddy=turned(onTea('斑竹茶筒',3.496,2.514),-.3)
  ware(caddy,'bamboo',.036,[[.038,.004],[.039,.01],[.038,.117],[.041,.124],[.038,.137]],.004)
  for(let z of [.016,.108,.123])rim(caddy,'wood',[0,0,z],.038,.0018)
  const spoon=item(caddy,'黄杨茶匙',[.013,.008,.008],caddy)
  sweep(spoon,'pale',[[0,0,0],[.002,0,.12],[.008,.004,.16],[.015,.01,.181]],.003,10,7)
  ball(spoon,'pale',[.018,.013,.191],[.011,.004,.019],[-.33,.3,.35])
  const needle=item(caddy,'乌木茶针',[-.012,.011,.008],caddy)
  rod(needle,'blackwood',O,[-.019,.006,.202],.005,.0012,10)
  const clip=item(caddy,'竹茶夹',[0,-.015,.008],caddy)
  for(let a of [-1,1])sweep(clip,'bamboo',[[0,0,0],[.004*a,-.004,.02],[.008*a,-.01,.137],[.011*a,-.02,.17],[.008*a,-.021,.184]],.003,12,6)
  const towel=turned(onTea('靛蓝叠茶巾',3.441,2.168),-.035)
  for(let j=0;j<3;j++){
    box(towel,j===1?fern:indigo,[0,0,.005+j*.01],[.157,.097,.010],.004)
    for(let a of [-1,1])box(towel,lin,[a*.065,0,.0098+j*.01],[.003,.094,.001],.00035)
  }
  const basin=onTea('兔毫釉建水',3.473,2.339)
  ware(basin,ink,.039,[[.04,.006],[.059,.011],[.073,.032],[.075,.054],[.069,.067],[.06,.071],[.054,.07]],.004,36)
  rim(basin,'bronze',[0,0,.07],.057,.0018)
  disk(basin,water,.066,.001,.034)
  const holder=turned(onTea('白瓷茶荷',2.878,2.343),-.55)
  dish(holder,'white',.055,.026)
  holder.scale.set(.72,1.32,1)
  for(let i=0;i<19;i++){
    const r=.025*Math.sqrt(i/19),a=i*2.4
    ball(holder,i%3?fern:leaf,[r*cos(a),r*sin(a),.009+(i%3)*.0017],[.002,.008,.0027],[0,0,a*.5],7)
  }
  const measure=onTea('竹根茶则',2.759,2.356)
  sweep(measure,'bamboo',[[0,-.102,.007],[0,-.04,.006],[0,.012,.008],[0,.077,.011]],[.003,.006,.008,.011],10,8)
  ball(measure,'bamboo',[0,.059,.007],[.014,.041,.007])
  function can(u,m,r,h){
    ware(u,m,r*.83,[[r*.86,.005],[r*.97,.008],[r,.013],[r,h*.79],[r*.97,h*.83],[r*.82,h*.86],[r*.8,h*.89]],.003)
    cap(u,m,h*.89,r*.867,h*.11,.007)
    for(let z of [.014,h*.776])rim(u,'brass',[0,0,z],r,.0014)
  }
  const tin=onTea('锤目锡茶叶罐',2.606,2.555)
  can(tin,'silver',.049,.125)
  const jar=onTea('酱釉陶茶叶罐',2.75,2.595)
  can(jar,'clay',.057,.135)
  rim(jar,'cane',[0,0,.116],.051,.002)
  const cake=onTea('压制圆茶饼',2.639,2.362)
  lathe(cake,soil,O,[[0,0],[.075,0],[.083,.002],[.086,.01],[.084,.021],[.079,.026],[.061,.029],[.021,.026],[.014,.018],[0,.017]],48)
  const cakeMap=tex(320,320,(c,w,h)=>{
    c.fillStyle='#493022';c.fillRect(0,0,w,h)
    for(let i=0;i<2800;i++){
      const a=i*2.399963,r=156*Math.sqrt(i/2800)
      c.strokeStyle=['#4c3822','#725031','#271911','#976e41','#2b2317'][i%5];c.lineWidth=i%4+1
      c.beginPath();c.moveTo(160+cos(a)*r,160+sin(a)*r);c.lineTo(160+cos(a)*r+sin(i)*9,160+sin(a)*r+cos(i)*7);c.stroke()
    }
    c.fillStyle='#e4cf9b';c.fillRect(58,142,190,38);c.fillStyle='#742b1e';c.font='30px KaiTi,serif';c.fillText('雲 南 七 子 餅',61,172)
  })
  mesh(cake,mat(0xffffff,{map:cakeMap,roughness:.92}),new T.CircleGeometry(.08,36),[0,0,.0292])
  const knife=turned(onTea('红木柄茶刀',2.806,2.349),.097)
  box(knife,'wood',[0,-.045,.007],[.015,.093,.014],.006)
  box(knife,'brass',[0,.001,.0065],[.015,.008,.013],.002)
  rod(knife,'silver',[0,.004,.0065],[0,.09,.001],.004,.0004,8)
  function snack(x,y,pie){
    const tray=onTea(pie?'苏式酥饼碟':'绿豆糕碟',x,y)
    dish(tray,pie?'white':'celadon',.071,.018)
    const dessert=mat(pie?0xca813d:0xccc77d,{roughness:.86})
    for(let n=0;n<3;n++){
      const a=n*tau/3-.3,r=.027,b=item(tray,(pie?'苏式酥饼':'绿豆糕')+' · '+(n+1),[r*cos(a),r*sin(a),.0065],tray)
      if(pie){
        lathe(b,dessert,O,[[0,0],[.016,0],[.02,.003],[.021,.011],[.019,.015],[.013,.018],[0,.019]],18)
        for(let z of [.004,.007,.009])rim(b,honey,[0,0,z],.0201,.0007,16)
        for(let i=0;i<12;i++)ball(b,'ivory',[.011*cos(i*2.4)*i/12,.011*sin(i*2.4)*i/12,.0186],[.0007,.0014,.0005],[0,0,i],6)
      }else{
        const q=turned(b,a+.4)
        box(q,dessert,[0,0,.012],[.034,.034,.024],.003)
        for(let i=0;i<6;i++)ball(q,dessert,[.007*cos(i*PI/3),.007*sin(i*PI/3),.024],[.005,.003,.0017],[0,0,i*PI/3],8)
        ball(q,'red',[0,0,.024],[.002,.002,.0015],O,8)
      }
    }
  }
  snack(2.823,2.177,false);snack(2.875,2.496,true)
  const vase=onTea('小青瓷胆瓶',2.624,2.175)
  ware(vase,'celadon',.026,[[.029,.006],[.039,.017],[.045,.039],[.043,.061],[.035,.082],[.019,.109],[.013,.141],[.012,.166],[.016,.173]],.0028,32)
  const plum=item(vase,'折枝腊梅',[0,0,.0088],vase)
  function blossom(p,w){
    for(let i=0;i<5;i++)ball(p,honey,[.006*w*cos(tau*i/5),.006*w*sin(tau*i/5),.003*w],[w*.006,w*.004,w*.003],[0,-.52,i*tau/5],6)
    ball(p,slip,[0,0,w*.005],[.003*w,.003*w,.003*w],O,7)
  }
  sweep(plum,'wood',[[0,0,0],[.003,0,.145],[.002,0,.2],[-.041,.026,.263],[-.037,.061,.303],[-.068,.097,.38],[-.133,.104,.434]],[.005,.004,.005,.004,.003,.002,.0008],22,7)
  for(const [A,B,C] of [
    [[0,0,.196],[.071,-.019,.257],[.138,.016,.271]],
    [[-.041,.027,.263],[-.119,-.006,.282],[-.172,.024,.329]],
    [[-.036,.061,.303],[.007,.134,.345],[.01,.187,.4]],
    [[-.067,.095,.379],[-.042,.11,.419],[-.067,.121,.488]]]){
    sweep(plum,'wood',[A,B,C],[.003,.002,.0005],10,6)
    for(let j=0;j<4;j++){
      const q=V(B).lerp(V(C),j/3).toArray()
      blossom(group(plum,q,[.78+j*2,.5+j,0]),.86-(j===3?.21:0))
    }
  }

  // 红泥风炉。朝剖面开一扇火门，透见炭块和炉内壁。
  const stand=low('榉木隔热炉架',3.772,2.957)
  table(stand,.335,.337,.408,'wood',.029)
  box(stand,'stone',[0,0,.415],[.304,.304,.014],.006)
  const stove=item(stand,'红泥炭炉',[0,0,.422],stand)
  roundFoot(stove,clay,.094,.015)
  lathe(stove,slip,O,[[0,.014],[.099,.014],[.108,.02],[.109,.03],[.1,.035],[.106,.1],[.114,.123],[.113,.135],[.097,.135],[.095,.118],[.088,.105],[0,.104]],48)
  for(let [r,z,b] of [[.102,.047,.002],[.112,.116,.0025],[.112,.125,.003],[.115,.212,.003],[.119,.245,.004]])rim(stove,clay,[0,0,z],r,b,40)
  const firedWall=new T.LatheGeometry([[.094,.134],[.112,.134],[.113,.208],[.096,.208],[.094,.134]].map(([x,y])=>new T.Vector2(x,y)),48,-PI*.32,PI*1.64)
  // LatheGeometry 的母线位于 +Z，变换后朝 -Y，缺口转向东南。
  mesh(group(stove,O,[0,0,PI-.51]),slip,firedWall,O,[PI*.5,0,0])
  for(let angle of [.057,-1.074]){
    const u=group(stove,O,[0,0,angle])
    box(u,clay,[.104,0,.171],[.019,.009,.076],.002)
  }
  lathe(stove,slip,O,[[.096,.207],[.114,.207],[.118,.232],[.123,.241],[.122,.252],[.098,.252],[.093,.241],[.096,.207]],48)
  for(let i=0;i<3;i++){
    const h=group(stove,O,[0,0,i*tau/3+.25])
    box(h,slip,[.09,0,.257],[.039,.022,.031],.008)
  }
  disk(stove,furnace,.09,.025,.112)
  for(let i=0;i<14;i++){
    const u=group(stove,O,[0,0,i*2.399963]),r=.072*Math.sqrt(i/14)
    ball(u,i%4?'charcoal':furnace,[r,0,.154+i%4*.008],[.024,.028,.022],[.19,.3,i],9)
    if(i%4)rim(u,furnace,[r,0,.165+i%4*.008],.018,.0015,9,[.2,.3,1])
  }
  const steamAngle=2.151
  const kettle=turned(item(stove,'南部铁提梁壶',[0,0,.2725],stove),steamAngle)
  ware(kettle,'iron',.079,[[.08,.006],[.093,.012],[.108,.03],[.118,.058],[.119,.081],[.112,.102],[.097,.12],[.075,.132],[.064,.132],[.064,.139]],.005,48)
  rim(kettle,'bronze',[0,0,.032],.108,.0023,48)
  rim(kettle,'iron',[0,0,.08],.119,.002,48)
  for(let j=0;j<3;j++)for(let i=0;i<34;i++){
    const a=(i+j*.5)*tau/34,r=[.114,.118,.119][j]
    ball(kettle,'iron',[r*cos(a),r*sin(a),.045+.012*j],[.003,.003,.003],O,6)
  }
  cap(kettle,'bronze',.139,.067,.019,.016)
  rim(kettle,'brass',[0,0,.141],.066,.001,40)
  rim(kettle,'bronze',[0,0,.157],.027,.0015,32)
  for(let s of [-1,1]){
    ball(kettle,'iron',[0,s*.088,.125],[.013,.013,.018])
    rim(kettle,'bronze',[0,s*.089,.141],.014,.004,18,[1,0,0])
  }
  sweep(kettle,'iron',[[0,-.089,.145],[0,-.115,.196],[0,-.097,.265],[0,-.057,.291],[0,0,.294],[0,.057,.291],[0,.097,.265],[0,.115,.196],[0,.089,.145]],[.006,.007,.008,.009,.009,.009,.008,.007,.006],40,10)
  for(let i=-15;i<=15;i++){
    const y=.0036*i
    rim(kettle,'cane',[0,y,.294-.003*(i/15)**2],.0093,.0018,11,[0,1,0])
  }
  const nozzle=[.194,0,.155]
  pipe(kettle,'iron',[[.096,0,.052],[.135,0,.066],[.151,0,.104],[.166,0,.14],nozzle],[.031,.025,.016,.012,.014],.004)
  rim(kettle,'bronze',nozzle,.012,.0018,22,[.9,0,.33])
  const steam=[3.772+nozzle[0]*cos(steamAngle),2.957+nozzle[0]*sin(steamAngle),.0072+.422+.2725+.155]
  const fire=[3.772,2.957,.0072+.422+.19]
  const basket=low('藤编炭篮',3.789,3.359)
  ware(basket,'cane',.105,[[.104,.01],[.123,.039],[.14,.162],[.145,.176]],.006,30)
  for(let i=0;i<12;i++)rim(basket,i%3?'bamboo':'wood',[0,0,.041+i*.012],.123+i*.00173,.0026,28)
  for(let i=0;i<16;i++){
    const u=group(basket,O,[0,0,tau*i/16])
    rod(u,'oak',[.103,0,.013],[.145,0,.176],.003,.004,6)
  }
  sweep(basket,'cane',[[0,-.142,.157],[0,-.14,.242],[0,-.088,.356],[0,0,.39],[0,.088,.356],[0,.14,.242],[0,.142,.157]],.011,22,8)
  for(let i=0;i<14;i++){
    const u=group(basket,O,[0,0,2.4*i])
    cyl(u,'charcoal',[.091*Math.sqrt(i/14),0,.147+(i%5)*.01],.024,.117,7,[.21+.05*i,.15,i])
  }
  const tongs=turned(low('黄铜火箸',3.493,3.328),-.27)
  for(let s of [-1,1]){
    rod(tongs,'bronze',[s*.008,-.15,.005],[s*.018,.15,.003],.005,.003,10)
    rod(tongs,'brass',[s*.008,-.15,.005],[s*.01,-.078,.005],.005,.005,10)
    rim(tongs,'brass',[s*.008,-.143,.005],.005,.001,10,[0,1,0])
  }
  const urn=low('青灰釉水瓮',3.792,2.49)
  ware(urn,indigo,.095,[[.096,.01],[.116,.027],[.135,.079],[.143,.172],[.134,.241],[.114,.274],[.102,.285],[.105,.301],[.115,.306]],.009,32)
  for(let [r,z] of [[.134,.078],[.135,.235],[.112,.27],[.11,.304]])rim(urn,'bronze',[0,0,z],r,.003,32)
  disk(urn,water,.125,.003,.22)
  const ladle=turned(item(urn,'榉木长柄水勺',[0,0,.3063],urn),.86)
  const ladleCup=group(ladle,[-.070,0,.002])
  ware(ladleCup,'pale',.025,[[.028,.004],[.045,.009],[.053,.022],[.057,.056]],.004,22)
  rod(ladle,'pale',[-.023,0,.021],[.218,0,.005],.009,.008,10)
  rim(ladle,'blackwood',[.212,0,.005],.008,.0013,12,[1,0,0])
  const fan=turned(low('蒲葵扇',3.771,1.952),-.32)
  ball(fan,'bamboo',[0,.105,.01],[.141,.139,.01],O,24)
  for(let i=0;i<32;i++){
    const a=i*tau/32
    sweep(fan,lin,[[0,.007,.016],[.093*cos(a),.073+.075*sin(a),.02],[.14*cos(a),.105+.138*sin(a),.01]],.0016,6,5)
  }
  rod(fan,'oak',[0,-.169,.009],[0,.041,.013],.009,.006,12)
  const brazier=low('铜圈暖足火盆',3.721,1.528)
  ware(brazier,'bronze',.111,[[.112,.014],[.13,.025],[.156,.102],[.165,.111],[.162,.124],[.153,.127]],.007,36)
  rim(brazier,'brass',[0,0,.113],.161,.004)
  for(let a of [0,PI*.5,PI,1.5*PI]){
    const h=group(brazier,O,[0,0,a])
    rim(h,'brass',[.16,0,.077],.03,.004,16,[1,0,0]);ball(h,'brass',[.155,0,.102],[.012,.009,.009],O,8)
  }
  disk(brazier,soil,.13,.009,.061)
  for(let i=0;i<10;i++)ball(brazier,'charcoal',[.081*cos(2.4*i),.081*sin(2.4*i),.08],[.035,.029,.022],[0,0,i],8)
  for(let i=-4;i<=4;i++){
    const a=i*.029,b=Math.sqrt(.155**2-a*a)
    rod(brazier,'iron',[a,-b,.121],[a,b,.121],.003,.003,7)
  }
  const chest=turned(low('三层紫檀提盒',2.627,3.18),-.16)
  for(let j=0;j<3;j++){
    box(chest,'wood',[0,0,.06+j*.122],[.289,.315,.12],.01)
    box(chest,'blackwood',[0,0,.117+j*.122],[.296,.32,.009],.003)
    box(chest,'brass',[.145,0,.063+j*.122],[.005,.042,.051],.002)
    rim(chest,'bronze',[.151,0,.057+j*.122],.014,.002,16,[1,0,0])
  }
  box(chest,'oak',[0,0,.377],[.286,.308,.023],.009)
  for(let s of [-1,1])box(chest,'blackwood',[0,.17*s,.259],[.038,.021,.514],.004)
  rod(chest,'wood',[0,-.189,.504],[0,.189,.504],.015,.015,16)
  for(let i=-12;i<=12;i++)rim(chest,'cane',[0,i*.006,.504],.015,.003,12,[0,1,0])
  // 尺度人单独成组，不作为陈设计数。双足落地，右手探向杯托。
  const guestFigure=group(carpetZone,[3.066,1.628,.0072])
  guestFigure.name='品茶人'
  const limb=(path,r)=>sweep(guestFigure,'figure',path,r,18,12)
  const soft=(a,b,c=O)=>ball(guestFigure,'figure',a,b,c,20)
  soft([0,.028,.525],[.171,.144,.094])
  for(let s of [-1,1]){
    const x=s*.104
    limb([[s*.078,0,.518],[x,.093,.516],[x*1.2,.239,.487],[x*1.28,.351,.456]],[.076,.08,.073,.064])
    soft([x*1.28,.351,.456],[.064,.067,.067])
    limb([[x*1.28,.351,.453],[x*1.31,.346,.342],[x*1.38,.32,.188],[x*1.46,.323,.068]],[.062,.061,.043,.036])
    soft([x*1.46,.362,.041],[.048,.107,.041],[0,0,-.21*s])
    soft([x*1.46,.329,.065],[.042,.064,.058])
  }
  const coat=group(guestFigure,[0,0,.488],[-.141,0,-.111])
  const body=lathe(coat,'figure',O,[[0,0],[.141,.009],[.166,.047],[.146,.15],[.132,.234],[.152,.321],[.166,.38],[.152,.43],[.091,.463],[.06,.469],[0,.469]],36)
  body.scale.set(1.082,.657,1)
  soft([.009,.07,.966],[.064,.067,.103])
  soft([.019,.104,1.112],[.084,.099,.124],[-.19,.05,-.26])
  soft([.03,.141,1.055],[.07,.06,.072],[-.21,.05,-.19])
  soft([.043,.193,1.084],[.016,.018,.024],[-.2,0,-.3])
  for(let s of [-1,1])soft([.019+s*.081,.103-.013*s,1.095],[.013,.018,.028])
  soft([.011,.035,1.176],[.079,.069,.069])
  soft([0,-.026,1.151],[.055,.055,.058])
  for(let s of [-1,1])soft([s*.146,.054,.874],[.067,.069,.068])
  limb([[.148,.069,.879],[.189,.122,.827],[.219,.202,.769],[.211,.247,.758]],[.065,.06,.055,.051])
  soft([.211,.247,.758],[.051,.054,.05])
  limb([[.211,.247,.758],[.214,.328,.773],[.193,.406,.792],[.161,.453,.792]],[.051,.047,.034,.025])
  soft([.146,.459,.786],[.028,.047,.019],[.18,0,.35])
  soft([.119,.459,.778],[.011,.032,.01],[.14,0,.22])
  limb([[-.145,.059,.867],[-.193,.115,.805],[-.208,.157,.709],[-.198,.195,.654]],[.068,.064,.052,.045])
  soft([-.196,.193,.649],[.045,.044,.043])
  limb([[-.195,.188,.649],[-.163,.266,.625],[-.122,.318,.594]],[.044,.042,.03])
  soft([-.119,.344,.57],[.035,.069,.032],[-.41,0,.18])

  // 琴案。仲尼式琴肩、腰收分、弧形面板、七弦十三徽。
  const music=zone('南窗琴席',[2.4,.27,0,3.956,1.293,1.20])
  const musicRug=groundMat(music,'本色细蔺席',3.174,1.009,1.47,.521,false)
  const qDesk=item(music,'红木琴桌',[3.161,.499,0])
  table(qDesk,1.44,.44,.688,'wood',.044)
  const bench=item(music,'藤面琴凳',[3.051,1.032,.0072],musicRug)
  table(bench,.512,.294,.418,'oak',.035)
  const pillow=item(bench,'夹棉青布琴垫',[0,0,.418],bench)
  box(pillow,indigo,[0,0,.016],[.446,.24,.032],.015)
  for(let a of [-1,1]){
    box(pillow,lin,[a*.188,0,.032],[.006,.229,.001],.00045)
    box(pillow,lin,[a*.178,0,.032],[.002,.229,.001],.00045)
  }
  const qinOrigin=[3.159,.546,.698]
  const cushions=[]
  for(let a of [-1,1]){
    const pad=item(music,a<0?'琴首绒垫':'琴尾绒垫',[3.159+a*.442,.546,.688],qDesk)
    box(pad,'cloth',[0,0,.005],[.077,.186,.01],.005)
    cushions.push(pad)
  }
  const qin=item(music,'仲尼式七弦古琴',qinOrigin,cushions[0])
  const outline=[[-.620,.087],[-.618,.089],[-.61,.09],[-.588,.09],[-.584,.092],[-.553,.094],[-.548,.096],[-.540,.106],[-.53,.109],[-.48,.111],[-.39,.103],[-.25,.098],[-.01,.092],[.242,.086],[.32,.084],[.343,.079],[.363,.069],[.375,.067],[.484,.065],[.494,.067],[.513,.078],[.533,.082],[.578,.081],[.608,.074],[.62,.069],[.622,.064]]
  const section=[[0,0],[-.94,0],[-.986,.003],[-1,.008],[-1,.035],[-.986,.04],[-.91,.045],[-.72,.049],[-.5,.052],[-.27,.054],[0,.055],[.27,.054],[.5,.052],[.72,.049],[.91,.045],[.986,.04],[1,.035],[1,.008],[.986,.003],[.94,0]]
  function surface(p,m,verts,idx,uv){
    const geom=new T.BufferGeometry()
    geom.setIndex(idx);geom.setAttribute('position',new T.Float32BufferAttribute(verts,3))
    if(uv)geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geom.computeVertexNormals();return mesh(p,m,geom)
  }
  {
    const pos=[],idx=[],N=section.length
    for(let i=0;i<outline.length;i++){
      const [x,w]=outline[i],f=i===0||i===outline.length-1?.96:1
      for(let j=0;j<N;j++){
        const [u,h]=section[j],b=N*i+j,c=N*i+(j+1)%N
        pos.push(x,w*u,h*f)
        if(i)idx.push(b-N,b,c,c,c-N,b-N)
      }
    }
    const last=(outline.length-1)*N
    for(let i=1;i<N-1;i++)idx.push(0,i,i+1,last,last+i+1,last+i)
    surface(qin,ink,pos,idx)
  }
  for(let sign of [-1,1])sweep(qin,rose,outline.map(([x,w])=>[x,sign*w,.013]),.0012,48,5)
  box(qin,rose,[-.555,0,.055],[.013,.198,.025],.003)
  box(qin,'ivory',[-.555,0,.067],[.007,.191,.003],.001)
  box(qin,rose,[.567,0,.052],[.014,.157,.019],.003)
  box(qin,'ivory',[.567,0,.061],[.007,.143,.002],.0008)
  for(let i=-3;i<=3;i++){
    const u=i*.0181,v=i*.0121
    sweep(qin,'ivory',[[-.597,u,.048],[-.57,u,.062],[-.555,u,.069]],.00091,7,5)
    rod(qin,'ivory',[-.555,u,.069],[.567,v,.062],.00102-i*.00013,.00102-i*.00013,6)
    sweep(qin,'ivory',[[.567,v,.062],[.601,v,.055],[.624,v,.034],[.623,v,.01],[.601,v,.003]],.00083,10,5)
    disk(qin,'jade',.005,.005,.049,-.595,u,12)
  }
  ;[1/8,1/6,1/5,1/4,1/3,2/5,1/2,3/5,2/3,3/4,4/5,5/6,7/8].forEach((u,i)=>{
    const x=1.122*u-.555
    ball(qin,i===6?'gold':'ivory',[x,-.074+.017*u,.050],[i===6?.006:.004,.004,.0018],O,8)
  })
  for(let a of [-1,1])box(qin,'gold',[a*.545,0,.016],[.001,.176,.002],.0008)
  function score(title,x,y,z,support,a){
    const book=turned(item(music,'线装琴谱《'+title+'》',[x,y,z],support),a)
    box(book,'paper',[0,0,.009],[.179,.097,.018],.002)
    for(let h of [.001,.018])box(book,indigo,[0,0,h],[.184,.101,.002],.0007)
    for(let i=0;i<5;i++)rod(book,'cloth',[-.093,(i-2)*.018,.019],[-.079,(i-2)*.018,.019],.0012,.0012,6)
    const map=tex(256,64,(c,w,h)=>{
      c.fillStyle='#ebddba';c.fillRect(0,0,w,h);c.fillStyle='#252323'
      c.font='43px KaiTi,STKaiti,serif';c.textAlign='center';c.fillText(title,128,47)
    })
    label(book,mat(0xffffff,{map}),[.017,.012,.0192],.116,.031)
    return book
  }
  const aBook=score('溪山琴况',2.65,.355,.688,qDesk,.023)
  score('平沙落雁',2.648,.354,.7082,aBook,-.046)
  const brush=turned(item(music,'拂弦羊毫刷',[2.944,.352,.688],qDesk),-.102)
  rod(brush,'oak',[-.109,0,.008],[.046,0,.008],.008,.006,12)
  rod(brush,'brass',[.039,0,.008],[.054,0,.008],.008,.008,10)
  for(let i=-8;i<=8;i++)rod(brush,'ivory',[.054,i*.00066,.007],[.104,i*.003,.003],.002,.002,5)
  const stringCase=item(music,'备用琴弦漆盒',[3.198,.354,.688],qDesk)
  can(stringCase,rose,.05,.035);rim(stringCase,'gold',[0,0,.035],.015,.001)
  const tuner=turned(item(music,'红木调弦轸钥',[3.378,.353,.688],qDesk),.2)
  rod(tuner,'wood',[-.058,0,.009],[.048,0,.009],.009,.007,10)
  rod(tuner,'bronze',[.048,0,.009],[.064,0,.009],.009,.009,10)
  rod(tuner,'brass',[.061,0,.01],[.061,0,.026],.006,.006,10)
  const incenseBox=item(music,'竹制卧香盒',[3.656,.346,.688],qDesk)
  box(incenseBox,'bamboo',[0,0,.017],[.276,.046,.034],.006)
  box(incenseBox,'oak',[0,0,.034],[.274,.045,.006],.002)
  for(let j=-7;j<=7;j++)box(incenseBox,ink,[j*.015,0,.037],[.004,.029,.002],.0009,[0,0,.56])
  const seal=item(music,'玉质琴轸坠',[3.811,.486,.688],qDesk)
  rim(seal,'jade',[0,0,.006],.026,.006)
  sweep(seal,'red',[[0,.026,.003],[-.007,.043,.004],[.008,.071,.003],[0,.081,.003]],.003,9,6)
  for(let j=-3;j<=3;j++)rod(seal,'red',[0,.081,.003],[.003*j,.148,.002],.002,.0018,5)

  // 盘卧在蔺席上的橘白猫，背脊沿睡姿绕至后腿。
  const cat=turned(group(music,[3.651,1.023,.0072]),.12)
  cat.name='窗下酣睡的橘白猫'
  const ginger=mat(0xc0824a,{roughness:.92}), cream=mat(0xf0ddb9,{roughness:.95}), stripe=mat(0x8c522d,{roughness:.95})
  ball(cat,ginger,[0,-.04,.075],[.175,.11,.075],O,24)
  ball(cat,ginger,[.105,.022,.076],[.095,.103,.074],O,20)
  ball(cat,cream,[-.105,.013,.06],[.082,.098,.06],O,18)
  ball(cat,cream,[0,.079,.033],[.077,.044,.033],O,16)
  ball(cat,cream,[-.068,.114,.029],[.036,.034,.026],O,12)
  sweep(cat,ginger,[[.16,.006,.066],[.171,.098,.047],[.106,.142,.03],[.043,.146,.034],[-.032,.118,.045]],[.034,.028,.023,.022,.019],22,10)
  ball(cat,cream,[-.042,.114,.047],[.023,.019,.019])
  for(let i=-2;i<=2;i++){
    const x=i*.04
    sweep(cat,stripe,[[x,-.13,.068],[x-.007,-.11,.128-.005*i*i],[x-.022,-.058,.151-.006*i*i],[x-.017,-.031,.143-.004*i*i]],[.002,.006,.004,.0005],10,6)
  }
  const head=group(cat,[-.096,.063,.106],[-.31,.11,-.82])
  ball(head,ginger,O,[.066,.061,.059],O,20)
  for(let s of [-1,1]){
    const ear=group(head,[s*.044,.002,.042],[-.17,s*.36,0])
    cyl(ear,ginger,[0,0,.01],.022,.049,9,O,.003)
    cyl(ear,slip,[0,.007,.009],.015,.038,8,O,.0015)
    ball(head,cream,[s*.014,.046,-.016],[.029,.02,.023],O,14)
    sweep(head,ink,[[s*.016,.059,.004],[s*.026,.056,0],[s*.038,.049,.004]],.0016,6,5)
    for(let i=-1;i<=1;i++)rod(head,'ivory',[s*.019,.061,-.015+i*.004],[s*.071,.07,-.015+i*.014],.00055,.00018,5)
    sweep(head,stripe,[[s*.012,.056,.014],[s*.019,.04,.04],[s*.01,.007,.056]],[.001,.004,.001],6,5)
  }
  ball(head,slip,[0,.066,-.01],[.007,.004,.004],O,9)


  // 叶片截面折出主脉，弓形叶梢从盆口舒展，菖蒲和兰花共用。
  function blade(p,m,base,angle,run,height,bend,width,n=8){
    const a=cos(angle),b=sin(angle),pos=[],idx=[]
    for(let i=0;i<=n;i++){
      const t=i/n, r=run*t*(.57+.43*t),z=base[2]+height*t-bend*t*t*t,w=width*(.44+.56*sin(PI*t))*(1-.94*t*t)
      const x=base[0]+r*a,y=base[1]+r*b
      pos.push(x-w*b,y+w*a,z, x,y,z+w*.37, x+w*b,y-w*a,z)
      if(i)for(let j=0;j<2;j++){
        const k=i*3+j;idx.push(k-3,k-2,k+1,k-3,k+1,k)
      }
    }
    surface(p,m,pos,idx)
  }
  function petalFlower(p,m,r,mid){
    for(let j=0;j<5;j++){
      const u=group(p,O,[0,0,tau*j/5])
      ball(u,m,[r*.51,0,r*.17],[r*.59,r*.32,r*.17],[0,-.35,0],6)
    }
    ball(p,mid,[0,0,.24*r],[.24*r,.24*r,.23*r],O,8)
  }
  const windows=zone('南窗绿植与竹帘',[.19,.006,.856,3.82,.29,2.8])
  for(const [i,x] of [.502,1.46,2.435,3.53].entries()){
    const pot=item(windows,['浅盆石菖蒲','紫泥雀梅盆景','松绿釉文竹','青花石菖蒲'][i],[x,.125,.86],'建筑')
    const r=[.087,.079,.074,.085][i],h=[.064,.099,.118,.071][i]
    const saucerM=['celadon',clay,'jade','white'][i]
    ware(pot,saucerM,r*.68,[[r*.69,.005],[r*.77,.011],[r*.89,.41*h],[r*.96,.85*h],[r,h*.91],[r,h]],.005,28)
    rim(pot,i===3?'blue':'bronze',[0,0,h*.82],r*.957,.0025)
    if(i===3)cobalt(pot,.077,.037,1.35,12)
    disk(pot,soil,r*.894,.01,h-.018)
    for(let n=0;n<7;n++){
      const a=n*2.4
      ball(pot,n%3?'stone':'rock',[.051*cos(a),.05*sin(a),h-.004],[.014,.01,.008],[0,0,a],7)
    }
    const green=group(pot,[0,0,h-.009])
    if(i===0||i===3){
      green.scale.y=.50
      for(let j=0;j<44;j++){
        const a=j*2.4,v=.02+.017*cos(j*45),l=.031+.114*(.5+.5*cos(j*23))
        blade(green,j%4?leaf:sprout,[v*cos(a),v*sin(a),0],a,l,.25+.112*sin(j),.036+.091*l/.14,.005,7)
      }
    }else if(i===1){
      sweep(green,'wood',[[0,0,-.006],[.034,0,.057],[-.026,.01,.139],[-.014,.009,.198],[.079,.012,.232],[.136,.003,.299]],[.021,.017,.014,.011,.007,.003],16,7)
      for(let [x,z,dx,dz] of [[.004,.12,.163,.044],[-.019,.17,-.146,.115],[.002,.205,-.118,-.012],[.057,.224,.008,.113],[.078,.234,.102,.135]]){
        sweep(green,'wood',[[x,0,z],[x+dx*.3,0,z+dz*.7],[x+dx*.78,0,z+dz*.81],[x+dx,0,z+dz]],[.008,.006,.004,.002],9,6)
        for(let j=0;j<12;j++){
          const a=j*2.4,u=Math.sqrt(j/12)
          ball(green,j%4?fern:leaf,[x+dx+.07*u*cos(a),.055*u*sin(a),z+dz+.021*sin(j)],[.033,.021,.014],[.3,.24,a],6)
        }
      }
    }else{
      const slim=group(green);slim.scale.y=.52
      for(let j=0;j<7;j++){
        const a=2.4*j,L=.079+.07*cos(j*2),H=.22+.16*sin(j*29)
        const u=group(slim,O,[0,0,a])
        sweep(u,leaf,[O,[L*.14,0,H*.5],[L*.60,0,H*.91],[L,0,H]],[.0028,.0022,.001,.0005],8,6)
        for(let z=1;z<6;z++)for(let d of [-1,1]){
          const t=.42+.092*z,w=.136-.014*z
          blade(u,z%2?leaf:sprout,[L*t*t,0,H*t],d*.91,w,w*.35,w*.4,.018,6)
        }
      }
    }
  }
  for(let [i,x] of [.936,2.97].entries()){
    const planter=item(windows,i?'定窑小盆竹柏':'青瓷盆酢浆草',[x,.126,.86],'建筑')
    ware(planter,i?'white':'jade',.039,[[.043,.005],[.046,.009],[.05,.06],[.057,.072],[.058,.079]],.004,24)
    disk(planter,soil,.05,.005,.062)
    for(let j=0;j<12;j++){
      const a=2.4*j,q=group(planter,[0,0,.064],[0,0,a])
      if(i){
        const t=.164+.087*sin(j)
        sweep(q,leaf,[O,[.013,0,.123],[.048,0,t]],.002,7,5)
        for(let s of [-1,1])for(let f=1;f<=3;f++)blade(q,j%3?fern:leaf,[.015*f,0,t*(.39+.2*f)],s*1.34,.036,.045,.024,.012,5)
      }else{
        const h=.057+.036*cos(j)
        rod(q,leaf,O,[.062,0,h],.0015,.0011,5)
        for(let f=0;f<3;f++){
          const b=f*tau/3
          ball(q,j%3?leaf:sprout,[.062+.012*cos(b),.012*sin(b),h],[.014,.012,.002],[0,-.14,b],7)
        }
        if(j%3===0)petalFlower(group(q,[.062,0,h+.011]),'white',.012,honey)
      }
    }
  }
  for(const [i,x] of [1.084,2.916].entries()){
    const h=i?.548:.67
    const blind=item(windows,i?'东幅半卷湘妃竹帘':'西幅半卷湘妃竹帘',[x,.197,2.578],'墙挂')
    rod(blind,'oak',[-.876,0,0],[.876,0,0],.021,.021,14)
    for(let a of [-1,1]){
      // Inner bracket seats on the window head whose room face is Y=.0705.
      // Keep the outer arm short to clear the corner corbel.
      const mount=a===(i?-1:1)?[.66*a,-.124,.073]:[.66*a,-.053,.036]
      rod(blind,'bronze',mount,[.66*a,0,0],.006,.006,8)
      rim(blind,'bronze',[.66*a,0,0],.022,.004,14,[1,0,0])
    }
    const count=Math.floor(h/.0153)
    for(let j=1;j<count;j++)rod(blind,j%4?'bamboo':'cane',[-.8395,0,-h*j/count],[.8395,0,-h*j/count],h/count*.47,h/count*.47,8).scale.y=.42
    for(let j=-4;j<=4;j++){
      rod(blind,j%4?lin:'wood',[j*.201,.0045,0],[j*.201,.0045,-h],.003,.003,5)
      rod(blind,j%4?lin:'wood',[j*.201,-.0045,0],[j*.201,-.0045,-h],.003,.003,5)
    }
    rod(blind,'wood',[-.864,.039,-h],[.864,.039,-h],.031,.031,18)
    for(let i=0;i<17;i++){
      const a=i*tau/17
      rod(blind,i%4?'bamboo':'cane',[-.839,.04+.038*cos(a),-h+.038*sin(a)],[.839,.04+.038*cos(a),-h+.038*sin(a)],.0074,.0074,7)
    }
    for(let a of [-1,1]){
      rim(blind,'wood',[a*.606,.04,-h],.046,.0036,20,[1,0,0])
      rod(blind,'cane',[a*.606,.048,0],[a*.606,.086,-h],.003,.003,6)
      rod(blind,'cane',[a*.616,.048,0],[a*.616,.064,-h-.184],.002,.002,6)
      ball(blind,'wood',[a*.616,.064,-h-.184],[.009,.009,.019],O,10)
    }
  }
  const hang=zone('窗前画眉与风铃',[2.57,-.69,1.62,3.7,.713,3.5])
  const cage=item(hang,'竹丝圆顶画眉笼',[3.4444,.465,1.7709],'悬吊')
  lathe(cage,'oak',O,[[0,0],[.146,0],[.158,.008],[.158,.029],[.152,.041],[.155,.063],[.148,.067],[.142,.057],[.142,.018],[0,.018]],40)
  for(let z of [.01,.047,.12,.338,.418])rim(cage,z===.01?'brass':'bamboo',[0,0,z],.152,.005,36)
  for(let j=0;j<34;j++){
    const a=j*tau/34,g=group(cage,O,[0,0,a])
    sweep(g,'bamboo',[[.15,0,.021],[.15,0,.327],[.149,0,.425],[.13,0,.466],[.092,0,.496],[.036,0,.528]],[.0028,.0026,.0025,.0025,.0026,.0029],12,5)
  }
  for(let [r,z] of [[.136,.461],[.094,.496],[.041,.524]])rim(cage,'wood',[0,0,z],r,.0034,32)
  cap(cage,'wood',.52,.044,.025,.014)
  rod(cage,'wood',[0,-.15,.177],[0,.15,.177],.007,.007,10)
  for(let s of [-1,1]){
    const dish=item(cage,s<0?'画眉食盅':'画眉水盅',[s*.095,0,.081],cage)
    ware(dish,'white',.019,[[.021,.005],[.029,.023],[.028,.042],[.03,.049]],.002,18)
    rim(dish,'blue',[0,0,.044],.029,.002,18)
    rod(cage,'bamboo',[s*.066,0,.076],[s*.15,0,.076],.005,.005,7)
    disk(dish,s<0?soil:water,.025,.002,.037)
  }
  const bird=item(cage,'画眉鸟',[0,0,.183],cage)
  for(let s of [-1,1]){
    rod(bird,'bronze',[0,s*.012,.001],[-.005,s*.012,.032],.002,.002,6)
    rod(bird,'bronze',[-.008,s*.012,.002],[.011,s*.012,.002],.002,.002,6)
  }
  ball(bird,lin,[0,0,.049],[.051,.029,.031],[0,-.45,0])
  ball(bird,soil,[.038,0,.078],[.028,.027,.027])
  for(let s of [-1,1]){
    ball(bird,'oak',[-.017,s*.02,.054],[.046,.012,.016],[0,-.4,0],12)
    ball(bird,'white',[.042,s*.025,.085],[.015,.002,.003])
    ball(bird,ink,[.048,s*.025,.082],[.004,.003,.004])
  }
  rod(bird,'brass',[.057,0,.077],[.081,0,.069],.007,.0005,8)
  ball(bird,soil,[-.064,0,.028],[.053,.013,.01],[0,-.33,0],12)
  rim(cage,'bronze',[0,0,.59],.03,.004,20,[1,0,0])
  rod(cage,'bronze',[0,0,.619],[0,0,1.57],.0034,.0034,7)
  rim(cage,'bronze',[0,0,1.553],.013,.004,14,[0,1,0])
  const bell=item(hang,'檐下青铜风铃',[2.7778,-.52,2.8812],'悬吊')
  rod(bell,'red',O,[0,0,-.12],.003,.003,6)
  rim(bell,'bronze',[0,0,-.116],.014,.004,14,[1,0,0])
  lathe(bell,'bronze',O,[[.078,-.239],[.08,-.231],[.072,-.22],[.067,-.17],[.055,-.145],[.031,-.131],[0,-.126],[0,-.133],[.03,-.14],[.05,-.152],[.06,-.173],[.064,-.225],[.073,-.238],[.078,-.239]],32)
  rim(bell,'brass',[0,0,-.229],.078,.0028)
  rod(bell,'red',[0,0,-.134],[0,0,-.334],.002,.002,7)
  ball(bell,'brass',[0,0,-.236],[.021,.021,.024])
  const tag=group(bell,[0,0,-.333],[.19,-.1,.16])
  box(tag,'paper',[0,0,-.101],[.051,.003,.203],.001)
  for(let z of [-.016,-.187])box(tag,'red',[0,0,z],[.042,.004,.006],.001)
  for(let i=0;i<3;i++){
    const map=tex(80,80,(c,w,h)=>{c.fillStyle='#f3e4ca';c.fillRect(0,0,w,h);c.fillStyle='#294c48';c.font='56px KaiTi,STKaiti,serif';c.fillText('风入松'[i],12,58)})
    label(tag,mat(0xffffff,{map}),[0,-.0016,-.057-.044*i],.044,.044,'south')
  }

  const northeast=zone('北墙兰架与梯口',[2.404,3.665,0,3.67,6,2.59])
  const flowers=item(northeast,'束腰螭足高花几',[2.691,5.636,0])
  function tallLegs(p,h,r,span,m){
    for(let i=0;i<4;i++){
      const u=group(p,O,[0,0,PI/4+i*PI/2])
      sweep(u,m,[[r*.91,0,.018],[r,0,.063],[r*.78,0,h*.4],[r*.85,0,h*.67],[r*.97,0,h*.86],[r,0,h-.036]],[.017,.023,.014,.017,.021,.024],15,8)
      ball(u,m,[r*.913,0,.017],[.03,.021,.017],O,10)
      rod(u,m,[r*.907,0,.14],[0,r*.907,.14],.01,.01,8)
      sweep(u,m,[[r*.94,0,h-.158],[r*.78,r*.18,h-.093],[r*.46,r*.46,h-.09],[r*.18,r*.78,h-.093],[0,r*.94,h-.158]],.011,11,7)
    }
    lathe(p,m,O,[[0,h-.064],[span*.83,h-.064],[span*.85,h-.057],[span*.83,h-.037],[span,h-.028],[span,h-.012],[span*.95,h],[0,h]],40)
    rim(p,'brass',[0,0,h-.023],span,.002,36)
  }
  tallLegs(flowers,.938,.188,.218,'wood')
  disk(flowers,'stone',.173,.004,.938)
  const orchidTray=item(flowers,'青花兰盆托', [0,0,.942],flowers)
  dish(orchidTray,'white',.163,.046)
  rim(orchidTray,'blue',[0,0,.041],.154,.003)
  const orchidPot=item(orchidTray,'青花缠枝兰花盆',[0,0,.0065],orchidTray)
  ware(orchidPot,'white',.089,[[.09,.012],[.103,.02],[.11,.046],[.134,.185],[.138,.212],[.15,.217],[.152,.232],[.14,.236]],.008,40)
  for(let [r,z] of [[.101,.02],[.111,.052],[.113,.062],[.134,.184],[.136,.198],[.152,.226]])rim(orchidPot,'blue',[0,0,z],r,.0025,36)
  for(let j=0;j<9;j++){
    const u=group(orchidPot,O,[0,0,tau*j/9])
    for(let sign of [-1,1]){
      sweep(u,'blue',[[.115,0,.067],[.118,sign*.019,.093],[.128,sign*.019,.142],[.13,0,.167]],[.001,.004,.002,.001],9,5)
      ball(u,'blue',[.12,sign*.021,.121],[.003,.01,.023],[.33*sign,.16,0],8)
    }
    const f=group(u,[.126,0,.14],[0,PI/2-.18,0]);petalFlower(f,'blue',.016,'gold')
  }
  disk(orchidPot,soil,.126,.018,.185)
  const orchid=item(orchidPot,'春兰一丛',[0,0,.2033],orchidPot)
  for(let i=0;i<39;i++){
    const a=i*2.4,r=.053*sin(i),l=.108+.106*(.5+.5*cos(i)),t=.5+.5*sin(i*36)
    blade(orchid,i%5?fern:leaf,[r*cos(a),r*sin(a),0],a,l,.58+.43*t,.18+.66*(1-t),.016,13)
  }
  for(let a of [.3,2,4]){
    const u=group(orchid,O,[0,0,a]),h=.42+a*.056
    sweep(u,leaf,[O,[.031,.01,h*.5],[.085,.01,h*.87],[.124,.01,h]],[.004,.003,.002,.001],14,6)
    for(let j=0;j<4;j++){
      const x=.047+j*.023,z=h*(.715+j*.095)
      rod(u,leaf,[x,0,z],[x+.019,.023*(j%2?1:-1),z+.026],.002,.0015,5)
      const bloom=group(u,[x+.019,.023*(j%2?1:-1),z+.026],[j%2?-1:1,.75,0])
      petalFlower(bloom,'ivory',.036,honey)
      ball(bloom,slip,[.006,0,.008],[.005,.007,.005],O,7)
    }
  }
  const parasolStand=item(northeast,'花格木伞桶',[2.654,3.994,0])
  disk(parasolStand,'bronze',.145,.021,0)
  for(let i=0;i<14;i++){
    const a=i*tau/14
    rod(parasolStand,'wood',[.121*cos(a),.121*sin(a),.018],[.146*cos(a),.146*sin(a),.497],.012,.009,8)
  }
  for(let z of [.032,.052,.29,.453,.497])rim(parasolStand,z===.497?'brass':'oak',[0,0,z],.12+z*.052,.012,30)
  for(let sign of [-1,1]){
    const parasol=item(parasolStand,sign<0?'朱红油纸伞':'杏黄油纸伞',[0,sign*.047,.021],parasolStand)
    parasol.rotation.x=-sign*.056
    const paper=sign<0?'red':honey
    rod(parasol,'bamboo',O,[0,0,.879],.007,.008,10)
    rod(parasol,'wood',[0,0,.768],[0,0,.887],.011,.012,12)
    for(let i=0;i<18;i++){
      const a=i*tau/18,u=group(parasol,O,[0,0,a])
      sweep(u,paper,[[.006,0,.071],[.019,0,.222],[.032,0,.454],[.039,0,.576],[.035,0,.65]],[.003,.006,.009,.01,.01],9,6)
      rod(u,'cane',[.008,0,.072],[.042,0,.574],.0008,.0014,5)
    }
    for(let z of [.084,.616,.62,.624])rim(parasol,'bamboo',[0,0,z],z<.1?.009:.044,.0025)
    rim(parasol,'wood',[0,0,.883],.012,.0023,14)
  }
  const hat=item(northeast,'墙挂竹编斗笠',[3.314,5.99,1.966],'墙挂')
  hat.rotation.x=PI*.5
  lathe(hat,'cane',O,[[.285,0],[.285,.007],[.18,.061],[.078,.125],[.026,.156],[0,.159],[0,.15],[.026,.147],[.073,.117],[.17,.052],[.285,0]],48)
  rim(hat,'wood',[0,0,.004],.284,.005,40)
  for(let j=0;j<14;j++){
    const t=j/14,r=.272-.239*t
    rim(hat,j%4?'bamboo':'oak',[0,0,.009+.126*t+.019*t*t],r,.0018,36)
  }
  for(let j=0;j<27;j++){
    const a=j*tau/27
    sweep(hat,lin,[[.282*cos(a),.282*sin(a),.006],[.162*cos(a),.162*sin(a),.073],[.024*cos(a),.024*sin(a),.158]],.0018,8,5)
  }
  rod(hat,'bronze',[0,.273,-.01],[0,.273,.043],.006,.006,8)
  sweep(hat,'red',[[-.159,0,.014],[-.144,-.167,.022],[-.042,-.338,.036],[.143,-.224,.026],[.159,0,.014]],.0035,12,6)
  // 同一幅水墨兰花在每块绢面上独立着色，深色木框与红流苏另作实体。
  const silkMap=tex(288,576,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,0)
    g.addColorStop(0,'#b48e59');g.addColorStop(.18,'#f4dbab');g.addColorStop(.58,'#ffe7bd');g.addColorStop(1,'#c2965c')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    for(let i=0;i<h;i+=3){c.fillStyle='rgba(120,84,42,.07)';c.fillRect(0,i,w,1)}
    c.strokeStyle='#7a4225';c.lineWidth=3;c.strokeRect(11,11,w-22,h-22);c.lineWidth=1;c.strokeRect(16,16,w-32,h-32)
    c.fillStyle='#675035'
    function inkLeaf(x,y,q,b,d,f,t,m){
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(q,b,d,f)
      c.quadraticCurveTo(q+t,b+t*.26,x,y);c.fillStyle=m;c.fill()
    }
    for(let i=0;i<12;i++)inkLeaf(95+i*3,495,83+100*sin(i),260+90*sin(i*7),145+116*cos(i),285+145*cos(i*4),i%2?15:-13,['#4d4d30','#263429','#727348'][i%3])
    c.strokeStyle='#5e5b34';c.lineWidth=3
    c.beginPath();c.moveTo(116,494);c.quadraticCurveTo(82,244,211,76);c.stroke()
    for(let i=0;i<5;i++){
      const x=[115,127,149,181,205][i],y=[289,226,172,118,85][i]
      c.save();c.translate(x,y);c.rotate(i*.35)
      for(let j=0;j<5;j++){c.rotate(PI*2/5);inkLeaf(0,0,22,-11,38,-2,-7,'#654833')}
      c.fillStyle='#a03924';c.beginPath();c.arc(0,0,6,0,tau);c.fill();c.restore()
    }
    c.fillStyle='#9e3921';c.fillRect(216,459,22,28);c.fillStyle='#f9dca8';c.font='17px KaiTi,serif';c.fillText('蘭',219,479)
  })
  const paintedSilk=mat(0xffffff,{map:silkMap,emissiveMap:silkMap,emissive:0xffb95e,emissiveIntensity:.025,roughness:.86,side:T.DoubleSide})
  paintedSilk.name='lamp'
  function lantern(x,y,z,east){
    const lampZone=zone(east?'东间六方宫灯':'西间六方宫灯',[x-.3,y-.3,2.23,x+.3,y+.3,3.615])
    const light=item(lampZone,east?'东间兰花宫灯':'西间兰花宫灯',[x,y,z],'悬吊')
    lamps.push([x,y,z])
    const R=.194,H=.205,L=R*.866
    for(let s of [-1,1]){
      cyl(light,'wood',[0,0,s*(H+.02)],.218,.038,6)
      cyl(light,'brass',[0,0,s*(H+.038)],.217,.007,6)
      cyl(light,'blackwood',[0,0,s*(H+.052)],.19,.024,6)
      cyl(light,'wood',[0,0,s*(H+.072)],.143,.019,6)
      disk(light,'brass',.064,.017,s*(H+.083)-.0085)
    }
    function tassel(p,origin,length,size){
      const f=group(p,origin)
      rod(f,'red',O,[0,0,-.052],.004,.004,7)
      ball(f,'gold',[0,0,-.052],[size*.55,size*.55,size*.62],O,8)
      ball(f,'red',[0,0,-.078],[size*.68,size*.68,size],O,9)
      rim(f,'gold',[0,0,-.097],size*.5,.003,12)
      for(let i=0;i<10;i++){
        const a=i*tau/10
        rod(f,'red',[size*.36*cos(a),size*.36*sin(a),-.095],[size*.72*cos(a),size*.72*sin(a),-length+i%3*.006],size*.17,size*.27,5)
      }
    }
    for(let i=0;i<6;i++){
      const a=i*tau/6,corner=group(light,O,[0,0,a]),panel=group(light,O,[0,0,a+PI/6])
      label(panel,paintedSilk,[0,-L,0],R,2*H,'south')
      box(corner,'wood',[0,-R,0],[.02,.02,.438],.003)
      box(corner,'brass',[0,-R-.011,0],[.003,.002,.39],.0008)
      for(let s of [-1,1]){
        box(panel,'wood',[0,-L-.006,s*.178],[R,.01,.009],.002)
        box(panel,'wood',[0,-L-.006,s*.193],[R,.011,.008],.002)
        for(let a of [-1,1])rod(panel,'wood',[a*.044,-L-.007,s*.18],[a*.087,-L-.007,s*.134],.004,.004,6)
        sweep(corner,'wood',[[0,-.135,s*.25],[0,-.207,s*.226],[0,-.244,s*.227],[0,-.259,s*.257]],[.018,.014,.011,.006],9,6)
        ball(corner,'gold',[0,-.259,s*.258],[.011,.011,.012],O,8)
      }
      tassel(corner,[0,-.232,-.223],.225,.015)
    }
    tassel(light,[0,0,-.29],.316,.027)
    rim(light,'brass',[0,0,.329],.044,.007,21,[1,0,0])
    rod(light,'bronze',[0,0,.368],[0,0,3.602-z],.006,.006,8)
    for(let h=.413;z+h<3.57;h+=.079)ball(light,'wood',[0,0,h],[.009,.009,.014],O,8)
  }
  lantern(2.77,1.5,2.873,true)
  lantern(.94,4.5,2.921,false)
  const floor=item(northeast,'绢面落地纱灯',[2.681,4.424,0])
  lamps.push([2.681,4.424,.883])
  tallLegs(floor,.508,.148,.18,'blackwood')
  const floorPaper=mat(0xffffff,{map:silkMap,emissive:0xffae55,emissiveMap:silkMap,emissiveIntensity:.02,side:T.DoubleSide,roughness:.89})
  floorPaper.name='lamp'
  for(let i=0;i<8;i++){
    const c=group(floor,O,[0,0,i*PI/4])
    for(let j=0;j<3;j++)box(c,'wood',[0,-.16,.512+.345*j],[.137,.019,.016],.003)
    rod(c,'wood',[-.067,-.16,.51],[-.067,-.16,1.211],.007,.007,7)
    for(let j=0;j<2;j++)label(c,j===0?floorPaper:silk,[0,-.159,.689+.343*j],.133,.346,'south')
  }
  for(let z of [.527,.855,1.198])cyl(floor,'brass',[0,0,z],.177,.005,8)
  cyl(floor,'wood',[0,0,1.216],.18,.021,8)
  cyl(floor,'blackwood',[0,0,1.237],.146,.022,8,O,.113)
  ball(floor,'brass',[0,0,1.273],[.025,.025,.034])
  return {steam,fire,lamps}
}






