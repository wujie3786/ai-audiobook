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
  table?: { caption?: string; headers?: string[]; rows?: Array<Array<string>> };
};

type FaqItem = { question?: string; answer?: string };

/**
 * The pricing page: the plans side by side on the first screen, then what
 * each one changes, the feature table, the questions a buyer asks and one
 * action back to the free reader. Prices and features come from the site's
 * own copy, rendered once, never restated in the prose.
 */
export default function PricingPage({ route, content, config }: { route: { path?: string }; content: PageContent; config: SiteConfig }) {
  const strings = uiStringsFor(config.language);
  const sections = ((content as unknown as { sections?: SectionData[] }).sections ?? []).filter((s) => s?.title || s?.body);
  const faq = ((content as unknown as { faq?: FaqItem[] }).faq ?? []).filter((q) => q?.question && q?.answer);

  const renderTable = (table: NonNullable<SectionData["table"]>, key: string) => (
    <div className="ss-scroll" key={key}>
      <table className="ss-table">
        {table.caption ? <caption>{table.caption}</caption> : null}
        {table.headers?.length ? (
          <thead>
            <tr>
              {table.headers.map((header, index) => (
                <th key={index} scope="col">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
        ) : null}
        <tbody>
          {table.rows?.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, cellIndex) =>
                cellIndex === 0 ? (
                  <th key={cellIndex} scope="row">
                    {cell}
                  </th>
                ) : (
                  <td key={cellIndex}>{cell}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="ss-article ss-pricing">
        <header className="ss-doc-head">
          <h1>{content.h1 || content.title}</h1>
          {content.heroText ? <p className="ss-doc-lead">{renderCopy(content.heroText)}</p> : null}
        </header>

        {sections.map((section, index) => {
          const id = section.id || `section-${index + 1}`;
          const items = section.items?.filter((item) => item?.title || item?.body);
          return (
            <Section
              key={id}
              id={id}
              title={section.title}
              lead={section.lead ? renderCopy(section.lead) : undefined}
              aside={section.table ? renderTable(section.table, `${id}-table`) : undefined}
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
        })}

        {faq.length ? (
          <Section id="faq" title={strings.faqTitle}>
            <Faq items={faq.map((item) => ({ question: item.question, answer: renderCopy(item.answer) }))} />
          </Section>
        ) : null}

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
      </main>
      <SiteFooter config={config} />
    </>
  );
}
