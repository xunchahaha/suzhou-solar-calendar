import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import fs from 'node:fs';
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--force-high-performance-gpu','--disable-background-timer-throttling']});
try{
const page=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1,offline:true});
page.on('pageerror',e=>console.error(e.stack));
await page.goto(pathToFileURL('../outputs/节气光历.html').href);
await page.waitForFunction(()=>window.ready);
const res=await page.evaluate(()=>{const a=lightCalendar,gl=a.engine.renderer.getContext();return {
 renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
 browser:navigator.userAgent,screen:[gl.drawingBufferWidth,gl.drawingBufferHeight],date:a.get().date,noon:a.get().minute,results:[]}});
for(const view of ['全貌','茶席']){
 for(const mode of ['静止带动态光尘','连续转动']){
 const r=await page.evaluate(async([view,mode])=>{
   const a=lightCalendar,cam=a.camera3d,ctrl=a.controls;
   a.camera(view);
   const offset=cam.position.clone().sub(ctrl.target),axis=cam.up.clone();
   const go=mode==='连续转动',gaps=[];
   const el=performance.now();
   let t0,n,last;
   await new Promise(done=>{
    const tick=t=>{
     if(go){
       cam.position.copy(ctrl.target).add(offset.clone().applyAxisAngle(axis,.128*Math.sin((t-el)*.00167)));
       ctrl.update();
     }
     if(t-el>=900){
       if(!t0){t0=t;n=a.frames()}else gaps.push(t-last);
       last=t;if(t-t0>=5200){done();return}
     }
     requestAnimationFrame(tick)
    };
    requestAnimationFrame(tick)
   });
   const dt=last-t0,count=a.frames()-n;
   return {view,mode,ms:+dt.toFixed(1),frames:count,fps:+(count*1000/dt).toFixed(2),p95ms:+gaps.sort((a,b)=>a-b)[Math.floor(.95*gaps.length)].toFixed(2)}
 },[view,mode]);
 console.log(r);res.results.push(r)
 }
}
console.log(res.renderer);fs.writeFileSync('performance.json',JSON.stringify(res,null,2));
}finally{await b.close()}
