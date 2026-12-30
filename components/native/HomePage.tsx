import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {HeroTool} from '@/components/Layout';
import {uiStringsFor} from '@/lib/ui-strings';
import type {NativeRouteProps} from './registry';
import Reader from './Reader';

export default function HomePage({config,route,content}:NativeRouteProps){
 const ui=uiStringsFor(config.language);
 return <><SiteHeader config={config}/><main id="main"><div className="reading-room"><HeroTool title={content.h1}><Reader ui={ui}/></HeroTool></div>
 <article className="ss-lines prose"><p className="lead">{renderCopy(content.heroText)}</p>{content.sections.map(s=><section key={s.id} id={s.id==="tool"?"instructions":s.id}><h2>{s.title}</h2><p>{s.body}</p></section>)}</article><div className="return"><a className="ss-primary" href="#tool">{content.ctas?.[0]?.label}</a></div></main><SiteFooter config={config}/></>
}


function renderCopy(value: string) {
  const text = String(value ?? "");
  const chunks = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return chunks.map((chunk, index) => {
    const bold = /^\*\*([^*]+)\*\*$/.exec(chunk);
    if (bold) return <strong key={index}>{bold[1]}</strong>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(chunk);
    if (!link) return chunk;
    const label = link[1];
    const href = link[2];
    if (href.startsWith("https://")) {
      return <a key={index} href={href} data-prose-link="" rel="nofollow noopener" target="_blank">{label}</a>;
    }
    return <a key={index} href={href} data-prose-link="">{label}</a>;
  });
}
