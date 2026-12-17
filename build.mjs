import fs from 'node:fs';
import {build} from 'esbuild';
const dir='../outputs/';
const final=process.argv.includes('deliver');
if(final)fs.mkdirSync(dir+'复核与复拍/',{recursive:true});
for(const minify of (final?[false,true]:[false])){
 const template=fs.readFileSync('index.html','utf8');
 const js=await build({entryPoints:['main.mjs'],bundle:true,write:false,format:'iife',platform:'browser',minify,target:'es2021',charset:'utf8',legalComments:'inline'});
 const code=js.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
 const licenses=['three','three-mesh-bvh','astronomy-engine','fflate'].map(pkg=>{
  const name=fs.readdirSync('./node_modules/'+pkg).find(n=>/^license/i.test(n));
  return pkg+'\n'+(name?fs.readFileSync('node_modules/'+pkg+'/'+name,'utf8'):pkg==='astronomy-engine'?fs.readFileSync('node_modules/astronomy-engine/astronomy.js','utf8').split('*/')[0].slice(2):'');
 }).join('\n');
 const html=template.replace('<!--CODE-->',()=>'<script>\n'+code+'\n</script>\n<!--\n'+licenses.replaceAll('--','- -')+'\n-->');
 const filename=final?dir+'节气光历'+(minify?'':'·未压缩')+'.html':'dev.html';
 fs.writeFileSync(filename,html);console.log(filename,fs.statSync(filename).size);
}
