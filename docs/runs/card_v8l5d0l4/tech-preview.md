# Tech preview — ask ownership + flow routing (breadth: Core)

Recon receipt: `.stelow/2026-12-09/sw-card_v8l5d0l4/context/recon-receipt.json` —
cymbal/ripwire/sem/ast-grep/xerj all available. Workspace `/home/deploy/repos/bb-plugin-stelow`.

## Where an ask is decided (the seam this feature extends)

- `bb stelow ask` CLI: `server/runtime/cli/cli-ask.ts` → `createAskCommand`.
  `parseAskIntent` (`server/runtime/cli/cli-ask-gate.ts:66`) parses `--tag`,
  `--question`, `--option`, etc. into `AskIntent { threadId, tag, groups }`.
- Refusal chain: `askRefusals` → `gateAsk` (`cli-ask-gate.ts:200`) →
  `decideAskGate` (`lib/question-gate.mjs:245`). The gate is documented as
  "the single decision point for every ask refusal"; precedence is
  duplicate → substance → scope shape → evidence.
- Opening the card: `blockOnAnswer` (`cli-ask.ts:74`) marks the card
  `awaiting-answer` and blocks. A refused ask never reaches here, so it never
  pings anyone.

## Reusable precedents named by the request

- `lib/transient-run-retry.mjs` — a pure rules module: exported constants,
  a small classifier (`isRetryableRunError`), a budget (`MAX_AUTO_RETRIES`),
  and one decision fn (`shouldAutoRetryRun`). The policy table should
  mirror this shape: rule ids + a pure resolver.
- `lib/decision-points.mjs` — registry of decision points, each with
  `defaultMode`, `modes`, `thresholds`, question kinds. Invariant
  (`docs/decision-routing.md:11-13`): "no point sits at a stage transition or
  artifact acceptance." `preset-tier` is the shadow precedent: records
  agreement, never overrides, `defaultMode: "rules"`.
- `lib/decision-challenge.mjs` — `isChallengeable` / `requiresChallenge` /
  `contradictionOf`. A receipt is challengeable unless superseded or stale.
- `lib/decision-receipts.mjs` / `server/decision-store.ts` — receipt rows and
  the three decision tables.
- `docs/decision-routing.md` — deterministic rules first, API fallback says so,
  never a silent LLM.

## Constraints and blast radius

- Ask contract change touches every worker that asks (`--owner` becomes
  required). The CLI usage string and `parseAskIntent` are the entry; the gate
  is the enforcement. Missing owner must refuse with both exits named.
- `decideAskGate` is pure and pinned by `tests/ask-gate.test.mjs` /
  `tests/ask-shape.test.mjs`; adding an `owner` input must keep the existing
  precedence matrix green.
- Shadow mode must not open, close, or suppress anything on the card: the only
  new write is a recorded shadow decision (trail/receipt) for a valid `flow`
  ask, and the ask still opens.
- Repo gates: `npm run typecheck`, `npm test`, `npm run lint`,
  `npm run quality:shape`. Quality is `production` → full paths + tests.
- Release automation present (release-please) → conventional commit types
  required; branch → PR, never push to master.
