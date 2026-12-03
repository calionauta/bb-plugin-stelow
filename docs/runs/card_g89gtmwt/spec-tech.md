---
workflow_id: card_g89gtmwt
version: 1
shape: plans/spec-product_v3.md rev 3.1
scope_map: scope-map.json card-g89gtmwt-scope-map-v1
architecture: architecture/selected-architecture.md (H)
testing: plans/testing-strategy.md (run exec_d59fulyw)
alignment: runs/exec_d59fulyw/plans/planning-alignment.md (verdict aligned-with-product-corrections)
stack: runs/exec_d59fulyw/plans/stack-research.md
product_type: software
quality: production
approved: false
---

# Tech plan — Settled decisions view (Slice A)

## Product Context

A build card cannot answer "what is still settled on this project". The plugin commits an
execution bundle per card and **no** decision record; `docs/settled/` does not exist at
`4faec0f2`. This slice ships the reader for committed settled-decision records: a closed
disclosure on a build card, sourced from git HEAD only, with refusals above the list and the
commit it read stated in the subtitle.

IN: three delivery scopes — the record grammar (`lib/settled-decisions.mjs`), the strict read and
four-state response (`lib/settled-decisions-corpus.mjs` + `server/runtime/settled-decisions-read.ts`),
and the panel (contract fragment, factory, wiring, section, `FEATURES.md`, the X-ray rename).

OUT, unchanged from the spec: the writer, any committed mirror of the receipts store, an
agent-facing transport, editing/restoring from the UI, `.stelow/` reads, caching.

Construction (architecture H): layered ranks — pure parser → pure corpus fold → thin read (the
only rank spawning a process) → own contract fragment → one section. Per-file settling happens
in a single pass inside the fold; the wire carries one aggregate response.

## Corrections carried into this plan

The planning alignment (`plans/alignment.md`) found one critical defect and several stale
citations. Each is resolved here as a **plan-level pin**; the approved spec text is not rewritten
(that would be a shape rework), and no acceptance criterion is dropped.

| ID | Finding | Pin for this plan |
|---|---|---|
| C1 | AC-12's recorded-commit fallback cannot resolve after a worktree discard: `verification_runs.git_root` is the worktree's toplevel and `commonDir` is never persisted | Fallback answers only **where the recorded repository still resolves**; otherwise `unreadable:no-workspace`. No migration. The copy must not promise more. |
| C2 | "usable" is undefined, so an all-superseded corpus would render `refused` | `usable = active`. `refused` = 0 active **and** ≥1 refusal; `empty` = 0 active and 0 refusals; `populated` = ≥1 active (refusals may coexist). One precedence function, tested pairwise. |
| C3 | AC-14 promises a record committed after the card ran appears; false once the record lands on the project branch, impossible at an immutable commit | Keep the mechanism (uncached re-read on open), drop the promise. Copy says the commit read, not "live". |
| C4 | AC-3 requires a refusal for an active record named by a `supersedes` edge, but the defect table has no row for it | Add the row: level **record**, record **kept**, carrier a refusal naming file + the edge item. Pinned in the fold. |
| C5 | "settled over N weeks" has no owner and no absence rule | One owner (the section), derived from returned rows' dates; `0 weeks` for a single date; omitted when 0 rows. |
| S1 | `ID_PATTERN` in `lib/decision-receipts.mjs:16` is module-private and absent from the `.d.mts` | Export a predicate + declaration in the grammar scope; the parser imports it, nothing else changes. |
| S2 | `runGitIn` is a factory member, third positional is `maxBuffer`, and it discards code/stderr | Strict flag is the **4th** argument; additive return fields `code`/`stderr`; causes come from the error object (`killed`/`signal` → timeout), never from stderr text. |
| S3 | The 100-path read cap precedes date ordering | Ordered by date over the read prefix; above 100 files the basis is stated and the truncation is surfaced as its own line. |
| S4 | `card-recorded-commit.ts` has no scope-map capability line | It is a new capability inside `corpus-reader`; recorded here and in the scope contract. |
| S5 | 12 test scopes in the strategy vs a 9-scope ceiling | Folded into 4 test scopes (below); 3 delivery + 4 test = 7. |
| S8 | AC-19 says the repository path is an argument "of the pure resolver", which must not spawn git | Reworded in the plan: the repository path is an **argument of the read**; the pure fold takes parsed rows only. |

Anchor drift is corrected wherever this plan cites a line: `card-detail-rpc-contract.ts` is 396,
`gate-surfaces.ts:76`, `rpc-surfaces.ts:166`, `FEATURES.md:305`, `audit-trail-e2e.test.mjs:20`.

## Identified Scopes

| # | ID | Title | Type | Depends on |
|---|---|---|---|---|
| 1 | `record-grammar` | The settled-decision record: grammar, normalisation, fixtures | feature | — |
| 2 | `corpus-reader` | Strict HEAD read, refusal rules, four-state response | feature | 1 |
| 3 | `panel` | The closed section, its registration, and the one-line rename | feature | 2 |
| 4 | `test-unit` | Fresh-context unit tests for the two pure modules | test-unit | 1, 2 |
| 5 | `test-integration` | Temp-repo integration tests for the strict read | test-integration | 2 |
| 6 | `test-behavior` | End-to-end and rendered behaviour for the section | test-behavior | 3 |
| 7 | `test-security` | Boundary tests: no `.stelow/`, no worktree read, no cache | test-security | 2, 3 |

No spikes: the two unknown quantities (sequential `git show` cost, viewport wrapping) are
constraints with caps, not designs with unknowns.

## High-Level Sequence

`record-grammar` → `corpus-reader` → `panel`, one-way; tests follow the artefact they guard
(4 after 1–2, 5 after 2, 6–7 after 3). Rationale: the map's dependency chain is already the
cheapest landing order — a parser with no reader is testable and deletable, a reader with no
panel is a resolver, and the panel is the only scope the kill criteria can cut.

Test scopes are separate because AGENTS.md forbids the implementer being its own test's only
author: each test scope is executed by a fresh-context subagent that reads the frozen scope
contract and never the implementing diff's rationale.

## Detailed Development Sequence

```
[SCOPE-1] Record grammar: parse one file into one record or one refusal
[TYPE] feature
[MAX_ITERATIONS] 3
[TARGET_FILES]
- lib/settled-decisions.mjs
- lib/settled-decisions.d.mts
- lib/decision-receipts.mjs
- tests/fixtures/decisions/
Dependencies: none
```

**Risk Score:** 3. **Goal:** one committed Markdown file's text becomes exactly one record or one
file-level refusal; no git, no corpus, no React.

| # | Task | Components | Risk | Done Criterion | Order Rationale |
|---|---|---|---|---|---|
| 1.1 | Export the id predicate from the receipts module and declare it | lib-decision | LOW (2) | `ID_PATTERN` is exported and present in `decision-receipts.d.mts`; `npm run typecheck` green; existing receipt tests unchanged | P1: the parser's first import must exist before the grammar is written |
| 1.2 | Write the frontmatter grammar over `frontmatterBlock` | lib-parser | HIGH (4) | Six pinned fields parse; unknown keys tolerated; `parseSettledDecision` returns `{record}` or `{refusal}` with field, value, reason, door | P3: highest-risk rule first, it decides the refusal shape everything else consumes |
| 1.3 | Normalisation: trim, strip one quote pair, blank as absent, list indentation | lib-parser | MED (3) | Quoted scalars, multi-line `supersedes`, and mixed-indentation refusal each have a fixture and pass | P2: normalisation is what makes 1.2's shapes stable |
| 1.4 | Commit the eight-case fixture corpus | tests-fixtures | LOW (1) | Active, superseded, withdrawn, dangling edge, same-id pair, quoted, multi-line, missing-author all present and parse to the promised values | P4: fixtures document grammar; only after grammar is stable |
| 1.5 | Ship the declaration beside the module | lib-parser | LOW (2) | `.d.mts` covers every export; `tests/declaration-surface.test.mjs` green | P5: declaration parity last, it mirrors the final export surface |

**Scope DoD:** every fixture parses to its promised output; every refusal names field, value and
door; the title 140-character and impossible-date (`2026-02-30`) rules refuse rather than truncate.

```
[SCOPE-2] Strict HEAD read and the four-state response
[TYPE] feature
[MAX_ITERATIONS] 4
[TARGET_FILES]
- lib/settled-decisions-corpus.mjs
- lib/settled-decisions-corpus.d.mts
- server/runtime/settled-decisions-read.ts
- server/runtime/card-recorded-commit.ts
- server/runtime/git-evidence.ts
Dependencies: SCOPE-1
```

**Risk Score:** 5. **Goal:** the corpus fold returns exactly one of `unreadable | empty | refused |
populated` from parsed rows plus the commit read, and the read module is the only rank that spawns
a process and the only place a cause is classified.

| # | Task | Components | Risk | Done Criterion | Order Rationale |
|---|---|---|---|---|---|
| 2.1 | Add the strict flag and export on `runGitIn` | server-git | HIGH (5) | 4th argument `{strict}` returns `{ok, code, stdout, stderr}`; five existing callers compile unchanged; an unborn HEAD is distinguishable from an empty pathspec | P3: shared-code risk first, everything else depends on it |
| 2.2 | Recorded-commit reader over `verification_runs` | server-db | MED (3) | Returns `{gitRoot, headSha}` for the newest run or null; no schema change | P0: external input (DB) needed before the read can fall back |
| 2.3 | Pure fold: status filter, dangling edges, same-id precedence, ordering, cap, precedence function | lib-fold | HIGH (4) | Four states disjoint pairwise; `usable = active`; byte-equal duplicates collapse; 25-row cap plus `remaining` | P2: the fold is pure, so it can be written against rows before git is wired |
| 2.4 | Thin read: repo resolution, one `ls-tree`, sequential `show` (cap 100), per-file refusal isolation | server-read | HIGH (4) | A failed `show` is a file refusal inside a populated/refused read, never a whole-corpus `unreadable`; absent directory is `empty` | P1: depends on 2.1 and 2.3 both existing |
| 2.5 | Wire causes: no-workspace, not-a-repo, unborn-head, exec-failed, timeout | server-read | MED (3) | Each cause is produced by its own fixture (two throwaway repos + a killed process), never by parsing stderr | P6: classification last, it needs the real failure paths |

**Scope DoD:** a temp-repo case per state passes; no `.stelow/` path can be read; the same code
answers for a live HEAD and a recorded commit that still resolves.

```
[SCOPE-3] The closed section, its registration, and the rename
[TYPE] feature
[MAX_ITERATIONS] 4
[TARGET_FILES]
- components/detail/settled-decisions-section.tsx
- server/settled-decisions-contract.ts
- server/rpc-contract.ts
- server/runtime/settled-decisions-surface.ts
- server/runtime/wiring/gate-surfaces.ts
- server/runtime/wiring/rpc-surfaces.ts
- components/detail/build-detail-content.tsx
- components/detail/scope-xray.tsx
- FEATURES.md
Dependencies: SCOPE-2
```

**Risk Score:** 3. **Goal:** one closed disclosure inside `BuildCardContent` renders the summary
hint, the refusal rows above the list, the rows with their own commit, the remainder line and the
state copy, all from one response; the X-ray counter is renamed so the two numbers cannot be read
as one.

| # | Task | Components | Risk | Done Criterion | Order Rationale |
|---|---|---|---|---|---|
| 3.1 | Contract fragment with the four-state union | server-contract | LOW (2) | Registered in `RPC_FRAGMENTS`; `card-detail-rpc-contract.ts` stays at 396 lines; `test:contracts` green | P0: the wire shape must exist before the section can be typed |
| 3.2 | Factory and the four registration anchors | server-wiring | MED (3) | Fragment, factory, `gate-surfaces.ts:76`, `rpc-surfaces.ts:166` all name the handler; a pin asserts the map entries | P1: wiring before UI, a section without an RPC is untestable |
| 3.3 | Section: summary, refusals, rows, source detail, remainder, subtitle, states | ui-card | HIGH (4) | `SECTION_SURFACE` + `DisclosureSection`, closed by default, `min-h-11`, token type sizes; hint shows active count incl. `0`, refusal count in the refusal tone, no number when unreadable | P3: highest-risk UI work, needs 3.1/3.2 |
| 3.4 | Mount in `BuildCardContent`, above the conversation | ui-card | LOW (2) | Exactly one mount; a build card with no corpus renders `empty`, not a blank | P5: mount last, it is one line |
| 3.5 | Join `SECTION_FILES` and `UNEARNED`; rename the X-ray line; `FEATURES.md` template | tests-design, docs | MED (3) | `node --test tests/card-surface-consistency.test.mjs tests/card-design-tokens.test.mjs` green; `Decisions:` → `Decision receipts` at `scope-xray.tsx:78` and `FEATURES.md:305`; the six-field block ships | P6: documentation and pins travel with the code, never after it |

**Scope DoD:** the section renders the four states differently; a superseded record is provably
absent on the parsed corpus; a refusal row names file, field, value and door; reopening re-reads.

## Test scopes

| # | ID | Frozen input | Verify command |
|---|---|---|---|
| 4 | `test-unit` | `scopes/record-grammar.json`, `scopes/corpus-reader.json` | `node tests/settled-decisions.test.mjs` and the fold test |
| 5 | `test-integration` | `scopes/corpus-reader.json` | `node --experimental-strip-types --import ./tests/register-ts-source.mjs --test tests/settled-decisions-read.test.mjs` |
| 6 | `test-behavior` | `scopes/panel.json` | rendered section test + `node --test tests/card-surface-consistency.test.mjs` |
| 7 | `test-security` | both reader and panel contracts | `.stelow/` unreachable, worktree-vs-HEAD, reopen-with-no-cache |

Each test scope is authored or red-teamed by a fresh context, records its hand-mutation
(M1–M10 from `plans/testing-strategy.md`) and must show the test going red before trusting green.

## Rollout and verification

Landing order is the scope order, each scope shippable alone. Before the Build `done`:
`npm run lint`, `npm run quality:shape`, `npm run typecheck`, `npm test`, `npm run build:reload`,
and a `grep dist/` for the pinned empty-state sentence the change itself emits.

## Final summary

Three delivery scopes (`record-grammar`, `corpus-reader`, `panel`) and four test scopes, seven in
total against a ceiling of nine. The critical risk is one domain: **a confident wrong claim about
what is still settled** — retired shown live, live hidden, or a failed read shown as an empty
corpus. Every pinned rule above exists to make that claim falsifiable.
