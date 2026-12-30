import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {HeroTool} from '@/components/Layout';
import {uiStringsFor} from '@/lib/ui-strings';
import type {NativeRouteProps} from './registry';
import Reader from './Reader';

export default function HomePage({config,route,content}:NativeRouteProps){
 const ui=uiStringsFor(config.language);
 return <><SiteHeader path={route.path} config={config}/><main id="main"><div className="reading-room"><HeroTool title={content.h1}><Reader ui={ui}/></HeroTool></div>
 <article className="ss-lines prose"><p className="lead">{content.heroText}</p>{content.sections.map(s=><section key={s.id} id={s.id==="tool"?"instructions":s.id}><h2>{s.title}</h2><p>{s.body}</p></section>)}</article><div className="return"><a className="ss-primary" href="#tool">{content.ctas?.[0]?.label}</a></div></main><SiteFooter config={config}/></>
}
