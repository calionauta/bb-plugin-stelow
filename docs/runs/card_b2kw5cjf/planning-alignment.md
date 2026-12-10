---
version: 1
product_type: software
quality: production
review_mode: Auto
classification: aligned
spec_product: specs/spec-product.md
spec_tech: plans/spec-tech.md
baseline: origin/master @ e6fcfb6c
generated_by: stelow-workflow-tech-planning (planning:15)
generated_at: 2026-12-10
---

# Planning alignment — tech plan vs product spec

Scope of this check: `plans/spec-tech.md` (4 scopes) against
`specs/spec-product.md` (IN / OUT / Acceptance / Solution), with
`plans/stack-research.md` and `plans/testing-strategy.md` as measured inputs.
Depth is `production`: every scope's Done criterion and Verify command is
checked against the live tree, not just against the product's prose.

## Verdict

**`aligned` — the product spec does not need a new version.** No scope in the
tech plan contradicts an IN item, an OUT exclusion, or an Acceptance clause.
Auto review mode therefore segues; no `spec-product_{v+1}` is written.

The check did find **five findings, none of them in the product spec**. Three
are tech-plan wording that must be amended before scope-1 starts, one is a
measurement rule for the PR body, and one is an execution precondition:

| # | Finding | Lives in | Severity |
|---|---|---|---|
| A | The workspace is on `fix/question-expiry-reask` (a different card's branch), not on `docs/cut-the-sinks`; its `FEATURES.md` carries that card's +32 lines | execution | **blocking for execution** (not for spec) |
| B | scope-3 names "9 job sections"; the baseline file has **13 `##`** — 4 non-job sections carry limits/decisions with no stated disposition | tech plan | high |
| C | scope-2 adds a test file but does not say how it enters an npm band; `suite-wiring` + `TEST_SCRIPT_FLOOR = 99` make silence a red gate | tech plan | high |
| D | scope-4 is typed `chore`, which is not a valid scope type | tech plan | medium |
| E | Two dependency artifacts quote counts from different trees; the PR body must quote the baseline, not the checkout | measurement | medium |

A and E do not change the product; B, C and D are tech-plan wording. None
triggers the `product_needs_update` or `blocking` branch of the alignment
check, so nothing here is a reshape.

## What "aligned" is proven against

Each product acceptance clause maps to a scope and a command. Measured
2026-12-10 in `/home/deploy/repos/bb-plugin-stelow`.

| Product spec (IN / Acceptance) | Tech plan | Reality check |
|---|---|---|
| `FEATURES.md` inventory: behaviour + refusal/limit + owner, one entry per feature | scope-3 | file exists, 4,915 lines at baseline; 9 numbered job sections confirmed (`## 1.`–`## 9.`) |
| Test-pinned blocks stay verbatim (four pin files) | scope-3 Verify | `test:presets` runs `features-environment-contract` + `contract-truth-gate`; `test:settled-section` runs `settled-decisions-panel`; `test:kanban-layout` runs `selection-metrics`. All four present, and all four are byte-identical to `origin/master` (`git diff --stat` empty). |
| `AGENTS.md` ≤1,200 words, ceiling lowered, stamp = live | scope-1 | `AGENTS.md` = 334 lines / 3,190 words; `scripts/agents-budget.json` = `{maxLines:334, maxWords:3190}` (stamp equals live, so the ratchet is honest) |
| `ARCHITECTURE.md` + checker + failing-fixture test + root-set entry + README link | scope-2 | `ARCHITECTURE.md` absent; `tests/docs-index.test.mjs:19` is a literal 4-name `Set`; checker and test do not exist |
| Four dead RFCs deleted, `rfc-question-contracts.md` kept | scope-4 | all four named files exist at baseline; `rg` finds **zero** non-`.stelow` inbound refs to the four; `docs-index` passes 2/2 because `docs/README.md:93` declares `rfc-*.md` as a glob |
| No unlinked-doc rule, no ADR process, no docs reorg | scope-4 / non-goals | `docs-index` already is the correct unlinked-doc rule; plan does not add one |
| Gates: `lint`, `quality:shape`, `typecheck`, `npm test` | per-scope Verify (targeted) + PR gate | consistent with "targeted locally, full in CI" |

## A. Blocking-for-execution: wrong branch, borrowed file

`spec-tech.md` frontmatter says the baseline is `origin/master @ e6fcfb6c on
branch docs/cut-the-sinks`. The workspace is **not** there:

```
$ git branch --show-current           fix/question-expiry-reask
$ git rev-parse --short HEAD          db574425
$ git diff --stat origin/master -- FEATURES.md
  FEATURES.md | 32 ++++++++            (another card's feature, now committed)
$ git rev-parse --short docs/cut-the-sinks
  e6fcfb6c                             (the intended branch exists, clean, = master)
```

`FEATURES.md` on this branch carries a section
("A question that expires gets one re-ask…", +32 lines, +5 feature bullets) that
belongs to a different card. Rewriting `FEATURES.md` here would fold that card's
work into the inventory diff (or destroy it with a checkout) — the first is a
wrong PR, the second is forbidden by `AGENTS.md` ("Never run `git checkout -- .`…
on a dirty tree").

The checkout also **moved during this check**: it began at `5cab061e` with 24
uncommitted files and is now `db574425` with a clean tree. That is the
shared-checkout hazard `AGENTS.md` names, observed live; the precondition below
is not hypothetical.

**Precondition before any scope runs:** execute in a clean worktree on
`docs/cut-the-sinks` (which already exists at `e6fcfb6c`), or wait for the
`fix/question-expiry-reask` card to settle. Do not start scope-1..4 in this
workspace state. This is an execution gate, not a spec change.

## B. scope-3 under-enumerates the file

scope-3 says "one entry per feature across the **9 job sections**". The
baseline file has **13 `##`** at `origin/master`:

```
## 1. Capture … ## 9. Explore track          (9 job sections — scope-3 is right)
## BB 0.43 adoption notes (deliberate scope)
## Canonical stages and host-native execution
## Cross-cutting rules (apply to every feature above)
## Known limitations (decision enforcement)
```

Four non-job sections carry exactly the class of content the product protects:
"deliberate scope", canonical stage rules, cross-cutting refusals, and a
"Known limitations" list. scope-3's "Keep cross-cutting rules as rules" covers
one of them and says nothing about the other three. Left as written, an
executor can delete a limit section and still satisfy every scope-3 Verify
(`test:presets`, `test:settled-section`, `test:kanban-layout` do not read
those sections).

**Correction (tech plan):** scope-3 names all 13 `##` and states a disposition
per section — numbered sections become the inventory; the four non-job sections
are kept as sections (they are not features) with their refusal/limit sentences
preserved, or their surviving claim is folded into the owning feature entry and
the section is deleted with one pointer line. Which of the two is chosen must
be written down; "not mentioned" is how content disappears.

## C. scope-2 must name its test band

scope-2 targets `package.json (script band)` but never says whether the new
`tests/architecture-symbols.test.mjs` is a **new band** or **appended** to an
existing one. Both gates make the omission fatal rather than cosmetic:

- `scripts/git-hooks/pre-commit` runs `suite-wiring`: "A test file outside
  every npm band passes in isolation and never runs in CI."
- `lib/test-script-floor.mjs` exports `TEST_SCRIPT_FLOOR = 99`, and the live
  `package.json` declares exactly 99 `test:` bands. Adding a band without
  raising the floor to 100 in the same commit fails `test:test-script-floor`.

**Correction (tech plan), pick one explicitly:**

1. *Preferred, smaller diff:* append `&& node --test tests/architecture-symbols.test.mjs`
   to `test:source-shape` (it already runs `tests/docs-index.test.mjs`, the
   same doc-shape family). No floor change; `npm test` already includes
   `test:source-shape`.
2. New `test:architecture-symbols` band **and** raise `TEST_SCRIPT_FLOOR` to
   `100` in the same commit.

The plan as written is a coin-flip the executor would settle by guessing.

## D. scope-4's type is not one of the five

`references/scopes-and-sequencing.md` allows `feature`, `optimization`, `spike`
and the `test-*` types. scope-4 is typed `chore`, which routes nowhere.
Deleting four unreferenced docs is a delivery unit with a verifiable DoD, so it
retypes to **`feature`** (worker + verify) — or is folded into scope-3. Do not
leave `chore` in `spec-tech.md`.

## E. Baseline numbers: quote the baseline, not the checkout

Three trees were measured and two artifacts mixed them. Authoritative values
at `origin/master @ e6fcfb6c`:

| File | lines | words | `##` | feature bullets (`- **`) |
|---|---|---|---|---|
| `FEATURES.md` @ origin/master | 4,915 | 56,207 | **13** | **239** (243 `^- ` lines) |
| `FEATURES.md` on this checkout (not the baseline) | 4,947 | 56,596 | 14 | **244** (248 `^- ` lines) |
| `AGENTS.md` @ origin/master | 334 | 3,190 | — | — |

The dependency artifacts disagree slightly because they measured different
trees, not because the file changed meaning:

- `stack-research.md` quotes `4,915 / 56,207 / 239 bullets` (baseline) and
  `14 ##` in the same row — the heading count is the checkout's, not master's.
  Live checkout today: `4,947 / 56,596 / 14 ## / 244` feature bullets.
- `testing-strategy.md` quotes `4,941 / 56,504 / 14 ##` — the live checkout
  mid-work, explicitly labelled "measured in this checkout".
- `spec-product.md` says "244 feature bullets" and "14 of 244 cite a test".
  244 is exactly this checkout's feature-bullet count and within one of the
  baseline's 243 `^- ` lines; the decision does not hinge on it.

**Correction (measurement, not spec):** the PR body quotes the origin/master
row above for before/after. No `spec-product_{v+1}` is written for a ±1
counting convention and a checkout-vs-baseline heading count; the Acceptance
criterion is "every feature it claims has an entry", not a fixed count.

## Publication question — settled

The product spec makes the trim conditional on whether `FEATURES.md` is
published. Measured, it is **not**:

- `package.json#files` lists `dist, data, assets, skills, lib, components,
  hooks, server/, scripts/postbuild.mjs, server.ts, app.tsx, components.json,
  tsconfig.json` — **no `.md` at all**.
- `find dist -name '*.md'` is empty; `scripts/postbuild.mjs` copies no markdown.
- `README.md:64` links it as "internal feature inventory (job-grouped)".
- Release notes come from release-please conventional commits, and
  `server/drafting.ts` drafts from the card title only.

So the trim is **repo-only**, not a user-visible release change. The PR body
states this with the four facts above. (The product spec's IN already asks for
"the publication facts" in the PR body; this is that answer.)

## Risk the alignment carries

- **The four pin files are the permanent proof; everything else is a one-time
  ledger.** `stack-research.md` enumerates the literal strings the pins read
  (`/the \*only\* thing frozen/i`, `Two known limits`, the six settled-decision
  fields, `scripts/selection-metrics.mjs`, …). scope-3 must keep those blocks
  byte-compatible; the ledger classifies every other removed refusal clause.
  This is unchanged by the alignment check and is the largest residual risk.
- **`### UI vocabulary` is pinned by live counts** (`text-[11px]` = 92,
  raw `<button` = 81). Leave that section byte-identical in scope-1.
- **scope-1's 3,190 → ≤1,200 cut is the tightest feasibility margin.** Every
  rule, the UI table and the two measured counts must survive; only incident
  narratives shrink to one line + link. If the trim cannot reach 1,200 words
  without dropping a rule, that is a product-level finding and must come back
  to alignment — it is not a number to raise.

## No-op confirmations

- No new dependency: the checker is `node:fs` + `existsSync` + a literal
  identifier grep, per `stack-research.md`'s measured absence of markdown
  tooling.
- No security surface: the change touches prose and one read-only script; no
  secrets, no network, no runtime path.
- No ADR folder, no dates, no four-field template: scope-2's shape is one line
  "We do X, not Y, because Z." naming a symbol/path — matches OUT exactly.
- `rfc-question-contracts.md` is kept, matching OUT ("zero refs, but its status
  line is a live claim about `plan-gate`").

## Hand-off

Classification `aligned`; Auto mode segues, no spec update. Before execution:

1. Move to a clean `docs/cut-the-sinks` worktree (finding A).
2. Amend `spec-tech.md` scope-3 (13 sections + dispositions, finding B).
3. Amend `spec-tech.md` scope-2 to name the test band (finding C).
4. Retype scope-4 from `chore` to `feature` (finding D).
5. PR body quotes the origin/master counts (finding E) and the publication
   facts.
