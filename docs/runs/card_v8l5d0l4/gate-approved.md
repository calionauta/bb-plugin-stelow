---
gate: gate
artifact: product-spec
artifact_path: .stelow/2026-12-09/sw-card_v8l5d0l4/plans/spec-product_v1.md
approved: true
approved_via: auto (Review Mode=Auto)
selected_by: llm
review_gates: []
approved_at: 2026-12-09
---

# Product spec approved — gate

Review mode is `Auto` and no review gate is selected for this card
(`review_gates: []` in `state.md`), so this gate does not park for a person: the
worker decides, records the decision here, and advances.

## What was approved

`plans/spec-product_v1.md` — give every ask an owner; a `flow` question is
recorded (shadow) and never suppresses a product question; enforce only after
the measurement exists.

The critique's six gaps are auto-resolved (Auto mode) in
`critiques/critique-report.md`; the spec's IN/OUT is unchanged and
`appetite_fit` stays `fits`.

## Claim verification (gate:5, run anyway)

Every path the spec names exists and behaves as cited:

- `server/runtime/cli/cli-ask.ts` — `createAskCommand` runs
  `parseAskIntent` → `askOwningCard` → `verifyAskSurface` → `askRefusals` →
  `blockOnAnswer`. A refused ask returns before `blockOnAnswer`. Matches.
- `server/runtime/cli/cli-ask-gate.ts:72` — `parseAskIntent` builds
  `AskIntent { threadId, tag, groups }`; `--owner` threads here. Matches.
- `server/runtime/cli/cli-ask-gate.ts:204` — `gateAsk` builds the
  `decideAskGate` input. Matches; this is where `owner` is passed through.
- `lib/question-gate.mjs:245` — `decideAskGate` is the single refusal point
  (duplicate → substance → scope shape → evidence). Matches.
- `lib/transient-run-retry.mjs` — named constants + one pure classifier, the
  shape the policy table mirrors. Matches.
- `lib/decision-points.mjs` — registry with per-point `defaultMode`; six points
  default to `"rules"`. Matches.
- `docs/decision-routing.md:14` — "no point sits at a stage transition or
  artifact acceptance". Matches; the spec preserves it and a test asserts it.
- `lib/decision-challenge.mjs:20,32` — `isChallengeable` / `requiresChallenge`.
  Matches; the shadow receipt is the object the door will reach once enforcing.

No discrepancies; nothing claimed that was not found.

## Assumptions resolved at this gate

- `shadow_scope`: items 1–3 ship recording + measurement; enforcing (suppress
  the flow ask, decided-row UI) is OUT and deferred to a later card.
- `contract_change`: `--owner` becomes required; the refusal names both exits
  and the change is declared in FEATURES/CHANGELOG, never silently defaulted.
- `store`: one decision receipt at `question-ownership` (shadow) plus one
  action-log line; measurement reads the action log.
