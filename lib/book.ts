export type Book={title:string;chapters:{title:string;lines:string[]}[]; language:string};
export type Place={book:Book;chapter:number;line:number;sample:boolean};
function unpack(data:ArrayBuffer){
 return new Promise<Map<string,string>>((resolve,reject)=>{
  const worker=new Worker('/unpack.js');
  const timeout=setTimeout(()=>{worker.terminate();reject(Error('broken'))},25000);
  function close(){clearTimeout(timeout);worker.terminate()}
  worker.onerror=()=>{close();reject(Error('parser'))};
  worker.onmessage=e=>{close();if(e.data)resolve(new Map(e.data));else reject(Error('broken'))};
  worker.postMessage(data,[data]);
 });
}
const clean=(s?:string|null)=>(s||'').replace(/\s+/g,' ').trim();
const tags=(root:Document|Element,name:string)=>Array.from(root.getElementsByTagNameNS('*',name));
function ref(base:string,href:string){
 const url=new URL(href,'https://epub.invalid/'+base);
 if(url.origin!=='https://epub.invalid')return {path:'',id:''};
 return {path:decodeURIComponent(url.pathname.slice(1)),id:decodeURIComponent(url.hash.slice(1))};
}
function sentences(text:string){
 const parts:string[]=[];
 for(const {segment} of new Intl.Segmenter('en',{granularity:'sentence'}).segment(text)){
  let tail=segment.trim();
  while(tail.length>235){let cut=tail.lastIndexOf(' ',226);if(cut<64)cut=226;parts.push(tail.slice(0,cut));tail=tail.slice(cut).trim()}
  if(tail)parts.push(tail);
 }
 return parts;
}
export async function readBook(file:Blob,name:string):Promise<Book>{
 if(!/\.epub$/i.test(name))throw Error('format');
 const files=await unpack(await file.arrayBuffer());
 function doc(path:string){
  const text=files.get(path);if(!text||/<!ENTITY/i.test(text))throw Error('broken');
  const xml=new DOMParser().parseFromString(text.replace(/&nbsp;/g,' '),'application/xml');
  if(tags(xml,'parsererror').length)throw Error('broken');return xml;
 }
 const pkg=tags(doc('META-INF/container.xml'),'rootfile')[0]?.getAttribute('full-path');if(!pkg)throw Error('broken');
 const opf=doc(pkg),manifest=new Map(tags(opf,'item').map(el=>[el.id,el]));
 const book:Book={title:clean(tags(opf,'title')[0]?.textContent)||name,language:clean(tags(opf,'language')[0]?.textContent),chapters:[]};
 const paths=tags(opf,'itemref').filter(el=>el.getAttribute('linear')!=='no').map(el=>manifest.get(el.getAttribute('idref')||'')).filter(el=>el&&!el.getAttribute('properties')?.includes('nav')).map(el=>ref(pkg,el!.getAttribute('href')||'').path);
 if(files.has('META-INF/encryption.xml')&&tags(doc('META-INF/encryption.xml'),'CipherReference').some(el=>paths.includes(ref('',el.getAttribute('URI')||'').path)))throw Error('locked');
 const toc=new Map<string,{id:string;title:string}[]>();
 for(const item of [...manifest.values()].sort((a,b)=>Number(!!b.getAttribute('properties')?.includes('nav'))-Number(!!a.getAttribute('properties')?.includes('nav')))){
  const modern=item.getAttribute('properties')?.includes('nav');if(!modern&&item.getAttribute('media-type')!=='application/x-dtbncx+xml')continue;
  try{
   const path=ref(pkg,item.getAttribute('href')||'').path,xml=doc(path);
   const nav=tags(xml,'nav').find(el=>el.getAttribute('epub:type')?.includes('toc'))||tags(xml,'nav')[0];
   for(const el of modern?tags(nav||xml,'a'):tags(xml,'navPoint')){
    const href=modern?el.getAttribute('href'):tags(el,'content')[0]?.getAttribute('src');
    const title=clean((modern?el:tags(el,'text')[0])?.textContent);if(!href||!title)continue;
    const dest=ref(path,href);if(!paths.includes(dest.path))continue;
    const arr=toc.get(dest.path)||[];arr.push({id:dest.id,title});toc.set(dest.path,arr);
   }
   if(toc.size)break;
  }catch{/* optional table of contents */}
 }
 for(const path of paths){
  if(!files.has(path))continue;
  const xml=doc(path),body=tags(xml,'body')[0];if(!body)continue;
  for(const el of Array.from(body.querySelectorAll('script,style,iframe,object,embed,svg,nav,noscript,template,[hidden],[aria-hidden="true"],[style]'))){if(!el.hasAttribute('style')||el.matches('script,style,iframe,object,embed,svg,nav,noscript,template,[hidden],[aria-hidden="true"]')||/display\s*:\s*none|visibility\s*:\s*hidden/i.test(el.getAttribute('style')||''))el.remove()}
  const links=toc.get(path)||[],anchors=new Map(links.filter(a=>a.id).map(a=>[a.id,a.title]));
  let title=links.find(a=>!a.id)?.title||clean(body.querySelector('h1,h2,h3')?.textContent)||clean(tags(xml,'title')[0]?.textContent)||String(book.chapters.length+1);
  let buffer='',lines:string[]=[];
  function flush(){const p=clean(buffer);buffer='';if(p)lines.push(...sentences(p))}
  function finish(){flush();if(lines.length)book.chapters.push({title,lines});lines=[]}
  function walk(node:Node){
   if(node.nodeType===3||node.nodeType===4){buffer+=node.nodeValue;return}
   if(!(node instanceof Element))return;
   const block=/^(p|div|section|article|li|td|blockquote|br|h[1-6])$/i.test(node.localName);if(block)flush();
   if(node.id&&anchors.has(node.id)){finish();title=anchors.get(node.id)!}
   node.childNodes.forEach(walk);if(block)flush();
  }
  walk(body);finish();
 }
 if(!book.chapters.length)throw Error('empty');return book;
}
let storage:Promise<IDBDatabase>|undefined;
function open(){return storage??=new Promise<IDBDatabase>((resolve,reject)=>{const job=indexedDB.open('listening',1);job.onupgradeneeded=()=>job.result.createObjectStore('reader');job.onsuccess=()=>resolve(job.result);job.onerror=job.onblocked=()=>reject()})}
export async function place(saved?:Place,include=false){
 const db=await open();return new Promise<Place|undefined>((resolve,reject)=>{
  const tx=db.transaction('reader',saved?'readwrite':'readonly'),s=tx.objectStore('reader');
  tx.onabort=tx.onerror=()=>reject();
  if(saved){const {book,...cursor}=saved;if(include)s.put(book,'book');s.put(cursor,'cursor');tx.oncomplete=()=>resolve(undefined)}
  else{const b=s.get('book'),c=s.get('cursor');tx.oncomplete=()=>resolve(b.result&&c.result?{book:b.result,...c.result}:undefined)}
 });
}
