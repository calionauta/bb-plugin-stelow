# Context synthesis — Slice A: Active decisions view

**Card:** `card_g89gtmwt` · **Stage:** `context` (recipe `strategic-context`, task `context-synthesis`)
**Consolidates:** [`context-analysis.md`](./context-analysis.md) (2589 words, 9 `##` headings, Multi-Method Market Analysis, Variant 1)
**Date:** 2026-10-11 · **Workspace:** `/home/deploy/repos/bb-plugin-stelow` @ `master`

---

## 1. Executive summary

1. **The card's only legal source is empty — and it is empty in a specific, checkable way.** Eleven committed `docs/runs/<card>/` directories hold **ten empty `## Files` tables and one hand-authored row that the parser cannot read**. `parseBundleManifest` returns `0` for all eleven. Every artifact row in the corpus is a pointer into a tree the card forbids reading (`.stelow/`), so there is no legal second source either.
2. **The constraint is contradictory today, not merely awkward.** `git check-ignore -v` confirms every place a spec can live resolves to `.gitignore:10:.stelow/`. The repository's real decision record is exactly the tree the card forbids reading.
3. **The two DoD clauses are two different jobs.** *"The current decision set is visible"* is a display job; *"a superseded decision is provably absent"* is a trust job. The second is the binding one — it is the clause that can fail, and it is the clause with no substrate.
4. **The market has already answered the hard clause, unanimously and independently.** Fowler (accepted is superseded, never reopened, with a link), MADR (`Status: superseded by <slug>`), beads (`supersedes` edge + SHA-256 content hash + `bd merge`). All three reduce "current set" to *everything not superseded*, and all three treat the **link/edge as the fragile part**.
5. **The fragile part is documented breaking in the wild.** log4brains issue #107: `Status: superseded by <slug>` returned 500 in a multi-package project because the superseder was not passed. The rendering never breaks; the *absence-proof* breaks.
6. **This repo's "latest wins" resolver has two distinct failure modes, not one.** `latestSpecTech` (`server/scopes.ts:153`) sorts lexically, so version 10 loses to version 9; *and* `isSpecTechFile` (`lib/tracking-paths.mjs:53`) requires the `spec-tech_` prefix, so the unversioned `spec-tech.md` that exists today (`.stelow/2026-09-30/sw-card_e3u00eb4/plans/spec-tech.md`) is invisible to the resolver entirely — it returns `null`, not a stale answer.
7. **The committed supersede convention is a convention, not a contract.** `supersedes:` appears on **9** files under one card's `runs/` (recon said 8 — corrected here), is absent from the synced skills and the vendored helper, is written by agents, and **is not even single-line-stable**: one file uses a multi-line YAML list. `parseBundleManifest` has no column for it and cannot carry it into a bundle.
8. **Path identity is the current default here and it is wrong for this job.** Every existing dedup keys on a resolved absolute path (`server/runtime/card-detail-artifacts.ts:50,72`; `lib/artifact-manifest.mjs:66-74`) — correct for a file inventory, useless for decisions, where three copies of one decision at three paths are three rows.
9. **The duplication is writer-side and already measured.** `assignBundleNames` guarantees three executions of one stage land as `report.md` / `verification-report.md` / `verification-report.md-2`, and `export --check` drift compares SHAs *per source path*, so three distinct paths are never stale. "Deduplicated" is therefore a requirement on the writer, not a rendering nicety.
10. **The hidden competitor is beads (`bd`), not another panel.** Git-committed, agent-native, and already solving both clauses. Writing Stelow's own dedup rule from scratch is reimplementing `bd merge` with a lexicographic sort.
11. **Vocabulary collision is real and blocks naming.** `decision-*` in this repo means model-backed routing (`lib/decision-points.mjs`, `lib/decision-api.mjs`, `docs/decision-routing.md`), and that doc states *"no point sits at a stage transition or artifact acceptance"* — precisely where this card's decisions live. `tests/vocabulary-one-owner.test.mjs` settles it mechanically once a name is chosen.
12. **The governing constraint is already written down in this repo.** `plannedTaskGhosts`' doc comment (`lib/spec-scope-reader.mjs:235-262`): *"a check that cannot fail is worse than no check, because it reports safety it does not provide."* A decisions panel that cannot prove absence reproduces *"33 done beside 19 phantom pendings, under a '12/12 scopes complete' heading"* one level up.
13. **Two disconfirming arguments are live and are not resolved here.** (a) The reader may be unnecessary — `bb stelow export` + `grep` serves the same job at a fraction of the cost, and `AGENTS.md` prizes YAGNI. (b) If the panel ships before the corpus holds any decisions, the cheaper honest order is **export/backfill first, panel second**.
14. **Net reading for `shape`:** the corpus question is a **scope** decision that must be answered before the reader is worth designing, and "what is a decision?" cannot be deferred — it is the scope's root.

---

## 2. Re-verification record

Every load-bearing measurement was **re-executed against this checkout** for this synthesis, not inherited. Results and two corrections:

| claim | command | result |
|---|---|---|
| committed card dirs = 11 | `ls docs/runs/` | 11 — reproduces |
| non-manifest committed files = 1 | `find docs/runs -type f ! -name manifest.md` | 1 (`card_1fgz8lge/audit/interface-contrast-visual-representation.md`) — reproduces |
| all manifests parse to 0 rows | `parseBundleManifest` over all 11 | `0` × 11 — reproduces |
| **new:** *why* the one populated manifest also reads 0 | row-count vs parse-count | `card_1fgz8lge` has **1 table row, 0 parsed**. Its SHA cell is `—`; `lib/run-bundle.mjs:38-44` requires a backticked `` `[0-9a-f]{8}` `` or `` `????????` ``. **The corpus is not merely empty — its only populated row is invisible to the parser.** |
| `.stelow/` is gitignored | `git check-ignore -v` | `.gitignore:10:.stelow/` — reproduces |
| sort breaks at 10 | sort `spec-tech_1..11.md` | `last: spec-tech_9.md` — reproduces |
| **new:** resolver misses unversioned spec | `isSpecTechFile('spec-tech.md')` | `false` — and such a file **exists today** for `card_e3u00eb4`. `latestSpecTech` returns `null` there. |
| `supersedes:` on 8 files | `grep -rl` under `card_48uuhus1/runs/` | **9 files, 9 occurrences** — recon said 8; **corrected**. One (`exec_ckn7uyxl/audit/evidence.md`) uses a multi-line YAML list, so the convention is not even parse-stable. |
| renderer writes backticked SHA | `lib/artifact-manifest.mjs:171` | `` `\| ${file.name} \| ${file.stage ?? "?"} \| \`${file.sha8 ?? "????????"}\` \| ${file.sourcePath} \|` `` — confirms the parser's regex and that the `—` row is a hand-edit, not a rendering. |
| corpus age | `git log -- docs/runs` | first 2026-09-22, last 2026-10-04 (~3 weeks to first commit of the *file*; `docs/runs` first touched 2026-09-22). Analysis said "~6 weeks old, first committed 2026-09-21" — **tightened to 2026-09-22** by log. |

**Perishability:** the zero-rows measurement is the most perishable fact in this chain and the one most likely to be wrong later. Re-run it before committing to a plan.

---

## 3. Recon §11 open questions — disposition

| # | question (recon) | disposition after synthesis | routed to |
|---|---|---|---|
| 1 | corpus empty — backfill/export, or a second committed source? | **Narrowed, not answered.** A "second source" does not exist that is not `.stelow/`. That leaves exactly two honest orders: *export what exists now, then build the reader*; or *build the reader and let it be empty*. This is a scope-boundary call with a real cost asymmetry, and `AGENTS.md`'s Lean appetite points at the first. | `shape` (scope) |
| 2 | what is a decision? | **Still open and cannot be deferred.** Evidence narrows the candidates to artifacts that already carry a machine-recognizable status: `approved: true` in spec frontmatter, a selected-interface / selected-architecture receipt (catalogued at `data/stelow-stage-catalog.json:784,863`, glob-matched in `lib/advance-contracts.mjs:8-12`), or a gate approval receipt. Each has a different owner and a different lifetime — that is the substance of the decision, not a detail of it. | `shape` |
| 3 | identity for dedup | **Answered by the market, adopted as a constraint.** Path identity is wrong here; content-derived is the convergent answer (beads hashes canonical content; `canonicalTaskId` at `lib/spec-scope-reader.mjs:216` is the in-repo precedent for reducing two spellings to one; `mergePlannedTasks`' doc comment — *"Two schemes for one concept is the defect"* — is the cautionary tale). The *choice* between content hash and normalized decision title stays open. | `shape` |
| 4 | what proves absence? | **Shape of the answer settled: an explicit supersede link (MADR) or edge (beads), never an implicit latest-by-sort.** The in-repo sort is provably wrong at version 10 and provably blind to the unversioned filename. The concrete mechanism (frontmatter column in the manifest vs. a decision graph) is still open. | `shape` |
| 5 | committed, or just present? | **Open, and now sharply framed.** A git-ref read (`host.read_file`'s unused `ref`, or `git show` — zero-hit in production) is honest about the word "committed" and costs a subprocess; reading working-tree copies is free and slightly lies. Note `server/card-detail-rpc-contract.ts:21-34` already established the precedent: *"folding this into `cardDetail` would put a subprocess on the open-card path for a section that starts closed and that most readers never open. Asked when the reader asks."* A closed-by-default disclosure is exactly the "asked when the reader asks" shape. | `shape` (interface/architecture) |
| 6 | naming | **Open, and it blocks 2–5.** `decision-*` is taken by routing. `tests/vocabulary-one-owner.test.mjs` settles it mechanically once chosen. | `shape` |

---

## 4. Top opportunities, consolidated and ranked

Ranked by *whether the card can be honestly done*, not by build ease.

**O1 — Make the record committed before making it visible.** *(highest; scope, not reader)*
The corpus holds 11 pointers and no records. The panel's entire value is a function of this, and no reader design recovers it. Market doctrine is unanimous: the record is committed, the pointer may dangle. This is also the only item that makes the other five worth doing.

**O2 — Give a decision an identity and a status, explicitly.**
Both DoD clauses reduce to this one primitive (analysis §5 Delphi). Without identity, dedup is a guess; without status, absence is unfalsifiable. External precedent for both exists and is small: a `supersedes:` field and a status line.

**O3 — Prove absence with a check that can fail.**
In the `plannedTaskGhosts` spirit: read the claimed set from an *independent* source (the supersede graph), never from the merged list. The DoD's second clause is a test, and the test is the deliverable.

**O4 — Fix the resolver before depending on it.**
Two defects, both measured: lexical sort (breaks at 10) and the `spec-tech_` prefix requirement (misses today's `spec-tech.md`). If the reader's "current" set is derived from this resolver, the reader inherits both. Cheap, in-scope, and it has its own regression test (`tests/tracking.test.mjs` already pins `isSpecTechFile`).

**O5 — Name it something that is not `decision-*`.**
Cheap, mechanical, and blocking. The routing policy doc already draws the boundary; reusing its word would make the code lie about what it does.

**O6 — Surface it as a closed `DisclosureSection`.**
Commodity reader, consistent with `AGENTS.md`'s "a section starts closed unless `live` or `blocking`", and it makes question 5's subprocess cost opt-in rather than permanent. Lowest information, lowest risk — which is why it is last, not first.

**Not an opportunity, stated so it is not rediscovered:** a second *panel*. Nothing in the analysis or the market points at another view of the same data.

---

## 5. Recommended focus for `shape`

1. **Answer O1 first, in the spec, explicitly.** Either the scope includes making the record committed (backfill/export for the 11 cards), or it does not — and if it does not, the DoD's first clause is unachievable and the spec must say so rather than promise a panel that renders empty for every card in the repo. **This is the single decision that most changes the shape.**
2. **Resolve question 2 (what is a decision?) before any schema.** The candidates carry different owners and lifetimes; picking one and discovering the others later is how "two schemes for one concept" happens.
3. **Write the absence check as a test in the spec text**, not as a UI state. The DoD says "provably absent" — that word demands a falsifiable assertion, and `AGENTS.md`'s "a check that cannot fail is worse than none" is the repo's own ruling.
4. **Treat the writer side as in scope.** `assignBundleNames` + per-source-path drift detection is *why* duplicates exist. A reader-side dedup over writer-side duplication is a filter on a symptom.
5. **Carry the disconfirming arguments into the spec as a live option.** `stelow export` + `grep` is cheaper and may be sufficient; the spec should be able to say "we checked" rather than leaving the question implicit.
6. **Leave question 5 to the interface/architecture stages with the cost named** (a subprocess on the open-card path, deferred to the reader's ask), rather than deciding it as a context-stage conclusion.

---

## 6. Evidence coverage and limitations

- **Internal code facts** carry file:line from [`runs/exec_89wrnsyu/recon/setup.md`](../../exec_89wrnsyu/recon/setup.md). Every load-bearing measurement in §2 was **re-executed against this checkout** for this document; two are corrections to the analysis and one is new.
- **External evidence** comes from the analysis's host-native web search only (Fowler's ADR page; log4brains README + issue #107; beads `ARCHITECTURE.md` / `ADVANCED.md` / README; fetched 2026-10-11). This synthesis introduced **no new external claims** — it re-used, checked, and ranked them.
- **Partial coverage, carried forward unchanged:** community/practitioner sentiment (Reddit, X, HN) on decisions-panel UX was never surveyed. No source found is a claim about that absence.
- **Stated limitation of this document:** it is a synthesis, not new research. Where it adds value beyond the analysis it does so by *re-measuring* — §2 is the only section containing claims the analysis did not make.
- **No fabrication.** Where the market is quiet (PESTLE political / legal / environmental), the analysis says so; that honesty is inherited here.

---

## Hand-off (workflow mode)

```
stage          : context
description    : Strategic context. Consolidates the Multi-Method Market Analysis into ranked opportunities and a scope-boundary recommendation. No user ask was required: quality=production, review_mode=Product Spec + Interface + Scopes, humanBoundary=none — context:5 takes the full-ask path and the ask contract exists to avoid guessing the question, not to re-ask an answered one.
status         : done
artifacts      : .stelow/2026-10-10/sw-card_g89gtmwt/runs/exec_ni3y84vj/strategic/context.md
inputs         : .stelow/2026-10-10/sw-card_g89gtmwt/runs/exec_ni3y84vj/strategic/context-analysis.md
next-candidate : shape
gate           : none
rework-on      : setup
```

**Carried to `shape`, unresolved by design:** the corpus/scope boundary (O1), the definition of a decision, the dedup identity choice, the absence mechanism, the committed-vs-present read, and the naming. §3 states what evidence closed and what it did not; §5 states the order that closes them cheapest.
