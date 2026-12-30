"use client";
import {usePathname} from "next/navigation";
import type {SiteConfig} from '@/lib/site-config';
import {Header} from '@/components/Layout';
import {AccountArea} from '@/components/AccountArea';
import {uiStringsFor} from '@/lib/ui-strings';

type Props={config:SiteConfig;path?:string;currentPath?:string};
function Brand({config}:Props){return <a className="brand" href="/">{config.brandLogo&&<img width="36" height="36" src={config.brandLogo} alt=""/>}{config.brandName}</a>}
export function SiteHeader({config,path,currentPath}:Props){
 const here=usePathname(); path=currentPath||path||here;
 const ui=uiStringsFor(config.language);
 const links=[...config.nav,...(config.footerGroups??[]).flatMap(g=>g.links).filter(l=>['/about/','/contact/'].includes(l.href)&&!config.nav.some(n=>n.href===l.href))];
 return <><a className="ss-skip" href="#main">{ui.skip}</a><Header brand={<Brand config={config}/>} menuLabel={ui.menu} links={links.map(l=><a href={l.href} key={l.href} aria-current={path===l.href?'page':undefined}>{l.label}</a>)} actions={<AccountArea/>}/></>
}
export function SiteFooter({config}:Props){return <footer className="endpaper"><div className="ss-lines endgrid"><div><Brand config={config}/><p>{config.footerNote}</p><a href="https://shipsite.ai/">{uiStringsFor(config.language).credit}</a></div>{(config.footerGroups??[]).map(group=><nav key={group.title} aria-label={group.title}><strong>{group.title}</strong>{group.links.map(l=><a key={l.href} href={l.href}>{l.label}</a>)}</nav>)}</div></footer>}
