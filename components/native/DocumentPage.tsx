import type { ReactNode } from "react";

import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section, Faq, PrimaryAction, Closing } from "@/components/Layout";
import type { SiteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";
import { renderCopy } from "@/lib/copy";
import { uiStringsFor } from "@/lib/ui-strings";

type SectionData = {
  id?: string;
  title?: string;
  body?: string;
  lead?: string;
  items?: Array<{ title?: string; body?: string }>;
};

type FaqItem = { question?: string; answer?: string };

const ARTICLE_ROUTES = new Set(["/privacy/", "/terms/", "/cookies/", "/refund/"]);

/**
 * The utility pages: privacy, terms, cookies and refund are legal documents
 * (long text, its own FAQ, one action back at the reader); about and contact
 * are short pages that carry the site's own sections. Every one of them ends
 * at the tool, so a reader who lands here has a way into the product.
 */
export default function DocumentPage({
  route,
  content,
  config,
}: {
  route: { path?: string; description?: string };
  content: PageContent;
  config: SiteConfig;
}) {
  const strings = uiStringsFor(config.language);
  const path = route.path || "/";
  const sections = ((content as unknown as { sections?: SectionData[] }).sections ?? []).filter((s) => s?.title || s?.body);
  const faq = ((content as unknown as { faq?: FaqItem[] }).faq ?? []).filter((q) => q?.question && q?.answer);
  const title = content.title || route.description || "AI Audiobook";
  const h1 = content.h1 || title;

  const sectionList = (list: SectionData[]) =>
    list.map((section, index) => {
      const id = section.id || `section-${index + 1}`;
      const items = section.items?.filter((item) => item?.title || item?.body);
      return (
        <Section
          key={id}
          id={id}
          title={section.title}
              lead={section.lead ? renderCopy(section.lead) : undefined}
            >
              {section.body ? <p>{renderCopy(section.body)}</p> : null}
              {items?.length ? (
                <div className="ss-points">
                  {items.map((item, itemIndex) => (
                    <div className="ss-point" key={itemIndex}>
                      {item.title ? <h3>{item.title}</h3> : null}
                      {item.body ? <p>{renderCopy(item.body)}</p> : null}
                    </div>
                  ))}
                </div>
              ) : null}
        </Section>
      );
    });

  const closing = (
    <Closing
      id="back-to-reader"
      title={strings.backToReader}
      line={strings.backToReaderLine}
      action={
        <PrimaryAction type="button" onClick={() => window.location.assign("/")}>
          {strings.openReader}
        </PrimaryAction>
      }
    />
  );

  if (ARTICLE_ROUTES.has(path)) {
    return (
      <>
        <SiteHeader config={config} />
        <main id="main" className="ss-article">
          <header className="ss-doc-head">
            <h1>{h1}</h1>
            {content.heroText ? <p className="ss-doc-lead">{renderCopy(content.heroText)}</p> : null}
          </header>
          {sectionList(sections)}
          {faq.length ? (
            <Section id="faq" title={strings.faqTitle}>
              <Faq items={faq.map((item) => ({ question: item.question, answer: renderCopy(item.answer) }))} />
            </Section>
          ) : null}
          {closing}
        </main>
        <SiteFooter config={config} />
      </>
    );
  }

  // About and Contact: a short page with the site's own sections first.
  const ctas = ((content as unknown as { ctas?: Array<{ label?: string; href?: string; primary?: boolean }> }).ctas ?? []).filter((cta) => cta?.label);
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="ss-article">
        <header className="ss-doc-head">
          <h1>{h1}</h1>
          {content.heroText ? <p className="ss-doc-lead">{renderCopy(content.heroText)}</p> : null}
          {ctas.length ? (
            <div className="ss-doc-actions">
              {ctas.map((cta) => (
                <PrimaryAction
                  key={cta.label}
                  type="button"
                  onClick={() => {
                    if (cta.href) window.location.assign(cta.href);
                  }}
                >
                  {cta.label}
                </PrimaryAction>
              ))}
            </div>
          ) : null}
        </header>
        {sectionList(sections)}
        {faq.length ? (
          <Section id="faq" title={strings.faqTitle}>
            <Faq items={faq.map((item) => ({ question: item.question, answer: renderCopy(item.answer) }))} />
          </Section>
        ) : null}
        {closing}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
