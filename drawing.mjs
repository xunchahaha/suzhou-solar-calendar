// The solver owns every 3-D position. Convert once to mm. Only plotted north-wall
// marks use the unfolded ordinate D+Z; every printed coordinate stays room XYZ.
import {zipSync, strToU8} from 'fflate';
import {clock} from './sun.mjs';

const mm = m => m * 1000;
const num = (x, digits = 6) => +x.toFixed(digits);
const fmt = (x, digits = 2) => num(x, digits).toFixed(digits);
const code = id => 'P' + String(id).padStart(2, '0');
const xml = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const header = '节气光历 · 苏州老宅 · 二楼茶室';
const datum = '室内西南角地面为原点，X 沿南墙向东，Y 沿西墙向北，Z 向上。O 为孔心地面垂点。';
const unfolded = '北墙沿墙脚向外展开，图上纵距为进深加 Z。表内 Y 仍为进深，Z 从墙脚向上量。';
const deviation = '正午为真太阳时正午，时刻按北京时间。偏差取当日实际沿线距离减理论钉距，正向为北或向上。';
const enFace = {'地面':'FLOOR', '北墙':'N WALL', '东墙':'E WALL', '西墙':'W WALL', '南墙':'S WALL'};
const enTerm = Object.fromEntries(
  '夏至 芒种 小暑 小满 大暑 立夏 立秋 谷雨 处暑 清明 白露 春分 秋分 惊蛰 寒露 雨水 霜降 立春 立冬 大寒 小雪 小寒 大雪 冬至'
  .split(' ').map((t, i) => [t, 'Xiazhi Mangzhong Xiaoshu Xiaoman Dashu Lixia Liqiu Guyu Chushu Qingming Bailu Chunfen Qiufen Jingzhe Hanlu Yushui Shuangjiang Lichun Lidong Dahan Xiaoxue Xiaohan Daxue Dongzhi'.split(' ')[i]]));

function layout(plan) {
  const {p,north,warnings} = plan;
  const w = mm(p.w), d = mm(p.d), O = plan.O.map(mm), bend = plan.bend.map(mm);
  const length = mm(plan.lineLength);
  const ground = Math.hypot(bend[0]-O[0],bend[1]-O[1]);
  const axis = [O, O.map((v,i) => v + north[i]*Math.min(length,ground))];
  if (p.fold && length > ground+1e-6 && Math.abs(bend[1]-d)<1e-6) axis.push([bend[0],d+length-ground]);

  const holeProblem = warnings.find(s=>s.startsWith('孔压椽子') || s.startsWith('孔缘超出'));
  const segments=axis.slice(1).map((pt,i)=>[axis[i],pt]);
  if(plan.opening){
    const [a,b]=plan.opening.map(s=>O.map((v,i)=>v+north[i]*s*1000));
    segments.splice(0,1,[O,a],[b,axis[1]]);
  }
  const pins = plan.pins.map(pin => {
    const {id,names,dec,face,blocked,valid} = pin;
    const [x,y,z] = pin.xyz.map(mm);
    const wall = face === '北墙', side = face !== '地面' && !wall;
    const issues = [];
    if (side) issues.push(['侧墙越界','SIDE WALL']);
    if (wall && !p.fold) issues.push(['未启用上墙','FOLD OFF']);
    if (!valid && !issues.length) issues.push(['钉帽越界','OUT OF BOUNDS']);
    if(pin.overStairs){issues.splice(0,issues.length,['楼梯洞口','STAIR VOID'])}
    if (blocked) issues.push(['桁条挡光','PURLIN']);
    if (holeProblem) issues.push([holeProblem.startsWith('孔压')?'孔压椽子':'孔缘越界','CHECK HOLE']);
    return {
      id:code(id), names, dec, face, x, y, z, s:mm(pin.s), v:wall?d+z:y, wall, side,
      ok:!issues.length, status:issues.length?'禁钉 · '+issues.map(i=>i[0]).join('、'):'可定位',
      enStatus:issues.length?'NO PIN - '+issues.map(i=>i[1]).join(' / '):'OK',
      spot:pin.size.map(mm),
      dates:pin.deviations.map(a=>[a.date,clock(a.noon),num(mm(a.delta),3),a.face||face])
    };
  });
  const wall = pins.filter(a=>a.wall), side = pins.filter(a=>a.side);
  const count = pins.filter(a=>a.ok).length;
  const top = Math.max(d,...wall.map(a=>a.v));
  const gap=mm(plan.gap),critical=mm(plan.critical);
  return {p,north,w,d,O,bend,axis,segments,length,pins,wall,side,top,count,gap,critical,warnings};
}

const pinHead = ['编号','西侧刻字','东侧刻字','受光面','放样状态','X (mm)','Y (mm)','Z (mm)','沿线距 O (mm)',
  '光斑宽 (mm)','光斑长 (mm)','理论赤纬 (°)','西侧偏差 (mm)','东侧偏差 (mm)'];
function pinRow(a) {
  return [a.id,a.names[0],a.names[1]||'',a.face,a.status,...[a.x,a.y,a.z,a.s,...a.spot].map(v=>num(v,3)),
    num(a.dec),a.dates[0][2],a.dates[1]?.[2]??''];
}
function csv(t) {
  const rows = [[...pinHead,'西侧日期','西侧正午 (北京)','西侧当日受光面','东侧日期','东侧正午 (北京)','东侧当日受光面',
    '孔心 X (mm)','孔心 Y (mm)','孔高 (mm)','孔径 (mm)','开间 (mm)','进深 (mm)','檐口 (mm)','屋脊 (mm)',
    '朝向南偏东 (°)','纬度 (°N)','经度 (°E)','折上北墙','冬至北墙净距 (mm)','临界孔高 (mm)','铜线长 (mm)','方案提醒','坐标与偏差说明']];
  const {p,O}=t;
  for(const a of t.pins){
    const [l,r]=a.dates;
    rows.push([...pinRow(a),l[0],l[1],l[3],r?.[0]||'',r?.[1]||'',r?.[3]||'',
      ...[O[0],O[1],mm(p.h),p.diam,t.w,t.d,mm(p.eave),mm(p.ridge)].map(v=>num(v,3)),
      p.angle,p.lat,p.lon,p.fold?'开':'关',num(t.gap,3),num(t.critical,3),num(t.length,3),t.warnings.join(' / '),datum+deviation]);
  }
  const escape=v=>/[",\r\n]/.test(v)?'"'+String(v).replaceAll('"','""')+'"':v;
  return '\uFEFF'+rows.map(row=>row.map(escape).join(',')).join('\r\n')+'\r\n';
}

// True-size plotting strip. The viewBox is a crop in the room coordinate system,
// never a scaled fit. Reflect Y for paper while leaving all text upright.
function svg(t){
  const {p,north,O,bend,pins,wall,side,top,d,axis,length,count,warnings}=t;
  const angle=Math.atan2(north[0],north[1])*180/Math.PI;
  const X=[O[0],axis[1][0],...pins.map(a=>a.x)];
  const left=Math.floor(Math.min(...X))-290, right=Math.ceil(Math.max(...X))+290;
  const west=O[0]-263, east=O[0]+263;
  const notes=warnings.flatMap(s=>s.match(/.{1,60}/gu)||[]);
  const bottom=Math.floor(O[1])-595-notes.length*13, end=Math.ceil(top)+155;
  const width=right-left, height=end-bottom;
  const ink='#263e3b', grey='#536866', copper='#a0572d', red='#a52f23', fine='#96a6a0';
  const out=[`<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}mm" height="${height}mm" viewBox="${left} ${-end} ${width} ${height}" xml:lang="zh-CN">
<title>${header} · 铜钉放样图 1:1</title>
<desc>${datum}${unfolded}图上圆心取真实钉心，圆直径 26 mm，红叉禁钉。裁幅原点不作量测基准。</desc>
<style>text{font-family:Cambria,"Songti SC",SimSun,"Noto Serif CJK SC",serif} .name{font-family:KaiTi,STKaiti,serif}</style>`];
  function line(x,y,x2,y2,color=fine,weight=.25,dash=''){
    out.push(`<path d="M${num(x)} ${num(-y)} L${num(x2)} ${num(-y2)}" fill="none" stroke="${color}" stroke-width="${weight}"${dash?' stroke-dasharray="'+dash+'"':''}/>`);
  }
  function label(x,y,str,size=7,color=ink,anchor='start',attr=''){
    out.push(`<text x="${num(x)}" y="${num(-y)}" text-anchor="${anchor}" font-size="${size}" fill="${color}" ${attr}>${xml(str)}</text>`);
  }
  function group(x,y,rot=0,attr=''){out.push(`<g transform="translate(${num(x)} ${num(-y)}) rotate(${num(rot)})" ${attr}>`)}
  function close(){out.push('</g>')}
  function cross(x,y,r,color,diagonal=false){
    const s=diagonal?r:0;
    line(x-r,y-s,x+r,y+s,color,.4);
    line(x+s,y-r,x-s,y+r,color,.4);
  }
  // Registration targets on the two margins, for aligning overlapping prints.
  for(let i=0;O[1]+i*500<=top;i++){
    const y=O[1]+i*500;
    for(const [x,k] of [[left+14,1],[right-14,-1]]){
      cross(x,y,6,grey);
      label(x+k*11,y-1.7,(y>d?'Z ':'Y ')+fmt(y>d?y-d:y,1),5,grey,k===1?'start':'end');
    }
  }
  const bx=bend[0], by=bend[1];
  line(left+10,d,right-10,d,ink,.65,'12 3 2 3');
  const tx=wall.length?bx:axis[1][0];
  label(tx,top+104,wall.length?'北墙展开  /  自墙脚向上量 Z':'北墙内皮  /  地面止于墙脚',13,ink,'middle');
  label(tx,top+81,wall.length?unfolded:'Y  '+fmt(d)+' mm     ·     实线为铜线，圆圈为 Ø26 钉帽，红叉禁钉',7,grey,'middle');
  if(wall.length){
    label(tx,top+51,p.fold?'墙段已开启，向上读数':'上墙关闭 · 仅示理论落点，墙段禁钉',10,p.fold?copper:red,'middle');
    label(bx-235,d-12,'北墙折线  Z 0',7,ink);
    label(bx+225,d-12,'X '+fmt(bx)+'   Y '+fmt(d),6,ink,'end');
  }
  if(t.gap<0&&!side.length) label(tx,top+26,'冬至光斑触及北墙  ·  地面外推净距 '+fmt(t.gap)+' mm',8,red,'middle');
  if(side.length){
    cross(bx,by,11,red,true);
    label(bx,by+68,side[0].face+'截断  ·  '+side.map(a=>a.id).join(' / '),7,red,'middle');
    label(bx,by+49,'侧墙禁钉，理论坐标见下表',9,red,'middle');
  }
  for(const [a,b] of t.segments)line(a[0],a[1],b[0],b[1],copper,.7);
  group(O[0],O[1],angle,'id="O"');
  cross(0,0,14,ink);
  label(-23,-3,'O',12,copper,'end');
  label(24,-2,'孔心垂点   X '+fmt(O[0])+'   Y '+fmt(O[1]),7,ink);
  close();
  for(const a of pins){
    if(a.side) continue; // All side hits coincide in plan. Only mark the cut-off once.
    const c=a.ok?ink:red;
    group(a.x,a.v,a.wall?0:angle,`id="${a.id}" data-face="${a.face}" data-x="${num(a.x)}" data-y="${num(a.y)}" data-z="${num(a.z)}" data-status="${a.status}"`);
    if(a.ok) out.push(`<circle cx="0" cy="0" r="13" fill="none" stroke="${copper}" stroke-width=".5"/>`);
    cross(0,0,a.ok?5:10,c,!a.ok);
    for(const [i,name] of a.names.entries()){
      const x=i===0?-27:27;
      label(x,1,name[0],10,c,'middle','class="name"');
      label(x,-10,name[1],10,c,'middle','class="name"');
    }
    label(-55,-3,a.id,11,c,'end');
    label(-94,-2.5,'S  '+fmt(a.s),8,c,'end');
    label(54,1.5,a.face+'    X '+fmt(a.x)+'    Y '+fmt(a.y)+'    Z '+fmt(a.z),7,c);
    label(54,-9,a.ok?'Ø26   ·   钉帽出面 5':a.status,6.5,a.ok?grey:red);
    close();
  }

  // Legend and verification table travel with the paper, even offline.
  const y=O[1]-85;
  line(west,y,east,y,ink,1.25);
  label(west,y-28,'节气光历',21,ink,'start','class="name"');
  label(west+109,y-26,'苏州老宅   /   二楼茶室   ·   铜钉放样',11);
  label(east,y-26,'1 : 1     /     mm',14,copper,'end');
  label(west,y-48,datum,8);
  label(west,y-63,'按 O 及真北定位，S 自 O 起沿铜线量，墙段另加 Z。面朝真北，左刻北行节气，右刻南行节气。',8);
  label(west,y-78,`净开间 ${fmt(t.w)}   进深 ${fmt(d)}   孔高 ${fmt(mm(p.h))}   孔径 ${fmt(p.diam)}   铜线长 ${fmt(length)}`,8);
  label(west,y-93,`O   X ${fmt(O[0])}   Y ${fmt(O[1])}     真北向量 (${fmt(north[0],6)}, ${fmt(north[1],6)})     南偏东 ${fmt(p.angle,3)}°`,8);
  label(west,y-110,`可定位 ${count} / ${pins.length}     ·     红叉及禁钉行仅作核对。放样前复测孔心、墙脚和真北。`,8,count===pins.length?ink:red);
  const columns=[0,40,79,118,160,208,263,313,344];
  function row(y,arr,c,size=7.2){
    arr.forEach((s,i)=>label(west+columns[i],y,s,size,c));
  }
  line(west,y-124,east,y-124,ink,.6);
  row(y-137,['编号','西列','东列','面','X','Y','Z','S','状态'],copper,8);
  for(const [i,a] of pins.entries()){
    const yy=y-154-i*15;
    line(west,yy+11,east,yy+11,fine,.18);
    row(yy,[a.id,a.names[0],a.names[1]||'—',a.face,fmt(a.x),fmt(a.y),fmt(a.z),fmt(a.s),a.status],a.ok?ink:red);
  }
  line(west,y-342,east,y-342,ink,.6);
  notes.forEach((s,i)=>label(west,y-356-i*13,s,7.5,red));
  const cy=y-374-notes.length*13;
  group(west+56,cy-53,angle);
  line(0,-35,0,30,ink,.65);
  out.push(`<path d="M0 -36 L-7 -12 L0 -20 L7 -12 Z" fill="${ink}"/>`);
  label(0,41,'真北 N',8,ink,'middle');
  close();
  label(west+124,cy-19,'原寸打印  /  100%',12,ink);
  label(west+124,cy-42,'关闭适应纸张。校核右侧横竖两边各为 100 mm。',7.4);
  label(west+124,cy-59,'分幅重叠时对齐两侧十字线，间距 500 mm。',7.4);
  label(west+124,cy-76,'裁边不作定位依据。尺寸与现场不符时停止放样。',7.4);
  out.push(`<rect id="scale-100mm" x="${num(east-104)}" y="${num(-cy)}" width="100" height="100" stroke="${ink}" stroke-width=".35" fill="none"/>`);
  for(let i=1;i<10;i++){
    const n=i===5?10:5;
    line(east-104+i*10,cy,east-104+i*10,cy-n,ink);
    line(east-104,cy-i*10,east-104+n,cy-i*10,ink);
  }
  label(east-54,cy-53,'100 × 100',9,copper,'middle');
  out.push('</svg>');
  return out.join('\n');
}

// R12 has no reliable insertion-units header. Write actual millimetres, include
// a scale line, and restrict entities, layers and text to the AC1009 ASCII subset.
function dxf(t){
  const {w,d,p,O,bend,axis,wall,side,north,top,pins}=t;
  const out=[];
  const emit=(...a)=>out.push(...a.map(v=>typeof v==='number'?num(v):v));
  const section=name=>emit(0,'SECTION',2,name);
  const end=()=>emit(0,'ENDSEC');
  const xyz=(x,y,k=0)=>emit(10+k,x,20+k,y,30+k,0);
  const entity=(type,layer)=>emit(0,type,8,layer);
  function line(layer,x,y,u,v){entity('LINE',layer);xyz(x,y);xyz(u,v,1)}
  function text(layer,x,y,s,h=15,rot=0){
    entity('TEXT',layer);xyz(x,y);emit(40,h,1,s,50,rot);
  }
  function cross(layer,x,y,r,diagonal=false){
    const n=diagonal?r:0;
    line(layer,x-r,y-n,x+r,y+n);
    line(layer,x+n,y-r,x-n,y+r);
  }
  emit(999,'SUZHOU   SOLAR CALENDAR   1 UNIT = 1 MM   SCALE 1:1');
  section('HEADER');
  emit(9,'$ACADVER',1,'AC1009',9,'$INSBASE');xyz(0,0);
  emit(9,'$EXTMIN');xyz(-320,-240);
  emit(9,'$EXTMAX');xyz(w+2560,top+280);
  emit(9,'$LUNITS',70,2,9,'$LUPREC',70,3,9,'$DIMSCALE',40,1);
  end();
  section('TABLES');
  emit(0,'TABLE',2,'LTYPE',70,1,0,'LTYPE',2,'CONTINUOUS',70,0,3,'Solid line',72,65,73,0,40,0,0,'ENDTAB');
  const layers={'0':7,ROOM:8,DATUM:7,COPPER:30,PIN_FLOOR:2,PIN_WALL:4,CENTRE:7,MARKS:7,FOLD:4,NO_PIN:1,SCHEDULE:7};
  emit(0,'TABLE',2,'LAYER',70,Object.keys(layers).length);
  for(const [name,color] of Object.entries(layers)) emit(0,'LAYER',2,name,70,0,62,color,6,'CONTINUOUS');
  emit(0,'ENDTAB');
  end();
  section('BLOCKS');end();
  section('ENTITIES');
  line('ROOM',0,0,w,0);line('ROOM',0,0,0,d);line('ROOM',w,0,w,d);
  line('FOLD',0,d,w,d);
  if(wall.length){
    line('FOLD',0,d,0,top+106);line('FOLD',w,d,w,top+106);
    line('FOLD',0,top+106,w,top+106);
    text(p.fold?'FOLD':'NO_PIN',0,top+164,p.fold?'N WALL UNFOLDED    Y ON PAPER = DEPTH + Z':'N WALL REFERENCE ONLY    FOLD OFF    NO PIN',28);
  } else text('DATUM',0,d+60,'NORTH WALL     Y '+fmt(d),25);
  cross('DATUM',0,0,35);
  text('DATUM',0,-100,'SW CORNER   (0,0,0)    X EAST / Y NORTH / Z UP     1 UNIT = 1 MM',24);
  cross('DATUM',O[0],O[1],14);
  text('DATUM',O[0]-45,O[1]-9,'O',18);
  for(const [a,b] of t.segments)line('COPPER',a[0],a[1],b[0],b[1]);
  if(side.length){
    cross('NO_PIN',bend[0],bend[1],12,true);
    text('NO_PIN',bend[0]-140,bend[1]+46,'SIDE WALL - NO PIN');
  }
  const rot=-Math.atan2(north[0],north[1])*180/Math.PI;
  for(const a of pins){
    if(a.side)continue;
    if(a.ok){
      entity('CIRCLE',a.wall?'PIN_WALL':'PIN_FLOOR');xyz(a.x,a.v);emit(40,13);
      cross('CENTRE',a.x,a.v,5);
    } else cross('NO_PIN',a.x,a.v,10,true);
    const [sn,cs]=a.wall?[0,1]:north, angle=a.wall?0:rot;
    const name=(offset,s,h)=>text(a.ok?'MARKS':'NO_PIN',a.x+cs*offset-sn*h/2,a.v-sn*offset-cs*h/2,s,h,angle);
    name(-99,enTerm[a.names[0]],9);
    if(a.names[1])name(23,enTerm[a.names[1]],9);
    name(124,a.id+(a.ok?'':'   X'),12);
  }
  const x=w+240, y=top;
  text('SCHEDULE',x,y,'SUZHOU  /  TEA ROOM    +    SOLAR CALENDAR    1:1    mm',36);
  text('SCHEDULE',x,y-85,'O = ('+fmt(O[0])+', '+fmt(O[1])+', 0)    H '+fmt(mm(p.h))+'    DIA '+fmt(p.diam)+'    TRUE NORTH ('+fmt(north[0],6)+', '+fmt(north[1],6)+')',19);
  text('SCHEDULE',x,y-141,'XYZ FROM SW CORNER    S FROM O ALONG COPPER    CIRCLES DIA 26    X = NO PIN',19);
  text('SCHEDULE',x,y-196,'FLOOR XY   /   N WALL UNFOLDS TO (X, '+fmt(d)+' + Z)   /   TABLE SHOWS ROOM XYZ',19);
  const row=(v,items,layer='SCHEDULE')=>items.forEach((s,i)=>text(layer,x+[0,110,340,560,755,945,1135,1325,1535][i],v,s,16));
  row(y-303,['ID','WEST','EAST','FACE','X','Y','Z','S','STATUS']);
  for(const [i,a] of pins.entries()){
    const v=y-365-i*60;
    line('ROOM',x,v+38,x+2210,v+38);
    row(v,[a.id,enTerm[a.names[0]],enTerm[a.names[1]]||'-',enFace[a.face],fmt(a.x),fmt(a.y),fmt(a.z),fmt(a.s),a.enStatus],a.ok?'SCHEDULE':'NO_PIN');
  }
  line('SCHEDULE',x,y-1120,x+2210,y-1120);
  text(t.gap<0&&!side.length?'NO_PIN':'SCHEDULE',x,y-1180,'WINTER EDGE TO NORTH WALL '+fmt(t.gap)+'     CRITICAL H '+fmt(t.critical)+'     COPPER LENGTH '+fmt(t.length),18);
  const v=y-1270;
  line('DATUM',x,v,x+100,v);line('DATUM',x,v-12,x,v+12);line('DATUM',x+100,v-12,x+100,v+12);
  text('DATUM',x+145,v-8,'100 mm   /   VERIFY SCALE BEFORE SETTING OUT',18);
  end();emit(0,'EOF');
  return out.join('\r\n')+'\r\n';
}

// Small standalone OOXML writer for the offline page. Numbers remain numeric
// cells. The worksheet for observations has one row per term, not one per pin.
const xns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const col=i=>String.fromCharCode(65+i);
function styles(){
  const fonts=[['283F39',11],['FFFFFF',15],['FFFFFF',11],['795331',10],['942E1B',11]];
  const fills=['20413C','427166','FAF2E4','F2F7F5','FCEBE3'];
  const xf=(fontId,fillId,numFmtId=0,h='left')=>
    `<xf xfId="0" fontId="${fontId}" fillId="${fillId}" borderId="0" numFmtId="${numFmtId}" applyFont="1" applyFill="1" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="${h}" vertical="center" wrapText="1"/></xf>`;
  const formats=[xf(0,0),xf(1,2),xf(3,4),xf(2,3),xf(0,5),xf(4,6)];
  for(const fill of [0,5,6]) for(const fmt of [164,165]) formats.push(xf(fill===6?4:0,fill,fmt,'right'));
  return `<styleSheet xmlns="${xns}">
<numFmts count="2"><numFmt numFmtId="164" formatCode="0.000"/><numFmt numFmtId="165" formatCode="0.000000"/></numFmts>
<fonts count="${fonts.length}">${fonts.map(([color,size],i)=>`<font>${[1,2,4].includes(i)?'<b/>':''}<sz val="${size}"/><color rgb="FF${color}"/><name val="宋体"/></font>`).join('')}</fonts>
<fills count="7"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fills.map(rgb=>`<fill><patternFill patternType="solid"><fgColor rgb="FF${rgb}"/><bgColor indexed="64"/></patternFill></fill>`).join('')}</fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf fontId="0" fillId="0" borderId="0" numFmtId="0"/></cellStyleXfs>
<cellXfs count="${formats.length}">${formats.join('')}</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
}
function worksheet({title,desc,head,widths,rows}){
  const last=col(widths.length-1), end=rows.length+3;
  function row(n,values,height,style){
    return `<row r="${n}" ht="${height}" customHeight="1">${values.map((v,i)=>{
      const ref=col(i)+n, s=style(i,v);
      return typeof v==='number'?`<c r="${ref}" s="${s}"><v>${v}</v></c>`:
        `<c r="${ref}" s="${s}" t="inlineStr"><is><t>${xml(v)}</t></is></c>`;
    }).join('')}</row>`;
  }
  return `<worksheet xmlns="${xns}">
<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${last}${end}"/>
<sheetViews><sheetView showGridLines="0" zoomScale="85" workbookViewId="0"><pane xSplit="1" ySplit="3" topLeftCell="B4" activePane="bottomRight" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="21"/><cols>${widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols>
<sheetData>
${row(1,[title],35,()=>1)}${row(2,[desc],33,()=>2)}${row(3,head,33,()=>3)}
${rows.map(({values,alert,height},j)=>row(4+j,values,height||26,(i,v)=>{
  if(typeof v!=='number')return alert?5:j%2?4:0;
  const precise=head[i].includes('赤纬')||head[i].includes('°')||head[i].includes('向量');
  return (alert?10:j%2?8:6)+Number(precise);
})).join('')}
</sheetData>
<autoFilter ref="A3:${last}${end}"/><mergeCells count="2"><mergeCell ref="A1:${last}1"/><mergeCell ref="A2:${last}2"/></mergeCells>
<pageMargins left="0.25" right="0.25" top="0.4" bottom="0.4" header="0.15" footer="0.15"/>
<pageSetup paperSize="8" orientation="landscape" fitToWidth="1" fitToHeight="1"/></worksheet>`;
}
function xlsx(t){
  const {p,O,pins,bend,north,warnings}=t;
  const cal=pins.flatMap(a=>a.dates.map(([date,time,delta,face],i)=>({
    values:[date,a.names[i],a.id,i===0?'西':'东',time,num(a.s,3),delta,a.face,face,a.status],alert:!a.ok
  }))).sort((a,b)=>a.values[0].localeCompare(b.values[0]));
  const data=[
    ['坐标系','室内净尺寸','mm',datum],
    ['放样基准','S 自 O 点量','mm','钉心取理论赤纬，钉帽直径 26 mm，出面 5 mm。偏差仅供核对，勿挪动理论钉心。'],
    ['刻字朝向','面朝真北','—','字头朝北。西列刻北行半年及二至，东列刻南行半年。折墙后向上读。'],
    ['北墙展开',p.fold?'开':'关','—',unfolded],
    ['纬度 / 经度',fmt(p.lat,6)+' / '+fmt(p.lon,6),'°N / °E','正午按真太阳时计算，表内时刻均为北京时间。'],
    ['朝向偏角',fmt(p.angle,6),'°','正值为南偏东，负值为南偏西。'],
    ['真北单位向量',north.slice(0,2).map(v=>fmt(v,8)).join(' / '),'X / Y','沿房间两轴的分量，按此方向放铜线。'],
    ['开间',num(t.w,3),'mm','东西向室内净宽。'],
    ['进深',num(t.d,3),'mm','南北向室内净深。'],
    ['檐口高',num(mm(p.eave),3),'mm','从完成面量起。'],
    ['屋脊高',num(mm(p.ridge),3),'mm','从完成面量起。'],
    ['孔心 X',num(O[0],3),'mm','自西墙量。'],
    ['孔心 Y',num(O[1],3),'mm','自南墙量。'],
    ['孔高 Z',num(mm(p.h),3),'mm','自完成面量至孔板中心。'],
    ['孔径',p.diam,'mm','圆孔在南坡板面内的直径。'],
    ['铜线长度',num(t.length,3),'mm','从 O 点起，按实际铺设面累计。'],
    ['临界孔高',num(t.critical,3),'mm','冬至光斑远端恰及北墙时的孔高。'],
    ['冬至北墙净距',num(t.gap,3),'mm','按地面外推的光斑北缘计算。负值越过北墙，侧墙先截断时只作参考。'],
    ['轴线交墙点',bend.slice(0,2).map(v=>fmt(v,3)).join(' / '),'X / Y mm','真北轴延长线与第一面墙的交点。截于侧墙时不得折向侧墙。']
  ];
  const sheets=[
    {name:'铜钉坐标',title:header+'   /   铜钉放样   ·   可定位 '+t.count+' / '+pins.length,
      desc:datum+'   禁钉行仅供核对。偏差为 '+p.year+' 年节气当日沿线距离减去钉距，正向为北或向上。',
      head:pinHead,widths:[10,13,13,11,34,14,14,13,17,15,15,17,16,16],
      rows:pins.map(a=>({values:pinRow(a),alert:!a.ok,height:a.ok?28:42}))},
    {name:'正午偏差',title:header+'   /   '+p.year+' 年二十四节气',
      desc:deviation+'   若受遮挡，仅列出无遮挡时的理论差值。',
      head:['日期','节气','编号','刻字列','正午 (北京)','钉距 S (mm)','偏差 (mm)','钉心面','当日受光面','放样状态'],
      widths:[17,13,11,13,17,18,16,14,16,38],rows:cal},
    {name:'放样基准',title:header+'   /   实测参数与放样说明',
      desc:'请先核对孔心、真北与墙脚。放样图须原寸打印，核验 100 mm 双向校尺。',head:['项目','取值','单位','说明'],
      widths:[23,36,17,88],rows:[
        ...warnings.map(s=>({values:['提醒','复核方案','—',s],alert:true,height:43})),
        ...data.map(values=>({values,alert:values[0]==='冬至北墙净距'&&t.gap<0,height:31}))]}
  ];
  const files={};
  const file=(name,contents)=>{files[name]=strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+contents)};
  const relation=(id,type,target)=>`<Relationship Id="rId${id}" Type="${rel}/${type}" Target="${target}"/>`;
  const rels=body=>`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${body}</Relationships>`;
  const type=(path,kind)=>`<Override PartName="/xl/${path}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${kind}+xml"/>`;
  file('[Content_Types].xml',`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${type('workbook','sheet.main')}${type('styles','styles')}${sheets.map((_,i)=>type('worksheets/sheet'+(i+1),'worksheet')).join('')}</Types>`);
  file('_rels/.rels',rels(relation(1,'officeDocument','xl/workbook.xml')));
  file('xl/workbook.xml',`<workbook xmlns="${xns}" xmlns:r="${rel}"><bookViews><workbookView/></bookViews><sheets>${sheets.map((s,i)=>`<sheet name="${s.name}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`);
  file('xl/_rels/workbook.xml.rels',rels(sheets.map((_,i)=>relation(i+1,'worksheet','worksheets/sheet'+(i+1)+'.xml')).join('')+relation(sheets.length+1,'styles','styles.xml')));
  file('xl/styles.xml',styles());
  sheets.forEach((s,i)=>file('xl/worksheets/sheet'+(i+1)+'.xml',worksheet(s)));
  return zipSync(files,{level:6});
}

export function drawings(plan) {
  const t=layout(plan);
  return {csv:csv(t), svg:svg(t), dxf:dxf(t), xlsx:xlsx(t)};
}
