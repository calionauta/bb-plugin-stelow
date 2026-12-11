# Evidence — cut the documentation sinks

Collected at `/home/deploy/repos/bb-plugin-stelow` (card workspace, `pwd` and
`git rev-parse --show-toplevel` agree), branch `docs/cut-the-sinks`, final HEAD
`05b7558d59887c92c9d8b7e38b6396bb5c5d3487`, base `e6fcfb6c`.

## Before / after

`wc -lw` at `e6fcfb6c` vs the final checkout:

| file | before | after |
|---|---|---|
| `FEATURES.md` | 4,915 lines / 56,207 words | 1,116 lines / 29,547 words |
| `AGENTS.md` | 334 lines / 3,190 words | 151 lines / 1,200 words |
| `ARCHITECTURE.md` | absent | 25 lines / 356 words / 12 decisions |
| `docs/rfc-*.md` | 4 files / 3,286 words | deleted |

`git diff --stat e6fcfb6c..HEAD` = 15 files, +571 / −4,781.

## Publication check for `FEATURES.md`

- `package.json#files` does not include any root markdown.
- `find dist -name '*.md'` is empty.
- `server/drafting.ts` is absent in this repository; the done comment drafts from
  the card title (no reader of `FEATURES.md`).
- Only code comments mention `FEATURES.md` (`components/creation/composer-environment-seed.ts`,
  `lib/card-claims.mjs`, `lib/inbox-order-state.mjs`) — no runtime read.
- `README.md` links it as "internal feature inventory".

Conclusion: repository-only; there is no published surface to update. The PR body
states this with the same evidence.

## Refusal survival

- Old and new inventories were compared at the bullet level: 239 old bullets vs
  251 new. 19 of 251 entries carry no backticked owner, matching the file's own
  rule ("the test where one exists"); the other 232 name an owner path or symbol.
- Refusal language occurrences: 208 before, 151 after, across a 47% word cut.
- Six live uppercase symbols were compressed out of entries
  (`CARD_OWNER_RULES`, `REVIEW_PROTOCOL`, `STELOW_FROZEN_GATES`,
  `STELOW_PANEL_ID`, `STELOW_RED_FIRST`, `TYPESAFE_API_KEY`). Each still exists in
  code (`grep -rl` over `lib/ server/ components/ scripts/`), and the behaviour
  they guard survives in prose: the acceptance-mode entry still says strict
  refuses, advisory warns, off skips, and a typo can never reach off.
- Six test pointers that existed before the trim are no longer named
  (`tests/rework-rounds.test.mjs`, `tests/runtime-cli-advisory.test.mjs`,
  `tests/runtime-cli-done-gates.test.mjs`, `tests/runtime-cli-gap-scopes-cap.test.mjs`,
  `tests/runtime-cli-gaps.test.mjs`, `tests/terminality-contracts.test.mjs`).
  All six files exist and run in `npm test`; the guard is not lost, only the
  pointer. Verified with `comm` over sorted `tests/*.test.mjs` references.
- Four test-pinned blocks are byte-untouched:
  `tests/features-environment-contract.test.mjs`, `tests/contract-truth-gate.test.mjs`,
  `tests/settled-decisions-panel.test.mjs`, `tests/selection-metrics.test.mjs`
  (`git diff` over all four is empty).

## Guard tests

- `node scripts/check-agents-budget.mjs` → `AGENTS.md budget ok: 151 lines, 1200 words` (exit 0).
  `tests/agents-budget.test.mjs` fails when either dimension grows and when the
  stamped ceiling is raised above 1,200.
- `node scripts/check-architecture-symbols.mjs` → `architecture register ok: 12 decisions, every name resolves` (exit 0).
  `tests/architecture-symbols.test.mjs` plants a dead path, a dead identifier and
  a decision that names no symbol, and asserts each is reported. Both checks are
  in `test:source-shape` and the pre-commit hook.

## Gates at final HEAD

| Gate | Result | Evidence |
|---|---|---|
| `npm run lint` | pass | exit 0; `lint ok: 39 finding(s), all inherited — 39 recorded in scripts/lint-baseline.json` |
| `npm run quality:shape` | pass | exit 0; source shape, source budgets, test boot cost and lint baseline all ok |
| `npm run typecheck` | pass | `tsc --noEmit`, exit 0, no output |
| `npm test` | pass | exit 0, zero `^not ok` lines, every summary `fail 0`; also recorded by `bb stelow verify --tests` at `05b7558d` |
| `bb stelow scan --report` | clean | neutral report `verification/security-scan.json`; `npm audit --omit=dev` 0 vulnerabilities at this HEAD |

## Dead files

- `rfc-ask-dispatcher.md` 89 lines, `rfc-bb-orchestration-leverage.md` 122,
  `rfc-model-tier-hint.md` 119, `rfc-review-gates-multiselect.md` 118.
- `grep -rl` for each basename across the tree (excluding `node_modules`, `.git`,
  `.stelow`): 0 hits each.
- `tests/docs-index.test.mjs` covers the remaining docs with declared globs; its
  root set now includes `ARCHITECTURE.md`. No unlinked-doc deletion rule exists.

## PR

`gh pr view 574`: OPEN, base `master`, MERGEABLE, checks `verify`, `lint-title`,
Socket Security all SUCCESS. Body carries the before/after table, publication
evidence and refusal proof.
