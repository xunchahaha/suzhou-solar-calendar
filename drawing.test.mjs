import {test} from 'node:test';
import assert from 'node:assert/strict';
import {unzipSync, strFromU8} from 'fflate';
import {clock, plan} from './sun.mjs';
import {drawings} from './drawing.mjs';

const close=(actual,expected,tolerance=.000001)=>{
  assert.ok(Math.abs(actual-expected)<=tolerance,`${actual} ≠ ${expected} (±${tolerance} mm)`);
};
function dxfRecords(dxf) {
  assert.match(dxf,/^[\x20-\x7e\r\n]+$/);
  const lines=dxf.trimEnd().split('\r\n');
  assert.equal(lines.length%2,0);
  const records=[];
  for(let i=0;i<lines.length;i+=2){
    const k=Number(lines[i]), value=lines[i+1];
    assert.ok(Number.isInteger(k));
    if(k===0)records.push({type:value});
    else if(k!==999)records.at(-1)[k]=value;
  }
  assert.equal(records.at(-1).type,'EOF');
  assert.equal(records[0][1],'AC1009');
  const layers=records.filter(r=>r.type==='LAYER').map(r=>r[2]);
  for(const r of records){
    if(r[8])assert.ok(layers.includes(r[8]));
  }
  return records;
}
function geometry(scheme,expected) {
  const output=drawings(scheme);
  const {svg,dxf}=output;
  const [_,w,h,vw,vh]=svg.match(/width="(\d+)mm" height="(\d+)mm" viewBox="[^"]*? (\d+) (\d+)"/);
  assert.equal(w,vw);
  assert.equal(h,vh);
  assert.match(svg,/id="scale-100mm"[^>]*width="100" height="100"/);
  const records=dxfRecords(dxf);
  const circles=records.filter(r=>r.type==='CIRCLE');
  const marks=[...svg.matchAll(/<g transform="translate\(([^ ]+) ([^)]+)\) rotate\(([^)]+)\)" id="(P\d+)"[^>]*>([\s\S]*?)<\/g>/g)];
  assert.equal(circles.length,expected.length);
  assert.equal(marks.filter(g=>g[5].includes('<circle')).length,expected.length);
  for(const [i,pin] of expected.entries()){
    const [x,y,z]=pin.xyz.map(v=>v*1000);
    const displayY=pin.face==='北墙'?y+z:y;
    const a=circles[i];
    assert.equal(a[8],pin.face==='地面'?'PIN_FLOOR':'PIN_WALL');
    close(+a[10],x);
    close(+a[20],displayY);
    assert.equal(+a[30],0);
    assert.equal(+a[40],13);
    const mark=marks.find(g=>g[4]==='P'+String(pin.id).padStart(2,'0'));
    close(+mark[1],x);
    close(-mark[2],displayY);
    close(+mark[3],pin.face==='地面'?scheme.p.angle:0);
    assert.match(mark[5],/<circle cx="0" cy="0" r="13"/);
    assert.match(mark[5],new RegExp('Y '+y.toFixed(2)+' +Z '+z.toFixed(2)));
    for(const name of pin.names) for(const char of name) assert.ok(mark[5].includes('>'+char+'</text>'));
  }
  return {output,records};
}

const base=plan();
const initial=geometry(base,base.pins).output;
test('默认 SVG 原寸、DXF R12 实尺寸与独立算得的夏至及冬至坐标一致',()=>{
  assert.equal((initial.svg.match(/<circle /g)||[]).length,13);
  const circles=dxfRecords(initial.dxf).filter(r=>r.type==='CIRCLE');
  for(const [i,dec] of [[0,23.439291111],[12,-23.439291111]]){
    close(+circles[i][10],2000);
    close(+circles[i][20],750+3550*Math.tan((31.31-dec)*Math.PI/180));
  }
});
test('CSV 带 BOM，13 组西东刻名、24 个正午与沿线带符号偏差均能回读',()=>{
  assert.equal(initial.csv.charCodeAt(0),0xfeff);
  const [headers,...rows]=initial.csv.slice(1).trimEnd().split('\r\n').map(r=>r.split(','));
  assert.equal(rows.length,13);
  assert.equal(new Set(rows.flatMap(r=>r.slice(1,3)).filter(Boolean)).size,24);
  for (const [i,pin] of base.pins.entries()){
    const r=rows[i];
    assert.equal(r.length,headers.length);
    assert.deepEqual(r.slice(1,3),[pin.names[0],pin.names[1]||'']);
    for(const [j,v] of [...pin.xyz,pin.s,...pin.size].entries()) close(+r[j+5],v*1000,.00051);
    for(const [j,dev] of pin.deviations.entries()){
      close(+r[12+j],dev.delta*1000,.00051);
      assert.equal(r[14+3*j],dev.date);
      assert.equal(r[15+3*j],clock(dev.noon));
    }
  }
});
test('XLSX 三表分别保存数值坐标、当年 24 节气、放样基准',()=>{
  assert.ok(initial.xlsx instanceof Uint8Array);
  const files=unzipSync(initial.xlsx);
  const read=path=>strFromU8(files['xl/'+path+'.xml']);
  const wb=read('workbook');
  assert.match(wb,/铜钉坐标.*正午偏差.*放样基准/);
  const a=read('worksheets/sheet1'), b=read('worksheets/sheet2'), c=read('worksheets/sheet3');
  assert.equal((a.match(/<row /g)||[]).length,16);
  assert.match(a,/<c r="F4" s="\d+"><v>2000<\/v>/);
  assert.equal((b.match(/<row /g)||[]).length,27);
  assert.match(b,/小寒/);
  assert.match(c,/西南角/);
  assert.match(c,/临界孔高/);
});
test('南偏东时按实际 X 定位，开启北墙折线只在图上展开，坐标表保留房间 XYZ',()=>{
  const s=plan({h:4.3,fold:true,angle:9});
  const {output,records}=geometry(s,s.pins);
  const axis=records.filter(r=>r[8]==='COPPER');
  assert.equal(axis.length,2);
  const x=2000+(6000-s.O[1]*1000)*Math.tan(9*Math.PI/180);
  close(+axis[1][10],x);close(+axis[1][11],x);
  close(+axis[1][20],6000);close(+axis[1][21],6000+1000*s.pins.at(-1).xyz[2]);
  const last=output.csv.trimEnd().split('\r\n').at(-1).split(',');
  assert.equal(last[3],'北墙');
  assert.equal(+last[6],6000);
  close(+last[7],+axis[1][21]-6000,.00051);
  assert.match(output.svg,/北墙展开/);
});
test('未启用上墙与桁条遮挡分开标注，禁钉点不出钉帽圆',()=>{
  const s=plan({h:3.8,fold:false});
  const {output,records}=geometry(s,s.pins.filter(a=>a.face==='地面'&&!a.blocked));
  assert.match(output.csv,/未启用上墙、桁条挡光/);
  assert.match(output.svg,/上墙关闭/);
  assert.match(output.dxf,/FOLD OFF/);
  assert.match(output.dxf,/PURLIN/);
  assert.equal(records.filter(r=>r[8]==='COPPER').length,1);
});
test('偏转先截于侧墙，开启折线亦禁止误用侧墙高度',()=>{
  const s=plan({angle:11,x:3.8,fold:true});
  const {output,records}=geometry(s,s.pins.filter(a=>a.face==='地面'));
  assert.match(output.svg,/东墙截断/);
  assert.match(output.csv,/禁钉 · 侧墙越界/);
  assert.match(output.dxf,/SIDE WALL/);
  const axis=records.filter(r=>r[8]==='COPPER');
  assert.equal(axis.length,1);
  close(+axis[0][11],4000);
});
test('钉心贴墙脚导致钉帽跨界时也不出施工圆',()=>{
  const h=(6000+3200*3000/1400)/(3000/1400+Math.tan((31.31+23.439291111)*Math.PI/180))/1000-.001;
  const s=plan({h});
  const {output}=geometry(s,s.pins.slice(0,12));
  assert.match(output.svg,/钉帽越界/);
  assert.match(output.dxf,/OUT OF BOUNDS/);
});
test('楼梯洞口内只保留理论坐标，不生成可落钉的施工圆',()=>{
 const p=plan({x:3.111}),d=drawings(p),r=dxfRecords(d.dxf);
 const count=p.pins.filter(q=>q.valid).length;
 assert.ok(count<13);
 assert.equal(r.filter(q=>q.type==='CIRCLE'&&q[40]==='13').length,count);
 assert.equal((d.svg.match(/<circle /g)||[]).length,count);
 assert.ok(d.csv.includes('禁钉 · 楼梯洞口'));
});
