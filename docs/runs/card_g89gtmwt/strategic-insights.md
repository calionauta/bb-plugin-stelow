# Strategic insights — Slice A: Active decisions view

Card `card_g89gtmwt` · stage `context` · consolidated from the two analyses the user
selected at `context:10` (Evolutionary Principles, Opportunity Mapping), plus the
host's own `strategic-context` run.

- Evolutionary Principles — [strategic/evolutionary-principles-analysis.md](strategic/evolutionary-principles-analysis.md)
- Opportunity Mapping — [strategic/opportunity-mapping-analysis.md](strategic/opportunity-mapping-analysis.md)
- Multi-Method Market Analysis (host run) — [runs/exec_ni3y84vj/strategic/context.md](runs/exec_ni3y84vj/strategic/context.md)

## Executive summary

- The card's real question is **not** "how do we deduplicate decisions" — it is **"what is
  a decision record, and who writes it"**. The committed corpus has 0 parseable rows.
- Measured, re-executed, not inherited: `docs/runs/` = 11 card dirs, **1** non-manifest
  file, and `parseBundleManifest` returns **0 rows for all 11**. The corpus the Done
  condition reads is empty for every card in this repo.
- Even the single populated row is invisible: `card_1fgz8lge`'s SHA cell is `—` while
  `lib/run-bundle.mjs:41` requires backticked 8-hex or `????????`. The renderer
  (`lib/artifact-manifest.mjs:171`) emits the correct form, so that row is a hand-edit.
- **The Done condition is satisfiable vacuously today.** Both clauses — "current set is
  visible" and "a superseded decision is provably absent" — pass on an empty panel with no
  filter at all. That is `plannedTaskGhosts`' "a check that cannot fail" at component level.
- Therefore the highest-value deliverable is a **population**: a committed fixture corpus
  containing at least one superseded decision, so absence is falsifiable from commit one.
- Identity: an **author-declared `id`** beats content-hash (merges only byte-identical
  text) and beats path (3 copies = 3 rows, `card-detail-artifacts.ts:50`).
- Proof: assert the superseded id appears in **zero rows of the corpus**, read from the
  supersede edge — never from the merged list the UI happened to render.
- **Do not inherit `latestSpecTech`'s lexicographic max** (`server/scopes.ts:143`): verified
  to return `spec-tech_9.md` for revisions 1–11. `isSpecTechFile` also returns `null` for
  the unversioned `spec-tech.md` that exists today.
- `git ls-files` is **not** a new dependency: the runner, timeouts, buffer caps and
  fail-soft contract all ship (`server/runtime/git-evidence.ts:61`). It is a two-word argv.
  This demotes "committed vs present" from an architecture question to a diff.
- Naming is a real hazard: `decision-*` already means model routing (`lib/decision-points.mjs`),
  and `superseded` already has an owner (`lib/inbox-events.mjs:13`). Extend `OWNERS` in
  `tests/vocabulary-one-owner.test.mjs` **before** naming, so the choice stays reversible —
  and note that test only catches `*LABELS|*MAP` consts, so a `DECISION_STATUSES` array
  would pass silently.
- Three of the card's hard parts already exist in the genotype: content-fingerprint identity
  (`lib/github-issue-comments.mjs:14`), the supersede relation (`lib/inbox-events.mjs:13`),
  and a fail-soft git runner (`server/runtime/git-evidence.ts:61`).
- **Do not adopt `bd`.** Not installed, and it would be gene flow backwards — importing a
  competing ecosystem for two alleles the repo already owns. Adopt its invariant
  ("current = not superseded; the link is fragile"), which three independent lineages agree
  on, not its architecture.
- The writer at the decision point is **genuinely unknown**. Declare it out of scope rather
  than implying it; the forward-only fallback then stays available at zero cost.

## The ranked central question — where does a decision record come from?

| Rank | Source | Impact | Effort | Blocks the DoD? |
|---|---|---|---|---|
| 1 | Committed decision record with declared `id` (`docs/decisions/<id>.md`) | High — absence is a property of the data | Med | **No**, but requires a writer (unknown) |
| 2 | Promote existing runtime receipts to a tracked path | High — already-generated decisions become visible | Low | No |
| 3 | Schema + advance gate that refuses without a record | High — enforces the contract | High | No; a refusal must name a redirect (AGENTS.md) |
| 4 | Forward-only + prospective proof | Med-high, and **true on day one** | Low | **Satisfies it honestly** |
| 5 | Derive from committed RFC `Status:` headers | Low-med — build as a **fixture**, not a deliverable | Low | Parser fails silently |
| — | Commit-trailer derivation | Med, high leverage if adopted | High | Needs team convention change + git |
| — | Hand backfill of history | Low (good fixture) | Low | Snapshot only |

## Recommendation for `shape`

Build the **substrate plus its falsifier**, hold the panel as a thin closed-by-default
phenotype over it, and declare the writer explicitly out of scope.

1. Committed decision record: declared `id`, `status`, `supersedes:` edge.
2. Committed fixture corpus with ≥1 superseded decision — the population that makes
   absence falsifiable.
3. `lib/` module + node test resolving the active set over `git ls-files` via `runGitIn`.
4. The absence test: superseded id → zero rows, asserted on the corpus.
5. Extend `OWNERS` before naming the vocabulary.

**Named kill criteria.** If the panel ships and is never opened, delete it. If four weeks
pass with zero hand-written decision records, the contract is unwritten and therefore
cannot fail — take the forward-only option and let the record go. Revisit triggers are
observable events (a second consumer appears; the manifest starts parsing; `bd` is adopted),
not dates.

## Disconfirming evidence, stated not buried

- A reader may be unnecessary: `stelow export` + `grep` serves the same job at a fraction
  of the cost, and AGENTS.md prizes YAGNI.
- If the panel ships before the corpus holds any decisions, the honest cheaper move is
  writer-first, panel-second.
- Four of the six evolutionary forces (drift, competition, selection pressure,
  diversity-preservation) have **no referent** here. Manufacturing a second option for an
  audience of one would be theater.

These are live and route to `shape` unresolved.

## Evidence coverage

Every code fact carries `path:line`. The three load-bearing measurements (0 parsed rows,
the version-10 sort break, the `.stelow/` ignore) were executed against this checkout, not
inherited. External evidence — Fowler's ADR rule, MADR `Status: superseded by`, log4brains
issue #107, beads' `bd merge` — is cited in the market analysis. Community/practitioner
sentiment on decisions-panel UX was **not** surveyed; no source is a claim about that
absence. The zero-rows measurement is the most perishable fact here: re-run it before
committing to a plan.