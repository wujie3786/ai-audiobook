'use client';
import {useState,useEffect,useRef} from 'react';
import {Dropzone,PrimaryAction,ToolFrame} from '@/components/Layout';
import type {UiStrings} from '@/lib/ui-strings';
import {readBook,place,type Place} from '@/lib/book';
import {Speaker} from '@/lib/speaker';

export default function Reader({ui}:{ui:UiStrings}){
 const [cursor,setCursor]=useState<Place>(),[saved,setSaved]=useState<Place>(),[rate,setRate]=useState(1);
 const [phase,setPhase]=useState('empty'),[problem,setProblem]=useState(''),[lost,setLost]=useState(false),[progress,setProgress]=useState(0),[over,setOver]=useState(false);
 const file=useRef<HTMLInputElement>(null),speaker=useRef<Speaker|null>(null),ticket=useRef(0);
 const chapter=cursor?.book.chapters[cursor.chapter],live=phase==='playing'||phase==='preparing',warming=phase==='warming',busy=phase==='loading'||warming;
 useEffect(()=>{
  let ok=true;place().then(found=>{if(ok&&!ticket.current&&found){setCursor(found);setPhase('paused')}}).catch(()=>setLost(true));
  return ()=>{ok=false;speaker.current?.dispose()};
 },[]);
 function save(p:Place,full=false){setCursor(p);if(!p.sample)place(p,full).catch(()=>setLost(true))}
 function stop(){speaker.current?.stop();setPhase('paused')}
 async function load(f?:File){
  const id=++ticket.current;stop();setPhase('loading');setProblem('');
  try{
   const blob=f||await fetch('/alice.epub').then(r=>{if(!r.ok)throw Error('sampleFail');return r.blob()});
   const book=await readBook(blob!,f?.name||'alice.epub');if(ticket.current!==id)return;
   setSaved(!f?cursor:undefined);save({book,line:0,chapter:0,sample:!f},true);
   setPhase('warming');setProgress(0);
   const voice=speaker.current??=new Speaker();
   try{await voice.prepare(book.chapters[0].lines[0],setProgress)}catch(e){
    if(ticket.current===id){setProblem((e as Error).message==='load'?'load':'synthesis');setPhase('error')}
    return;
   }
   if(ticket.current===id)setPhase('ready');
  }catch(e){if(id!==ticket.current)return;const code=(e as Error)?.message;setProblem(!f?'sampleFail':code==='format'?'need':code==='empty'||code==='locked'||code==='parser'?code:'broken');setPhase('error')}
 }
 function begin(at:Place,atRate=rate){
  const lines=at.book.chapters[at.chapter]?.lines;if(!lines?.length)return;
  setProblem('');setPhase('preparing');setProgress(0);
  const voice=speaker.current??=new Speaker();
  const fail=(code:string)=>{setProblem(code==='load'?'load':'synthesis');setPhase('error')};
  try{voice.play(lines,at.line,atRate,i=>{save({...at,line:i});setPhase('playing')},setProgress,()=>setPhase('done'),fail)}catch{fail('load')}
 }
 function jump(c:number,line=0){
  if(!cursor)return;const was=live;stop();const next={...cursor,chapter:c,line};
  save(next);setProblem('');
  if(was)begin(next);else setPhase(line?'paused':'ready')
 }
 function toggle(){
  if(live){stop();return}if(busy)return;
  if(!cursor||!chapter){setProblem('need');file.current?.focus();return}
  begin(phase==='done'?{...cursor,line:0}:cursor)
 }
 const picker=<input ref={file} aria-label={ui.choose} type="file" data-primary-upload data-tool-input="book" name="book" accept=".epub,application/epub+zip" onChange={e=>{const f=e.target.files?.[0];if(f)void load(f);e.target.value=''}}/>;
 const audioError=['load','synthesis'].includes(problem);
 const error=problem&&<p role="alert">{ui[problem as keyof UiStrings]}</p>;
 return <div data-reader="" data-state={phase} data-tool="reader" data-operation="reader" data-capability="reader" data-shipsite-sample={cursor?.sample?'':undefined}>
 <ToolFrame id="tool" label={ui.reader} className="reader" state={busy||phase==='preparing'?'working':problem?'error':phase==='playing'?'success':'idle'} error={problem}>
 <div onDragOver={e=>{e.preventDefault();setOver(true)}} onDragLeave={()=>setOver(false)} onDrop={e=>{e.preventDefault();setOver(false);const f=e.dataTransfer.files[0];if(f)void load(f)}}>
 {!cursor?<Dropzone over={over} file={picker} choose={ui.choose}><svg width="62" height="54" viewBox="0 0 62 54" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d="M31 29V4m-9 9 9-9 9 9M20 21c-4-2-10-3-16-3v27q17 0 27 6 10-6 27-6V18q-10 0-16 3M31 51V39"/></svg><strong>{ui.drop}</strong><span>{ui.format}</span></Dropzone>:<><div className="bookhead"><strong>{cursor.book.title}</strong><label className="ss-file quiet">{ui.change}{picker}</label></div><div className="selectors"><label>{ui.chapter}<select id="chapter" value={cursor.chapter} onChange={e=>jump(+e.target.value)} disabled={busy}>{cursor.book.chapters.map((ch,i)=><option key={i} value={i}>{ch.title}</option>)}</select></label><label>{ui.speed}<select value={rate} disabled={busy} onChange={e=>{const r=+e.target.value,was=live;stop();setRate(r);if(was&&cursor)begin(cursor,r)}}>{[.75,1,1.25,1.5,1.75,2].map(n=><option key={n} value={n}>{n}×</option>)}</select></label></div></>}
 {!audioError&&error}
 </div>
 <PrimaryAction data-tool-primary="" aria-disabled={!cursor||busy} onClick={toggle} hint={!cursor?ui.voiceNote:undefined}><svg className="btn-ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{phase==='playing'?<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>:live?<path d="M6 6h12v12H6z"/>:<path d="M8 5l11 7-11 7z"/>}</svg>{warming?ui.preparing:busy?ui.loading:!cursor?ui.open:phase==='playing'?ui.pause:live?ui.stop:phase==='paused'?ui.resume:phase==='done'?ui.replay:ui.play}</PrimaryAction>
 {(warming||phase==='preparing')&&<div role="status">{!warming&&ui.preparing}<progress aria-label={ui.preparing} max={100} value={progress||undefined}/></div>}
 {audioError&&error}
 {cursor&&chapter&&<div className="folio" data-tool-output={phase==='playing'||phase==='done'?'':undefined} data-state={phase}>
 <div className="position"><button disabled={busy||!cursor.line} onClick={()=>jump(cursor.chapter,cursor.line-1)} aria-label={ui.previous}>‹</button><span>{ui.sentence} {cursor.line+1} {ui.of} {chapter.lines.length}</span><button disabled={busy||cursor.line>=chapter.lines.length-1} onClick={()=>jump(cursor.chapter,cursor.line+1)} aria-label={ui.next}>›</button></div>
 <input type="range" aria-label={ui.sentence} disabled={busy||chapter.lines.length===1} min={1} max={chapter.lines.length} value={cursor.line+1} onChange={e=>jump(cursor.chapter,+e.target.value-1)}/>
 <p key={`${cursor.chapter}-${cursor.line}`}>{chapter.lines[cursor.line]}</p></div>}
 {lost&&<p role="status">{ui.lost}</p>}
 {!cursor?.sample?<button type="button" className="quiet" data-shipsite-sample="" data-open-alice="" disabled={busy} onClick={()=>load()}>{ui.sample}</button>:saved&&<button className="quiet" disabled={busy} onClick={()=>{stop();setProblem('');setCursor(saved);setSaved(undefined)}}>{ui.back}</button>}
 </ToolFrame></div>
}
