"use client";

// The reader's home: one tool, its proof, the reading it serves, and the way back.
import type { NativeRouteProps } from "@/components/native/registry";
import { uiStringsFor } from "@/lib/ui-strings";
import {
  Closing,
  Faq,
  HeroCTA,
  HeroLede,
  HeroTitle,
  HeroTool,
  Point,
  Points,
  Section,
  ToolFrame,
} from "@/components/Layout";
import { ToolResults } from "@/components/ToolResults";
import { Reader, readerLabels, trySampleBook } from "@/components/native/Reader";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type { LinkData, SectionData } from "@/lib/copy";
import { renderCopy, renderItems, sectionById } from "@/lib/copy";
import type { ContentRecord } from "@/lib/content";

type SectionBody = SectionData & { points?: string[] };

export default function HomePage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language ?? "en");
  const c = content as ContentRecord;
  const byId = new Map<string, SectionBody>(
    (c.sections ?? []).map((s) => [s.id, s as SectionBody]),
  );
  const reader = byId.get("reader") as SectionBody | undefined;
  const chapterResume = byId.get("chapter-resume") as SectionBody | undefined;
  const bookmarks = byId.get("bookmarks-across-devices") as SectionBody | undefined;
  const recover = byId.get("recover-earlier-positions") as SectionBody | undefined;

  const readerBody = Array.isArray(reader?.body)
    ? (reader!.body as LinkData[])
    : [];

  return (
    <>
      <SiteHeader route={route} config={config} />
      <main id="main">
        <HeroTool>
          <HeroTitle content={c.hero as { title: string }} />
          <HeroLede>{t.hero.lede}</HeroLede>

          <ToolFrame
            id="tool"
            label={t.tool.ariaLabel}
            state="idle"
            input={<Reader labels={readerLabels(t)} />}
          />

          <HeroCTA href="#tool">{t.tool.cta}</HeroCTA>
        </HeroTool>

        {/* What the place shows: one worked case from the book itself. */}
        <Section id="chapter-resume" title={t.sectionResume.title} lead={t.sectionResume.lead}>
          <ul className="reader-points">
            <Point
              title={t.sectionResume.resumeTitle}
              body={renderCopy(readerBody[0])}
              href="#tool"
              link={t.sectionResume.resumeLink}
            />
          </ul>
        </Section>

        <Section
          id="bookmarks-across-devices"
          title={t.sectionBookmarks.title}
          lead={t.sectionBookmarks.lead}
        >
          <ul className="reader-points">
            {renderItems((byId.get("bookmarks-across-devices") as SectionBody | undefined)?.points ?? []).map((item, index) => (
              <Point
                key={item}
                title={item.title ?? ""}
                body={item.body ?? ""}
                href={item.href ?? undefined}
                link={item.link ?? undefined}
              />
            ))}
          </ul>
        </Section>

        <Section
          id="recover-earlier-positions"
          title={t.sectionRecover.title}
          lead={t.sectionRecover.lead}
        >
          <ul className="reader-points">
            {renderItems((byId.get("recover-earlier-positions") as SectionBody | undefined)?.points ?? []).map((item) => (
              <Point
                key={item}
                title={item.title ?? ""}
                body={item.body ?? ""}
                href={item.href ?? undefined}
                link={item.link ?? undefined}
              />
            ))}
          </ul>
        </Section>

        {/* The proof: what the tool really returns, in its own words. */}
        <ToolResults
          title={t.sample.title}
          samples={[
            {
              id: "alice",
              label: t.sample.label,
              before: <span className="sample-note">{t.sample.before}</span>,
              result: (
                <span className="sample-note" data-shipsite-sample="alice">
                  {t.sample.result}
                </span>
              ),
            },
          ]}
          labels={t.sample.labels}
          onTry={trySampleBook}
        />

        <Faq items={c.faq ?? []} />

        <Closing id="tool" verb={c.ctas?.[0]?.label ?? "Open the reader"} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
