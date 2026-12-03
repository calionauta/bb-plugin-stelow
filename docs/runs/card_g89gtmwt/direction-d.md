# Direction D — Radical reduction (two modules, one pass)

> Generated for card `card_g89gtmwt`, Slice A *Settled decisions view*.
> Inputs read: `plans/spec-product_v3.md` (rev 3.1), `scope-map.json` (v1),
> `interfaces/selected-interface.md` (H), `interfaces/breadboard.json`,
> `architecture/brief.md`, `architecture/direction-a.md`, `architecture/direction-b.md`.
> Code facts re-verified at `4faec0f2` (branch `master`); line numbers below are that commit's.

## 0. Construction Pattern Declaration

**Construction Pattern:** Two-module pipeline — one pure module (parse + settle) and one effectful module (git + response), with the wire schema as a 45-line contract neighbour. Nothing in between.
**Implication:** Responsibility splits by *purity*, not by defect level or by stage: everything that can be decided from text and a commit lives in `lib/settled-decisions.mjs`; everything that needs a subprocess or a database row lives in `server/runtime/settled-decisions-read.ts`. There is no third place for a rule to hide.
**Structure Choice:** The two-module split is a *consequence* of the only boundary the spec makes testable without a process: `unreadable` is the single state that needs git, and every other state is a pure function of `(files, head)`. Direction A splits the pure half three ways because the spec's defect table has three levels; this direction reads the same table as two *phases* (per-file verdict, then corpus fold) and puts both phases in one module so the fold can see the index the per-file verdicts built. The purity boundary is enforced by the test runner, not by a naming convention: a `lib/` module cannot spawn git and still pass a node test that never imports `child_process`.

---

## 1. Philosophy and Construction Guidelines

The construction philosophy is *one traversal, one verdict per file, and the smallest number of files that can still fail separately for the right reason*. The slice is a read of at most 100 committed text files. Every additional module is a place a future change can disagree with another module about the same record, and the spec's own risk list is a list of exactly those disagreements (`R2` two vocabularies, `R8` two counters). D answers that risk with subtraction rather than with more boundaries to police.

Responsibility philosophy: **whoever can see the input owns the rule.** The parser sees one file and owns shape. The fold sees all parsed files plus the commit and owns every corpus rule — status filtering, dangling edges, same-id precedence, ordering, the 25-row cap. The read sees the repository and owns nothing but the repository: which commit, which paths, which failure cause. The contract sees names and owns nothing but names. The section owns only what it draws.

Intended operator feeling: the section behaves like a file listing, not like a subsystem. Open it and you see decisions; the commit is on the row; a broken file is a line of text naming the file and the fix; nothing is "loading" for longer than two subprocesses take. Nothing about the feature invites the operator to learn a model of how it works, and the code should have the same property.

Strategic rationale: the card's appetite is Lean and the measured corpus is zero files. A five-module design for a view of nothing is the same failure as a panel with no row — structure spent before the evidence arrives. D is the shape that is cheapest to delete if the kill criterion fires, and the one whose diff is small enough that the spec's 27 acceptance criteria can actually be checked against it in one sitting.

---

## 2. Components and Construction Flow

### Components and their responsibilities

| # | File | Owns | Does not own |
|---|---|---|---|
| 1 | `lib/settled-decisions.mjs` (+ `lib/settled-decisions.d.mts`) | `SETTLED_DECISION_STATUSES`, `parseSettledDecision(text, path)`, `settleCorpus({ files, head, recordedHead })`, `settledSpan(dates)` | any git call, any path outside `docs/settled/`, any ordering the caller chooses |
| 2 | `server/runtime/settled-decisions-read.ts` | `createSettledDecisionsRead(deps)` — the RPC body: commit resolution, one strict `ls-tree`, N `git show`, one `settleCorpus` call | grammar, corpus rules, copy, React |
| 3 | `server/settled-decisions-contract.ts` | `settledDecisionsRpc` (input + four-state output schema) | behaviour of any kind |
| 4 | `components/detail/settled-decisions-section.tsx` | `S1` expanded, `S2` the read, `S3` expanded row sources, and the eight rendered affordances | deriving a row from anything but `S2` |

Three authored modules and one declaration, against the map's eight (two `lib` modules, two declarations, a read, a surface factory, a contract, a component). The collapsed items are named in §5 and §7; nothing here is a capability the interface had.

### N1..N4 and S1..S3, placed

- **N1 `readSettledDecisions`** — the factory export of module 2, built in `server/runtime/wiring/gate-surfaces.ts` beside `auditTrailStatus` (`gate-surfaces.ts:76`, built at `:187-202`) and registered in `server/runtime/wiring/rpc-surfaces.ts:166`. There is no separate `settled-decisions-surface.ts`: the map's third panel file is a factory whose body is this read, and `buildCardDiff` / `buildGapSummary` set the precedent that a factory closure lives in the wiring file or its owning module, not in a file of its own.
- **N2 `readCommittedRecordFiles`** — module 2. This is a deliberate placement divergence from the breadboard, which puts N2 in `lib/settled-records.mjs`; the scope map's `record-grammar` boundary forbids git in `lib/` outright, and a `lib/` module that spawns subprocesses cannot keep the test property D depends on. The breadboard's binding is the edge `N1 -> N2`, not its `component` string; the edge is preserved exactly.
- **N3 `parseSettledRecords`** — module 1, as one exported pair (`parseSettledDecision` per file, `settleCorpus` for the fold). Returns to `S2`.
- **N4 `cardWorkspaceGitEvidence`** — a `deps.recordedCommit(cardId)` argument of module 2, supplied by gate-surfaces as a ten-line closure over `core.db`: `SELECT git_root, head_sha FROM verification_runs WHERE card_id = ? ORDER BY created_at DESC LIMIT 1` (`verification_runs` columns and index at `server/core-migrations.ts:136-147`; the single-column precedent is `server/runtime/card-ledger.ts:165`). It returns `{ gitRoot, headSha } | null` and nothing else.
- **S1 `sectionExpanded`**, **S2 `settledDecisionsRead`**, **S3 `expandedRowSources`** — three `useState` values in module 4, exactly as the breadboard places them. N1 writes `S2` (the RPC's return is the only writer); U1..U8 read `S2`; U4 writes `S3`; U1 writes `S1` and a transition to open re-issues N1. No store is shared with the card detail fetch, so a stale card payload can never feed this section.

### Data ownership and contract shapes

The wire shape is the spec's union verbatim — `unreadable | empty | refused | populated`, `Row` with its own `head`, `Refusal` with `files[]`, `field`, `value`, `door`, plus `recordedHead` as a sibling of `head` (the scope map's open decision). D adds no field and removes none; `count`, "settled over N weeks", the "N more in docs/settled" number and the branch-view flag are *derived* in module 4 from `rows.length`, `dates`, and `head !== recordedHead`. That is the whole of "no view-model": the component computes four derived values inline, and none of them is a second source of truth because all four are functions of `S2`.

Sole writer of the corpus is a person with a text editor. Nothing in this slice writes `docs/settled/`, the receipts store, or `.stelow/`.

### State, failure modes, feedback

Client state machine: `idle -> reading -> (populated | empty | refused | unreadable)`, and `reading` is re-entered on every reopen (AC-14). Three rules keep it honest:

1. Every terminal state renders a line with a door. `unreadable` carries one of five causes (`no-workspace`, `not-a-repo`, `unborn-head`, `exec-failed`, `timeout`); the door for all of them is "close and reopen", which is a re-read, not a retry button that could imply a cache.
2. A rejected RPC is `unreadable`, never `empty` — the client catch pattern at `components/artifacts/artifact-inventory.tsx:299-303` is the precedent, and the difference is the whole point of the four states.
3. A single `git show` failure is one **file-level refusal** inside a populated or refused read, never a corpus `unreadable`. One unreadable blob cannot hide the other ninety-nine.

Subprocess budget per fetch: `1 + K` where K is the path count (1 `ls-tree`, K `show`), capped at 100 by the scope map's read cap. Worst case 101 short-lived processes, serial, on a section the operator just opened. D does not parallelise them: sequential `await` in a `for` loop is the version that cannot stampede a shared checkout, and the cap makes the wall time acceptable. If measurement later says otherwise, `Promise.all` over the capped list is a one-line change that adds no module.

### Rollout and migration philosophy

Additive and forward-only, in the map's order:

1. **Map revision first** (see §5): `scope-map.json` v2 rewrites the two `capabilities` arrays. This is the only file D edits outside its own new files, and it ships *before* any code so the first commit's review has a map that names what exists.
2. `record-grammar` commit: module 1 with parse only, its declaration, its fixtures, its node test.
3. `corpus-reader` commit: `settleCorpus` appended to module 1, module 2, its temp-repo test, the strict flag on the shared runner.
4. `panel` commit: module 3, module 4, four registration points, both design-test lists, `FEATURES.md`, the `Decisions:` -> `Decision receipts` rename (`components/detail/scope-xray.tsx:78`, `FEATURES.md:302-303`), and the named upstream blueprint proposal.

No migration, no backfill, no settings, no feature flag: an install with no `docs/settled/` renders `empty`, which is the spec's normal first-run state and also the honest state of this repo at `4faec0f2` (zero committed records).

### Reversibility notes

Cheap to undo: delete module 3 and 4, its `SECTION_FILES`/`UNEARNED` entries, the RPC key, and revert the rename — the reader has no writer and no store, so there is no data to unwind. One line is cheap but *load-bearing*: the optional `{ strict }` on `runGitIn` (`server/runtime/git-evidence.ts:62-80`, exposed on the returned bag at `:354`). It is additive and the five fail-soft consumers keep their two-argument calls untouched, but every later strict read will lean on it, so it is the piece to get right the first time rather than the piece to change later. Locks in: the `docs/settled/` convention and the status-decides rule, both of which are public the moment a record is committed — a later reversal of either is a corpus question, not a code question.

---

## 3. Main Structure Sketch (ASCII)

```
                        build card (components/detail/build-detail-content.tsx:67-111)
                                        |
                                        v
  +-------------------------------------------------------------+
  | components/detail/settled-decisions-section.tsx              |
  |   S1 expanded        S2 settledDecisionsRead   S3 sources    |
  |   U1 summary  U2 refusal row  U3 decision row  U4 source     |
  |   U5 source detail  U6 remainder  U7 subtitle  U8 state copy |
  +-----------------------------+-------------------------------+
                                |  N1 rpc.call("settledDecisions")
                                v
  +-------------------------------------------------------------+
  | server/settled-decisions-contract.ts   (45 lines, zod)       |
  |   settledDecisionsRpc = { input, output: 4-state union }     |
  +-----------------------------+-------------------------------+
                                |  composed into RPC_FRAGMENTS
                                v
  +-------------------------------------------------------------+
  | server/runtime/settled-decisions-read.ts                     |
  |   createSettledDecisionsRead(deps)                           |
  |     N4 deps.recordedCommit(cardId) -> {gitRoot, headSha}     |
  |     N2 rev-parse HEAD -> ls-tree -> show ... -> show         |
  |                                         (deps.runGitIn strict)|
  +-----------------------------+-------------------------------+
                                |  { files, head, recordedHead }
                                v
  +-------------------------------------------------------------+
  | lib/settled-decisions.mjs   (+ .d.mts, one declaration)      |
  |   parseSettledDecision(text, path) -> {record}|{refusal}     |
  |   settleCorpus({files,head,recordedHead}) -> SettledDecisionsRead
  |   settledSpan(dates) -> "N weeks" | null                     |
  +-------------------------------------------------------------+
                                ^
                                |  deps.runGitIn  (shared runner, one new optional flag)
  +-------------------------------------------------------------+
  | server/runtime/git-evidence.ts:62  runGitIn(cwd,args,max,{strict}) |
  +-------------------------------------------------------------+

  Files read:  <workspace>@HEAD:docs/settled/**   (never the worktree, never .stelow/)
  Files written: none
```

---

## 4. Construction Flow (ASCII)

```
open build card
   |
   v
mount section (closed) -> fetch once for the hint  (AC-15)
   |
   v
N1: rpc.call("settledDecisions", { cardId })
   |
   +--> workspace resolves? --- no ---> N4 recordedCommit(cardId)
   |                                        |
   |                                        +-- none --> unreadable / no-workspace
   |                                        +-- yes  --> use recorded gitRoot@headSha
   |                                                       (label: recorded commit)
   +--> yes: runGitIn strict "rev-parse HEAD"
   |         |
   |         +-- not a repo ------> unreadable / not-a-repo
   |         +-- exit 128 on HEAD -> unreadable / unborn-head   (verified: exit 128,
   |         |                       "fatal: Not a valid object name HEAD")
   |         +-- exec/timeout -----> unreadable / exec-failed | timeout
   |         +-- ok (head) --------> ls-tree -r <sha> --name-only -- docs/settled
   |                                      |
   |                                      +-- exit 0, 0 rows, dir absent -> empty
   |                                      |   (verified at this commit: pathspec on a
   |                                      |    missing docs/settled/ exits 0)
   |                                      +-- exit 0, >100 rows -> keep 100,
   |                                      |   corpus refusal naming the remainder count
   |                                      +-- exit 0, K rows -> for each path:
   |                                             git show <sha>:<path>
   |                                                +-- fails -> file refusal (per file)
   |                                                v
   |                                          texts[] -> settleCorpus
   |                                                |
   |                                                |  one traversal, two phases:
   |                                                |   1. per file: parse or refusal
   |                                                |   2. fold: status drop, dangling
   |                                                |      edge, same-id precedence,
   |                                                |      order, cap 25
   |                                                v
   |                                          populated | refused | empty
   |                                                |        (+ refusals always)
   +------------------------------------------------+
                            |
                            v
                  S2 := SettledDecisionsRead   (overwrites; never merged)
                            |
        +-------------------+--------------------+------------------+
        v                   v                    v                  v
   U7 subtitle         U1 hint            U2 refusals (above)   U3/U6 rows + more
   "read at abc123,    "3 active           file, field, value,   title / author,
    uncommitted not    2 refused"          door                   date, commit, source
    shown" | branch
    view when head
    != recordedHead
                            |
                            v
                   close + reopen -> fetch again (no cache, AC-14)
```

---

## 5. Trade-Off Analysis

**Pros.** Three authored modules and one declaration against eight; one place where a record can acquire a verdict; one traversal, so a corpus rule can see every per-file verdict without a second pass over the same array; the pure half is still importable in a node test with no git and no flag on the side of `.mjs`; the effectful half is one factory the wiring file builds the way it already builds `cardDiff` and `gapSummary`; and the diff is small enough to delete in one commit if the kill criterion fires. The parser and the fold cannot drift apart about an id, because they share a file and a test file.

**Cons.** The scope map named five files and D ships two of them: `lib/settled-decisions-corpus.mjs` and its declaration disappear into `lib/settled-decisions.mjs`, and `server/runtime/settled-decisions-surface.ts` disappears into the read module. That is a **map edit**, not a free choice: the map's `capabilities` arrays are the scope gate's inventory, and a file no scope names is exactly what they exist to prevent. The map file at `4faec0f2` carries `"status": "draft"` with `"scopes": [... "status": "current"]`, so the edit is *legal as a revision* (mapId v2, capabilities rewritten, outcomes and IN/OUT untouched) and *illegal as a silent collapse*. Two consequences are real:

- **Review granularity is lost.** Under the map, `corpus-reader` could be refused while `record-grammar` stood. Under D, the fold is an addition to the parser's file, so refusing the merge leaves a committed module with an unused export, and the scope gate cannot accept the parser and the fold independently. The map's own sentence — "so one parse can never produce two verdicts" — is a rule about *which function decides*, and D keeps it: the fold never re-parses and the parser never sees a second file. What D gives up is file-level isolation, not verdict-level isolation.
- **Testability cost is smaller than it looks, and it is named precisely.** The map wants the pure merge testable without git. D delivers that: `settleCorpus` is exported from a `.mjs` and its test passes literals, so no `--experimental-strip-types` and no temp repo. The parser table (`tests/fixtures/decisions/`) is untouched. What changes is that the *corpus* test file now imports one module that also holds the parser, so a failing import can fail for a reason belonging to the other scope. The reader test keeps its temp repos exactly as AC-19 and `tests/audit-trail-e2e.test.mjs:49-53` require. The cost is one shared import graph, not a lost test surface.

**Budgets.** `scripts/check-source-budgets.mjs:13-14` enforces 400 lines per file and 50 per function over `server/ components/ hooks/ lib/ scripts/ tests/`, and `.d.mts` is outside it (`extname(".d.mts") === ".mts"`, and the extension set at `:12` is `.js/.mjs/.ts/.tsx`) — declarations are free, which is why one declaration instead of two is a cosmetic saving and is *not* the reason to do this. The real budget pressure is inside module 1: parse (~90 lines) + fold (~120) + span (~10) + tables (~20) is ~240, comfortable; but `settleCorpus` inlined would be ~80 lines and breach the 50-line function rule. D therefore pins five functions (`settleCorpus` ~30, `sameIdWinner` ~15, `refusalsFor` ~20, `orderAndCap` ~12, `parseSettledDecision` ~45) — the budget is what keeps "one traversal" from becoming "one function". Module 2 lands ~170 lines (`readSettledDecisions` ~40, `resolveTarget` ~25, `listPaths` ~20, `readOne` ~20, three small helpers). The section lands ~150 and is a new entry in `SECTION_FILES` and `UNEARNED` (`tests/card-surface-consistency.test.mjs:45`, `:113`).

**One number the map already got wrong, which decides module 3.** `server/card-detail-rpc-contract.ts` is **396 lines** at `4faec0f2`, not the 374 the scope map measured — four lines of headroom, not twenty-six. Inlining a four-state union, a `Row` and a `Refusal` there breaches the 400-line budget, so the contract must be a neighbour whatever the seed prefers. The honest size is ~45 lines, not the 20 the seed hoped for: `server/scope-xray-contract.ts` is 52 lines for two schemas, and this schema needs the union plus two object shapes. D keeps that neighbour rather than importing a schema out of `server/runtime/`, because no contract module in this repo imports from `runtime/` (`card-detail-rpc-contract.ts:1-15` imports `contracts.js`, `execution-contract.js`, `scope-xray-contract.js` only) and inverting that layering for four lines of zod is a worse trade than the file.

**Effort.** Lower than A by roughly the two files it removes, higher than a naive "one file" estimate by the map revision and the five-function decomposition: call it 2 of 3 commits' worth of the map's layout. The strict flag is the only edit to an existing shared module and is three lines.

**Scalability.** The read is O(paths) processes and O(files) bytes, capped at 100 and 1 MiB per call (`git-evidence.ts:65`, `:71`). It does not scale to thousands of records, and it does not need to: the corpus is project-wide and the kill criterion deletes the section before it becomes a changelog. If it ever did grow, the change is the scope map's pinned content-fetch decision (one `show` per path vs a batch verb), and that is a decision inside module 2 only.

**Maintainability.** Fewer files, one name per rule, one test file per module. The cost is that module 1 now answers two questions and its declaration covers both, so its review is a bigger read in one place instead of two smaller reads. For a slice this size that is the better trade; for a module that later grows a writer, it is not, and the split point is already visible (`parse*` vs `settle*`).

**Reversibility cost.** Low, and lower than A's: three files to delete, two map entries to revert, one rename to undo. The map revision is the only durable artifact, and it is the artifact that should exist either way, since the map's measured line count was already stale.

### Recommendation

**Build D.** The spec's risk list is not a list of missing boundaries; it is a list of disagreements (`R2`, `R6`, `R8`) between parties that each own a piece of the same noun, and the cheapest defence against a disagreement is not to have the second party. Every rule this slice implements is either a function of one file's text or a function of the whole corpus, and both fit in one module that a node test can drive without a process. The git half earns its own file because it is the only part that can be `unreadable`, and `unreadable` is the state the spec is most afraid of collapsing into `empty`. Three authored modules plus one contract neighbour and one declaration is the smallest structure in which the four states stay disjoint by construction rather than by care.

**The accepted sacrifice, stated plainly:** D gives up the scope map's file-level boundary between `record-grammar` and `corpus-reader`. The parser and the fold ship in one file and one review, the map's `capabilities` arrays must be rewritten in a v2 revision before the first commit, and the scope gate can no longer accept the parser while refusing the merge. D also gives up the separate surface-factory file and the second declaration. In exchange it removes three files, one traversal, and one class of disagreement.

---

## 6. Risk and Unknowns Audit

- ✅ **Fourth git runner (R5)** — none added. N2 goes through `deps.runGitIn` from `createGitEvidence` (`git-evidence.ts:354`), which gains one optional trailing `{ strict }`; the five fail-soft consumers keep two-argument calls.
- ✅ **Unborn HEAD read as empty** — `runGitIn` returns `ok: false` and no exit code today (`:66-79`), so the strict variant must resolve `{ ok, code, stdout, stderr }`; with the code, `unborn-head` is distinguishable from an empty pathspec, which was verified here (`exit 128`, `fatal: Not a valid object name HEAD`) alongside the absent-directory case (`exit 0`, zero rows).
- ✅ **Path-scoped read as a false-absence claim** — `ls-tree ... -- docs/settled` cannot see an uncommitted or gitignored file, so AC-11's subtitle states what was read and what was omitted; the check is a visible sentence, never a test that cannot fail.
- ⚠️ **Silent corpus truncation** — the 100-path read cap (scope map open decision) is not the spec's 25-row display cap, and the difference is only honest if the truncation is a named refusal. D makes it a corpus-level refusal carrying the remainder count; if review prefers a byte ceiling, only module 2 changes.
- ⚠️ **Sequential subprocess wall time** — up to 101 serial spawns on a cold section open. Accepted for a capped corpus; parallelising the content reads is a one-line change inside one function if measurement demands it, and the cap bounds the stampede today.
- ⚠️ **Scope-map drift** — the map's line counts are already stale (`card-detail-rpc-contract.ts` 374 -> 396) and its `status` is `draft`. The v2 revision is a prerequisite, not a follow-up; landing code first would mean a commit whose files no scope names.
- ⚠️ **Status-decides vs `resolveLive` (R2)** — unchanged by this direction; the reader keeps one rule and the divergence stays a written decision with its revisit trigger.
- ❌ **Branch-view truth** — D cannot make a branch commit into a project fact. `head !== recordedHead` renders the branch label; if both are absent, `no-workspace` names the truth rather than guessing.
- ❌ **Corpus stays empty (R1)** — a structural risk no direction removes. The empty state says "no record committed" and the kill criterion is corpus-side; D's only contribution is that deleting the view costs three files.
- ❌ **Writer's dangling edge** — out of scope and deliberately unreconciled: the reader refuses what `decision-store.ts` tolerates, and that asymmetry is recorded, not fixed here.
- ⚠️ **No test that cannot fail** — the parser and fold tests assert outputs from literals; the reader tests build their own `mkdtemp` repo. A test that asserted the *rendered* list would be the `plannedTaskGhosts` shape the spec forbids, so absence is asserted on the parsed corpus.

---

## 7. Scope Compatibility Table

| Scope | Served by | Notes / friction |
|---|---|---|
| `record-grammar` | `lib/settled-decisions.mjs` — `parseSettledDecision` + `SETTLED_DECISION_STATUSES` + reused `frontmatterBlock` (`lib/gap-registry.mjs:36-45`); fixtures under `tests/fixtures/decisions/`; declaration beside the module | Serves the scope in full: text -> one record or one file-level refusal, no git, no React. Friction: the module also holds the fold, so the scope's `capabilities` entry gains a rule it did not name, and its commit carries an export it does not use until the next commit. |
| `corpus-reader` | The fold (`settleCorpus`, `sameIdWinner`, `refusalsFor`, `orderAndCap`) inside the same `lib/settled-decisions.mjs`; the git half in `server/runtime/settled-decisions-read.ts`; the strict flag on `runGitIn`; `SettledDecisionsRead` | Served by *function*, collapsed by *file*: `lib/settled-decisions-corpus.mjs` and its declaration do not exist. The outcome sentence still holds — the pure fold takes parsed rows plus a commit and returns the four states with no subprocess, and its test passes literals. Friction: the scope's file list must be rewritten, and the merge cannot be reviewed independently of the parser. |
| `panel` | `components/detail/settled-decisions-section.tsx` (U1..U8, S1..S3); `server/settled-decisions-contract.ts` (the 45-line neighbour, added to the RPC fragment object); the factory built in `gate-surfaces.ts` and registered in `rpc-surfaces.ts:166`; both design-test lists; `FEATURES.md`; the `Decision receipts` rename | Served in full, one file fewer: `server/runtime/settled-decisions-surface.ts` does not exist because the factory is the reader's export, following `buildCardDiff`/`buildGapSummary`. Friction: the four registration points are three files plus the contract, and the section renders from `S2` with four inline derivations instead of a view-model — accepted, because a view-model would be a second source of truth for a list of 25 rows. |

**Named explicitly, not absorbed:** the upstream blueprint proposal (AC-25) is a separate commit in `calionauta/stelow`, not a scope and not a file here; `FEATURES.md` is panel's, not a fourth scope; the writer, the agent-facing transport, the receipts-store mirror, and the X-ray receipts sentence (renamed, not replaced) all remain OUT, unchanged by this direction. The one thing this direction changes outside code is `scope-map.json`, which needs a v2 revision before the `record-grammar` commit; that revision touches `capabilities` only — every scope `outcome`, `inScope`, `outOfScope` and `dependsOn` stands as approved.
