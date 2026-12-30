# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
_(none yet)_

## Open issues
_(none yet)_

## Lessons
- 2026-12-30 · QA's tool-sample expect-audio allows only ~3s after the play click (ASSERT_SETTLE_MS=3000, pass on any Web Audio source start), so the reader sample can never wait for the 92MB Kokoro model: the sample's first line is pr — why: The alice sample failed "no sound started (0 Web Audio sources started)" while a cold engine takes ~9-10s to first audio; priming the cache made the first source start in 37ms in the same reproduction. (from run_ca8e813a-096)
