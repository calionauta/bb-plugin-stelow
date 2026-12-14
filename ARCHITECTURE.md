# Architecture — the decisions the code does not show

One line per consequential decision, in one shape and no other:

> We do X, not Y, because Z.

Each line ends by naming the symbol or path it constrains. That name is the
expiry trigger: when it disappears, the decision no longer applies and is
deleted, not kept for history. `scripts/check-architecture-symbols.mjs` reports
any decision whose named path is gone or whose named identifier greps nowhere in
`lib/`, `server/`, `components/`, `hooks/` or `scripts/`. No dates, no ADR folder,
no per-decision files.

- We keep the stage transition table in `lib/advance-contracts.mjs`, not in each caller, because two copies of the table drift.
- We end every refusal with a named exit (`lib/ownership-refusal.mjs`), not a bare error, because a refusal without a door is a deadlock with a good error message.
- We treat `archived` as terminal to automation and reversible by one human action (`lib/card-status.mjs`), not as a deletable row, because an accidental archive has destroyed run files and history.
- We sync `skills/` from upstream through `scripts/sync-stelow-assets.mjs`, not by hand, because the upstream ledger is the only provenance.
- We keep the repository root to the contract markdown (`tests/docs-index.test.mjs`), not loose plans, because a root file has no index to expire it.
- We measure document budgets from the file (`scripts/check-agents-budget.mjs`), not from a remembered number, because a stated literal drifts.
- We enforce the UI vocabulary with tests (`tests/agents-ui-rules-index.test.mjs`), not prose, because a sentence does not intercept a commit.
- We give every RPC refusal one cause vocabulary (`lib/rpc-refusal-cause.mjs`), not per-handler strings, because the UI branches on it.
- We derive selection geometry in `scripts/selection-metrics.mjs`, not in prose, because copied measurements drifted across six files.
- We keep one question contract per stage (`lib/question-contracts.mjs`), not ad-hoc asks, because an unanswered wait must stay visible on the card.
- We store card state only through the helper (`data/stelow`), not by hand, because a hand-edited copy is a stage the guard later refuses.
- We generate per-card evidence into `docs/runs/`, not into a maintained document, because a bundle written twice is a bundle that disagrees with itself.
- We draw an explore artifact's diagram from a `stelow-diagram` data block (`lib/diagram-block.mjs`), not from authored Mermaid syntax, because a picture derived from the same facts as the prose cannot disagree with it and a refusal can name the field that broke it.
