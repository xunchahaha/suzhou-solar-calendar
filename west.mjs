/** Tea room: west wall, scholar's table, collection and game cabinet. Metres, Z up. */
export function build(k, plan) {
  const {T,zone,group,item,box,cyl,rod,ring,sweep,lathe,ball,mesh,mat,tex,label,rand}=k
  const pi=Math.PI, tau=2*pi, half=pi/2, {cos,sin}=Math, signs=[-1,1]
  const kai='"KaiTi","STKaiti","Kaiti SC","BiauKai","FangSong",serif'
  const seal='#aa3b28', ink='#302725', madder=mat(0x982f20,{roughness:.43})
  const paleGold=mat(0xcaa061,{metalness:.44,roughness:.44})
  const verdigris=mat(0x416355,{metalness:.48,roughness:.49})
  const bronze=mat(0x885332,{metalness:.66,roughness:.33})
  const rosewood='blackwood', walnut='wood', zhu='red'
  const circle=(c,x,y,r,col,ry=r,angle=0)=>{
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,ry,angle,0,tau);c.fill()
  }
  function path(c,pts,col,w=0) {
    c.beginPath(); for (const [x,y] of pts)c.lineTo(x,y)
    if(w){c.strokeStyle=col;c.lineWidth=w;c.stroke()}else{c.closePath();c.fillStyle=col;c.fill()}
  }
  function vertical(c,text,x,y,size,space=size*1.19,color=ink) {
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font=size+'px '+kai
    Array.from(text).forEach((s,i)=>c.fillText(s,x,y+i*space))
  }
  function stamp(c,x,y,n) {
    c.save();c.translate(x,y);c.scale(n/32,n/32);c.rotate(-.05)
    c.fillStyle=seal;c.fillRect(-16,-16,32,32);c.strokeStyle='#fae1be';c.lineWidth=1;c.strokeRect(-14,-14,28,28)
    vertical(c,'知時',6,-5,11,11,'#fbe5bf');vertical(c,'齋印',-6,-5,11,11,'#fbe5bf')
    c.restore()
  }
  function paper(c,w,h,col='#eddfbd',gn=1) {
    c.fillStyle=col;c.fillRect(0,0,w,h)
    for(let i=0;i<w*h*.013*gn;i++) {
      c.fillStyle=i%2?'rgba(114,82,31,.095)':'rgba(247,218,166,.16)'
      c.fillRect(rand()*w,rand()*h,rand()*6,.9)
    }
  }
  const drawn=(w,h,draw,roughness=.79)=>mat(0xffffff,{map:tex(w,h,draw),roughness})
  // Mist washes, texture strokes and tilted pine branches are drawn directly onto silk.
  function landscape(w,h,title,draft=false) {
    return drawn(w,h,(c,w,h)=>{
      paper(c,w,h,draft?'#ede3ca':'#e6d7b8')
      c.save();c.scale(w/800,h/1200)
      c.lineCap='round';c.lineJoin='round'
      function ridge(x,y,rx,ry,alpha) {
        const outline=[]
        for(let i=0;i<=100;i++){
          const a=i/50-1, b=Math.max(0,cos(a*half))
          const f=(.92+.047*sin(a*14)+.05*cos(a*34)+.03*sin(a*59)+rand()*.028)
          outline.push([x+rx*a+sin(a*39)*rx*.018,y-ry*(b**1.75)*f])
        }
        const wash=c.createLinearGradient(x,y-ry,x,y)
        wash.addColorStop(0,'rgba(47,65,59,'+alpha+')')
        wash.addColorStop(1,'rgba(140,133,101,0)')
        path(c,outline,wash)
        path(c,outline,'rgba(45,53,45,'+(alpha*.86)+')',1+alpha*4)
        for(let i=8;i<95;i++){
          let [u,v]=outline[i]
          for(let q=0;q<4;q++) {
            const dx=(rand()-.56)*13,dy=(y-v)*(.19+rand()*.5)
            path(c,[[u+dx,v],[u+dx-6,v+dy*.11],[u+dx-1,v+dy*.18],[u+dx-13,v+dy*.5],[u+dx-25,v+dy]],'rgba(50,60,42,'+(alpha*.16)+')',1+rand()*4)
          }
          if(rand()>.55)for(let j=0;j<9;j++)circle(c,u+rand()*18,v-10+rand()*18,rand()*7+1,'rgba(29,50,43,'+alpha+')',1+rand()*3,-.26)
        }
      }
      function pine(x,y,s,dir) {
        c.save();c.translate(x,y);c.scale(s*dir,s)
        path(c,[[0,2],[13,-65],[-9,-142],[20,-212],[18,-245]],'#34382a',10)
        path(c,[[2,1],[9,-68],[-12,-141],[20,-211]],'#96815c',2)
        for(let i=0;i<9;i++){
          const d=i%2?1:-1,xx=(rand()*43+43)*(1-i/13)*d+(i>6?18:0),yy=-119-17*i
          path(c,[[i>6?14:0,yy+33],[xx*.66,yy+20],[xx,yy]],'#3e3929',4)
          for(let n=0;n<11;n++){
            const X=xx+rand()*68-31,Y=yy-12*rand()+.004*(X-xx)**2
            circle(c,X,Y,rand()*15+7,'rgba(32,52,39,.47)',6,-.1)
            for(let j=0;j<=9;j++)path(c,[[X,Y+4],[X+cos(j*.35)*17,Y-16*sin(j*.35)]],'rgba(27,44,35,.65)',1.5)
          }
        }
        c.restore()
      }
      if(!draft){
        ridge(673,485,449,453,.22);ridge(438,500,335,403,.35)
        ridge(188,641,323,324,.27);ridge(562,655,334,438,.52)
        ridge(815,789,454,440,.35)
        path(c,[[527,422],[497,521],[510,566],[460,650],[468,721],[432,794]],'#e4dabe',14)
        path(c,[[527,422],[497,521],[510,566],[460,650],[468,721],[432,794]],'#faf0d9',5)
      }else{ridge(552,598,318,334,.12);ridge(390,702,274,285,.18)}
      ridge(167,859,365,360,.47)
      ridge(74,901,310,230,.55)
      for(let i=0;i<38;i++)pine(rand()*299,771+rand()*65,.095+rand()*.25,i%2?-1:1)
      for(let i=0;i<109;i++){
        const x=rand()*800,y=880+rand()*300
        path(c,[[x,y],[x+23+rand()*77,y+rand()*4-2]],'rgba(64,83,66,.28)',1.2)
      }
      ridge(716,972,305,177,.32)
      ridge(288,1093,327,176,.64)
      // Eaves, brackets and columns of an open pavilion.
      for(const x of [310,333,390,408])path(c,[[x,938],[x,853]],'#55412a',6)
      path(c,[[297,933],[416,933],[428,946],[281,946]],'#5d5642')
      path(c,[[261,832],[300,843],[341,820],[360,781],[380,819],[424,842],[458,828],[437,858],[287,860]],'#353734')
      for(let i=0;i<15;i++)path(c,[[360+(i-7)*3,820],[360+(i-7)*11,850]],'#8d8169',1.8)
      pine(209,984,1.17,-1);pine(258,953,1,1)
      if(!draft){
        ridge(0,1210,366,214,.75);ridge(765,1223,326,192,.66)
        pine(724,1111,.95,-1);pine(632,1165,.7,1)
        path(c,[[463,1012],[584,1012],[569,1024],[485,1022]],'#403d30')
        path(c,[[495,1009],[506,991],[539,993],[546,1009]],'#83714b')
        path(c,[[558,1014],[554,987],[562,975]],'#302d23',5);circle(c,562,976,5,ink)
        for(let i=0;i<5;i++){let x=129+i*31,y=393-i*12+rand()*21;path(c,[[x,y],[x+10,y+5],[x+21,y-3]],ink,2.5)}
      }
      c.restore()
      if(!draft){
        const s=Math.min(w*.062,h*.068)
        vertical(c,title,w*.162,h*.09,s)
        vertical(c,'姑苏秋日写于知时斋',w*.088,h*.112,s*.45)
        stamp(c,w*.09,h*.112+s*5.72,s*.62)
        stamp(c,w*.166,h*.09+s*(title.length+.1)*1.19,s*.85)
      }
    })
  }
  const damask=drawn(256,256,(c,w,h)=>{
    paper(c,w,h,'#bba679')
    for(let y=0;y<=4;y++)for(let x=-1;x<=4;x++){
      const a=x*64+(y%2)*32,b=y*64
      for(let j=0;j<8;j++){
        c.beginPath();c.ellipse(a+13*cos(j*pi/4),b+13*sin(j*pi/4),10,4,j*pi/4,0,tau)
        c.strokeStyle='#d7c399';c.lineWidth=1.1;c.stroke()
      }
    }
  })
  damask.map.wrapS=damask.map.wrapT=T.RepeatWrapping
  damask.map.repeat.set(4,7)
  function banner(parent,y,z,w,h,text) {
    const a=item(parent,text||'绫裱中堂《溪山松亭图》',[.027,y,z],'墙挂')
    const main=!text
    box(a,main?damask:madder,[0,0,0],[.008,w,h],.002)
    const panel=main?landscape(768,1280,'溪山松亭图'):drawn(256,1408,(c,w,h)=>{
      paper(c,w,h,'#94291f')
      for(let j=0;j<1650;j++)circle(c,w*rand(),h*rand(),rand()*3,'rgba(239,183,82,.6)',rand()*2,rand()*tau)
      c.strokeStyle='#cd9961';c.lineWidth=2;c.strokeRect(8,8,w-16,h-16)
      vertical(c,text,w/2,136,171,186,'#251b17')
      stamp(c,56,1325,46)
    })
    const W=w*(main?.825:.965), H=h*(main?.83:.98)
    if(main)box(a,'paper',[.0044,0,0],[.002,W+.019,H+.02],.001)
    label(a,panel,[.006,0,0],W,H,'east')
    for(const s of signs){
      const radius=s>0?.011:.017
      cyl(a,rosewood,[0,0,h*.5*s],radius,w+.05,16,[half,0,0])
      for(const d of signs)cyl(a,'ivory',[0,(w*.5+.025)*d,h*.5*s],radius+.002,.017,16,[half,0,0])
      rod(a,'cane',[0,.35*w*s,h*.5],[-.015,0,h*.5+.04],.0024)
    }
    cyl(a,'brass',[-.015,0,h*.5+.04],.008,.024,10,[0,half,0])
  }
  // Vessel UV follows height; the bottom rim and the interior are separate turns of the same profile.
  function wheel(p,m,[x,y,z],profile,N=28,t=0) {
    let pr=profile.slice()
    if(t){
      let [R,H]=profile.at(-1),F=profile[0][0],lip=t*.5
      pr=[[0,t],[F*.75,t],[F*.81,0],...pr,[R-lip,H+lip*.64],[R-t,H]]
      for(let i=profile.length-2;i>0;i--){let [r,h]=profile[i];if(h>t*2)pr.push([r-t,h])}
      pr.push([F*.86,2*t],[0,2*t])
    }
    const geo=new T.LatheGeometry(pr.map(([r,h])=>new T.Vector2(r,h)),N)
    const uv=geo.attributes.uv,H=profile.at(-1)[1]
    for(let j=0;j<uv.count;j++)uv.setY(j,pr[j%pr.length][1]/H)
    geo.rotateX(half)
    return mesh(p,m,geo,[x,y,z])
  }
  const floral=drawn(1024,512,(c,w,h)=>{
    paper(c,w,h,'#e6e8db',.1)
    const color='#214573'
    for(const y of [24,31,58,62,398,402,440,465,468,505])path(c,[[0,y],[w,y]],color,y===440?5:2.5)
    for(let x=0;x<w;x+=32){
      path(c,[[x,32],[x+15,54],[x+31,32]],color,3)
      path(c,[[x,404],[x+8,431],[x+16,432],[x+22,406],[x+30,412]],color,3)
    }
    for(let j=-1;j<6;j++){
      const x=j*205+75,y=223+69*cos(j*pi)
      c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+34,y-163,x+164,455-y+115,x+205,446-y)
      c.strokeStyle=color;c.lineWidth=5;c.stroke()
      for(let n=0;n<5;n++){
        const a=n*1.25+j
        let X=x+91*cos(a),Y=y+74*sin(a)
        path(c,[[x+41*cos(a),y+41*sin(a)],[X,Y],[X+19*cos(a+.7),Y+19*sin(a+.7)]],color,2)
        for(let b=-1;b<2;b++)circle(c,X+20*cos(a+b*.83),Y+19*sin(a+b*.83),28, b?'#44628c':color,8,a+b*.83)
      }
      for(let n=0;n<12;n++){
        const a=n*pi/6;circle(c,x+36*cos(a),y+36*sin(a),29,color,14,a)
        circle(c,x+34*cos(a),y+34*sin(a),23,n%2?'#d6dfda':'#7890ae',9,a)
        circle(c,x+30*cos(a),y+30*sin(a),15,color,3,a)
      }
      circle(c,x,y,17,color)
      for(let n=0;n<10;n++)circle(c,x+10*cos(n*.63),y+10*sin(n*.63),1.9,'#e0dec7')
    }
  },.21)
  const crackled=drawn(512,512,(c,w,h)=>{
    paper(c,w,h,'#c2bf9e',.2)
    for(const scale of [14,39]){
      const rows=[]
      for(let y=-1;y<=h/scale+2;y++){
        const line=[]
        for(let x=-1;x<=w/scale+2;x++){
          let pt=[(x+rand()*.48+(y%2)*.26)*scale,(y+rand()*.48)*scale]
          if(line.length)path(c,[line.at(-1),pt],scale<20?'#a9a78c':'#73634f',scale<20?.72:1.4)
          if(rows.length)path(c,[pt,rows.at(-1)[line.length]],scale<20?'#a9a78c':'#73634f',scale<20?.47:1.2)
          line.push(pt)
        }rows.push(line)
      }
    }
  },.28)
  const bambooTube=drawn(512,256,(c,w,h)=>{
    paper(c,w,h,'#ad733f')
    for(let j=0;j<200;j++) {const x=rand()*w;path(c,[[x,0],[x,h]],'rgba(255,215,117,.23)',1)}
    for(const x of [30,299,421])for(let j=0;j<3;j++){
      path(c,[[x+j*15,248-j*80],[x+(j+1)*15,171-j*80]],'#614125',4)
      for(let q=0;q<7;q++)circle(c,x+15*j+cos(q)*30,188-j*80+sin(q)*24,22,'#67452b',4,q)
    }
    vertical(c,'竹报平安',121,63,32,41,'#4a3320')
  },.55)
  function meiping(a,m,height) {
    wheel(a,m,[0,0,0],[[.164,0],[.166,.021],[.153,.054],[.148,.129],[.174,.273],[.25,.533],[.279,.657],[.28,.71],[.266,.773],[.233,.817],[.17,.856],[.099,.883],[.082,.908],[.083,.948],[.113,.973],[.115,.989],[.108,1]].map(([r,z])=>[r*height,z*height]),36,.0045)
  }
  function tube(a,h=.158,r=.05) {
    wheel(a,bambooTube,[0,0,0],[[.91*r,0],[r,.007],[.99*r,h-.004],[r,h]],24,.005)
    for(const z of [.011,h-.009])ring(a,walnut,[0,0,z],r,.002,[0,0,0],20)
  }
  function sealStone(a,H,b,m){
    box(a,m,[0,0,.38*H],[b,b,.76*H],.003)
    box(a,'clay',[0,0,.756*H],[b+.001,b+.001,.0022],.001)
    ball(a,m,[0,0,.835*H],[.42*b,.48*b,.14*H],[0,.17,0],10)
    ball(a,m,[b*.24,0,.921*H],[.241*b,.29*b,.095*H],[0,0,0],10)
    for(const d of signs)ball(a,paleGold,[.43*b,.13*b*d,.925*H],[.0018,.0018,.0018],undefined,6)
  }
  function book(a,title,m) {
    for(const z of [.003,.034])box(a,m,[0,0,z],[.194,.28,.006],.002)
    box(a,'paper',[0,0,.0185],[.188,.274,.025],.003)
    for(let i=0;i<4;i++){
      const y=(i-1.5)*.068
      box(a,'cane',[-.084,y,.019],[.0025,.003,.038],.001)
      rod(a,'cane',[-.084,y,.0376],[-.098,y,.0376],.0012,.0012,6)
      rod(a,'cane',[-.098,y,.0376],[-.098,y,0],.0012,.0012,6)
    }
    rod(a,'cane',[-.084,-.105,.0376],[-.084,.105,.0376],.0012,.0012,6)
    for(let i=0;i<6;i++)box(a,0xb69971,[.094,0,.008+i*.004],[.001,.264,.00065],0)
    label(a,drawn(128,512,(c,w,h)=>{
      paper(c,w,h);c.strokeStyle='#77513a';c.lineWidth=3;c.strokeRect(7,7,114,498)
      vertical(c,title,64,64,68,73)
    }),[.054,.039,.0376],.043,.164)
  }
  function books(p,s,x,y,z,arr) {
    let prev=s
    for(let i=0;i<arr.length;i++){
      const a=item(p,'线装书函《'+arr[i]+'》',[x+i*.001,y,z+.039*i],prev)
      a.rotation.z=half+(i===0?.007:i%2?.04:-.031)
      book(a,arr[i],[0x3d4a54,0x7b5f48,0x425561][i%3]);prev=a
    }
  }
  function scroll(a,h,r,cloth) {
    const h1=h-.04
    wheel(a,'pale',[0,0,0],[[0,0],[.0095,0],[.011,.004],[.009,.008],[.009,h-.007],[.011,h-.005],[.01,h],[0,h]],14)
    wheel(a,cloth,[0,0,.02],[[0,0],[r,0],[r,h1],[0,h1]],18)
    for(const d of signs) {
      const z=h/2+(h1*.5-.011)*d
      cyl(a,'paper',[0,0,z],r+.0005,.019,18)
      cyl(a,rosewood,[0,0,z+.013*d],r*.68,.005,14)
      cyl(a,'cane',[0,0,h*(.565+.01*d)],r+.001,.006,18)
      rod(a,'cane',[r,0,h*.56],[r+.004,.009*d,h*.46],.0017,.001,7)
    }
  }
  function redCase(a,r) {
    const q=group(a); q.scale.setScalar(r)
    wheel(q,madder,[0,0,0],[[0,0],[.68,0],[.72,.04],[.72,.12],[.96,.22],[1,.34],[1,.52],[.93,.62],[.7,.705],[0,.72]],24)
    for(const z of [.305,.362])ring(q,0x65231a,[0,0,z],1,.025,undefined,24)
    ring(q,zhu,[0,0,.676],.74,.029,undefined,24)
    for(let i=0;i<12;i++){
      const t=i*pi/6;ball(q,zhu,[.43*sin(t),.43*cos(t),.709],[.128,.26,.05],[0,0,-t+.28],8)
    }
    ball(q,zhu,[0,0,.726],[.22,.22,.079],undefined,10)
  }
  function foot(a,r,H) {
    wheel(a,rosewood,[0,0,0],[[0,0],[r*.73,0],[r*.81,.13*H],[r*.78,.27*H],[r*.62,.42*H],[r*.74,.61*H],[r,.78*H],[r,.94*H],[.98*r,H],[0,H]],30)
    ring(a,walnut,[0,0,.79*H],r,.0016,undefined,24)
  }
  function burner(a,r,m) {
    const q=group(a);q.scale.setScalar(r)
    wheel(q,m,[0,0,.18],[[.63,0],[.813,.07],[.939,.215],[1,.388],[.975,.51],[.904,.61],[.77,.683],[.772,.745],[.89,.775],[.92,.82],[.88,.861]],36,.068)
    for(const d of signs) {
      sweep(q,m,[[0,.94*d,.642],[0,1.145*d,.94],[0,.99*d,1.356],[0,.779*d,1.491],[0,.692*d,1.311],[0,.755*d,.965]],[.1,.082,.075,.085,.07,.097],22,10)
    }
    for(let i=0;i<3;i++){
      const ang=tau*i/3
      wheel(q,m,[.585*cos(ang),.585*sin(ang),0],[[0,0],[.126,0],[.17,.07],[.155,.23],[.11,.26],[0,.28]],14)
    }
    ring(q,bronze,[0,0,.91],.788,.026)
    ring(q,paleGold,[0,0,.997],.899,.014)
  }
  // Openings in the limestone are cut through the silhouette before beveling.
  function rock(a,H) {
    const stone=group(a);stone.scale.setScalar(H)
    const P=(coords)=>coords.map(([y,z])=>new T.Vector2(y,z))
    const outline=P([[-.175,0],[-.22,.064],[-.136,.137],[-.279,.23],[-.316,.37],[-.271,.413],[-.29,.501],[-.21,.477],[-.137,.576],[-.155,.674],[-.245,.746],[-.179,.819],[-.211,.907],[-.107,.887],[-.02,1],[.05,.97],[.013,.896],[.108,.859],[.132,.728],[.201,.654],[.146,.556],[.065,.524],[.081,.466],[.209,.405],[.244,.474],[.306,.438],[.271,.29],[.141,.202],[.104,.133],[.178,.057],[.158,0]])
    const shape=new T.Shape(outline)
    for(const [x,y,r,h] of [[-.05,.69,.076,.13],[-.157,.335,.072,.088],[.097,.322,.079,.049],[-.037,.118,.044,.058]]) {
      const pts=[]
      for(let i=0;i<11;i++){let t=i*tau/11;pts.push([x+r*cos(t)+rand()*.028,y+h*sin(t)+rand()*.022])}
      shape.holes.push(new T.Path(P(pts)))
    }
    const geom=new T.ExtrudeGeometry(shape,{depth:.175,bevelThickness:.048,bevelSize:.027,bevelSegments:2,steps:2})
    const pos=geom.attributes.position
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
      pos.setXYZ(i,z-.0875+.051*sin(y*26+x*31)+.022*cos(x*64-z*4),x+.022*sin(y*33+z*16),Math.max(0,y+.015*cos(x*22)*Math.min(1,10*y)))
    }
    geom.computeVertexNormals()
    mesh(stone,'rock',geom)
  }
  function showStone(p,s,x,y,z,H,wide) {
    const F=item(p,'随形红木石座',[x,y,z],s)
    const g=group(F);g.scale.set(1,wide,1)
    foot(g,H*.29,.036)
    const a=item(p,'太湖供石',[x,y,z+.036],F)
    rock(a,H)
  }
  const marble=drawn(512,512,(c,w,h)=>{
    paper(c,w,h,'#d7cdb8')
    for(let j=0;j<95;j++){
      let pts=[]
      for(let i=-2;i<528;i+=4)pts.push([i,j*8-83+68*sin(j/19+i/92)+14*cos(j/23+i/32)+6*sin(i/11)+rand()*5])
      path(c,pts,j%5===2?'rgba(62,58,48,.24)':'rgba(54,64,63,.086)',rand()*12)
    }
  },.35)
  function screen(a,H) {
    const g=group(a);g.scale.setScalar(H)
    for(const d of signs){
      box(g,rosewood,[0,d*.297,.034],[.392,.092,.068],.024)
      box(g,walnut,[0,d*.297,.196],[.082,.083,.315],.015)
      for(const e of signs)sweep(g,walnut,[[.15*e,d*.297,.053],[.063*e,d*.297,.138],[.027*e,d*.297,.234]],.023,8,6)
      box(g,rosewood,[0,0,d*.357+.632],[.077,.804,.069],.016)
      box(g,rosewood,[0,.369*d,.633],[.077,.067,.701],.015)
      box(g,paleGold,[.039,.335*d,.632],[.009,.009,.652],.003)
      box(g,paleGold,[.039,0,d*.322+.632],[.009,.671,.009],.003)
    }
    box(g,rosewood,[0,0,.128],[.057,.587,.057],.01)
    box(g,'stone',[0,0,.633],[.045,.678,.653],.013)
    label(g,marble,[.024,0,.633],.668,.644,'east')
  }
  function table(a,W,D,H,m,altar=false) {
    const b=W*.5,d=D*.5,Y=b-(altar?.243:.116),X=d-.075
    box(a,m,[0,0,H-.021],[D,W,.042],.009)
    box(a,walnut,[0,0,H-.047],[D-.012,W-.017,.014],.006)
    box(a,m,[0,0,H-.067],[D-.042,W-.051,.027],.005)
    for(const s of signs) {
      box(a,m,[s*X,0,H-.101],[.034,2*Y,.073],.006)
      box(a,walnut,[s*X,0,H-.143],[.038,2*Y,.014],.005)
      if(s<0||altar)box(a,m,[s*X,0,.206],[.032,2*Y,.041],.006)
      box(a,m,[0,s*Y,H-.114],[2*X,.046,.097],.005)
      for(const h of [.16,.222])box(a,m,[0,s*Y,h],[2*X,.039,.034],.006)
      for(const t of signs) {
        const x=X*t,y=Y*s
        box(a,m,[x,y,(H-.064)/2],[.061,.064,H-.064],.009)
        box(a,walnut,[x+t*.03,y,.378],[.008,.039,.678],.004)
        box(a,m,[x,y,.023],[.067,.069,.046],.009)
        sweep(a,m,[[x,y-.21*s,H-.116],[x,y-.119*s,H-.168],[x,y-.056*s,H-.234],[x,y,H-.351]],[.02,.028,.025,.018],16,8)
        if(altar){
          sweep(a,m,[[x,y-.127*s,H-.166],[x,y-.075*s,H-.14],[x,y-.055*s,H-.166],[x,y-.083*s,H-.188]],[.015,.016,.018,.012],10,8)
          sweep(a,m,[[x,y+.146*s,H-.086],[x,y+.071*s,H-.176],[x,y,H-.306]],.023,9,8)
        }
      }
      if(altar){
        box(a,m,[0,s*(b-.025),H+.027],[D+.006,.05,.061],.012,[.22*s,0,0])
        cyl(a,m,[0,s*(b-.014),H+.063],.021,D+.026,20,[0,half,0])
        for(const d of signs)ball(a,m,[d*D*.5,s*(b-.029),H+.036],[.019,.034,.037],undefined,10)
      }
    }
  }
  const altar=zone('条案',[0,1.978,0,1.4,4.024,2.66])
  const consoleTop=.89
  const desk=item(altar,'红木翘头案',[.317,3,0])
  table(desk,1.877,.5,consoleTop,rosewood,true)
  banner(altar,3,1.712,.805,1.182,'')
  banner(altar,3.668,1.712,.204,1.182,'一孔天光量岁月')
  banner(altar,2.332,1.712,.204,1.182,'半瓯茶味煮春秋')
  const plaque=item(altar,'知时斋匾额',[.042,3,2.489],'墙挂')
  box(plaque,walnut,[0,0,0],[.084,.94,.26],.012)
  box(plaque,rosewood,[.033,0,0],[.035,.921,.238],.01)
  label(plaque,drawn(1280,320,(c,w,h)=>{
    paper(c,w,h,'#302320')
    for(let j=0;j<2;j++){
      c.strokeStyle='#b2854b';c.lineWidth=j===1?2:5;c.strokeRect(18+10*j,15+10*j,w-36-j*20,h-30-j*20)
    }
    c.fillStyle='#efc477';c.font='bold 233px '+kai;c.textBaseline='middle';c.textAlign='center'
    c.shadowOffsetY=5;c.shadowColor='#100a07'
    Array.from('知时斋').forEach((s,i)=>c.fillText(s,957-i*310,170))
    c.shadowOffsetY=0;stamp(c,136,234,56)
    vertical(c,'姑苏',136,111,42,47,'#c49756')
  }),[.0512,0,0],.911,.228,'east')
  const vase=item(altar,'青花缠枝花卉纹梅瓶',[.276,2.331,consoleTop],desk)
  meiping(vase,floral,.364)
  const bark=0x543e2e, bud=mat(0xe6ad42,{roughness:.58}), pollen=0xcc7234
  for(let i=0;i<3;i++){
    const angle=[-.7,.028,.76][i],height=[.372,.559,.433][i]
    const bloom=item(altar,'腊梅第'+(i+1)+'枝',[.276+(i-1)*.009,2.331+(i-1)*.009,consoleTop+.009],vase)
    const anchor=[0,0,.352]
    const tip=[.105*(i-1),sin(angle)*.315,.353+height]
    const pts=[[0,0,0],anchor]
    for(let n=1;n<=6;n++){
      const u=n/6
      pts.push([tip[0]*u+.009*sin(n*2.2),tip[1]*u+rand()*.038-.019,.353+height*u])
    }
    rod(bloom,bark,pts[0],anchor,.0045,.004,8)
    sweep(bloom,bark,pts.slice(1),[.004,.005,.0045,.004,.003,.0025,.0014],18,7)
    for(let j=2;j<8;j++) {
      const [x,y,z]=pts[j],d=i!==1&&j<=3?i-1:j%2?1:-1
      const twig=[[x,y,z],[x-.004,y+.05*d,z+.037],[x+.01,y+.079*d,z+.091]]
      sweep(bloom,bark,twig,[.002,.0015,.0006],5,5)
      for(let n=0;n<3;n++){
        const [x,y,z]=twig[n]
        if(rand()<.42){ball(bloom,bud,[x,y,z],[.006,.004,.005],undefined,6); continue}
        const blossom=group(bloom,[x,y,z],[rand()*2,rand()*1.7,rand()*2])
        for(let q=0;q<5;q++){
          const t=tau*q/5
          ball(blossom,bud,[.007*cos(t),.007*sin(t),.001],[.008,.005,.003],[0,-.47,t],6)
        }
        ball(blossom,pollen,[0,0,.002],[.004,.004,.005],undefined,6)
      }
    }
  }
  const altarBase=item(altar,'红木炉座',[.388,3,.89],desk)
  foot(altarBase,.118,.04)
  const censer=item(altar,'宣德桥耳炉',[.388,3,.93],altarBase)
  burner(censer,.098,bronze)
  cyl(censer,0xb8ab90,[0,0,.078],.072,.01,32)
  const incense=item(altar,'沉香线香',[.388,3,1.013],censer)
  rod(incense,0x664329,[0,0,0],[0,0,.196],.0018,.00165,9)
  rod(incense,0xdf522e,[0,0,.196],[0,0,.198],.002,.0014,9)
  const boxA=item(altar,'剔红香盒',[.412,2.706,.89],desk)
  redCase(boxA,.073)
  const pot=item(altar,'铜箸瓶',[.204,2.706,.89],desk)
  wheel(pot,'brass',[0,0,0],[[.034,0],[.036,.006],[.029,.014],[.032,.078],[.032,.113],[.036,.122],[.036,.131]],24,.003)
  ring(pot,bronze,[0,0,.02],.031,.002)
  for(let i=0;i<3;i++){
    const q=item(altar,i===2?'香铲':'香箸'+(i+1),[.194+i*.011,2.706,.896],pot)
    const x=(i-1)*.019
    rod(q,'brass',[0,0,0],[x,.002,.21],.0022,.0035,10)
    if(i===2)ball(q,'brass',[x,.002,.217],[.002,.009,.016],[0,.1,.29],10)
    else ball(q,bronze,[x,.002,.208],[.004,.004,.008],undefined,8)
  }
  showStone(altar,desk,.342,3.318,.89,.319,1.16)
  const insert=item(altar,'红木云石插屏',[.226,3.697,.89],desk)
  screen(insert,.42)
  const cushion=item(altar,'编蒲团',[1.012,3.011,0])
  wheel(cushion,'cane',[0,0,0],[[0,0],[.191,0],[.22,.009],[.246,.032],[.256,.066],[.248,.095],[.224,.116],[.159,.128],[.076,.123],[0,.109]],44)
  for(let i=1;i<=15;i++){
    const r=.015*i,h=.11+.019*sin(r*10)
    ring(cushion,i%3?'bamboo':'cane',[0,0,h],r,.004,undefined,24)
  }
  for(let i=0;i<28;i++){
    const t=tau*i/28
    sweep(cushion,'bamboo',[[.23*cos(t),.23*sin(t),.017],[.255*cos(t+.045),.255*sin(t+.045),.069],[.21*cos(t+.08),.21*sin(t+.08),.119]],.0025,7,5)
  }
  const study=zone('书画案',[0,.28,0,1.578,1.985,2.56])
  const tableTop=.788
  const studyDesk=item(study,'榉木书画案',[.441,1.144,0])
  table(studyDesk,1.588,.745,tableTop,'oak')
  const scrollWall=item(study,'横披《松溪小筑》',[.026,1.134,1.927],'墙挂')
  box(scrollWall,walnut,[0,0,0],[.052,1.343,.673],.008)
  box(scrollWall,damask,[.019,0,0],[.02,1.293,.625],.005)
  box(scrollWall,'paper',[.028,0,0],[.004,1.133,.513],.002)
  label(scrollWall,landscape(1152,512,'松溪小筑'),[.0305,0,0],1.109,.494,'east')
  const felt=item(study,'石青羊毛书画毡',[.512,1.02,tableTop],studyDesk)
  box(felt,0x727e72,[0,0,.003],[.521,.85,.006],.005)
  const paperDraft=item(study,'未竟山水画稿',[.513,1.026,.794],felt)
  box(paperDraft,'paper',[0,0,.0007],[.447,.79,.0014],.001)
  const paint=group(paperDraft,[0,0,0],[0,0,half])
  label(paint,landscape(1024,576,'',true),[0,0,.0016],.79,.447)
  for(const d of signs){
    const a=item(study,d<0?'黄铜竹节镇纸·左':'黄铜竹节镇纸·右',[.515,1.026+.352*d,.7956],paperDraft)
    box(a,'brass',[0,0,.007],[.255,.027,.014],.005)
    for(const x of [-.103,-.075,.075,.103])box(a,bronze,[x,0,.0075],[.003,.028,.015],.001)
    for(let j=0;j<4;j++)ball(a,bronze,[.029*j-.04,.001,.014],[.016,.003,.0009],[0,0,.49*(j%2?1:-1)],7)
  }
  books(study,studyDesk,.228,.481,.788,['林泉高致','芥子园画传','石涛画语录'])
  const water=item(study,'青瓷水丞',[.161,.882,.788],studyDesk)
  wheel(water,'celadon',[0,0,0],[[.035,0],[.037,.006],[.035,.011],[.052,.026],[.059,.05],[.054,.071],[.038,.084],[.033,.089],[.035,.094]],24,.003)
  cyl(water,0x779791,[0,0,.059],.05,.006,24)
  const dipper=item(study,'莲瓣铜水匙',[.165,.873,.85],water)
  ball(dipper,'brass',[0,0,.004],[.012,.022,.004],undefined,10)
  sweep(dipper,'brass',[[0,0,.006],[.001,.018,.027],[.01,.052,.055],[.029,.125,.067]],[.004,.003,.003,.005],11,6)
  ball(dipper,'jade',[.029,.125,.067],[.005,.012,.005],undefined,8)
  for(let i=0;i<3;i++){
    const a=item(study,['寿山白芙蓉印','昌化鸡血石印','青田封门青印'][i],[.162+(i%2)*.019,1.105+.074*i,.788],studyDesk)
    a.rotation.z=.33-i*.26
    sealStone(a,[.093,.066,.078][i],[.043,.037,.028][i],[0xe6c693,0xa44930,0x869b7c][i])
  }
  const holder=item(study,'竹刻笔筒',[.159,1.505,.788],studyDesk)
  tube(holder,.159,.063)
  function brush(a,H,r,i) {
    const R=r*(i%3?1.22:1.08)
    wheel(a,i%2?'bamboo':'oak',[0,0,0],[[0,0],[.85*r,0],[r,.002],[r,H*.768],[0,H*.77]],10)
    for(let j=0;j<=2;j++){
      cyl(a,j===1?'brass':rosewood,[0,0,H*.759-j*.008],R,.008,12)
    }
    cyl(a,rosewood,[0,0,.012],r*1.02,.018,12)
    wheel(a,'ivory',[0,0,H*.77],[[R,0],[R,H*.044],[r*.67,H*.12],[r*.36,H*.152],[0,H*.161]],10)
    wheel(a,0x362e28,[0,0,H*.895],[[r*.627,0],[r*.503,H*.037],[r*.251,.075*H],[0,.105*H]],10)
    ring(a,'cane',[0,0,.004],.005,.0008,[0,half,0],8)
  }
  for(let i=0;i<5;i++){
    const a=i*tau/5,x=cos(a),y=sin(a)
    const b=item(study,'毛笔·筒藏'+(i+1),[.159+.021*x,1.505+.021*y,.799],holder)
    b.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(x*.159,y*.159,1).normalize())
    brush(b,[.318,.355,.296,.337,.278][i],[.008,.0065,.0085,.006,.005][i],i)
  }
  const inkstone=item(study,'端砚',[.436,1.818,.788],studyDesk)
  box(inkstone,0x3b3737,[0,0,.02],[.199,.129,.04],.019)
  box(inkstone,0x2a282b,[.015,0,.04],[.154,.092,.003],.0014)
  ball(inkstone,0x211f21,[-.029,0,.041],[.041,.043,.003],undefined,16)
  const inkstick=item(study,'徽墨墨锭',[.436,1.906,.788],studyDesk)
  box(inkstick,'charcoal',[0,0,.006],[.125,.028,.012],.003)
  label(inkstick,drawn(96,336,(c,w,h)=>{
    c.fillStyle='#282120';c.fillRect(0,0,w,h);vertical(c,'松烟墨',48,74,59,88,'#d4ac64')
  }),[0,0,.0125],.022,.104).rotation.z=half
  const pad=item(study,'朱砂印泥盒',[.677,1.81,.788],studyDesk)
  wheel(pad,floral,[0,0,0],[[.036,0],[.042,.004],[.051,.009],[.055,.028],[.054,.037]],24,.003)
  cyl(pad,madder,[0,0,.029],.05,.008,24)
  const wash=item(study,'龙泉青瓷笔洗',[.672,.466,.788],studyDesk)
  wheel(wash,'celadon',[0,0,0],[[.044,0],[.044,.006],[.05,.01],[.067,.015],[.081,.034],[.086,.058],[.083,.064],[.079,.066]],28,.004)
  cyl(wash,0x5e7f7e,[0,0,.042],.078,.004,28)
  const rack=item(study,'红木三峰笔架',[.51,1.602,.788],studyDesk)
  box(rack,walnut,[0,0,.006],[.216,.153,.012],.005)
  for(const d of signs){
    box(rack,rosewood,[d*.092,0,.021],[.019,.157,.036],.007)
    for(let j=0;j<4;j++)ball(rack,rosewood,[d*.092,-.0675+.045*j,.04],[.009,.011,.022],undefined,10)
  }
  for(let i=0;i<3;i++){
    const r=[.007,.0053,.006][i]
    const b=item(study,'毛笔·架上'+(i+1),[.359,1.557+i*.045,(i===2?.827:.82845)+r],rack)
    b.rotation.y=half
    brush(b,[.325,.343,.357][i],r,i+1)
  }
  const jar=item(study,'青花卷缸',[1.205,1.739,0])
  wheel(jar,floral,[0,0,0],[[.113,0],[.126,.009],[.123,.023],[.121,.033],[.167,.364],[.174,.411],[.171,.435],[.184,.445],[.184,.458],[.178,.464]],36,.012)
  for(let i=0;i<6;i++){
    const a=i*tau/6,x=cos(a),y=sin(a)
    const q=item(study,'画轴'+(i+1),[1.205+.074*x,1.739+.074*y,.0247],jar)
    q.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(.094*x,.094*y,1).normalize())
    scroll(q,[.862,.696,.742,.985,.901,.786][i],.031,[0x4b5855,'paper',0x905f45,0xb9a881,0x676850,'cloth'][i])
  }
  const chair=item(study,'南官帽椅',[1.136,1.061,0])
  chair.rotation.z=-.13
  box(chair,'oak',[0,0,.436],[.525,.558,.052],.014)
  box(chair,'cane',[0,0,.46],[.435,.47,.009],.004)
  for(const d of signs){
    box(chair,walnut,[0,d*.229,.393],[.456,.031,.051],.009)
    box(chair,'oak',[0,d*.229,.168],[.441,.029,.027],.006)
    box(chair,walnut,[d*.212,0,.397],[.031,.483,.046],.006)
    box(chair,'oak',[d*.212,0,d===-1?.125:.175],[.034,.469,.042],.006)
    for(const e of signs) {
      const x=.212*e,y=.226*d
      rod(chair,'oak',[x*1.065,y*1.062,.00091],[x,y,.428],.019,.025,14)
      sweep(chair,'oak',[[x,y,.325],[x*.73,y,.373],[x*.6,y,.392],[x*.28,y,.397]],[.012,.017,.015,.012],9,8)
    }
    // The front post turns into the arm without a projecting tenon.
    sweep(chair,'oak',[[-.211,d*.226,.452],[-.19,d*.233,.557],[-.209,d*.239,.648],[-.178,d*.244,.684],[-.055,d*.251,.704],[.099,d*.245,.735],[.22,d*.232,.748]],[.019,.017,.018,.022,.021,.02,.017],24,12)
    sweep(chair,'oak',[[.014,d*.218,.46],[.055,d*.236,.53],[.023,d*.242,.685],[.009,d*.251,.726]],[.015,.012,.012,.014],10,10)
    sweep(chair,'oak',[[.21,d*.225,.408],[.186,d*.219,.587],[.216,d*.227,.754],[.261,d*.238,.951],[.241,d*.212,.987]],[.021,.02,.022,.021,.023],18,12)
  }
  sweep(chair,'oak',[[.255,-.232,.958],[.242,-.212,.987],[.249,-.125,.998],[.271,0,.996],[.249,.125,.998],[.242,.212,.987],[.255,.232,.958]],[.02,.023,.024,.029,.024,.023,.02],27,12)
  const splat=[[.211,.445,.064],[.192,.54,.054],[.201,.60,.052],[.225,.712,.074],[.236,.756,.098],[.249,.837,.105],[.258,.906,.097],[.266,.982,.076]]
  for(let j=1;j<splat.length;j++){
    const [u,v,s]=splat[j-1],[x,z,w]=splat[j],L=Math.hypot(x-u,z-v)
    box(chair,'oak',[(u+x)*.5,0,(v+z)*.5],[.022,w+s,L+.006],.004,[0,Math.atan2(x-u,z-v),0])
  }
  for(const d of signs)sweep(chair,'oak',splat.map(([x,z,w])=>[x,d*w,z]),.011,29,9)
  for(const d of signs){
    const carving=group(chair,[.246+.012*d,0,.835],[0,.148+d*half,0])
    cyl(carving,walnut,[0,0,.003],.082,.012,32)
    for(const r of [.078,.068,.019])ring(carving,'oak',[0,0,.009],r,.005)
    for(let j=0;j<8;j++) {
      const t=j*tau/8
      const branch=group(carving,[0,0,.01],[0,0,t])
      sweep(branch,'oak',[[0,.017,0],[-.014,.045,.003],[-.005,.061,0],[.01,.058,.004],[.013,.046,.006],[.006,.042,.006],[0,.048,.006]],.004,12,6)
    }
    ball(carving,'oak',[0,0,.012],[.015,.015,.008],undefined,10)
  }
  // A draped linen jacket, folded over the south arm with a second hanging sleeve.
  const coat=item(chair,'搭在扶手的亚麻外衣',[0,0,0],chair)
  const linen=mat(0x687575,{roughness:.95,side:T.DoubleSide})
  function folds(rows,fn) {
    const v=[],tri=[],uv=[]
    for(let i=0;i<rows.length;i++)for(let j=0;j<=28;j++){
      const t=j/28
      v.push(...fn(...rows[i],t));uv.push(t,i/(rows.length-1))
      if(i&&j){const n=i*29+j;tri.push(n-30,n-1,n,n-30,n,n-29)}
    }
    const shell=new T.BufferGeometry()
    shell.setAttribute('position',new T.Float32BufferAttribute(v,3));shell.setIndex(tri);shell.computeVertexNormals()
    const n=v.length/3
    for(let i=0;i<3*n;i++)v.push(v[i]-.002*shell.attributes.normal.array[i])
    for(let i=tri.length-1;i>=0;i--)tri.push(tri[i]+n)
    function hem(a,b){tri.push(a,a+n,b,b,a+n,b+n)}
    for(let i=0;i<28;i++){hem(i+1,i);hem(n-29+i,n-28+i)}
    for(let i=0;i<n-29;i+=29){hem(i,i+29);hem(i+57,i+28)}
    shell.dispose()
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv.concat(uv),2));geo.setIndex(tri);geo.computeVertexNormals()
    mesh(coat,linen,geo)
  }
  const clothRows=[[-.13,.528,.26],[-.196,.558,.27],[-.202,.659,.284],[-.216,.716,.29],[-.232,.734,.293],[-.256,.741,.31],[-.279,.736,.321],[-.299,.69,.326],[-.317,.54,.347],[-.327,.356,.39],[-.351,.241,.411]]
  function drape(y,z,w,t){
    const fold=sin(t*24)+.28*sin(t*52)
    const h=z+(t-.5)*.053+.009*sin(23*t)+.01*cos(36*t)*(1-z)
    return [(t-.504)*w-.019,y+fold*.014*(1.1-z),y>=-.279&&y<=-.216?Math.max(h,.744+.071*(t-.5)+.001*cos(12*t)):h]
  }
  folds(clothRows,drape)
  for(const t of [0,1])sweep(coat,'cloth',clothRows.map(r=>drape(...r,t)),.0032,26,6)
  const sleeve=[[-.258,.781,.103],[-.29,.761,.114],[-.318,.621,.12],[-.341,.443,.132],[-.377,.278,.135],[-.379,.17,.173]]
  function drapedSleeve(y,z,w,t) {const p=drape(y,z,w,t);p[0]+=.1*z;p[1]-=.026*sin(t*pi);return p}
  folds(sleeve,drapedSleeve)
  sweep(coat,'cloth',Array.from({length:19},(_,j)=>drapedSleeve(...sleeve.at(-1),j/18)),.003,22,6)
  // Four bays with staggered shelves, tongued boards and a row of lockable drawers.
  const collection=zone('博古架',[.025,4.016,0,.46,5.748,2.271])
  const gallery=item(collection,'十六格错落博古架',[0,0,0])
  const cols=[4.071,4.48,4.897,5.285,5.695]
  const tiers=[[.326,.793,1.238,1.773,2.198],[.326,.705,1.151,1.587,2.198],[.326,.767,1.303,1.783,2.198],[.326,.727,1.18,1.561,2.198]]
  function cell(i,j){return [(cols[i]+cols[i+1])*.5,tiers[i][j]]}
  const ware=(i,j,name,dy=0,x=.236)=>{
    const [y,z]=cell(i,j)
    return item(collection,name,[x,y+dy,z],gallery)
  }
  for(let i=0;i<5;i++){
    for(const x of [.074,.379]){
      box(gallery,walnut,[x,cols[i],.123],[.052,.057,.246],.007)
      box(gallery,walnut,[x,cols[i],.023],[.058,.062,.046],.008)
    }
    box(gallery,walnut,[.221,cols[i],1.205],[.325,.03,2.021],.004)
    box(gallery,rosewood,[.387,cols[i],1.205],[.024,.034,2.029],.006)
  }
  for(const [z,t,d,w] of [[.114,.034,.361,1.677],[.304,.044,.36,1.684],[2.184,.028,.355,1.679],[2.211,.026,.372,1.702],[2.232,.016,.391,1.724]])box(gallery,walnut,[.223,4.883,z],[d,w,t],.005)
  for(let i=0;i<4;i++){
    const [y]=cell(i,0), L=cols[i+1]-cols[i]
    box(gallery,'oak',[.22,y,.206],[.319,L-.031,.147],.01)
    box(gallery,walnut,[.379,y,.206],[.019,L-.062,.115],.009)
    cyl(gallery,'brass',[.391,y,.217],.026,.005,16,[0,half,0])
    rod(gallery,'brass',[.39,y,.217],[.408,y,.217],.005)
    ring(gallery,'brass',[.408,y,.198],.019,.003,[0,half,0],16)
    for(let j=1;j<=4;j++){
      const z=tiers[i][j]
      if(j<4){
        box(gallery,walnut,[.223,y,z-.015],[.33,L-.03,.03],.005)
        box(gallery,rosewood,[.388,y,z-.013],[.011,L-.03,.022],.004)
      }
      box(gallery,walnut,[.069,y,z-.072],[.016,L-.03,.022],.004)
      for(const s of signs) {
        const Y=y+s*(L/2-.013)
        sweep(gallery,walnut,[[.374,Y,z-.103],[.374,Y-.026*s,z-.053],[.374,Y-.096*s,z-.023]],[.009,.014,.008],9,6)
        box(gallery,walnut,[.069,y+.12*s,z-.051],[.016,.018,.058],.004)
      }
    }
  }
  books(collection,gallery,.232,...cell(0,0),['长物志','园冶'])
  const ge=ware(0,1,'哥窑开片贯耳瓶')
  wheel(ge,crackled,[0,0,0],[[.069,0],[.071,.016],[.059,.022],[.096,.056],[.11,.117],[.115,.178],[.101,.202],[.065,.22],[.056,.238],[.057,.312],[.067,.321],[.068,.335]],30,.006)
  for(const d of signs)wheel(ge,crackled,[0,.076*d,.233],[[.021,0],[.023,.002],[.021,.007],[.021,.079],[.023,.082],[.022,.086],[.018,.086],[.017,.082],[.017,.004],[.018,0],[.021,0]],18)
  for(const z of [.004,.334])ring(ge,0x725943,[0,0,z],.069,.0025)
  const gu=ware(0,2,'青铜饕餮纹觚')
  wheel(gu,verdigris,[0,0,0],[[.096,0],[.094,.012],[.089,.026],[.067,.066],[.055,.111],[.056,.132],[.066,.142],[.066,.187],[.054,.201],[.047,.247],[.052,.282],[.067,.322],[.097,.357],[.128,.388],[.133,.397]],30,.006)
  for(const [z,r] of [[.026,.089],[.133,.056],[.142,.066],[.188,.066],[.206,.054],[.393,.131]])ring(gu,'bronze',[0,0,z],r,.003)
  for(let i=0;i<12;i++){
    const q=group(gu,[0,0,0],[0,0,i*pi/6])
    ring(q,'bronze',[.066,0,.165],.012,.0025,[0,half,0],9)
    if(i%3===0) {
      box(q,'bronze',[.069,0,.161],[.029,.011,.066],.003)
      rod(q,'bronze',[.092,0,.023],[.058,0,.118],.012,.006,6)
      rod(q,'bronze',[.051,0,.244],[.098,0,.354],.004,.009,6)
    }
  }
  for(const d of signs)redCase(ware(0,3,'剔红圆盒'+(d<0?'·花开':'·并蒂'),d*.081),.071)
  for(let i=0;i<3;i++){
    const q=ware(1,0,'藏画卷轴'+(i+1),.094*(i-1),.085)
    q.position.z+=.045
    q.rotation.y=half
    scroll(q,.289,.04,['cloth',0xa3916a,0x406460][i])
  }
  const discStand=ware(1,1,'红木玉璧座')
  box(discStand,rosewood,[0,0,.018],[.142,.267,.036],.01)
  box(discStand,walnut,[0,0,.041],[.108,.238,.013],.006)
  box(discStand,walnut,[0,0,.0535],[.046,.132,.013],.003)
  for(const d of signs)box(discStand,walnut,[0,d*.104,.065],[.037,.018,.038],.005)
  const disc=item(collection,'谷纹玉璧',[.236,cell(1,1)[0],.9076],discStand)
  const disk=group(disc,[0,0,0],[0,half,0])
  wheel(disk,'jade',[0,0,0],[[.042,-.01],[.139,-.01],[.143,-.007],[.143,.007],[.139,.01],[.042,.01],[.038,.007],[.038,-.007],[.042,-.01]],42)
  for(const r of [.044,.135])ring(disk,0x798e73,[0,0,.01],r,.002)
  for(let j=0;j<4;j++)for(let i=0,n=j*5+15;i<n;i++){
    const t=(i+.5*(j%2))*tau/n,r=j*.021+.058
    ball(disk,'jade',[r*cos(t),r*sin(t),.0098],[.006,.006,.0045],undefined,6)
  }
  const jarW=ware(1,2,'甜白釉将军罐')
  wheel(jarW,'white',[0,0,0],[[.075,0],[.078,.011],[.07,.022],[.071,.039],[.088,.076],[.117,.137],[.133,.194],[.133,.219],[.125,.234],[.086,.256],[.084,.272]],30,.006)
  wheel(jarW,'white',[0,0,.272],[[0,0],[.102,0],[.109,.006],[.107,.011],[.09,.016],[.066,.037],[.03,.05],[.013,.053],[.014,.062],[.021,.07],[.013,.082],[0,.099]],30)
  ring(jarW,0xc8c6b5,[0,0,.272],.09,.0015)
  const tree=ware(1,3,'松石小盆景')
  const vessel=group(tree); vessel.scale.set(.76,1,1)
  wheel(vessel,0x4f625e,[0,0,0],[[.112,0],[.12,.01],[.112,.015],[.128,.02],[.146,.073],[.154,.079],[.155,.09]],30,.006)
  cyl(vessel,0x473c2e,[0,0,.076],.138,.014,28)
  for(let i=0;i<11;i++)ball(tree,0x667040,[(rand()-.5)*.095,(rand()-.5)*.183,.081],[.034,.037,.012],undefined,8)
  sweep(tree,bark,[[0,.012,.075],[.02,-.022,.112],[.031,-.038,.183],[.012,.041,.226],[.027,.007,.318],[0,.087,.39],[0,.062,.476]],[.043,.033,.03,.025,.02,.015,.006],24,10)
  for(let n=0;n<5;n++) {
    const y=(n%2?-1:1)*(.103-.006*n),z=.233+.052*n
    sweep(tree,bark,[[.016,n===4?.078:.015,z-.046],[0,y*.65,z],[0,y*1.23,z-.003]],[.015,.008,.005],10,6)
    for(let i=0;i<11;i++)ball(tree,[0x375540,0x647848,0x46613c][i%3],[(rand()-.5)*.112,y+(rand()-.5)*.074,z+rand()*.036],[.049,.045,.035],[rand()*.34,rand()*.3,0],8)
  }
  const gourd=ware(2,0,'葫芦')
  wheel(gourd,0xbf8341,[0,0,0],[[0,0],[.048,0],[.068,.011],[.084,.037],[.091,.081],[.084,.111],[.067,.132],[.037,.156],[.032,.17],[.046,.185],[.057,.203],[.061,.224],[.054,.251],[.033,.266],[.02,.283],[.017,.308],[0,.311]],26)
  sweep(gourd,'oak',[[0,0,.309],[0,-.01,.326],[-.007,-.027,.334],[0,-.041,.362]],[.009,.007,.006,.004],11,6)
  const teapot=ware(2,1,'朱泥小壶',-.065)
  wheel(teapot,'clay',[0,0,0],[[.038,0],[.039,.005],[.049,.01],[.058,.024],[.066,.051],[.059,.069],[.039,.086],[.039,.093]],24,.003)
  wheel(teapot,'clay',[0,0,.093],[[0,0],[.045,0],[.046,.004],[.036,.008],[.013,.014],[.009,.019],[.012,.023],[.01,.031],[0,.035]],24)
  sweep(teapot,'clay',[[0,-.048,.064],[0,-.092,.085],[0,-.106,.062],[0,-.091,.026],[0,-.048,.025]],[.011,.008,.007,.007,.01],20,8)
  sweep(teapot,'clay',[[0,.052,.043],[0,.076,.049],[0,.096,.083],[0,.119,.091]],[.019,.014,.01,.009],18,9)
  rod(teapot,0x352722,[0,.118,.091],[0,.121,.092],.0065)
  const tin=ware(2,1,'锡茶叶罐',.116)
  wheel(tin,'silver',[0,0,0],[[.046,0],[.05,.005],[.052,.014],[.052,.126],[.048,.132],[.037,.14],[.034,.145]],24,.003)
  wheel(tin,'silver',[0,0,.145],[[0,0],[.038,0],[.038,.038],[.032,.043],[0,.043]],24)
  for(const z of [.023,.115])ring(tin,'bronze',[0,0,z],.052,.0016,undefined,24)
  const bottle=ware(2,2,'青花玉壶春瓶')
  wheel(bottle,floral,[0,0,0],[[.064,0],[.067,.012],[.062,.024],[.086,.04],[.115,.073],[.123,.126],[.118,.156],[.097,.195],[.069,.229],[.046,.266],[.035,.302],[.035,.335],[.043,.356],[.066,.378],[.069,.386]],36,.005)
  tube(ware(2,3,'竹刻竹报平安笔筒',-.066),.178,.072)
  for(let i=0;i<2;i++)sealStone(ware(2,3,'寿山石印章'+(i+1),.057+.072*i),i?.123:.088,i?.055:.045,i?0xc57748:0xcda976)
  screen(ware(3,0,'云石小插屏'),.307)
  meiping(ware(3,1,'龙泉青瓷梅瓶'),'celadon',.336)
  burner(ware(3,2,'宣德炉',-.076),.074,'bronze')
  const bowl=ware(3,2,'兔毫建盏',.105)
  const hare=drawn(512,256,(c,w,h)=>{
    paper(c,w,h,'#342725')
    for(let j=0;j<650;j++) {
      const x=rand()*w
      path(c,[[x,0],[x+3,15+rand()*h*.9]],'rgba(178,115,50,.44)',rand()*3)
    }
  },.26)
  wheel(bowl,hare,[0,0,0],[[.023,0],[.024,.008],[.038,.015],[.056,.038],[.064,.069],[.063,.078],[.066,.083]],24,.004)
  ring(bowl,0xb78d5b,[0,0,.083],.064,.002)
  showStone(collection,gallery,.234,...cell(3,3),.457,1.1)
  const north=zone('北墙矮柜',[.49,5.378,0,1.597,6,2.11])
  const cupboard=item(north,'榉木双门矮柜',[1.038,5.696,0])
  box(cupboard,'oak',[0,0,.667],[1.061,.526,.046],.01)
  box(cupboard,walnut,[0,0,.631],[1.038,.496,.029],.006)
  box(cupboard,'oak',[0,0,.14],[1.002,.455,.049],.008)
  for(const d of signs){
    for(const s of signs) {
      box(cupboard,walnut,[.471*d,.204*s,.316],[.068,.061,.632],.008)
      box(cupboard,'oak',[.471*d,.204*s,.03],[.074,.067,.06],.01)
    }
    box(cupboard,'oak',[.47*d,0,.392],[.041,.401,.475],.006)
    box(cupboard,'oak',[.217*d,-.206,.394],[.428,.041,.461],.007)
    box(cupboard,walnut,[.214*d,-.227,.394],[.342,.012,.368],.006)
    box(cupboard,'oak',[.214*d,-.234,.394],[.318,.014,.34],.004)
    for(const z of [.21,.572])box(cupboard,'brass',[.437*d,-.234,z],[.084,.011,.027],.005)
    cyl(cupboard,'brass',[.056*d,-.244,.431],.043,.009,20,[half,0,0])
    rod(cupboard,'brass',[.056*d,-.247,.431],[.056*d,-.262,.431],.007)
    ring(cupboard,'brass',[.056*d,-.262,.409],.024,.004,[half,0,0],20)
  }
  box(cupboard,'oak',[0,.207,.393],[.948,.027,.478],.005)
  const painting=item(north,'北墙小画《溪山清远》',[1.028,5.976,1.539],'墙挂')
  box(painting,walnut,[0,0,0],[.601,.048,.812],.008)
  box(painting,damask,[0,-.024,0],[.566,.009,.778],.004)
  label(painting,landscape(512,768,'溪山清远'),[0,-.029,0],.454,.669,'south')
  const board=item(north,'榧木十九路棋盘',[.864,5.691,.69],cupboard)
  box(board,'pale',[0,0,.027],[.45,.475,.054],.008)
  const grid=drawn(1024,1024,(c,w,h)=>{
    paper(c,w,h,'#dcb77a')
    for(let i=0;i<192;i++) {
      const x=w*rand()
      path(c,[[x,0],[x+rand()*31,530],[x-4,h]],'rgba(105,71,30,.13)',rand()*2)
    }
    for(let i=0;i<19;i++){
      path(c,[[44+i*52,44],[44+i*52,980]],ink,1.7)
      path(c,[[44,44+i*52],[980,44+i*52]],ink,1.7)
    }
    for(const x of [3,9,15])for(const y of [3,9,15])circle(c,44+x*52,44+y*52,6.2,ink)
  })
  label(board,grid,[0,0,.0544],.439,.462)
  const moves=[[3,3],[15,3],[3,15],[15,16],[12,2],[15,5],[13,4],[5,16],[4,14],[3,16],[2,16],[4,16],[2,15],[5,14],[5,13],[6,13],[4,12],[10,15],[13,15],[13,16],[12,16],[12,17],[11,16],[11,17],[15,13],[16,14],[6,15],[6,14],[4,9]]
  for(let i=0;i<moves.length;i++){
    const [x,y]=moves[i],a=item(north,'弈局·'+(i%2?'白':'黑')+'子'+(1+(i>>1)),[.864+.439*(x-9)*52/1024,5.691+.462*(y-9)*52/1024,.7444],board)
    ball(a,i%2?'ivory':'charcoal',[0,0,.004],[.0106,.0105,.004],undefined,10)
  }
  for(const d of signs){
    const x=1.297+d*.037,y=5.692+d*.115
    const a=item(north,d>0?'黑子棋罐':'白子棋罐',[x,y,.69],cupboard)
    wheel(a,walnut,[0,0,0],[[.058,0],[.06,.009],[.071,.012],[.084,.033],[.091,.065],[.089,.092],[.079,.111],[.073,.12],[.076,.128]],28,.006)
    if(d>0){
      wheel(a,walnut,[0,0,.128],[[0,0],[.078,0],[.084,.005],[.081,.013],[.046,.031],[0,.038]],28)
      ring(a,'brass',[0,0,.138],.082,.0016)
    }else{
      cyl(a,'ivory',[0,0,.085],.069,.023,20)
      for(let j=0;j<3;j++)for(let q=0;q<5+j*5;q++){
        const t=q*tau/(5+j*5),r=.018+j*.021
        ball(a,'ivory',[r*cos(t),r*sin(t),.097+.005*rand()],[.0107,.0107,.005],[.4*rand(),.3*rand(),t],8)
      }
      const lid=item(north,'白子棋罐盖',[1.454,5.565,.69],cupboard)
      wheel(lid,walnut,[0,0,0],[[0,0],[.032,0],[.063,.009],[.081,.019],[.084,.029],[.078,.036],[.072,.036],[.067,.024],[.041,.016],[0,.013]],28)
    }
  }
  return {incense:[.388,3,1.211]}
}
