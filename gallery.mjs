import fs from 'node:fs';
const dir='../outputs/';
const records=JSON.parse(fs.readFileSync(dir+'review/拍摄条件.json')).frames;
const labels=['立冬 · 初见','东剖全貌','二楼茶室','南天井','铜线','回望光孔','立春与立冬','茶席','知时斋','书画案','博古架','侧光','望砖与椽子','自院望窗','瓦当与滴水','夏至近端','夏至窗影','冬至折墙','入夜','春分 · 斑落酥饼碟','夏日枫叶','冬日枫枝'];
const sections={0:'一　全貌与光历',7:'二　坐进茶室',13:'三　门窗檐下',15:'四　日移与四时'};
let h='';
for(const [i,r] of records.entries()){
 const png='review/'+r.file;
 const time=r.file.startsWith('18')?'20:00':r.file.startsWith('19')?'13:05':'noon';
 const query=new URLSearchParams({cam:r.camera,date:r.date,time,h:r.h,fold:r.fold?'1':'0',ui:i===0||i===17?'1':'0',panel:i===17?'1':'0',still:'2.1'});
 if(sections[i])h+='<h2>'+sections[i]+'</h2>';
 h+='<figure><a href="'+png+'"><img width="960" height="540" src="'+png+'" loading="lazy" alt="'+labels[i]+'"></a><figcaption><b>'+labels[i]+'</b><a href="节气光历.html?'+query+'">在模型里看 ↗</a></figcaption><small>'+r.date+'　'+(time==='noon'?'真太阳时正午':time)+'　孔高 '+r.h.toFixed(2)+' m</small></figure>';
}
fs.writeFileSync(dir+'光历图册.html',`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>知时斋 · 光历图册</title><style>
body{background:#f5f1e9;color:#392e23;font:17px/1.7 Georgia,SimSun,'Songti SC',serif;margin:0 auto;padding:6vh 6vw;max-width:1580px}
header{border-bottom:1px solid #ab9e80;padding-bottom:25px}
h1,h2,b{font:normal 36px KaiTi,STKaiti,serif;letter-spacing:.09em}
h1{margin:.35em 0}h2{font-size:24px;grid-column:1/-1;color:#8d422c;margin:2rem 0 .2rem}
b{font-size:21px}header a{float:right;margin-top:5px}
main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:28px}figure{margin:0;padding-bottom:10px;border-bottom:1px solid #d4c8ae}
img{display:block;max-width:100%;width:100%;height:auto;outline:1px solid #b5a38450}figcaption{margin:10px 0 0;display:flex;justify-content:space-between;align-items:center}small{color:#786c59;font-size:14px}
a{font-size:15px;color:#794a2f;text-decoration:none}a:hover{color:#ac2c18;text-decoration:underline}
@media(max-width:720px){main{grid-template-columns:1fr}h1{font-size:26px}header a{float:none}}
</style></head><body><header><a href="节气光历.html">打开光历 ↗</a><h1>知时斋 · 光历图册</h1><small>苏州老宅　/　二楼茶室　　2026 年　　22 帧　　1920 × 1080　　点图片看原图</small></header><main>${h}</main></body></html>`);

