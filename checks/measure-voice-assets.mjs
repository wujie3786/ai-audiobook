#!/usr/bin/env node
// Checks the reader's real narration engine on the deployed origin: the pinned
// Kokoro weights must arrive byte-complete from the site's own /voice/ path, or
// every visitor silently falls back to a system voice. Prints one MEASURE line each.
import { createHash } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";

const base = (process.env.SHIPSITE_URL || "").replace(/\/+$/, "");
const narrate = readFileSync("lib/narrate.mjs", "utf8");
const rev = (narrate.match(/REV\s*=\s*['"]([0-9a-f]{40})['"]/) || narrate.match(/['"]([0-9a-f]{40})['"]/) || [])[1];
const sha = (buf) => createHash("sha256").update(buf).digest("hex");
const lines = [];
function measure(name, ok, value, unit, detail) {
  lines.push(`MEASURE ${JSON.stringify({ name, ok: Boolean(ok), value, unit, detail })}`);
  return Boolean(ok);
}

let allOk = true;
const check = (name, ok, value, unit, detail) => { allOk = measure(name, ok, value, unit, detail) && allOk; };

check("voice revision pinned", /^[0-9a-f]{40}$/.test(rev || ""), rev || "none", "rev", "revision read from lib/narrate.mjs");

const parts = ["part0.bin", "part1.bin", "part2.bin", "part3.bin", "part4.bin"];
const extras = ["config.json", "tokenizer.json", "tokenizer_config.json", "af_heart.bin"];
let modelBytes = 0;
const model = [];
let matched = 0;
let files = 0;

for (const name of [...parts, ...extras]) {
  const res = await fetch(`${base}/voice/${rev}/${name}`).catch(() => null);
  if (!res || !res.ok) { check(`voice file ${name}`, false, 0, "bytes", `GET /voice/${rev}/${name} → ${res ? res.status() : "no response"}`); continue; }
  const buf = Buffer.from(await res.arrayBuffer());
  files++;
  const local = `dist/voice/${rev}/${name}`;
  const localOk = existsSync(local) ? sha(readFileSync(local)) === sha(buf) : true;
  if (localOk) matched++;
  if (parts.includes(name)) { modelBytes += buf.length; model.push(buf); }
  check(`voice file ${name}`, buf.length > 0 && localOk, buf.length, "bytes", existsSync(local) ? "sha256 equals the built file" : "served, no local build to compare");
}
check("voice files served", files === parts.length + extras.length, files, "files", `${parts.length + extras.length} expected`);
check("model parts byte-complete", modelBytes === 92361116, modelBytes, "bytes", "92361116 bytes pinned in lib/narrate.mjs");
check("model sha256", model.length === parts.length, model.length === parts.length ? sha(Buffer.concat(model)) : "incomplete", "sha256", "hash of the reassembled q8 model");

for (const name of ["narrate.js", "unpack.js", "ort-wasm-simd-threaded.jsep.wasm"]) {
  const res = await fetch(`${base}/${name}`).catch(() => null);
  const buf = res && res.ok ? Buffer.from(await res.arrayBuffer()) : null;
  check(`engine file ${name}`, Boolean(buf && buf.length > 1000), buf ? buf.length : 0, "bytes", "served from the site's own origin");
}

console.log(lines.join("\n"));
process.exit(allOk ? 0 : 1);
