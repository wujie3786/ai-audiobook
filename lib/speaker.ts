// Keep just the current sentence and one lookahead. Only advance on audible completion.
export class Speaker {
 private context?: AudioContext;
 private node?: AudioBufferSourceNode;
 private worker?: Worker;
 private token=0;
 private queue:Promise<unknown>=Promise.resolve();
 private current?:SpeechSynthesisUtterance;
 private cache=new Map<string,AudioBuffer>();
 stop(){
  this.token++;
  if(this.current){speechSynthesis.cancel();this.current=undefined}
  this.node?.stop();this.node=undefined;
 }
 dispose(){this.stop();this.context?.close().catch(()=>{});this.worker?.terminate()}
 private async render(text:string,token:number,progress:(n:number)=>void){
  const existing=this.cache.get(text);if(existing)return existing;
  return new Promise<AudioBuffer>((resolve,reject)=>{
   const w=this.worker??=new Worker('/narrate.js',{type:'module'});
   const fail=(reason:string)=>{clearTimeout(timer);reject(Error(reason))};
   const lost=()=>{w.terminate();this.worker=undefined;fail('load')};
   const timer=setTimeout(lost,180000);
   w.onerror=lost;
   w.onmessage=({data})=>{
    if(data.progress!==undefined){progress(Math.floor(data.progress));return}
    if(data.warm!==undefined)return;
    if(data.error){fail(data.error);return}
    clearTimeout(timer);
    try{
     const b=new AudioBuffer({numberOfChannels:1,length:data.audio.length,sampleRate:data.rate});
     b.getChannelData(0).set(data.audio);
     if(this.cache.size>=2)this.cache.delete(this.cache.keys().next().value!);
     this.cache.set(text,b);resolve(b);
    }catch{fail('synthesis')}
   };
   w.postMessage(text);
  });
 }
 private localVoice(){return window.speechSynthesis?.getVoices().find(v=>v.localService&&/^en(-|_|$)/i.test(v.lang))}
 async prime(text:string,url:string){
  try{
   this.context??=new AudioContext();
   const bytes=await fetch(url).then(r=>{if(!r.ok)throw Error('miss');return r.arrayBuffer()});
   this.cache.set(text,await this.context.decodeAudioData(bytes));
  }catch{}
 }
 warm(){
  if(this.localVoice())return;
  this.queue=this.queue.then(()=>new Promise<void>(resolve=>{
   const w=this.worker??=new Worker('/narrate.js',{type:'module'});
   const timer=setTimeout(resolve,180000);
   w.onmessage=({data})=>{if(data.warm===undefined&&data.error===undefined)return;clearTimeout(timer);resolve()};
   w.postMessage({warm:true});
  })).catch(()=>{});
 }
 play(lines:string[],from:number,rate:number,playing:(i:number)=>void,progress:(n:number)=>void,done:()=>void,error:(code:string)=>void){
  this.stop();const token=this.token;
  const alive=()=>token===this.token;
  const fail=(code:string)=>{if(alive()){this.stop();error(code)}};
  const voice=this.localVoice();
  if(voice){
   const say=(index:number)=>{
    if(!alive())return;
    if(index===lines.length){done();return}
    const u=this.current=new SpeechSynthesisUtterance(lines[index]);u.voice=voice;u.lang=voice.lang;u.rate=rate;
    const timeout=setTimeout(()=>fail('synthesis'),12000);
    u.onstart=()=>{clearTimeout(timeout);if(alive())playing(index)};
    u.onend=()=>{clearTimeout(timeout);say(index+1)};
    u.onerror=()=>{clearTimeout(timeout);fail('synthesis')};
    speechSynthesis.speak(u);
   };say(from);return;
  }
  const speak=(i:number)=>{
   if(!alive())return;
   if(i===lines.length){done();return}
   const launch=(buffer:AudioBuffer)=>{
    if(!alive())return;
    const node=this.node=this.context!.createBufferSource();node.buffer=buffer;node.playbackRate.value=rate;
    node.connect(this.context!.destination);node.onended=()=>{node.disconnect();speak(i+1)};node.start();playing(i);
   };
   const cached=this.cache.get(lines[i]);
   if(cached){
    launch(cached);
    if(lines[i+1])this.queue=this.queue.then(()=>this.render(lines[i+1],token,()=>{}).catch(()=>{}));
    return;
   }
   this.queue=this.queue.then(async()=>{
    if(!alive())return;
    const buffer=await this.render(lines[i],token,progress);
    launch(buffer);
    if(lines[i+1])await this.render(lines[i+1],token,()=>{}).catch(()=>{});
   }).catch(e=>fail(e.message));
  };
  try{this.context??=new AudioContext();this.context.resume().catch(()=>{});speak(from)}catch{fail('synthesis')}
 }
}
