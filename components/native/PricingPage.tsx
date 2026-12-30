"use client";

import { useState } from "react";
import type { NativeRouteProps } from "./registry";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { renderCopy } from "@/lib/copy";
import { Faq } from "@/components/Layout";
import { formatPrice, uiStringsFor } from "@/lib/ui-strings";

type Period = "monthly" | "annual";

/** The site's price source (pricing contract mon-impl-1). Sync is $5.50 a
 *  month, with one first month at $2.75 for new customers, and $49.50 billed
 *  yearly (about $4.13 a month, 25% below twelve months at the monthly rate).
 *  Every price shown anywhere on the site comes from these three numbers. */
const PRICE = {
  monthly: 5.5,
  firstMonth: 2.75,
  annual: 49.5,
} as const;

const usd = (value: number) => formatPrice(value, "USD", "en-US");

interface TierCardData {
  id: string;
  billing: Period;
  name: string;
  headline: string;
  per: string;
  strike?: string;
  terms: string;
  features: string[];
  specs: string[];
  note?: string;
  badge?: string;
}

/** Card copy follows the pricing contract's tiers: the felt benefit first,
 *  the contract's real limits after it. The paid cards' button labels are the
 *  contract's cta_label values ("Start Sync for $2.75 then $5.50/mo" and
 *  "Start annual Sync — $49.50/yr"); until checkout is wired the cards show a
 *  plain status instead of a buy control. */
const TIERS: TierCardData[] = [
  {
    id: "free",
    billing: "monthly",
    name: "Free",
    headline: "$0",
    per: "",
    terms: "No account, no card.",
    features: [
      "Play full chapters from your English EPUB without uploading it.",
      "Reopen the same browser and pick up where you left off.",
    ],
    specs: ["Bookmarks and chapters stay in this browser.", "No cross-device sync."],
  },
  {
    id: "sync",
    billing: "monthly",
    name: "Sync",
    headline: usd(PRICE.firstMonth),
    per: "for your first month",
    strike: usd(PRICE.monthly),
    terms: `then ${usd(PRICE.monthly)}/month.`,
    badge: "Recommended",
    features: [
      "Pick up on another device without hunting for your place.",
      "Sync bookmarks and recover recent positions without uploading your book.",
    ],
    specs: [
      "120 cross-browser chapter resumes a month",
      "2 devices",
      "30 books, 20 bookmarks a book",
      "7 days of position history",
    ],
    note: "The first month price is for new customers, once. Cancel any time before renewal.",
  },
  {
    id: "sync-year",
    billing: "annual",
    name: "Sync",
    headline: usd(PRICE.annual / 12),
    per: "a month",
    terms: `${usd(PRICE.annual)} billed yearly. Save 25% compared with 12 months at the regular monthly rate.`,
    badge: "Recommended",
    features: [
      "Pick up on another device without hunting for your place.",
      "The same listening and sync features, billed yearly.",
    ],
    specs: [
      "120 cross-browser chapter resumes a month",
      "2 devices",
      "30 books, 20 bookmarks a book",
      "7 days of position history",
    ],
    note: "Cancel any time before renewal.",
  },
];

/** Free-first launch: Sync is not on sale yet, so no checkout control exists
 *  anywhere on the site (QA: when live payment keys exist, checkout reaches
 *  the provider's hosted page; when they do not, no checkout control is
 *  shown). The plan stays on this page with its price and a plain status —
 *  never a buy button that leads nowhere. */
function PlanStatus({ band }: { band?: boolean }) {
  return (
    <p className={band ? "plan-coming plan-coming-band" : "plan-coming"}>
      <strong>Coming soon</strong>
    </p>
  );
}

function TierCard({ tier }: { tier: TierCardData }) {
  return (
    <article className="plan" data-billing={tier.billing} data-entry={tier.badge ? "true" : undefined}>
      <header className="plan-head">
        <h3>{tier.name}</h3>
        <p className="plan-price">
          <span className="plan-amount">{tier.headline}</span>
          {tier.per ? <span className="plan-per">{tier.per}</span> : null}
          {tier.badge ? <span className="plan-badge">{tier.badge}</span> : null}
        </p>
        <p className="plan-terms">
          {tier.strike ? <s>{tier.strike}</s> : null} {tier.terms}
        </p>
      </header>
      <ul className="plan-features">
        {tier.features.map((feature) => (
          <li key={feature}>{feature}</li>
        ))}
      </ul>
      <ul className="plan-specs">
        {tier.specs.map((spec) => (
          <li key={spec}>{spec}</li>
        ))}
      </ul>
      <div className="plan-action">
        {tier.id === "free" ? (
          <a className="plan-cta" href="/">
            Play a chapter free
          </a>
        ) : (
          <PlanStatus />
        )}
        {tier.note ? <p className="plan-note">{tier.note}</p> : null}
      </div>
    </article>
  );
}

export default function PricingPage({ config, content }: NativeRouteProps) {
  const [period, setPeriod] = useState<Period>("monthly");
  const ui = uiStringsFor(config.language);
  const visible = TIERS.filter((tier) => tier.billing === period || tier.id === "free");
  const ctas =
    (content as unknown as { ctas?: { label: string; href: string; primary?: boolean }[] }).ctas ?? [];

  return (
    <>
      <SiteHeader config={config} currentPath="/pricing/" />
      <main id="main" className="ss-page pricing-page">
        <article className="pricing-hero">
          <header className="ss-hero pricing-head">
            <h1>{content.h1}</h1>
            <p className="ss-lede">{renderCopy(content.heroText)}</p>
            {ctas.length ? (
              <nav className="hero-ctas" aria-label="Plans">
                {ctas.map((cta) => (
                  <a key={cta.label} href={cta.href} className={cta.primary ? "ss-primary" : "ss-secondary"}>
                    {cta.label}
                  </a>
                ))}
              </nav>
            ) : null}

            <fieldset className="period-toggle">
              <legend className="sr-only">Billing period</legend>
              <div className="period-options" role="group">
                {(["monthly", "annual"] as Period[]).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={period === value}
                    onClick={() => setPeriod(value)}
                  >
                    {value === "monthly" ? "Monthly" : "Annual"}
                  </button>
                ))}
              </div>
              <p className="period-note" role="status" aria-live="polite">
                {period === "annual"
                  ? `Annual billing: ${usd(PRICE.annual)} a year.`
                  : `Monthly billing: ${usd(PRICE.monthly)} a month after the first month.`}
              </p>
            </fieldset>
          </header>

          <section className="entry-band" aria-labelledby="entry-title">
            <div className="entry-copy">
              <h2 id="entry-title">
                {period === "annual"
                  ? `Start with Sync for ${usd(PRICE.annual / 12)} a month`
                  : `Start with Sync for ${usd(PRICE.firstMonth)} the first month`}
              </h2>
              <p>
                {period === "annual"
                  ? `${usd(PRICE.annual)} billed yearly. Save 25% compared with 12 months at the regular monthly rate.`
                  : `For new customers, once. Then ${usd(PRICE.monthly)} a month, cancel any time before renewal.`}
              </p>
            </div>
            <PlanStatus band />
          </section>

          <section className="tier-grid" aria-label="All plans">
            {visible.map((tier) => (
              <TierCard key={tier.id} tier={tier} />
            ))}
          </section>
          <p className="price-source">
            Prices in USD. Sync is not on sale yet; these are the prices it opens at.{" "}
            <a href="/terms/">Subscription terms</a>
          </p>
        </article>

        <div className="pricing-copy">
          {content.sections.map((section) => (
            <section key={section.id} id={section.id} className="pricing-section">
              <h2>{section.title}</h2>
              {renderCopy(section.body)}
              {section.items?.length ? (
                <ul className="plan-points">
                  {section.items.map((item) => (
                    <li key={item.title}>
                      <strong>{renderCopy(item.title)}</strong>
                      <span>{renderCopy(item.body)}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              {section.table ? (
                <div className="ss-scroll">
                  <table>
                    <caption>{section.table.caption}</caption>
                    <thead>
                      <tr>
                        {section.table.columns.map((h) => (
                          <th key={h} scope="col">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {section.table.rows.map((row, i) => (
                        <tr key={row.recordKey ?? i}>
                          {row.cells.map((cell, j) =>
                            j === 0 ? (
                              <th key={j} scope="row">{renderCopy(cell)}</th>
                            ) : (
                              <td key={j}>{renderCopy(cell)}</td>
                            ),
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
              {section.id === "faq" && content.faq?.length ? <Faq items={content.faq.map(item=>({...item,answer:renderCopy(item.answer)}))} /> : null}
            </section>
          ))}

          <section className="return">
            <a className="ss-primary" href="/">
              {ui.backToReader}
            </a>
          </section>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
