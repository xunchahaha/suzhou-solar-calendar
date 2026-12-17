import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { strict as assert } from 'node:assert';
import { FileBlob, SpreadsheetFile, Workbook } from '@oai/artifact-tool';
import { unzipSync, strFromU8 } from 'fflate';
import { calendar, plan } from '../sun.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = process.argv[2] ?? path.join(here, '../audit.json');
const dst = process.argv[3] ?? path.join(here, '../../outputs/光历资料/陈设与钉位.xlsx');
const generated = path.join(here,'checked.xlsx');
const { items, zones, room, gardenLower, errors } = JSON.parse((await fs.readFile(src,'utf8')).replace(/^\uFEFF/,''));
const { p, O, pins, warnings, gap, critical, lineLength } = plan();
const events = calendar(p.year);
const areas = { room:'二楼茶室', garden:'天井', lower:'楼下' };
const rank = x => Object.keys(areas).indexOf(x.layer);
const grouping = [...zones].filter(z=>areas[z.layer]).sort((a,b)=>rank(a)-rank(b));
const structures = zones.filter(z=>!areas[z.layer]);
const structureNames={shell:'建筑外壳',frame:'茶室建筑'};
const lastZone = 11+grouping.length;
const endSummary = lastZone+2+(structures.length?structures.length+3:0);
const lastItem = 6+items.length;
const totalFaces = items.reduce((sum,x)=>sum+x.faces,0);
assert.equal(room+gardenLower,items.length,'陈设分组数与清单不符');

const wb = Workbook.create();
const titles = ['分区统计','逐件清单','铜钉坐标','二十四节气'];
const [overview,inventory,spikes,almanac] = titles.map(t=>wb.worksheets.add(t));
const ink='#213D39', bronze='#8D4D27', subtle='#536864', light='#E6F0EB', sand='#F6EBDD';
const font = (color=ink,bold=false,size=10,italic=false) => ({name:'Helvetica Neue',size,color,bold,italic});
const rng=(sheet,addr)=>sheet.getRange(addr);
const put=(sheet,addr,x)=>{rng(sheet,addr).values=[[x]]};
const rule = {style:'thin',color:'#B3C8BF'};
const mm=x=>1000*x;
const pinID=x=>'P'+String(x.id).padStart(2,'0');
const coords='#,##0.000';
const signed='+0.000;-0.000;0.000';
const count='#,##0';
const dateFmt='yyyy-mm-dd', timeFmt='hh:mm:ss';
const base = (sheet,title,widths,n) => {
  const end = String.fromCharCode(65+widths.length);
  sheet.showGridLines=false;
  rng(sheet,'A1').format.columnWidth=2;
  rng(sheet,'A1').format.rowHeight=8;
  const main = rng(sheet,`B2:${end}${n}`);
  main.format.font=font();
  main.format.verticalAlignment='center';
  main.format.rowHeight=19;
  widths.forEach((px,i)=>{sheet.getCell(0,i+1).format.columnWidthPx=px});
  put(sheet,'B2',title);
  put(sheet,'B3',sheet.name);
  const titleRow=rng(sheet,`B2:${end}2`);
  titleRow.format.font=font(ink,true,14);
  titleRow.format.rowHeight=28;
  titleRow.format.borders={bottom:rule};
  rng(sheet,'B3').format.font=font(bronze,true);
  rng(sheet,'B4').format.rowHeight=6;
};
function note(sheet,r,words,warning=false) {
  const cell=rng(sheet,'B'+r);
  cell.values=[[words]];
  cell.format.font=warning?font('#992F1D',true):font(subtle,false,10,true);
}
function header(sheet,addr,labels){
  const row=rng(sheet,addr);
  row.values=[labels];
  row.format.fill=light;
  row.format.font=font(ink,true);
  row.format.horizontalAlignment='center';
  row.format.rowHeight=25;
  const jump=rng(sheet,'A'+addr.match(/\d+/)[0]);
  jump.values=[['x']]; jump.format.font=font('#BCCBC5');
}
function table(sheet,name,address,labels,records){
  const block=rng(sheet,address);
  block.values=[labels,...records];
  const t=sheet.tables.add(address,true,name);
  t.style='TableStyleLight1'; t.showFilterButton=true;
  const [a,b]=address.split(':');
  const r=Number(a.slice(1));
  header(sheet,a+':'+b[0]+r,labels);
  for(let row=r+1;row<=Number(b.slice(1));row+=2)rng(sheet,`B${row}:${b[0]}${row}`).format.fill='#F4F8F5';
  sheet.freezePanes.freezeRows(r);
}
function numeric(sheet,addr,pattern){
  const r=rng(sheet,addr);
  r.format.horizontalAlignment='right';
  r.setNumberFormat(pattern);
}
const visualWidth=text=>Array.from(String(text)).reduce((v,c)=>v+(/[^\x00-\x7f]/u.test(c)?15:8),0);
const width=(arr,min)=>Math.max(min,...arr.map(x=>visualWidth(x)+26));

// Use model coordinates without rounding and preserve item IDs as text.
const itemRows=items.map(i=>[String(i.id),i.name,areas[i.layer],i.zone,String(i.support??''),i.faces,...i.bounds]);
base(inventory,'苏州老宅陈设明细',[
  width(itemRows.map(x=>x[0]),100),width(itemRows.map(x=>x[1]),206),116,
  width(itemRows.map(x=>x[3]),142),width(itemRows.map(x=>x[4]),135),119,...Array(6).fill(115)
],lastItem);
note(inventory,5,'每行一件。包围盒以二楼茶室西南角地面为原点，X 向东，Y 向北，Z 向上。单位为米。');
table(inventory,'Furnishings','B6:M'+lastItem,[
  '编号','名称','区域','分区','支承或挂接','三角面数','X 最小 (m)','Y 最小 (m)','Z 最小 (m)','X 最大 (m)','Y 最大 (m)','Z 最大 (m)'
],itemRows);
rng(inventory,'B7:B'+lastItem).setNumberFormat('@');
rng(inventory,'C7:C'+lastItem).format.font=font(ink,true);
numeric(inventory,'G7:G'+lastItem,count);
numeric(inventory,'H7:M'+lastItem,'0.0000');

// Summary formulas group by both layer and zone, so duplicate zone names stay separate.
base(overview,'苏州老宅陈设与模型面数',[
  167,width(zones.map(g=>g.name),227),139,153,154
],endSummary+errors.length);
header(overview,'B5:F5',['区域','最低件数','模型件数','陈设面数','分区总面数']);
rng(overview,'B6:C8').values=[[areas.room,170],['天井和楼下',60],['合计',null]];
rng(overview,'C8:F8').formulas=[['=SUM(C6:C7)','=SUM(D6:D7)','=SUM(E6:E7)','=SUM(F6:F7)']];
numeric(overview,'C6:F8',count);
rng(overview,'B8:F8').format.fill=sand;
rng(overview,'B8:F8').format.font=font(bronze,true);
rng(overview,'D6:D7').format.font=font(ink,true);
rng(overview,'D6:D7').conditionalFormats.addCustom('=D6<C6',{fill:'#FCE4DE',font:{color:'#9C2D22',bold:true}});
note(overview,10,'件数只计算单件陈设。分区总面数含该区的其他构件，按三角面统计。建筑独立分区另计。');
header(overview,'B11:F11',['区域','分区','模型件数','陈设面数','分区总面数']);
rng(overview,'B12:C'+lastZone).values=grouping.map(g=>[areas[g.layer],g.name]);
rng(overview,'F12:F'+lastZone).values=grouping.map(g=>[g.faces]);
const source=col=>`'逐件清单'!$${col}$7:$${col}$${lastItem}`;
rng(overview,'D12:E'+lastZone).formulas=grouping.map((g,i)=>{
  const pair=`${source('D')},$B${i+12},${source('E')},$C${i+12}`;
  return [`=COUNTIFS(${pair})`,`=SUMIFS(${source('G')},${pair})`];
});
numeric(overview,'D12:F'+lastZone,count);
grouping.forEach((g,i)=>{
  if(i&&g.layer!==grouping[i-1].layer)rng(overview,`B${i+12}:F${i+12}`).format.borders={top:rule};
  if(i%2===0)rng(overview,`B${i+12}:F${i+12}`).format.fill='#F5F8F6';
});
rng(overview,'D6:F7').formulas=['=','<>'].map(k=>['D','E','F'].map(c=>
  `=SUMIFS(${c}$12:${c}$${lastZone},$B$12:$B$${lastZone},${k==='='?'$B6':'"<>"&$B6'})`));
if(structures.length){
  const start=lastZone+2, end=start+structures.length;
  header(overview,`B${start}:D${start}`,['建筑类别','独立分区','三角面数']);
  rng(overview,`B${start+1}:D${end}`).values=structures.map(z=>[structureNames[z.layer]??z.layer,z.name,z.faces]);
  put(overview,'B'+(end+1),'独立分区合计');
  rng(overview,'D'+(end+1)).formulas=[[`=SUM(D${start+1}:D${end})`]];
  rng(overview,`B${end+1}:D${end+1}`).format.fill=sand;
  rng(overview,`B${end+1}:D${end+1}`).format.font=font(bronze,true);
  numeric(overview,`D${start+1}:D${end+1}`,count);
}
if(errors.length)errors.forEach((e,i)=>note(overview,endSummary+i,e,true));

// One row per term. Both almanac times use China Standard Time, independent of local timezone.
const termRows=events.map(term=>{
  const pin=pins.find(q=>q.names.includes(term.name));
  const side=pin.names.indexOf(term.name), deviation=pin.deviations[side];
  assert.equal(term.date,deviation.date);
  const localSerial=25569+(term.t+8*3600000)/86400000;
  return [term.name,Math.floor(localSerial),localSerial%1,deviation.noon/1440,term.lon,pinID(pin),
    side===0?'西侧':'东侧',...deviation.xyz.map(mm),mm(deviation.delta)];
});
base(almanac,`${p.year} 年苏州节气与正午落点`,[98,137,122,144,126,94,102,129,129,129,117],31);
note(almanac,5,'交节时刻和真太阳时正午均用北京时间（UTC+8）。落点取交节当日正午的光斑中心。');
note(almanac,6,'偏差为正午落点沿铜线距 O 点的距离减去理论钉距。正值偏北，负值偏南。');
table(almanac,'SolarTerms','B7:L31',['节气','交节日期','交节时刻','真太阳时正午','太阳黄经 (°)','钉号','刻字位置','正午 X (mm)','正午 Y (mm)','正午 Z (mm)','偏差 (mm)'],termRows);
numeric(almanac,'C8:C31',dateFmt);
numeric(almanac,'D8:E31',timeFmt);
numeric(almanac,'F8:F31','0');
rng(almanac,'G8:H31').format.horizontalAlignment='center';
numeric(almanac,'I8:K31',coords);
numeric(almanac,'L8:L31',signed);
rng(almanac,'B8:B31').format.font=font(ink,true);
rng(almanac,'L8:L31').format.font=font(bronze,true);

// The two engraving columns index the actual noon offsets by term, even after table sorts.
const pinRows=pins.map(q=>[pinID(q),q.names[0],q.names[1]??null,...q.xyz.map(mm),mm(q.s),null,null,...q.size.map(mm),q.dec,q.face,q.blocked?'桁条挡光':'无遮挡']);
base(spikes,'苏州老宅茶室铜钉放样基准',[104,101,101,126,126,103,134,136,136,130,130,137,96,116],26+warnings.length);
note(spikes,5,`默认方案采用 ${p.lat}°N、${p.lon}°E，孔心垂点 O 为（${Math.round(mm(O[0]))}，${Math.round(mm(O[1]))}，0）mm。孔高 ${mm(p.h)} mm，孔径 ${p.diam} mm，钉帽直径 26 mm。`);
note(spikes,6,'二楼茶室西南角地面为原点，X 向东，Y 向北，Z 向上。面向正北，左侧为西，右侧为东。');
note(spikes,7,`钉心按理论赤纬定位。西、东偏差分别对应两侧刻字在 ${p.year} 年节气当日真太阳时正午的偏移，正值偏北，负值偏南。`);
table(spikes,'PinSetout','B8:O21',[
  '钉号','西侧刻字','东侧刻字','X (mm)','Y (mm)','Z (mm)','沿线距 O (mm)','西侧偏差 (mm)','东侧偏差 (mm)','光斑宽 (mm)','光斑长 (mm)','理论赤纬 (°)','受光面','桁条遮挡'
],pinRows);
const linked=(c,r)=>`INDEX('二十四节气'!$L$8:$L$31,MATCH(${c}${r},'二十四节气'!$B$8:$B$31,0))`;
rng(spikes,'I9:J21').formulas=pins.map((q,i)=>[`=${linked('C',i+9)}`,`=IF(D${i+9}="","",${linked('D',i+9)})`]);
numeric(spikes,'E9:H21',coords);
numeric(spikes,'I9:J21',signed);
numeric(spikes,'K9:L21',coords);
numeric(spikes,'M9:M21','0.000000');
rng(spikes,'N9:O21').format.horizontalAlignment='center';
rng(spikes,'B9:B21').format.font=font(ink,true);
rng(spikes,'I9:J21').format.font=font(bronze,true);
note(spikes,23,`铜线长 ${mm(lineLength).toFixed(1)} mm。冬至光斑远端距北墙 ${mm(gap).toFixed(1)} mm，临界孔高 ${mm(critical).toFixed(1)} mm。`);
note(spikes,24,'本表按默认尺寸计算。现场复核孔位、朝向和屋架后，请以页面中按实测参数重新导出的放样图为准。');
warnings.forEach((w,i)=>note(spikes,i+25,w,true));

wb.recalculate();
await (await SpreadsheetFile.exportXlsx(wb)).save(generated);

// The following tests read the exact saved workbook. No Excel file is changed by validation.
const book=await SpreadsheetFile.importXlsx(await FileBlob.load(generated));
const tabs=titles.map((title,i)=>{
  const tab=book.worksheets.getItemAt(i);
  assert.equal(tab.name,title); return tab;
});
const [s0,s1,s2,s3]=tabs;
assert.equal(book.worksheets.getActiveWorksheet().name,titles[0]);
const rollup=rng(s0,'D6:E8').values;
assert.deepEqual(rollup.map(row=>row[0]),[room,gardenLower,items.length]);
assert.equal(rollup[2][1],totalFaces);
assert.deepEqual(rng(s0,'D12:F'+lastZone).values,grouping.map(x=>
  [x.count,items.filter(it=>it.layer===x.layer&&it.zone===x.name).reduce((n,it)=>n+it.faces,0),x.faces]));
assert.equal(rng(s0,'F8').values[0][0],grouping.reduce((sum,x)=>sum+x.faces,0));
assert.ok(rng(s0,'D12:E'+lastZone).formulas.every(line=>line.every(f=>f.includes('IFS('))));
assert.deepEqual(rng(s1,'B7:G'+lastItem).values,itemRows.map(r=>r.slice(0,6)));
assert.equal(s1.tables.items[0].name,'Furnishings');
const close=(x,y)=>assert.ok(typeof x==='number'&&Math.abs(x-y)<1e-7,`数值不匹配 ${x} / ${y}`);
const lookup=rng(s2,'I9:J21');
assert.ok(lookup.formulas.every(row=>row.every(f=>f.includes('MATCH('))));
rng(s2,'B9:O21').values.forEach((r,i)=>{
  assert.equal(r[0],pinID(pins[i]));
  pins[i].xyz.forEach((x,j)=>close(r[3+j],mm(x)));
  pins[i].deviations.forEach((d,j)=>close(r[7+j],mm(d.delta)));
});
rng(s3,'B8:L31').values.forEach((r,i)=>{
  const wanted=termRows[i];
  wanted.forEach((v,j)=>typeof v==='number'?close(r[j],v):assert.equal(r[j],v));
});
const scan=await book.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!',options:{useRegex:true,maxResults:4},maxChars:450});
const zipped=unzipSync(await fs.readFile(generated));
const order=['sheetViews','cols','sheetData','conditionalFormatting','dataValidations','hyperlinks','printOptions','pageMargins','pageSetup','drawing','tableParts'];
const panes=tabs.map((s,i)=>{
  const xml=strFromU8(zipped[`xl/worksheets/sheet${i+1}.xml`]).replace(/<(\/?)\w+:/g,'<$1');
  assert.doesNotMatch(xml,/\bt="e"/);
  let prev=-1;
  for(const tag of order){
    const tags=Array.from(xml.matchAll(new RegExp('<'+tag+'\\b','g')));
    if(tags.length){assert.ok(tags[0].index>prev,'工作表元素顺序错误 '+tag);prev=tags.at(-1).index;}
    if(tag!=='conditionalFormatting')assert.ok(tags.length<=1);
  }
  const p=xml.match(/<pane\b[^>]*>/g)??[];
  assert.ok(p.length<=1);
  return p[0]??null;
});
const previewRanges=[`A1:F${endSummary}`,'A1:M15','A1:O25','A1:L31'];
for(const [i,sheetName] of titles.entries()){
  const shot=await book.render({sheetName,range:previewRanges[i],scale:1,format:'png'});
  await fs.writeFile(path.join(here,`preview-${i}.png`),new Uint8Array(await shot.arrayBuffer()));
}
// A live count and a two-way engraving lookup must continue to respond to edits.
const g=grouping.find(z=>z.layer===items[0].layer&&z.name===items[0].zone);
const zoneCell=rng(s0,'E'+(grouping.indexOf(g)+12)), baseline=zoneCell.values[0][0];
put(s1,'G7',items[0].faces+13);
put(s3,'L8',321);
book.recalculate();
assert.equal(rng(s0,'E8').values[0][0],totalFaces+13);
assert.equal(zoneCell.values[0][0],baseline+13);
const first=pins.findIndex(q=>q.names.includes(events[0].name));
assert.equal(rng(s2,'I'+(9+first)).values[0][0],321);
await fs.mkdir(path.dirname(dst),{recursive:true});
await fs.copyFile(generated,dst);
console.log(JSON.stringify({dst,room,gardenLower,totalFaces,items:items.length,zones:grouping.length,pins:pins.length,terms:events.length,errors:errors.length,scan:scan.ndjson,panes},null,2));
