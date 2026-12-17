import {build} from 'esbuild';
await build({stdin:{contents:"import './sun.test.mjs';import './drawing.test.mjs';",resolveDir:process.cwd()},outfile:'../outputs/复核与复拍/verify.cjs',bundle:true,platform:'node',format:'cjs',charset:'utf8',legalComments:'inline'});
