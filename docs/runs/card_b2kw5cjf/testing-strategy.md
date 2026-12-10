---
version: 1
product_type: software
quality: production
context: brownfield
generated_by: stelow-workflow-testing-ai-code
generated_at: 2026-12-10
---

# Testing strategy — cut the sinks, not the files

The change has no new runtime behaviour. The guarded behaviour is **documentation
shape** plus **one read-only checker**, so the breadth rule of `production` applies to
the code that ships and is spent carefully on the prose that does not: two new guards,
four frozen pins, and one ledger a test cannot replace.

Assumptions, stated because the skill requires them: `quality: production` was read from
`state.md` (`config.quality`), not from spec-product frontmatter; `context: brownfield`
(660 test files already in `tests/`); no coverage tool is wired in `package.json`, so
coverage is not a gate here and suite membership is. Every number below was measured in
this checkout on 2026-12-10; where `plans/spec-tech.md` records a different one, both are
real and the checkout has moved.

## Tech Stack

| Concern | Tool | Evidence |
|---|---|---|
| Language | Node 22, ESM (`.mjs` + `.ts/.tsx` via `--experimental-strip-types`) | `package.json`, `.node-version` |
| Test runner | `node:test` + `assert/strict` | every `tests/*.test.mjs` |
| Shape/lint gates | `check-source-shape.mjs`, `check-source-budgets.mjs`, `check-test-boot-cost.mjs`, `oxlint`, `tsc --noEmit` | `npm run quality:shape`, `lint`, `typecheck` |
| Doc gates | `check-agents-budget.mjs`, `docs-index`, `agents-ui-rules-index`, four FEATURES pins | `test:source-budgets`, `test:source-shape`, `test:presets`, `test:settled-section` |
| Security | none wired (no SAST in this repo; `depcruise` is architecture, not security) | stated, not invented |

## Coverage and Risk Targets

| Path type | Scope | Required evidence |
|---|---|---|
| **Critical** | `FEATURES.md` — the published user contract; a wrong claim is product behaviour | four pin files green **and byte-identical**; every removed refusal clause classified in the ledger |
| **Critical** | `scripts/check-architecture-symbols.mjs` — a gate that must fail | planted-fixture red proof: dead symbol → exit 1 naming it |
| **Standard** | `AGENTS.md` — per-turn cost, preamble | stamped ratchet ≤1,200 words; `agents-ui-rules-index` untouched and green |
| **Standard** | `docs/rfc-*.md` deletion | `docs-index` green before and after; inbound-ref grep empty outside `.stelow/` |

## Test Scopes

| Scope | Type | Required evidence |
|---|---|---|
| scope-1 `agents-trim` | `test-unit` | `tests/agents-budget.test.mjs` gains a literal `maxWords <= 1200` pin; live file passes, a mutation of the constant fails |
| scope-1 `agents-trim` | `test-regression` | `tests/agents-ui-rules-index.test.mjs`, `scripts/agents-budget.json` measured **after** the trim, "stamped equals live" case green |
| scope-2 `architecture-register` | `test-unit` | new `tests/architecture-symbols.test.mjs`: live tree exit 0, planted dead symbol exit 1 naming it |
| scope-2 `architecture-register` | `test-integration` | `tests/docs-index.test.mjs` root set carries the fifth name; `README.md` names the file |
| scope-3 `features-inventory` | `test-regression` | the four pins — `features-environment-contract`, `contract-truth-gate`, `settled-decisions-panel`, `selection-metrics` — unmodified and green |
| scope-3 `features-inventory` | `test-characterization` | one-time removed-clause ledger (below), pasted into the PR body |
| scope-4 `delete-dead-rfcs` | `test-regression` | `test:source-shape` green; `rg` finds no inbound reference to the four names |

## The three proofs the acceptance names

### 1. `AGENTS.md` cap — red proof already exists

The ratchet is real and measurable today: `checkAgentsBudget(live, {maxWords: 1200})`
returns `["words: 3190 > max 1200"]` on the current file. So the guard is not
hypothetical — the file is over, and the trim is what turns it green. The new case pins
the ceiling as a constant (`1200`), so **raising the number is the failure**, not
exceeding it. Hand mutation: set the constant to `99999` in the test — it must fail
against the 3,190-word file; if it stays green the pin is theatre and is rejected. The
existing "stamped budget equals the live measurement" case keeps
`scripts/agents-budget.json` in lockstep, so a trim without a ceiling update still fails.

Not touched: `tests/agents-ui-rules-index.test.mjs` pins the `### UI vocabulary` table,
≥5 rule rows naming existing tests, the literal `Known debt`, and two live-recounted
numbers. The trim cuts narrative around them, never them.

### 2. `ARCHITECTURE.md` symbol check — both directions, fixture-first

`scripts/check-architecture-symbols.mjs` reads the register, takes each backticked token,
and resolves it: a path via `existsSync`, an identifier via `rg -l` in owned source
(`lib/`, `server/`, `components/`, `hooks/`, `scripts/`, `skills/`). Exit 1 listing every
dead one. A token that is neither a path nor an identifier is a **shape error**, not a
"dead symbol" — otherwise `npm test` inside a decision reads as a deletion and the
checker starts crying wolf.

The test proves the failure side with a fixture (temp dir, one decision naming
`no/such/symbol`), following `tests/contract-truth-gate.test.mjs`'s planted-claim
pattern: the positive matcher must return empty on the live tree **and** block on the
planted one. A check proven only by its happy path is how `contract_truth` spent its life
unwritten — that file says so in its own docstring.

Authorship: the agent that writes the checker does not write its test. The guard is
red-teamed by a fresh context given the requirement alone (AGENTS.md "Test value";
TDFlow 2026: human/fresh-authored 94.3% vs self-generated 68%).

### 3. No refusal lost — a ledger, deliberately not a test

The four pin files are the permanent proof for the refusals that are cheap to pin:
`features-environment-contract` (protected built-ins, the silent substitution, the
seed-then-override pair, the sibling seeds a limit does *not* freeze),
`contract-truth-gate` (three pre-control sentences that must be absent),
`settled-decisions-panel` (the six-field template and the when-to-write paragraph),
`selection-metrics` (cites `scripts/selection-metrics.mjs`, restates none of the retired
numbers).

Everything else is a one-time ledger, run in the work and pasted into the PR:

```sh
git show <base>:FEATURES.md > /tmp/before.md          # ref named in spec-tech.md
rg -c -i "\b(never|must|refus|will not|cannot|not allowed|only)\b" /tmp/before.md
# 648 matching lines on the current FEATURES.md; spec-product counts ~195 refusal bullets
# classify each removed clause: (a) kept in its entry, (b) named by one of the four pins,
# (c) anchored to the code/skill that fires it (rg "<phrase>" lib/ server/ components/ skills/)
git diff --stat origin/master -- tests/features-environment-contract.test.mjs \
  tests/contract-truth-gate.test.mjs tests/settled-decisions-panel.test.mjs \
  tests/selection-metrics.test.mjs                      # must be empty
```

A clause with no home is reverted, per the brief. No new permanent test is added for the
rest: a guard over 195 prose sentences is a source-text pin, and the guard contract bans
those unless they constrain topology, counts or refusals. The honest position is that most
refusals are guarded by the **freeze** (the pins cannot be edited to pass) and by the
ledger, not by 195 assertions.

## CI/CD Gates

| Gate | Condition | Action |
|---|---|---|
| word ceiling | `npm run test:source-budgets` fails — `AGENTS.md` over 1,200 words | **BLOCK** |
| dead decision | `node scripts/check-architecture-symbols.mjs` exits non-zero | **BLOCK** |
| pin edited | any of the four FEATURES pin files appears in `git diff` | **BLOCK** — the "no refusal lost" proof is void |
| contract truth | `FEATURES.md` carries a pre-control claim (`test:presets`) | **BLOCK** |
| dead docs | `docs-index`: an unindexed doc or a stray root `.md` | **BLOCK** |
| code gates | `lint`, `quality:shape`, `typecheck`, `npm test` non-zero | **BLOCK** |
| inventory size | `wc -l FEATURES.md` moved up | **WARN** — reported in the PR; no ratchet by decision (spec-tech: "the next lever") |
| flaky rate | none wired; suite is deterministic `node:test` | n/a, stated not assumed |

## Anti-Patterns

Canonical list: `references/guard-contract.md`. Three refusals specific to this card:

- **No line ratchet on `FEATURES.md`.** It would be a budget nobody agreed to, spent on a
  file whose honest number is unknown until the inventory exists. Reported, not enforced.
- **No automatic "unlinked doc" deletion rule.** Measured upstream in the brief: 24 of 40 files
  flagged, 20 of them false positives. Spot-checked here on 2026-12-10: the four named
  RFCs have 3 inbound hits each and all of them are `.stelow/` planning artifacts, i.e.
  no real link — while `docs/` holds 43 markdown files and `docs-index` passes for every
  one of them. A rule keyed on "no reference" destroys 39 working docs to delete 4.
- **No presence pin for the README link.** "README names `ARCHITECTURE.md`" is an
  existence assertion; the grep goes in the PR body, where a reviewer can judge it.

## Execution

Targeted locally: the five affected suites (`test:source-budgets`, `test:source-shape`,
`test:presets`, `test:settled-section`, `test:kanban-layout`). `npm test` in CI, where the
~3-minute cost buys the regression surface this card touches everywhere it says "docs".
Full-suite runs in-loop measured ~zero gain (ProgramBench 2026).

## Limitations

- The symbol checker cannot be red-proved on the live tree before `ARCHITECTURE.md`
  exists; the fixture is the red proof and it is the only one that will ever exist.
- `docs-index` gaining a fifth root name is a **baseline**, not a new guard: it already
  passes today and its red proof would have to come from a fixture the test does not have.
  Recorded as such rather than dressed up as a fail-observed guard.
- Scope-3's evidence is process, not a gate: a future trim has no guard preventing it from
  dropping a refusal again. That debt is named in the PR; the four pins reduce it, they do
  not close it.
- No coverage number is quoted because there is no instrument; anyone reading "coverage" in
  this file should read "suite membership".
