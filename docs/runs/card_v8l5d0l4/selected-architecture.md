# Selected architecture — ask ownership (shadow)

Reads: `plans/spec-product_v1.md` (v1), `scope-map.json`
(card-v8l5d0l4-scope-map-v1), `interfaces/interfaces.md`
(existing-interface-no-comparison). Breadth: 3 directions + hybrid.

## The construction question

Where do the three new responsibilities live — reading the owner, classifying it
by shape, and recording the would-be flow decision — without adding a second
place that can refuse an ask or a second place that records a decision?

## Directions

### A — Gate-centric, pure modules (picked, with C's registry entry)

- `lib/question-ownership.mjs` (pure): classes + shape cues + `ownershipRefusal`.
- `lib/question-policy.mjs` (pure): rule ids + `resolvePolicyDecision`.
- `lib/question-ownership-metrics.mjs` (pure): aggregation.
- `lib/question-gate.mjs` calls `ownershipRefusal` inside `decideAskGate`,
  keeping the single refusal precedence.
- The CLI parses `--owner` (`parseAskIntent`), forwards it through `gateAsk`.
- `lib/decision-points.mjs` gains `question-ownership` (`defaultMode: "rules"`).
- Shadow recording is one thin step in `askRefusals` (cli-ask.ts) after the
  gate, using the existing decision-receipt + action-log seams.

**Trade-off:** more small modules, but every rule is a pure function with a
node test and the gate stays the only refusal point.

### B — CLI-centric

Put parsing, classification, and recording in `cli-ask-gate.ts`; no new lib
modules. **Rejected:** the shape matrix and the policy table would be pinned by
regex against a large TS file, and the "single decision point" would move from
`question-gate.mjs` into the CLI — the exact drift the gate docstring warns
against.

### C — Point-centric from day one

Route the ownership classification through the decision router (`decide()`),
making `question-ownership` api-capable immediately.
**Rejected as the primary path:** the request adds no provider and no model
call, and a fuzzy API decision before the deterministic cues are calibrated
inverts the `preset-tier` shadow precedent. Adopted only its **registry entry**.

## Hybrid chosen = A + C's registry

Deterministic rules answer; the point is registered (`defaultMode: "rules"`) so
it is visible and configurable, but it never calls the API. This is the
`preset-tier` path: registered, shadow-recording, never overriding.

```
bb stelow ask --owner flow ...
        │
        ▼
parseAskIntent (cli-ask-gate.ts)  ── owner on AskIntent
        │
        ▼
gateAsk → decideAskGate (lib/question-gate.mjs)
        │  duplicate → substance → OWNERSHIP SHAPE → scope shape → evidence
        │        └─ lib/question-ownership.mjs (pure)
        ▼
askRefusals (cli-ask.ts)
        │  owner === flow ? recordShadow (receipt + action log) : skip
        │        └─ lib/question-policy.mjs (pure) names the rule
        ▼
blockOnAnswer  ── ask still opens, unchanged this cycle
```

## Flow

1. Worker supplies `--owner`. Missing/unknown → refused with both exits.
2. `owner === flow` and any option changes scope/acceptance/files-outside-scope/
   cost → refused, `product` named.
3. `owner === flow` and shape-clean → shadow receipt at `question-ownership`
   (shadow:true) + one action-log line; the ask opens as today.
4. `product` / `blocked` → no shadow write; ask opens as today.
5. Measurement aggregates shadow receipts against the ask's open/answer times.

## Trade-off

- **Gained:** one refusal point (the gate), one policy table (pure), one recorder
  step, and a registry entry that a later enforcing card can flip without
  moving code.
- **Sacrificed:** this cycle suppresses nothing, so the human is still pestered
  by a valid `flow` ask; the feature's win waits for the measurement. That is
  the spec's own shadow-first bargain.

## Risks

- The CLI→gate threading is wiring, not logic; pinned by one wiring test.
- Reusing decision receipts for a shadow decision needs a clear `shadow: true`
  so a future enforcing flip does not read a shadow receipt as a real one.
- The shape cues are textual; the shadow data is what will sharpen them.

## Exclusions

- No enforced suppression, no decided-row UI, no challenge suppression.
- No provider, no model call, no new table.
- No change to `product`/`blocked` behaviour.

## Construction Pattern

The chosen construction is **gate-centric with pure policy leaves**: the ask
gate (`lib/question-gate.mjs`) stays the single refusal point, and it calls
pure modules that each own one rule. The CLI (`cli-ask-gate.ts`) parses
`--owner` and forwards it; the recorder (`cli-ask.ts`) writes the shadow record
after the gate passes. No module imports the BB host, so the whole rule surface
is unit-tested without a card.

| Layer | Owns | Never does |
|-------|------|------------|
| `lib/question-ownership.mjs` | classes, shape cues, `ownershipRefusal`, `shadowRecord` | open or close a card, call a model |
| `lib/question-policy.mjs` | rule table + `resolvePolicyDecision` | touch storage or the clock |
| `lib/question-gate.mjs` | refusal precedence (duplicate → substance → ownership → shape → evidence) | persist anything |
| `server/runtime/cli/cli-ask-gate.ts` | parse `--owner`, default tagged asks to product, call the gate | own a second refusal point |
| `server/runtime/cli/cli-ask.ts` | call `recordShadowOwnership` after the gate passes | suppress the ask this cycle |

## Scope Compatibility

Every scope in the map lands on this pattern without a new seam:

| Scope | Where it lands |
|-------|----------------|
| scope-1 owner contract | `parseAskIntent` + `gateAsk` + `decideAskGate` input |
| scope-2 ownership shape | `ownershipRefusal`, called inside `decideAskGate` |
| scope-3 policy table | `question-policy.mjs`, called by `shadowRecord` |
| scope-4 decision point | `DECISION_POINTS` entry, `defaultMode: "rules"` |
| scope-5 shadow recorder | `recordShadowOwnership` in `cli-ask.ts` |
| scope-6 measurement | `aggregateShadow`, a pure aggregator |
| scope-7 tests | node tests over the pure leaves + one wiring pin |
