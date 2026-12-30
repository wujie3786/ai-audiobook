import type { NativeRouteProps } from './registry';
import { HeroTool, Section, Faq, Closing } from '@/components/Layout';
import { SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { uiStringsFor } from '@/lib/ui-strings';
import { renderCopy } from '@/lib/copy';
import Reader from './Reader';

type Point = {title:string;body:string};
type Chapter = Point & {id:string;steps?:Point[];items?:Point[]};
export default function HomePage({content,config}:NativeRouteProps){
 const ui=uiStringsFor(config.language);
 const sections=(content.sections??[]) as Chapter[];
 const faq=(content.faq??[]) as {question:string;answer:string}[];
 return <><SiteHeader config={config}/><main id="main">
 <HeroTool className="reading-room" title={content.h1} intro={content.heroText}><Reader ui={ui}/></HeroTool>
 <div className="prose">{sections.map((s,i)=>i===sections.length-1?<div key={s.id}>
 {faq.length>0&&<Section id="faq" title={ui.faqTitle}><Faq items={faq.map(q=>({...q,answer:renderCopy(q.answer)}))}/></Section>}
 <Closing id={s.id} title={s.title} line={renderCopy(s.body)} action={<a className="ss-primary" href="#tool">{content.ctas?.[0]?.label}</a>}/></div>:
 <Section id={s.id==='tool'?'about-reader':s.id} key={s.id} title={s.title}><p>{renderCopy(s.body)}</p>
 {(s.steps??s.items)?.map(p=><div key={p.title}><h3>{p.title}</h3><p>{renderCopy(p.body)}</p></div>)}
 </Section>)}</div></main><SiteFooter config={config}/></>;
}
