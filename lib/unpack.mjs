import {unzipSync,strFromU8} from 'fflate';
self.onmessage=({data})=>{
 try{
  let total=0,count=0;
  const files=unzipSync(new Uint8Array(data),{filter(entry){
   if(++count>30000) throw Error();
   if(!/\.(?:html?|xhtml|xml|opf|ncx|xht)$/i.test(entry.name))return false;
   if((total+=entry.originalSize)>48000000||entry.originalSize>12000000)throw Error();
   return true;
  }});
  self.postMessage(Object.entries(files).map(([name,bytes])=>[name,strFromU8(bytes)]));
 }catch{self.postMessage(null)}
};
