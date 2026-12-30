import {build} from 'esbuild';
import {copyFile,readdir} from 'node:fs/promises';
await build({entryPoints:['lib/unpack.mjs','lib/narrate.mjs'],format:'esm',bundle:true,minify:true,outdir:'dist'});
const path='node_modules/onnxruntime-web/dist/';
for(const name of await readdir(path))if(/^ort-wasm.*(?:wasm|\.mjs)$/.test(name))await copyFile(path+name,'dist/'+name);

import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const rev='1939ad2a8e416c0acfeecc08a694d14ef25f2231';
const hashes={
  "config.json": "df34b4f930b23447cd4dc410fabfb42eb3f24e803e6c3f97d618fb359380a36f",
  "tokenizer.json": "77a02c8e164413299b4b4c403b14f8e0e1c1b727db4d46a09d6327b861060a34",
  "tokenizer_config.json": "be1cb066d6ef6b074b3f15e6a6dd21ac88ff3cdaedf325f0aaed686c70f75d20",
  "voices/af_heart.bin": "d583ccff3cdca2f7fae535cb998ac07e9fcb90f09737b9a41fa2734ec44a8f0b",
  "onnx/model_quantized.onnx": "fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478"
};
const out='dist/voice/'+rev+'/';
await mkdir(out,{recursive:true});
await mkdir('.cache/voice',{recursive:true});
for(const [name,hash] of Object.entries(hashes)){
 const filename=name.split('/').pop();
 const model=name.endsWith('.onnx');
 const cache=model?'.cache/voice.onnx':'.cache/voice/'+filename;
 const valid=buf=>buf&&createHash('sha256').update(buf).digest('hex')===hash;
 let bytes=await readFile(cache).catch(()=>null);
 if(!valid(bytes)){
  execFileSync('curl',['--retry','3','-fsSL','https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/'+rev+'/'+name,'-o',cache]);
  bytes=await readFile(cache);
  if(!valid(bytes))throw Error('Failed integrity check: '+name);
 }
 if(model){
  const size=20_000_000;
  for(let i=0;i*size<bytes.length;i++)await writeFile(out+'part'+i+'.bin',bytes.subarray(i*size,(i+1)*size));
 }else await writeFile(out+filename,bytes);
}
