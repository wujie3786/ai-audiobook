// Contact storage: POST /api/contact { email, message }.
// The site's own Worker keeps the message in the owner's D1 table
// (shipsite_contact_messages, migrations/0001_init.sql) and reports back
// whether it was stored, so the page can say so in its status line.
import { json } from "./http.mjs";

export const TABLE = "shipsite_contact_messages";

export async function handleContact(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }
  const email = String(body?.email ?? "").trim();
  const message = String(body?.message ?? "").trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 2) {
    return json({ ok: false, error: "bad_request" }, 400);
  }
  const db = env?.DB;
  if (!db) return json({ ok: false, error: "not_connected" }, 503);

  try {
    await db
      .prepare(`INSERT INTO ${TABLE} (id, email, message, created_at) VALUES (?, ?, ?, ?)`)
      .bind(crypto.randomUUID(), email, message, new Date().toISOString())
      .run();
    return json({ ok: true });
  } catch (err) {
    // Missing table or a storage error: report it to the page, never pretend.
    return json({ ok: false, error: String(err?.message ?? err) }, 500);
  }
}
