"use client";

import { useState } from "react";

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

/**
 * The contact page: the form a visitor fills in first, on the section the
 * eye lands on, then what to send, the address, and the FAQ. The message is
 * posted to this site's own Worker, which stores it and answers here.
 */
export default function ContactPage({ route, content, config }: { route: { path?: string }; content: PageContent; config: SiteConfig }) {
  const strings = uiStringsFor(config.language);
  const contact = (strings as unknown as { contact?: Record<string, string> }).contact ?? {};
  const sections = ((content as unknown as { sections?: SectionData[] }).sections ?? []).filter((s) => s?.title || s?.body);
  const faq = ((content as unknown as { faq?: FaqItem[] }).faq ?? []).filter((q) => q?.question && q?.answer);
  const address = config.contactEmail || "";
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [detail, setDetail] = useState<string>("");

  const send = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    if (!email || !message) {
      setState("error");
      setDetail(contact.required || strings.required);
      return;
    }
    setState("sending");
    setDetail("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, message }),
      });
      const body = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!response.ok || !body?.ok) throw new Error(body?.error || `http_${response.status}`);
      setState("sent");
      setDetail(contact.sent || strings.sent);
      form.reset();
    } catch {
      setState("error");
      setDetail(contact.failed || strings.failed);
    }
  };

  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="ss-article">
        <header className="ss-doc-head">
          <h1>{content.h1 || content.title}</h1>
          {content.heroText ? <p className="ss-doc-lead">{renderCopy(content.heroText)}</p> : null}
        </header>

        <Section id="write-to-us" title={contact.writeTitle || "Write to us"}>
          <form className="ss-contact-form" data-shipsite-contact onSubmit={send} noValidate>
            <label className="ss-field">
              <span>{contact.emailLabel || strings.emailLabel}</span>
              <input type="email" name="email" autoComplete="email" required placeholder={contact.emailHint || strings.emailHint} />
            </label>
            <label className="ss-field">
              <span>{contact.messageLabel || strings.messageLabel}</span>
              <textarea name="message" rows={6} required placeholder={contact.messageHint || strings.messageHint} />
            </label>
            <PrimaryAction type="submit" disabled={state === "sending"} aria-busy={state === "sending"}>
              {state === "sending" ? (contact.sending || strings.sending) : contact.send || strings.send}
            </PrimaryAction>
            <p className="ss-contact-status" data-shipsite-status role="status" aria-live="polite">
              {state === "idle" ? contact.idle || strings.idle : detail}
            </p>
          </form>
        </Section>

        {sections.map((section, index) => {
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
        })}

        {address ? (
          <Section id="address" title={contact.addressTitle || "Address"}>
            <p>
              <a href={`mailto:${address}`}>{address}</a>
            </p>
          </Section>
        ) : null}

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
