// Site event sink: POST /api/_site/events { name, path, props, sid }.
// Aggregate mode: the Worker never reads `sid`, never stores sid/attempt_id,
// and keeps the kit's site_version_id only as a first-party prop.
// Paywall and checkout events land in their own tables; anything else goes to
// shipsite_events when that table exists (a missing table answers ok:true so a
// missing schema never breaks a visitor's page).
const TABLES = {
  paywall: "shipsite_paywall_events",
  checkout: "shipsite_checkout_events",
  default: "shipsite_events",
};

import { json } from "./http.mjs";

const PAYWALL_EVENTS = new Set([
  "paywall_shown",
  "cta_click",
  "checkout_started",
  "purchase",
  "refund",
]);

function tableFor(name) {
  return PAYWALL_EVENTS.has(name) ? (name === "paywall_shown" || name === "cta_click" ? TABLES.paywall : TABLES.checkout) : TABLES.default;
}

export async function handleEvents(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: true });
  }
  const name = String(body?.name ?? "");
  const path = String(body?.path ?? "");
  const props = body?.props && typeof body.props === "object" ? body.props : {};
  const table = tableFor(name);
  if (!env?.DB) return json({ ok: true });

  try {
    await env.DB
      .prepare(
        `INSERT INTO ${table} (id, name, path, where_, props, site_version_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        crypto.randomUUID(),
        name.slice(0, 64),
        path.slice(0, 512),
        String(props.where ?? props.reason ?? "").slice(0, 128),
        JSON.stringify(props).slice(0, 4000),
        String(props.site_version_id ?? "").slice(0, 64),
        new Date().toISOString(),
      )
      .run();
    return c.json({ ok: true });
  } catch {
    // A missing table (not yet migrated) must never surface to a visitor.
    return c.json({ ok: true });
  }
}
