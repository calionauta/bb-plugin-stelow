export const meta = {
  name: "features-inventory-sections",
  description: "Rewrite FEATURES.md sections into a compact inventory, one output file per section",
  phases: [{ title: "Rewrite sections" }],
}

const FILE = "/home/deploy/repos/bb-plugin-stelow/FEATURES.md"
const OUT = "/home/deploy/tmp/sinks"

const sections = [
  { n: 2, from: 472, to: 1172 },
  { n: 3, from: 1173, to: 1732 },
  { n: 4, from: 1733, to: 2090 },
  { n: 5, from: 2091, to: 2652, extra: "The entry about the selection control MUST contain the exact string `scripts/selection-metrics.mjs`, and MUST NOT restate any of these retired numbers: 176-256, 15-18%, 216px, 40/216, 18.5%, 34px." },
  { n: 6, from: 2653, to: 2860, extra: "The bullet describing the preset manager contains two paragraphs beginning `Two known limits, stated rather than hidden:` and continuing with `the picker freezing is the *only* thing frozen:`. Reproduce them verbatim, unchanged, inside that entry, and keep the words silent, protected, prefill/seed and 'change it' where the original states them." },
  { n: 7, from: 2861, to: 3634 },
  { n: 8, from: 3635, to: 3830 },
  { n: 9, from: 3831, to: 4100 },
  { n: 10, from: 4101, to: 4897, extra: "This section holds rules, adoption notes and cross-cutting rules rather than per-feature bullets. Keep every rule as one compressed line; do not delete a rule that has no other home." },
  { n: 11, from: 4898, to: 4915, extra: "This is the list of known limitations. Keep every limitation, with its owner and the refusal it states." },
]

function promptFor(s) {
  return `Rewrite one section of the documentation file ${FILE} as a compact feature inventory.

TASK
1. Read ONLY lines ${s.from}-${s.to} of ${FILE} (read tool, offset ${s.from}, limit ${s.to - s.from + 1}). Do not read the rest of the file.
2. Write the rewritten section with the write tool to ${OUT}/section-${s.n}.md. Do not modify any other file. Do not run git. Do not touch .stelow/ or stelow.json. Do not read or edit tests.

RULES
- Keep the same feature order and the same "- **Feature name** (\`owner\`)." bullet shape: one original bullet in, one entry out.
- Each entry states, in at most 60 words: the behaviour a person sees, then EVERY refusal, limit or deliberate omission the original states (compressed, never dropped), then the owner path or symbol the original names, kept in backticks.
- The section heading and its italic subtitle are the first two lines of your output, unchanged.
- Keep a fenced code block only when it carries a refusal string, a copy-paste template, or measured evidence a test pins. Otherwise drop it.
- The words never, refused, refuses, cannot, must, only, not allowed, deliberately are the point of this file: a clause containing one of them must survive inside the entry it belongs to.
- Keep feature names verbatim. No new facts, no invented behaviour, no editorial commentary. English only.
${s.extra ? `- ${s.extra}` : ""}

Write only the section body to ${OUT}/section-${s.n}.md, then reply with one line: "section ${s.n} written".`
}

const results = await parallel(sections.map((s) => () => agent(promptFor(s), { label: `section-${s.n}` })))
return results
