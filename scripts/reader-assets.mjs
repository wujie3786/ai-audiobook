import {build} from 'esbuild';
import {copyFile,readdir} from 'node:fs/promises';
await build({entryPoints:['lib/unpack.mjs','lib/narrate.mjs'],format:'esm',bundle:true,minify:true,outdir:'dist'});
const path='node_modules/onnxruntime-web/dist/';
for(const name of await readdir(path))if(/^ort-wasm.*(?:wasm|\.mjs)$/.test(name))await copyFile(path+name,'dist/'+name);
