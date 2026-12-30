#!/usr/bin/env node
// AI Audiobook's own real-use test. Run from the site root:
//   SHIPSITE_URL=https://… SHIPSITE_BROWSER=chromium node checks/verify-live.mjs
// It drives the reader with a whole public-domain book, the contact form and every
// page's width, and prints one VERIFY_LIVE line. Exit 0 only when everything passed.
import { chromium, webkit } from "playwright";

const base = (process.env.SHIPSITE_URL || "").replace(/\/+$/, "");
const kind = process.env.SHIPSITE_BROWSER === "webkit" ? "webkit" : "chromium";
const PAGES = ["/", "/pricing/", "/about/", "/contact/", "/privacy/", "/terms/", "/cookies/", "/refund/"];
const controls = [];
const consoleErrors = [];
const failedRequests = [];
const overflow = [];
let allOk = true;

const rec = (name, ok, detail) => {
  ok = Boolean(ok);
  if (!ok) allOk = false;
  controls.push({ name, ok, detail: String(detail ?? "").replace(/\s+/g, " ").slice(0, 150) });
};
const text = (s) => (s || "").replace(/\s+/g, " ").trim();

function watch(page, tag) {
  page.on("console", (m) => {
    if (m.type() === "error" && !/report.only|delivered in report-only/i.test(m.text()))
      consoleErrors.push(`${tag}: ${m.text().slice(0, 140)}`);
  });
  page.on("requestfailed", (r) => {
    const why = (r.failure() && r.failure().errorText) || "";
    if (r.url().startsWith(base) && why !== "net::ERR_ABORTED") failedRequests.push(`${tag}: ${r.method()} ${r.url()} ${why}`);
  });
  page.on("response", (r) => {
    if (r.url().startsWith(base) && r.status() >= 400) failedRequests.push(`${tag}: ${r.status()} ${r.url()}`);
  });
}

async function audio(page) {
  return page.evaluate(() => {
    const a = window.__audio || { started: 0 };
    return { started: a.started, state: (a.ctx && a.ctx.state) || "none" };
  });
}

async function counter(page) {
  const m = await page.evaluate(() => {
    const t = document.body.innerText.match(/Sentence (\d+) of (\d+)/);
    return t ? [Number(t[1]), Number(t[2])] : null;
  });
  return m;
}

async function state(page) {
  return page.evaluate(() => (document.querySelector("[data-state]") || {}).getAttribute?.("data-state") || "none");
}

async function primaryLabel(page) {
  return text(await page.locator("[data-tool-primary]").innerText());
}

async function bounds(page, names) {
  return page.evaluate((sels) => sels.map(([name, sel]) => {
    const el = document.querySelector(sel);
    if (!el) return { name, missing: true };
    const r = el.getBoundingClientRect();
    return { name, bottom: Math.round(r.bottom), top: Math.round(r.top), h: Math.round(r.height) };
  }), names);
}

async function coreJob(page, tag, { upload, sample } = {}) {
  const started = Date.now();
  if (upload) {
    await page.setInputFiles("[data-primary-upload]", { name: "wonderland.epub", mimeType: "application/epub+zip", buffer: upload });
    await page.waitForSelector("select", { timeout: 60000 });
  } else if (sample) {
    const btn = page.locator("[data-demo-sample], button:has-text('Try a sample')").first();
    await btn.click();
    await page.waitForSelector("select", { timeout: 60000 });
  }
  const before = await counter(page);
  rec(`${tag} book parsed`, before && before[1] > 200, `Sentence ${before ? before[0] : "?"} of ${before ? before[1] : "?"}`);
  rec(`${tag} primary ready`, /play|resume|replay/i.test(await primaryLabel(page)), await primaryLabel(page));
  await page.locator("[data-tool-primary]").click();
  await page.waitForSelector('[data-state="playing"]', { timeout: 120000 });
  rec(`${tag} play starts`, true, `after ${Math.round((Date.now() - started) / 1000)}s`);
  rec(`${tag} play label is pause`, /pause/i.test(await primaryLabel(page)), await primaryLabel(page));
  const a1 = await audio(page);
  const c1 = await counter(page);
  await page.waitForTimeout(2600);
  const c2 = await counter(page);
  rec(`${tag} sentence advances while playing`, c2 && c1 && c2[0] > c1[0], `Sentence ${c1 ? c1[0] : "?"} → ${c2 ? c2[0] : "?"}`);
  const a2 = await audio(page);
  rec(`${tag} audio produced`, a2.started > a1.started || a2.state === "running", `sources started ${a2.started}, ctx ${a2.state}`);
  // play control pressed twice: it plays, then it pauses
  await page.locator("[data-tool-primary]").click();
  await page.waitForFunction(() => document.querySelector('[data-state="playing"]') === null, null, { timeout: 15000 });
  rec(`${tag} pause stops playback`, true, await state(page));
  rec(`${tag} pause label switches back`, !/pause/i.test(await primaryLabel(page)), await primaryLabel(page));
  const c3 = await counter(page);
  await page.waitForTimeout(2400);
  const c4 = await counter(page);
  rec(`${tag} position holds while paused`, c3 && c4 && c3[0] === c4[0], `Sentence ${c3 ? c3[0] : "?"}`);
  return c4 || c3;
}

const book = Buffer.from(await (await fetch(`${base}/alice.epub`)).arrayBuffer());
rec("input is a whole book", book.length > 50000, `${book.length} bytes of alice.epub`);

const browser = await (kind === "webkit" ? webkit : chromium).launch();

// ---------- desktop: every page ----------
const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await desktop.newPage();
watch(page, "desktop");
for (const route of PAGES) {
  await page.goto(base + route, { waitUntil: "load", timeout: 60000 });
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (over > 1) overflow.push(`desktop ${route} +${over}px`);
  rec(`desktop page ${route}`, (await page.locator("main#main").count()) === 1 && over <= 1, `overflow +${over}px`);
}

// ---------- desktop: the reader ----------
await page.goto(base + "/", { waitUntil: "load" });
await page.addInitScript(() => {
  try {
    window.__audio = { started: 0 };
    const orig = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) { window.__audio.started++; return orig.apply(this, a); };
    const RealAC = window.AudioContext;
    window.AudioContext = function (...a) { const c = new RealAC(...a); window.__audio.ctx = c; return c; };
  } catch {}
});
await page.reload({ waitUntil: "load" });
rec("no result before input", (await page.locator("[data-tool-output], .folio").count()) === 0, "empty result area waits");
const drop = page.locator("[data-primary-upload]");
rec("upload control present", (await drop.count()) === 1, "one file input, data-primary-upload");
await page.locator("[data-tool-primary]").dispatchEvent("click");
const need = await page.locator("[role=alert]").first().innerText().catch(() => "");
rec("press without a book answers", /epub/i.test(need), text(need));

// the site's own sample, then the visitor's own file
await coreJob(page, "sample", { sample: true });
// "Change book" is a label wrapping the reader's own file input, so changing
// books is choosing a different file through it, in place, with no dialog step
const change = page.locator(".bookhead label:has-text('Change book')").first();
rec("change book control present", (await change.count()) === 1 && (await change.locator("input[type=file]").count()) === 1, text(await change.innerText().catch(() => "")));
const sampleChapters = await page.locator("#chapter option").count();
await coreJob(page, "upload", { upload: book });
const ownChapters = await page.locator("#chapter option").count();
rec("change book swaps to the visitor's own book in place", ownChapters > sampleChapters, `chapters ${sampleChapters} → ${ownChapters}`);

// every adjust control, keyboard and mouse
const c = await counter(page);
await page.locator(".position button").nth(1).click();
const cNext = await counter(page);
rec("next sentence control", cNext && c && cNext[0] === c[0] + 1, `Sentence ${c ? c[0] : "?"} → ${cNext ? cNext[0] : "?"}`);
await page.locator(".position button").nth(0).click();
const cPrev = await counter(page);
rec("previous sentence control", cPrev && c && cPrev[0] === c[0], `Sentence ${cPrev ? cPrev[0] : "?"}`);
const slider = page.locator("input[type=range]").first();
await slider.focus();
await page.keyboard.press("ArrowRight");
const cSeek = await counter(page);
rec("seek slider moves the position", cSeek && cPrev && cSeek[0] !== cPrev[0], `Sentence ${cSeek ? cSeek[0] : "?"}`);

// speed and chapter keep the playback going
await page.locator("[data-tool-primary]").click();
await page.waitForSelector('[data-state="playing"]', { timeout: 30000 });
const speed = page.locator(".selectors select").nth(1);
await speed.selectOption({ label: "Faster (1.25x)" }).catch(() => speed.selectOption("1.25"));
await page.waitForTimeout(600);
rec("speed change keeps playback", (await state(page)) === "playing", await state(page));
const chapter = page.locator(".selectors select").nth(0);
const opts = await chapter.locator("option").allTextContents();
await chapter.selectOption({ index: 1 });
const cCh = await counter(page);
rec("chapter control jumps", cCh && cCh[0] === 1 && opts.length > 5, `Sentence 1 of ${cCh ? cCh[1] : "?"}, ${opts.length} chapters`);
await page.locator("[data-tool-primary]").click();
await page.waitForFunction(() => document.querySelector('[data-state="playing"]') === null, null, { timeout: 15000 });

// the position survives a reload
const saved = await counter(page);
await page.reload({ waitUntil: "load" });
await page.waitForSelector("select", { timeout: 60000 });
const back = await counter(page);
rec("position survives reload", back && saved && back[0] === saved[0] && back[1] === saved[1], `Sentence ${back ? back[0] : "?"} of ${back ? back[1] : "?"}`);

// the whole loop sits in the first screen at 1440x900
const b = await bounds(page, [
  ["book", ".bookhead, [data-primary-upload]"],
  ["result", ".folio, [data-tool-output]"],
  ["start", "[data-tool-primary]"],
  ["adjust", ".position"],
  ["chapter", ".selectors select"],
]);
const tall = b.filter((x) => x.missing || x.bottom > 900);
rec("loop in first screen 1440x900", tall.length === 0, b.map((x) => `${x.name}:${x.missing ? "missing" : x.bottom}`).join(" "));

// ---------- the contact form ----------
await page.goto(base + "/contact/", { waitUntil: "load" });
const form = page.locator("[data-shipsite-contact]");
rec("contact form present", (await form.count()) === 1, "one form, data-shipsite-contact");
await page.fill("input[type=email]", "reader@example.com");
await page.fill("textarea[name=message]", "The reader kept my place after reload — thank you. Testing the contact form end to end.");
await page.click("[data-shipsite-contact] button[type=submit]");
await page.waitForFunction(() => {
  const s = document.querySelector("[data-shipsite-status]");
  return s && s.textContent && s.textContent.trim().length > 0;
}, null, { timeout: 30000 });
const status = text(await page.locator("[data-shipsite-status]").innerText());
rec("contact message stored", !/error|failed|could not/i.test(status), status);

// ---------- phone: the core job without WebGPU ----------
const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
await phone.addInitScript(() => { delete Navigator.prototype.gpu; });
const p2 = await phone.newPage();
watch(p2, "phone");
for (const route of PAGES) {
  await p2.goto(base + route, { waitUntil: "load", timeout: 60000 });
  const over = await p2.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (over > 1) overflow.push(`phone ${route} +${over}px`);
}
await p2.goto(base + "/", { waitUntil: "load" });
await p2.setInputFiles("[data-primary-upload]", { name: "wonderland.epub", mimeType: "application/epub+zip", buffer: book });
await p2.waitForSelector("select", { timeout: 60000 });
await p2.locator("[data-tool-primary]").click();
await p2.waitForSelector('[data-state="playing"]', { timeout: 120000 });
const pC = await counter(p2);
rec("phone plays the book", pC && pC[1] > 200, `Sentence ${pC ? pC[0] : "?"} of ${pC ? pC[1] : "?"}`);
const pStart = await p2.locator("[data-tool-primary]").boundingBox();
rec("phone start button on first screen", pStart && pStart.y + pStart.height <= 844, pStart ? `bottom ${Math.round(pStart.y + pStart.height)}` : "missing");
await p2.locator("[data-tool-primary]").click();
await p2.waitForFunction(() => document.querySelector('[data-state="playing"]') === null, null, { timeout: 15000 });
rec("phone pause stops playback", true, await state(p2));
const pOver = await p2.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
rec("phone width fits", pOver <= 1, `scrollWidth +${pOver}px`);

await browser.close();
const out = { controls, consoleErrors, failedRequests, overflow };
if (downloads.length) out.downloads = downloads;
console.log("VERIFY_LIVE " + JSON.stringify(out));
process.exit(allOk && consoleErrors.length === 0 && failedRequests.length === 0 && overflow.length === 0 ? 0 : 1);
