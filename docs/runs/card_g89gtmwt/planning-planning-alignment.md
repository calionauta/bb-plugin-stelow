---
stage: planning
task: planning-alignment
recipe: planning-research
skill: stelow-workflow-tech-planning
workflow_id: card_g89gtmwt
generated_at: 2026-12-01T00:00:00Z
workspace: /home/deploy/repos/bb-plugin-stelow
scope_of_this_run: "planning:15 — bidirectional alignment check only"
checkout: master at 4faec0f2 (= v0.104.2)
spec_version: 3 (rev 3.1, approved 2026-10-28)
scope_map: card-g89gtmwt-scope-map-v1 (draft, unapproved)
decision_reads:
  - dec_dpprl8fv (selection: H — ledger rows, one age phrase, per-row source; scope: panel)
classification: aligned-with-product-corrections
---

# Alignment check — approved spec against the tech plan inputs

## 1. What this artifact is, and what it deliberately is not

This is `planning:15`. It compares the approved product spec (`plans/spec-product_v3.md`,
revision 3.1, 27 acceptance criteria) against the four things that now constrain the tech plan: the
scope map (`scope-map.json`, 3 scopes, **draft**), the selected architecture (H), the selected
interface (`dec_dpprl8fv`, H, scope `panel` only), and the two planning inputs already written
(`plans/stack-research.md`, `plans/testing-strategy.md`).

It is not `spec-tech.md`. Scope generation (`planning:10`) has not run in this workspace — there is
no `spec-tech_v*.md` — and this run does not write one. Nothing below invents a scope, a task table
or a Done Criterion; §6 lists constraints the generator must carry.

It also does not edit `spec-product_v3.md` (frozen, a human approved it at the gate on 2026-10-28),
`scope-map.json` (a gate-owned draft), `state.md`, any gate, or completion state. `humanBoundary` is
`none` for this task, so no question was asked and no artifact was rewritten. The corrections below
are **instructions and gate items**, with a plan-safe default named for every product item (§8).

## 2. Verdict

| Axis | Classification | Basis |
|---|---|---|
| Product scope (IN/OUT) | **aligned** | Every one of the 27 ACs has an owning scope except the refusal in AC-3, which has a scope but no carrier (C4). Nothing in "OUT scope" is promised by a scope. |
| Technical feasibility of a locked sentence | **two corrections** — C1, C3 | AC-12's recorded-commit fallback cannot resolve in the worktree case, and AC-14's "a record committed after the card ran appears" is false for two of its three cases |
| Spec internal consistency | **one hole, one wording** — C2, C4 | "usable" is undefined in the four-state precedence; AC-3's refusal has no defect level in the pinned table |
| Interface vs the other artifacts | **misaligned in one place** — S4 | The approved breadboard's `N4` is `cardWorkspaceGitEvidence`, which exists nowhere in this checkout |
| Scope plan vs measured code | **4 gaps** — S1, S2, S3, S6 | The id rule is not importable, the runner's signature cannot take the flag as written, the 100-path cap precedes the ordering AC-20 promises, and "the factory" has two homes in one document |
| Test plan vs delivery plan | **1 gate item** — S5 | Twelve evidence scopes, three delivery scopes, and a verify command (`test:audit-trail-e2e`) that no script exposes |
| Quoted measurements | **stale in three artifacts** — §5 | The spec's corpus count, the map's line anchors, and the FEATURES line number have all moved |

Overall: **aligned on shape, with two product sentences a person must settle and a set of plan-level
edits the generator applies.** No reshape. Nothing in the stack or the tests makes a product
requirement impossible, and the scope map's three scopes are exactly the spec's three IN items.

## 3. The checks, in the order the skill asks for them

### 3.1 Product requirement → scope (does anything in the spec lack an owner?)

| Requirement | AC | Owner | Verdict |
|---|---|---|---|
| Status alone decides; a superseded record with no edge is absent | 1, 2 | corpus-reader | covered; the fold is pure and testable without git |
| An `active` record named by an edge stays **present**, and the disagreement is a refusal | 3 | corpus-reader | **present, but the refusal has no defect level** (C4) |
| A dangling `supersedes` keeps its record and refuses at record level with a door | 4 | corpus-reader | covered |
| Same-id precedence `active` → `date` → path; byte-equal collapse; corpus refusal names both | 5 | corpus-reader | covered; the winner is provable in the pure fold |
| A bad field drops one file and the rest still returns | 6 | record-grammar | covered |
| Quotes, multi-line list, normalisation | 7, 22 | record-grammar | covered; 22's refusal-not-truncate is the parser's hardest case |
| Absent `docs/settled/` is `empty` | 8 | corpus-reader | covered — and verified: `ls-tree` exits 0 with 0 rows in a committed repo with no such directory |
| Unborn HEAD / not-a-repo / exec-failed / timeout → `unreadable` with a cause and a door | 9 | corpus-reader | covered — verified: unborn HEAD exits 128, `fatal: Not a valid object name HEAD` |
| Every refusal is a row above the list, visibly different from empty | 10 | panel | covered |
| Subtitle states the commit read and the omission of uncommitted records | 11 | panel | covered |
| Fallback to the commit the card recorded when the workspace is gone | 12 | corpus-reader | **unsatisfiable in the dominant case** (C1) |
| Branch view labelled, both commits named | 13 | corpus-reader + panel | covered by `head` + `recordedHead` |
| Reopen re-reads with no cache | 14 | panel | mechanism covered; **the promised outcome is over-stated** (C3) |
| Hint shows the active count including 0, appends refusals, no number when unreadable | 15 | panel | covered; the hint's full copy has four obligations and no single owner (C5) |
| New RPC registered at all four points, asserted by test | 16 | panel (+ contract) | covered; "factory" is named two ways (S6) |
| New section in `SECTION_FILES` and the unearned list, `SECTION_SURFACE`, named disclosure, starts closed | 17 | panel | covered; measured lists at `tests/card-surface-consistency.test.mjs:45` (9 files) and `:113` (4 files) |
| One shared strict runner; five fail-soft consumers untouched | 18 | corpus-reader | covered in intent; **the runner's signature cannot take the flag as written** (S2) |
| Per-case temp repos; fixtures are the parser's table only | 19 | all three | covered; "argument of the pure resolver" is a category error (S8) |
| Newest 25 by `date` desc then `id`, "N more" naming the rest | 20 | corpus-reader + panel | **partly defeated by the 100-path read cap** (S3) |
| Every row carries its own `head` | 21 | corpus-reader | covered |
| FEATURES.md carries the six-field block and the section paragraph | 23 | panel | covered |
| The X-ray `Decisions:` line is renamed to "Decision receipts" | 24 | panel | covered; the FEATURES sentence is at `:305`, not `:303` (S7) |
| Upstream blueprint proposal named as a separate commit | 25 | panel | covered; there is no blueprint file in this repo, which the scope already says |
| `min-h-11`/`cursor-pointer`, named type steps | 26 | panel | covered; `TYPE_SCALE` is `lib/design-tokens.ts:66` |
| Kill criteria are corpus-side and checkable | 27 | product (no code) | aligned by design — no counter is added to a read-only disclosure |

### 3.2 Scope → product (does a scope claim more than the spec grants?)

One line does: `panel`'s summary carries an **age span** ("settled over 6 weeks") that no AC
mentions. It arrived with the interface pick (`interfaces/alternatives.md:406`,
`interfaces/breadboard.json` U1), was approved with the surface, and is derivable from the `date`
already on the wire — so it costs no field and no scope. It does cost a *definition* (which rows,
what happens with 0 or 1) and it currently has none. C5.

Everything else is a mechanism the spec or a critique resolution already names. The panel's
"fresh-context subagent red-teams the behaviour test" is the repository's own rule
(AGENTS.md, *Test value*), not a product addition. The panel's mount on build cards only narrows
nothing: `card-audit-trail.ts:42` already refuses non-build cards, so a second mount would render
an unreadable section.

### 3.3 Tech → product (does a measured constraint invalidate a product claim?)

Five measurements matter; two are fatal to a sentence rather than to the slice.

- **`git_root` is the worktree, and discard deletes it.** `verification_runs.git_root` is written
  from `evidence.gitRoot` (`server/runtime/cli/cli-verify.ts:155`), which is
  `rev-parse --show-toplevel` of the checkout (`server/runtime/git-evidence.ts:193, :212`). Discard
  runs `git worktree remove --force` on exactly that path and deletes the branch
  (`server/runtime/card-lifecycle.ts:280-303`). AC-12 exists for that case and promises the read
  still answers. It cannot. → **C1**.
- **The card's HEAD is not the project's HEAD.** A record committed to `master` after the card
  started is not in the worktree's HEAD, so reopening shows nothing new; the fallback commit is
  immutable, so reopening can never show anything new there either. AC-14's mechanism (no cache) is
  right; its outcome sentence is not. → **C3**.
- **An absent directory really is exit 0 with zero rows**, and an unborn HEAD really is exit 128
  with `fatal: Not a valid object name HEAD`. Both verified today in throwaway repositories. AC-8
  and AC-9 stand on measured behaviour, not on recollection.
- **The 1 MiB `maxBuffer` is not the ceiling that binds.** 34.81 B per path at 1855 paths means
  ~30k paths fit; the 100-path cap is a *policy* number chosen by the scope map, not a hardware
  limit. That matters because AC-20 promises an ordering over "the corpus", and the policy cap
  truncates the candidate set before the ordering is computed. → **S3**.
- **101 subprocesses per fetch is unbenchmarked** (both inputs say so). No AC depends on latency:
  the section is closed by default and fetches once per open, so this is a named residual risk, not
  a contradiction.

### 3.4 Artifact → artifact (do the planning documents agree with each other?)

Mostly, and where they disagree the architecture is usually the correction. The disagreements worth
naming, because a plan will copy one of them:

| Fact | One artifact says | Another says | Measured today |
|---|---|---|---|
| `card-detail-rpc-contract.ts` size | map: 374/400 | architecture: 396/400 | **396** — the architecture is right |
| `auditTrailStatus` wiring | map: `gate-surfaces.ts:73`, `rpc-surfaces.ts:127` | architecture: `:76`, `:166` | **`:76`** (`auditTrailStatus: buildAuditTrailStatus(core)`) and **`:166`** |
| id rule provenance | map: "imported from `lib/decision-receipts.mjs:16`" | — | `ID_PATTERN` at `:16` is **module-private**, absent from the `.d.mts` (S1) |
| recorded-commit reader | architecture: new `card-recorded-commit.ts` | map capabilities: absent; interface: `cardWorkspaceGitEvidence` | the component does not exist anywhere (S4) |
| "the factory" | architecture table: `settled-decisions-surface.ts` | architecture registration line: `gate-surfaces.ts:76` | the repo's precedent defines the builder inside `gate-surfaces.ts` (`:187`) and wires it at `:76` (S6) |
| hand-mutation count | testing coverage row: M1–M9 | testing table: M1–M10 | **10** exist; the row is stale (S7) |
| the runner's export | stack: "exported from `git-evidence.ts`" | — | member of `createGitEvidence()`'s return, not a named export (S2) |

The one place the pattern repeats is worth stating as a rule: **the architecture has been
re-measured against the checkout and the map has not.** Planning copies the architecture's numbers
or re-reads; it never copies a map line number.

## 4. Findings

Severity: **critical** = ships a wrong claim or a wrong state; **important** = costs a rework cycle
or a failed DoD; **minor** = a sentence, a path or a name.

### C1 — AC-12's fallback cannot resolve for a card that ran in a worktree (critical, locked product sentence)

AC-12 is the spec's honesty clause for discarded cards: "when the workspace path no longer resolves,
the reader reads the commit the card recorded ... rather than answering `unreadable` for a workspace
that was discarded after the record was made." The gate locked it (`gate-approved.md`, *The read*).
The plan's chosen source contradicts it in the dominant case:

1. `verification_runs.git_root` is the path git ran in (`cli-verify.ts:148-155`).
2. That path is the checkout's own toplevel (`git-evidence.ts:193, :212`), i.e. the **worktree**, not
   the common repository.
3. Discard removes that worktree (`card-lifecycle.ts:280-303`), so `git -C <git_root>` has nothing
   to open.
4. Nothing records the surviving path: `recoveryGitEvidence` returns `commonDir`
   (`git-evidence.ts:34`) but it is never persisted.

So the reader answers `no-workspace` on exactly the cards AC-12 was written for, and a test written
to the fallback would be green only for a card that ran in a project checkout.

Resolution, in preference order:

- **(a) Recommended, no new write:** AC-12 becomes true *where it is true*. The reader tries the
  live workspace, then the recorded `git_root`; a `git_root` that no longer exists yields
  `no-workspace` with the existing door (close and reopen), and the subtitle states that the
  recorded commit was not readable. The spec's sentence becomes "when the recorded repository still
  resolves". This is what the architecture already says ("answers `no-workspace` honestly instead of
  overclaiming") — the spec is the artifact that is out of step.
- **(b) Recommended if the sentence must hold literally:** resolve the repository through the card's
  **project** repository, then verify the object with `git cat-file -e <sha>` before reading it.
  SHA identity makes a wrong repository a cheap, safe test, and the commit survives in the common
  object store after a branch delete (until GC). This is a read-side change only, but it widens
  `corpus-reader`'s "resolve the repository the way `card-audit-trail.ts:42-46` does" and should be
  a deliberate gate answer, not a worker's improvisation.
- **(c) Rejected for this slice:** persist `common_dir` in a new column. That is a migration, and
  the spec puts migrations OUT.

### C2 — "usable" is undefined, so an all-retired corpus can render as `refused` (critical, spec internal)

The four-state precedence is stated as: `populated` = at least one usable record; `refused` = files
were present and none was usable; `empty` = nothing was present; `unreadable` = the tree could not
be read. A file whose `status` is `superseded` parses correctly and is then dropped by the status
filter. Is it "usable"? Under the literal reading a corpus in which every decision has been retired
is `refused` — a failure banner on a successful, fully-retired corpus, which is precisely the state
the spec's own kill criterion treats as normal ("if every record in the corpus is superseded within
one cycle ..."). It also contradicts AC-1's clean supersession story.

Required edit (a definition, not a new surface):

- **`usable` means "an `active` record"** — the only thing a reader is looking for.
- **`populated`** = ≥1 active record (refusals may coexist above the list).
- **`refused`** = zero active records **and** ≥1 refusal, at any level. This keeps the refusal
  channel for a corpus that parsed to nothing usable, including the record-level dangling-edge case.
- **`empty`** = zero active records and zero refusals: no files, or every file retired.
- **`unreadable`** unchanged.

With that shape, AC-15's hint is coherent in all four states: a number for `populated` and `empty`,
`0 · N refused` for `refused`, no number for `unreadable`.

### C3 — AC-14 promises an outcome the commit-addressed read cannot deliver (important, product sentence)

AC-14: "the section is reopened ... it re-reads with no cache, **so a record committed after the
card ran appears** without a reload ritual." True only when the resolved commit advances. It does
not advance when (i) the record was committed to the project branch after the card's worktree was
cut, or (ii) the read used the recorded commit (immutable). In those cases the uncached re-read
correctly returns the same answer, and the sentence reads as a broken promise rather than as
honesty.

Required edit: AC-14 states the **mechanism** — "reopening re-resolves the commit and re-reads with
no cache; the response names the commit it read" — and drops the outcome clause, or scopes it:
"a record committed on the branch being read appears". The Done clause is unaffected; the
mechanism is already tested by M10.

### C4 — AC-3's refusal has no defect level or carrier (important, spec internal)

AC-3 requires a refusal when a record is `active` and another record's `supersedes` names it. The
defect table pins five rows (dangling edge, unknown field, bad field, same-id disagreement,
byte-equal duplicate) and **none of them is this case**. So the spec names a refusal and never says
its level, its files, its field value or its door — yet the testing strategy already carries a
hand-mutation for it (M2, "let a `supersedes` edge decide instead of `status`").

Required edit: add a sixth row to the table — *edge names a live record* → **record level, record
kept**, refusal naming both files (the named record and the one carrying the edge) with no field
value and the door "edit the superseding file or the named record's status, and commit". Without
that row the fold's refusal shape is invented at implementation time and the corpus refusal count
in AC-15 has no stable definition.

### C5 — the age span has no AC, no absence rule, and a truncated basis (important, interface)

The approved summary carries "settled over N weeks". Its only definition lives in
`interfaces/alternatives.md:406`: computed from the oldest and newest `date` in the returned rows,
surviving the cap, with the hint saying when the cap truncated it. Three consequences the plan must
settle, none of them a surface change:

1. **No AC owns it**, so `test-behavior` has nothing to assert against and a later change can drop
   it silently. It needs one sentence in AC-15's orbit, or an explicit "surface copy, not a
   contract" note in the plan.
2. **No absence rule.** With one row, oldest = newest and the phrase is "settled over 0 weeks"; with
   zero rows there is no phrase at all. Pin: show the span only when ≥2 active rows and the span is
   ≥1 week; otherwise show the newest record's age ("last settled 3 days ago") or nothing.
3. **The basis is "returned rows"**, and the read cap truncates the candidate set before parsing
   (S3). The phrase must name its basis in one word: over the rows returned (and the hint says the
   read was capped), never "over the corpus".
4. **The hint now carries four obligations** — active count, refusal count, unreadable silence, cap
   truncation — and the interface says the hint is pinned by test. One artifact must own the exact
   string. Recommendation: the section's own test owns it, the phrase is one exported constant, and
   the spec references it by behaviour, not by text.

### S1 — the shipped id rule is not importable (important, first task of the first scope)

`record-grammar` says the id rule is "imported from `lib/decision-receipts.mjs:16`". Measured:
`const ID_PATTERN = /^[A-Za-z0-9_.-]{1,80}$/` at `:16` is **module-private**, and
`lib/decision-receipts.d.mts` does not declare it. The import cannot be written as stated. This is
the same trap the stack research caught for `yamlScalar` (`lib/gap-registry.mjs:139`) and the map
did not catch for `ID_PATTERN`.

Required edit: one of two named choices, decided in the plan rather than at the keyboard —
**(a)** add `export function isSettledRecordId(value)` (a predicate, not the regex) to
`lib/decision-receipts.mjs` and its `.d.mts`, and let both the receipt builder and the parser call
it; or **(b)** export `ID_PATTERN` itself. (a) is preferred: it keeps one rule, and a predicate
cannot be pasted into a regex literal in a second module. Either way `record-grammar` gains one
capability line — an edit to an existing pure module and its declaration — and
`tests/declaration-surface.test.mjs` / `declaration-drift.test.mjs` will police the pairing.

### S2 — the strict flag as specified does not fit the runner's signature (important)

`runGitIn` (`server/runtime/git-evidence.ts:62`) is
`(cwd, args, maxBuffer = 1024 * 1024) => Promise<{ ok: boolean; stdout: string }>`. Three facts the
plan's "optional trailing `{ strict }`" glosses over:

1. **It is not a named export.** It is a member of `createGitEvidence()`'s return
   (`:354`), typed `GitEvidence["runGitIn"]`. A new consumer must take it as a dependency (the repo's
   habit) or the module must start exporting it.
2. **The third positional is `maxBuffer`**, and there is an in-file caller that passes it
   (`:240`, 4 MiB). "Trailing" can only mean the **fourth** argument; a third-argument options bag
   would silently reinterpret that 4 MiB as an options object.
3. **`code` and `stderr` are discarded today.** Strict mode needs them, additively
   (`code?: number | null; stderr?: string`), and the five fail-soft consumers stay assignable
   because the new fields are optional. AC-9's five causes must be derived from the error object —
   `error.code` for exit codes, `error.killed`/`error.signal` for the 15 s timeout — never from
   matching stderr text.

Required edit: `corpus-reader`'s capability line becomes "`runGitIn` gains a fourth `{ strict }`
argument and optional `code`/`stderr` fields; the return's existing shape is unchanged for the five
callers", and the cause mapping is written once in the read.

### S3 — the 100-path read cap precedes the ordering AC-20 promises (important)

`ls-tree` returns paths in tree order, not date order. The read caps at 100 paths **before** the
records are parsed, and the fold then sorts by `date` descending and caps at 25. For a corpus above
100 files, "the newest 25" is the newest 25 **of an arbitrary path-ordered prefix** — a different
set from the newest 25 in the repository, and the "N more" count can only describe what was read.

Corpora this size are unlikely soon (0 files today), which is why this is important rather than
critical. But the spec's sentence is a promise about the newest records, so the plan must not leave
it silent. Required edit, cheapest true version:

- keep the 100-path cap (it is a sane subprocess budget);
- state the ordering basis as "the newest 25 of the paths read";
- make truncation visible: the remainder line reports the unread count separately from the unshown
  count, and the hint says the read was capped (this is the fourth hint obligation in C5);
- assert the cap exists and is exported as a named constant, never a magic 25/100 in a test.

Alternative if the gate wants AC-20 literal: raise the read cap to a path count that provably
exceeds any expected corpus and accept the subprocess cost — but then the cap is decoration and the
architecture's risk note becomes false. Do not do both.

### S4 — `card-recorded-commit.ts` has no capability line, and the interface names a component that does not exist (important, ownership)

The architecture introduces `server/runtime/card-recorded-commit.ts` (`N4`, newest
`verification_runs` row). The scope map's `corpus-reader` capabilities list does not contain it. The
interface — approved at the gate — goes further and names `cardWorkspaceGitEvidence` as the thing
that "supplies the workspace path and the commit the card recorded"
(`interfaces/selected-interface.md:63-64`, `interfaces/breadboard.json` `N4`). That symbol appears
**nowhere in the repository**.

Required edit: `corpus-reader` gains the file in its capability list (and one DoD line: the query is
`SELECT git_root, head_sha FROM verification_runs WHERE card_id = ? ORDER BY created_at DESC LIMIT 1`,
precedent `server/runtime/card-ledger.ts:165`), and the plan records the interface substitution in
one sentence: `cardWorkspaceGitEvidence` is realised as the workspace resolver plus the new
`card-recorded-commit` reader. The interface is frozen; the plan names the substitution rather than
silently implementing a different noun.

### S5 — twelve test scopes, three delivery scopes, and one verify command that does not exist (important, gate)

`testing-strategy.md` defines 12 test scopes and 13 blocking gates + 1 WARN. The scope map has no
`test-*` delivery scope. `planning:20` says `production` adds `test-behavior`, `test-unit`,
`test-integration`, `test-security`.

The ceiling decides the argument, and here it does **not** bind: 3 + 4 = **7**, under the 9 maximum.
So unlike a larger plan, the literal reading is available. Both answers are legal:

- **Fold (recommended for a Lean appetite):** each delivery scope's DoD names which of the 12 test
  scopes it satisfies, and the plan records the fold as a deliberate deviation with the reason (the
  three scopes already own their test files; a separate `test-*` scope would reopen them).
- **Literal:** add four test scopes, sequenced after their subjects, and accept 7 scopes for a
  3-scope feature.

Either way, one measured defect must be fixed before the DoD is written: test scope 6's command
`test:audit-trail-e2e` **does not exist** in `package.json`. `tests/audit-trail-e2e.test.mjs` is a
step inside `test:contracts` (`package.json:99`). A DoD that runs a nonexistent script fails on the
first execution and looks like a broken feature.

### S6 — "the factory" has two homes in one document (minor, clarity with a real cost)

The architecture's component table gives `server/runtime/settled-decisions-surface.ts` as the
factory; its registration paragraph calls `gate-surfaces.ts:76` "the factory". The repo's precedent
splits the two: `buildAuditTrailStatus` is **defined inside** `wiring/gate-surfaces.ts:187` and wired
at `:76`. Since AC-16 demands four points, the plan must write four distinct anchors, and today only
three of them can be pointed at:

1. the contract fragment, registered in `RPC_FRAGMENTS` (`server/rpc-contract.ts`);
2. `server/runtime/settled-decisions-surface.ts` — new builder, `cardId` in, one read out;
3. `server/runtime/wiring/gate-surfaces.ts` — one map entry beside `auditTrailStatus` (`:76`);
4. `server/runtime/wiring/rpc-surfaces.ts` — one exposure beside `auditTrailStatus` (`:166`).

Required edit: the plan says "factory module" for (2) and "wiring entry" for (3), so the test that
asserts map entries does not end up asserting the same file twice.

### S7 — quoted anchors have drifted (minor, but each one becomes a wrong instruction)

Measured at `4faec0f2`, against what the artifacts say:

| Quoted fact | Artifact | Measured |
|---|---|---|
| `card-detail-rpc-contract.ts` lines | map 374 | **396** (architecture already carries 396) |
| `auditTrailStatus` in `gate-surfaces.ts` | map `:73` | **`:76`**; the builder is `:187` |
| `auditTrailStatus` in `rpc-surfaces.ts` | map `:127` | **`:166`** |
| FEATURES X-ray decisions sentence | spec `:303`, map `:302-303` | **`:305`** |
| `tests/audit-trail-e2e.test.mjs` pattern | spec `:49-53`, map `:47-53` | `mkdtemp` at **`:20`**, `git init` at `:50` |
| `frontmatterBlock` | spec/stack `:36-45` | **`:36-45`** — correct |
| `ID_PATTERN` | map "imported" | module-private (S1) |
| hand-mutations | testing `M1–M9` in one row | **M1–M10** in the table |

Rule for `planning:10`: a line number is a citation, not a fact — re-read it or omit it. The one
number the plan must *not* quote at all is any corpus count (see §5).

### S8 — AC-19 says "pure resolver" for the thing that spawns a process (minor, wording)

AC-19: "the repository path is an argument of the pure resolver". A pure resolver cannot read git,
and the architecture deliberately puts every subprocess in `settled-decisions-read.ts`. The intent is
right (the path is an argument, never a constant) and the layering is right; only the noun is wrong.

Required edit: "the repository path is an argument of the read, never a module-level constant; the
fold takes parsed rows and the section takes one response". The testable half (never the live
checkout) is unchanged.

## 5. Measurements taken today, and what the artifacts say instead

Read-only probes at `4faec0f2`, 2026-12-01. Every number is a **datum, not an acceptance criterion**
(§6, rule 10).

| Fact | Quoted where | Measured now |
|---|---|---|
| `docs/settled/` at HEAD | spec: 0 rows | 0 rows; directory absent in the worktree too |
| Committed files matching `^(approved\|status\|supersedes):` under `docs/` | spec: **0 files** | **9 files** — all gate-approval frontmatter and run docs (`docs/runs/card_cbnihg4c/*`, `docs/runs/card_rbkbfyqy/*`) |
| Files under `docs/runs/` | spec: 12 files in 11 dirs | **116 files** at HEAD |
| `docs/decisions` at HEAD | spec: 0 rows | 0 rows |
| `card-detail-rpc-contract.ts` | map 374 | 396 |
| Absent `docs/settled/`, committed repo | AC-8: exit 0, 0 rows | exit **0**, 0 rows |
| Unborn `HEAD` | AC-9: exit 128 | exit **128**, `fatal: Not a valid object name HEAD` |
| `runGitIn` signature | map: "exported, gains trailing `{strict}`" | factory member; `(cwd, args, maxBuffer)`; returns `{ok, stdout}` |
| Regression script for the temp-repo pattern | testing: `test:audit-trail-e2e` | no such key; the file runs inside `test:contracts` |

Two consequences. First, the spec's "0 files with a decision-shaped field" was true of its regex on
its own commit and is false today, because gate frontmatter also starts with `approved:`. The
*decision* it supported (docs/runs is not a decision source) still holds, but the claim must be
path-scoped (`docs/settled/`) or field-scoped (`id` + `status` + `author`) so no future reader gets
9 hits and concludes a corpus exists. Second, the plugin now commits far more run bundles than the
spec measured — irrelevant to this slice's read (path-scoped) and a fresh argument for never pinning
a quoted count.

## 6. What `planning:10` must carry (constraints, not scopes)

1. **The chain is one-way:** record-grammar (level 0) → corpus-reader (level 1) → panel (level 2).
   One scope per level, no parallelism to invent. `panel`'s contract module *could* start beside
   `corpus-reader`, but the map's dependency forbids it and the wire shape is already pinned — do not
   spend a batch on it.
2. **Wire delta to record, not to debate:** `recordedHead: string | null` on all four states (AC-13)
   and `remaining: number` on `populated` (AC-20). Both are additive; neither may be parsed out of a
   sentence. `Row` stays `{id, title, author, date, path, head, supersedes}`.
3. **Own the state precedence once** (C2), as a total function over `{filesPresent, activeCount,
   refusalCount}`, tested with an all-retired corpus and an all-unreadable corpus as distinct cases.
4. **The hint string has one owner** (C5): one exported constant, one pinned test, four obligations
   (active count including 0, refusal count in the refusal tone, silence when unreadable, cap note
   when the read was truncated).
5. **The id rule is a predicate, imported** (S1) — never a second regex literal. `record-grammar`
   owns the export plus its `.d.mts`.
6. **The strict flag is the fourth argument** (S2), the return gains optional `code`/`stderr`, and
   the five fail-soft consumers are not edited. Cause classification reads the error object, not
   stderr text.
7. **Four registration anchors, named** (S6): fragment, factory module, gate-surfaces entry,
   rpc-surfaces exposure — with a test that asserts the map entries rather than the layering.
8. **No cache, no writer, no `.stelow/` read, no migration.** The read is commit-addressed; the
   corpus is `docs/settled/`; the receipts store is another card.
9. **Every new `lib/` module ships its `.d.mts`**; `declaration-surface` and `declaration-drift` are
   the gates, and 257 declaration files is the current population (do not quote it as a target).
10. **No quoted count becomes an assertion** — not 19 manifests, not 25 rows, not 100 paths, not
    116 run files. Structural facts only: four states, three levels, two wire fields, one hint
    string.
11. **Test authorship is a plan constraint:** a fresh-context author or red-teamer writes the
    parser's refusal table, the four-state matrix and the contract refusals; the implementer is never
    their only author (AGENTS.md, *Test value*).
12. **Boot cost is a real budget** (552 leaves / 533 node / 96.6%, ceiling 99.8%, as reported by the
    testing input and not re-measured here): new files join one existing `node --test` invocation per
    lane; the ceiling is not raised to accommodate them.
13. **The section mounts once, on build cards**, in `BuildCardContent`
    (`components/detail/build-detail-content.tsx:67-111`), between `BuildArtifacts` and
    `CardConversation` — the same refusal boundary `card-audit-trail.ts:42` already states.

## 7. Gate items — what only the plan gate can settle

**G1 — AC-12's resolution (C1).** (a) soften the sentence to "where the recorded repository still
resolves", or (b) add the project-repository fallback with `cat-file -e` verification. (a) is the
spec-honest minimum and needs no new read; (b) keeps the locked promise and widens `corpus-reader`.
(c) a migration is OUT.

**G2 — fold or add test scopes (S5).** 3 + 4 = 7 fits the ceiling, so this is a real choice, not a
constraint. The plan can fold with per-scope mapping and a recorded reason, or add the four literal
`test-*` scopes.

**G3 — the scope-map edit itself (S1, S4, S6).** Three capability lines change content in a draft the
scope gate has not approved: the id predicate export, `card-recorded-commit.ts`, and the
factory/wiring naming. The plan applies them; the gate sees them as a diff.

**G4 — AC-14 and AC-3 wording (C3, C4).** Both are one-sentence spec edits. Neither changes IN/OUT,
scope or surface. If the gate refuses both, the plan still ships the same code and the two sentences
stay wrong — which is the worse outcome, named rather than hidden.

**G5 — the age span (C5).** Either it gets a sentence in the spec's neighbourhood and a test
obligation, or the plan declares it surface copy with a named absence rule. Silence is the one
answer that cannot ship, because the interface gate approved the phrase.

## 8. Defaults if no one answers

`humanBoundary` is `none` for this task, so nothing was asked. Every product item has a plan-safe
default that a later gate can overrule without rework:

- **C1** → (a): the reader tries the live workspace, then the recorded `git_root`, and answers
  `no-workspace` with a door when neither resolves. No test claims a fallback that a removed worktree
  cannot serve.
- **C2** → the definition in §4: `usable` = `active`; `refused` = zero active and ≥1 refusal;
  `empty` = zero active and zero refusals.
- **C3** → AC-14's mechanism, not its outcome.
- **C4** → a sixth defect row at record level, door "edit the superseding file or the named record's
  status, and commit".
- **C5** → span over returned rows, shown only with ≥2 active rows and ≥1 week; otherwise the newest
  record's age or nothing; the hint owns the cap note.

None of these hides a claim: every state still says what was read, what was not, and what a person
can do about it.

## 9. Limitations

Everything here was measured on this host, on the shared checkout at `master` (`4faec0f2`), which is
the same tree `stack-research.md` and `testing-strategy.md` measured. Only read-only probes were run
— `git ls-tree`, `git grep`, `git rev-parse`, `sed`/`grep`, two throwaway repositories under
`/tmp/opencode` for the unborn-HEAD and absent-directory exit codes. No `npm test`, no `typecheck`,
no rendered section: this checkout's gate state is not this artifact's to claim, and a receipt from a
tree nobody built is a false receipt.

`spec-tech_v*.md` does not exist yet, so the checks above are against the scope map, the architecture,
the interface and the two planning inputs — the earliest honest moment to run them. The testing
input's boot-cost figure is quoted, not re-measured. The 101-subprocess cost is argued from
`maxBuffer` arithmetic in the stack input and remains unbenchmarked.

## 10. Hand-off

```
stage          : planning
task           : planning-alignment
status         : done
classification : aligned-with-product-corrections
artifacts      : runs/exec_d59fulyw/plans/planning-alignment.md
owns           : C1-C5, S1-S8, G1-G5 (as instructions + gate items)
does_not_own   : spec-product_v3.md (approved, frozen), scope-map.json (draft, gate-owned),
                 spec-tech.md (planning:10), state.md, gates, completion state
next-candidate : planning:10 — scope generation, carrying §6 and applying S1-S8
gate           : plan-gate (planning:30) — items C1-C5 and G1-G5 for the human at that gate
rework-on      : architecture
```

Nothing outside this artifact was written. `state.md`, gates and completion state were not touched.
