// One shared renderer for the site's frozen copy.
//
// Content in content/*.json is written with the plan's light markup:
//   [label](/path/)   -> <a href="/path/">label</a>
//   **bold**          -> <strong>bold</strong>
// Anything else is plain text. Every page renders through this helper so a
// copy edit in the JSON is what a visitor reads, and so the build check never
// sees a bare expression printing visible "[label](/href)" brackets.
import type { ReactNode } from "react";

type Token = { key: string; node: ReactNode };

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;
const BOLD = /\*\*([^*]+)\*\*/g;
const ITALIC = /\*([^*\n]+)\*/g;

/** Render one paragraph (or heading, label, answer) of frozen copy. */
export function renderCopy(text: string | undefined | null): ReactNode {
  if (!text) return null;
  const plain = String(text);
  const tokens: Token[] = [];
  let index = 0;
  let n = 0;
  while (index < plain.length) {
    LINK.lastIndex = index;
    BOLD.lastIndex = index;
    ITALIC.lastIndex = index;
    const link = LINK.exec(plain);
    const bold = BOLD.exec(plain);
    const italic = ITALIC.exec(plain);
    const hit = [link, bold, italic]
      .filter((m): m is RegExpExecArray => Boolean(m))
      .sort((a, b) => a.index - b.index)[0];
    if (!hit) break;
    if (hit.index > index) tokens.push({ key: `t${n++}`, node: plain.slice(index, hit.index) });
    if (hit === link) {
      const [, label, href] = hit;
      tokens.push({ key: `t${n++}`, node: <a key={`a${n++}`} href={href}>{label}</a> });
    } else if (hit === bold) {
      tokens.push({ key: `t${n++}`, node: <strong key={`s${n++}`}>{hit[1]}</strong> });
    } else {
      tokens.push({ key: `t${n++}`, node: <em key={`i${n++}`}>{hit[1]}</em> });
    }
    index = hit.index + hit[0].length;
  }
  if (index < plain.length) tokens.push({ key: `t${n++}`, node: plain.slice(index) });
  if (tokens.length === 0) return plain;
  return tokens.map((t) => <span key={t.key}>{t.node}</span>);
}

/** Render a short list of frozen-copy strings (points, bullets, FAQ answers). */
export function renderCopyList(items: readonly string[] | undefined | null): ReactNode {
  if (!items || items.length === 0) return null;
  return items.map((item, i) => <li key={i}>{renderCopy(item)}</li>);
}
