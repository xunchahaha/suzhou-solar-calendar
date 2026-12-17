import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import fs from 'node:fs';
const modules=process.argv.slice(2);
const names=modules.length?modules:['house','west','east','garden'];
const bundle=await build({stdin:{contents:`
import {kit} from './kit.mjs'; import {plan} from './sun.mjs';import {audit} from './audit.mjs';
${names.map(s=>"import {build as "+s+"} from './"+s+".mjs';").join('\n')}
let k=kit(),p=plan();
${names.map(s=>s+'(k,p);').join('\n')}
window.check=audit(k.root,p,{minimums:${!modules.length}});
`,resolveDir:process.cwd()},write:false,bundle:true});
const browser=await chromium.launch({channel:'chrome',headless:true});try{
const page=await browser.newPage();page.on('pageerror',e=>console.error(e.stack));
await page.addScriptTag({content:bundle.outputFiles[0].text});
const v=await page.evaluate(()=>window.check);
console.log(JSON.stringify(v.zones),v.room,v.gardenLower,v.faces,v.errors.length);console.log(v.errors.join('\n'));
fs.writeFileSync(modules.length?modules.join('-')+'-check.json':'audit.json',JSON.stringify(v,null,2));
}finally{await browser.close()}
