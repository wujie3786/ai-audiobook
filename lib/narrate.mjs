import {KokoroTTS} from 'kokoro-js';
import {env} from '@huggingface/transformers';
env.allowLocalModels=false;
env.backends.onnx.wasm.numThreads=1;
env.backends.onnx.wasm.wasmPaths=new URL('/',self.location).href;
let engine, gpu=false;
function progress_callback(info){if(info.status==='progress' && info.file.endsWith('.onnx'))self.postMessage({progress:info.progress})}
async function load(device){
 gpu=device==='webgpu';
 engine=await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device,progress_callback});
}
async function generate(text){
 if(!engine)await load(navigator.gpu&&await navigator.gpu.requestAdapter().catch(()=>null)?'webgpu':'wasm');
 const {audio,sampling_rate}=await engine.generate(text,{voice:'af_heart'});
 self.postMessage({audio,rate:sampling_rate});
}
self.onmessage=async({data})=>{
 try{try{await generate(data)}catch(e){if(!gpu)throw e;await load('wasm');await generate(data)}}catch{self.postMessage({error:engine?'synthesis':'load'})}
};
