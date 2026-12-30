// Keep the library's model loader and progress events, but serve every
// Kokoro request from this build's pinned assets, not a third-party host.
const base='/voice/1939ad2a8e416c0acfeecc08a694d14ef25f2231/';
const localFetch=self.fetch.bind(self);
self.fetch=async(input,options)=>{
 const url=new URL(input instanceof Request?input.url:String(input),self.location.href);
 if(url.hostname!=='huggingface.co') return localFetch(input,options);
 const file=url.pathname.split('/').pop();
 if(file==='model_quantized.onnx'){
  let received=0, last=0;
  const parts=await Promise.all(Array.from({length:5},async(_,i)=>{
   const response=await localFetch(base+'part'+i+'.bin');
   if(!response.ok)throw Error('Voice download failed');
   const reader=response.body.getReader(), chunks=[];
   while(true){
    const {done,value}=await reader.read();if(done)break;
    chunks.push(value);received+=value.byteLength;
    const percent=Math.floor(received*100/92361116);
    if(percent>last)self.postMessage({progress:last=percent});
   }
   return new Blob(chunks);
  }));
  const blob=new Blob(parts,{type:'application/octet-stream'});
  if(blob.size!==92361116)throw Error('Incomplete voice download');
  return new Response(blob,{headers:{'Content-Length':String(blob.size)}});
 }
 if(['config.json','tokenizer.json','tokenizer_config.json','af_heart.bin'].includes(file))return localFetch(base+file,options);
 throw Error('Unexpected voice resource');
};
import {KokoroTTS} from 'kokoro-js';
import {env} from '@huggingface/transformers';
env.allowLocalModels=false;
env.backends.onnx.wasm.numThreads=1;
env.backends.onnx.wasm.wasmPaths=new URL('/',self.location).href;
let engine, gpu=false, loading;
async function load(device){
 gpu=device==='webgpu';
 const job=KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device});
 loading=job.catch(()=>{loading=undefined});
 engine=await job;
}
async function ensure(){
 if(engine)return;
 if(loading){await loading;return}
 await load(navigator.gpu&&await navigator.gpu.requestAdapter().catch(()=>null)?'webgpu':'wasm');
}
self.onmessage=async({data})=>{
 const warm=!!(data&&typeof data==='object'&&data.warm);
 const text=typeof data==='string'?data:(data&&data.text);
 const say=async()=>{const {audio,sampling_rate}=await engine.generate(text,{voice:'af_heart'});self.postMessage({audio,rate:sampling_rate})};
 try{
  await ensure();
  if(warm){self.postMessage({warm:1});return}
  await say();
 }catch(e){
  try{if(!gpu)throw e;await load('wasm');if(warm){self.postMessage({warm:1});return}await say()}catch{self.postMessage({error:engine?'synthesis':'load'})}
 }
};
