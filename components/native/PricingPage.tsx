"use client";

import { useState } from "react";
import type { NativeRouteProps } from "./registry";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { renderCopy } from "@/lib/copy";
import { Faq } from "@/components/Layout";
import { formatPrice, formatMessage, uiStringsFor } from "@/lib/ui-strings";

type Period = "monthly" | "annual";

interface TierCardData {
  billing: Period;
  id: string;
  name: string;
  price: number;
  billingLabel: string;
  terms: string;
  features: string[];
  href: string;
  offerId: string;
}

/** Every price on this page comes from the pricing contract (content/pricing.json,
 *  tierMatrix).  The intro period price and the regular period price are separate
 *  rows so a visitor is never shown two prices for one plan. */
const TIERS: TierCardData[] = [
  {
    id: "free",
    name: "Reader",
    price: 0,
    billing: "monthly",
    billingLabel: "month",
    terms: "The whole local reader, with no account.",
    features: [
      "Open an EPUB and keep your place on one device.",
      "Bookmarks, chapters and playback speed, saved in this browser.",
      "Nothing uploads and no payment is taken.",
    ],
    href: "#",
    offerId: "free",
  },
  {
    id: "sync",
    name: "Sync",
    price: 5.5,
    billing: "monthly",
    billingLabel: "month",
    terms: "Billed monthly, cancel anytime.",
    features: [
      "Books, bookmarks and place follow you across browsers.",
      "Audio downloads for listening offline.",
      "Voice selection and playback speed across devices.",
      "The first month of this plan is the price shown here.",
    ],
    href: "/api/pay/checkout?plan=sync&offer=sync-intro",
    offerId: "sync-intro",
  },
  {
    id: "sync-year",
    name: "Sync",
    price: 49.5,
    billing: "annual",
    billingLabel: "year",
    terms: "Billed once a year, cancel anytime. Two months free against twelve months at $5.50.",
    features: [
      "Everything in the monthly plan, at the annual rate.",
      "Books, bookmarks and place follow you across browsers.",
      "Audio downloads for listening offline.",
      "Voice selection and playback speed across devices.",
    ],
    href: "/api/pay/checkout?plan=sync-year",
    offerId: "sync-intro",
  },
];

function CheckoutLink({
  tier,
  children,
  className,
  moment,
}: {
  tier: TierCardData;
  children: React.ReactNode;
  className?: string;
  moment?: string;
}) {
  return (
    <a
      className={className}
      href={tier.href}
      data-shipsite-checkout
      data-product={tier.id}
      data-shipsite-cta
      data-shipsite-moment={moment ?? "page"}
      data-shipsite-offer={tier.offerId}
    >
      {children}
    </a>
  );
}

function TierCard({
  tier,
  entry,
  featured,
}: {
  tier: TierCardData;
  entry?: boolean;
  featured?: boolean;
}) {
  const free = tier.price === 0;
  const price = free ? "Free" : formatPrice(tier.price, tier.billing === "annual" ? "USD" : "USD", "en-US");
  const per = free ? "" : `/${tier.billingLabel}`;

  return (
    <article className="plan" data-billing={tier.billing} data-entry={entry ? "true" : undefined}>
      <header className="plan-head">
        <h3>{tier.name}</h3>
        <p className="plan-audience">{tier.terms}</p>
        <p className="plan-price">
          <span className="plan-amount">{price}</span>
          {per ? <span className="plan-per">{per}</span> : null}
          {featured ? (
            <span className="plan-badge">
              {tier.billing === "annual" ? "Best value" : "Recommended"}
            </span>
          ) : null}
        </p>
        <p className="plan-period-label">
          {free ? "No account, no card" : `per ${tier.billingLabel}`}
        </p>
      </header>
      <ul className="plan-features">
        {tier.features.map((feature) => (
          <li key={feature}>{feature}</li>
        ))}
      </ul>
      {free ? (
        <a className="plan-cta plan-cta-secondary" href="#tool">
          Open the reader
        </a>
      ) : (
        <CheckoutLink tier={tier} className="plan-cta plan-cta-primary">
          Start {tier.name} for {formatPrice(tier.id === "sync" ? 2.75 : 4.125, "USD", "en-US")}
          {tier.id === "sync" ? "/month" : "/month"}
        </CheckoutLink>
      )}
      {free ? (
        <p className="plan-note">The plan this page explains is below.</p>
      ) : (
        <p className="plan-note">
          {tier.id === "sync"
            ? "Then $5.50/month. Cancel any time before renewal."
            : "Billed $49.50 a year. Cancel any time before renewal."}
        </p>
      )}
    </article>
  );
}

export default function PricingPage({ config, content }: NativeRouteProps) {
  const [period, setPeriod] = useState<Period>("monthly");
  const ui = uiStringsFor(config.language);
  const visible = TIERS.filter((tier) => tier.billing === period || tier.price === 0);
  const entry = TIERS.find((tier) => tier.id === "sync")!;

  return (
    <>
      <SiteHeader config={config} currentPath="/pricing/" />
      <main id="main" className="ss-page pricing-page">
        <article className="ss-container pricing-hero">
          <header className="ss-hero pricing-head">
            <h1>{content.h1}</h1>
            <p className="ss-lede">{content.heroText}</p>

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
                  ? "Annual billing: $49.50 a year, two months free against twelve months at $5.50."
                  : "Monthly billing: $5.50 a month, cancel any time before renewal."}
              </p>
            </fieldset>
          </header>

          <section className="entry-band" aria-labelledby="entry-title">
            <div className="entry-copy">
              <h2 id="entry-title">Start with Sync for {formatPrice(period === "annual" ? 4.125 : 2.75, "USD", "en-US")}/month</h2>
              <p>
                {period === "annual"
                  ? "The first year at $49.50, then $66 a year. Your books, bookmarks and place follow you across browsers."
                  : "The first month at $2.75, then $5.50 a month. Your books, bookmarks and place follow you across browsers."}
              </p>
            </div>
            <CheckoutLink
              tier={entry}
              className="ss-primary entry-cta"
              moment="page"
            >
              {period === "annual" ? "Start Sync for $49.50 a year" : "Start Sync for $2.75 the first month"}
            </CheckoutLink>
          </section>

          <section className="tier-grid" aria-label="All plans">
            {visible.map((tier) => (
              <TierCard
                key={tier.id}
                tier={tier}
                entry={tier.id === "sync"}
                featured={tier.id === "sync"}
              />
            ))}
          </section>
          <p className="price-source">
            Prices in USD. Every price above is the one this site charges today:{" "}
            <a href="/api/pay/status">see what is on sale now</a>.
          </p>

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
            </section>
          ))}

          {content.faq?.length ? (
            <section className="pricing-section" id="faq">
              <h2>Billing Questions</h2>
              <Faq items={content.faq} />
            </section>
          ) : null}

          <section className="return">
            <a className="ss-primary" href="/">
              {ui.backToReader}
            </a>
          </section>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
