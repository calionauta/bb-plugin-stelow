# Direction A — Conventional build (layered)

## 0. Construction Pattern Declaration

**Construction Pattern:** Layered. Four ranks, each calling only downward: pure `lib/` grammar →
pure `lib/` corpus merge → thin server read (the only rank that spawns a process) → its own RPC
contract → one React section.

**Implication:** Responsibility is split by *what a layer is allowed to know*, not by feature. The
parser knows text and a filename; the merge knows parsed rows and a commit string; the server read
knows a repository path, `git`, and one database query; the contract knows a wire shape; the section
knows one response object. Nothing reaches back up, and nothing is shared sideways.

**Structure Choice:** The layering is a *consequence* of the two hardest constraints in the spec, not
a default. "HEAD only, refuse what cannot be read" forces every subprocess and every
`unreadable` cause into exactly one place, because a second place would be a second answer. And
"the repository path is an argument of the pure resolver" (AC-19) is unsatisfiable inside a module
that also owns `execFile`; the seam has to be a rank boundary. A flat module or an event-driven
split would each have to re-derive that boundary from comments instead of from imports.

---

## 1. Philosophy and Construction Guidelines

**Construction philosophy — one question per layer.** Every module in this direction answers one
question and can be read in one sitting:

- `lib/settled-decisions.mjs` — "given this text and this filename, is this one record, or one
  refusal?" It never learns that a corpus, a commit, a card or a repository exists.
- `lib/settled-decisions-corpus.mjs` — "given these parsed results and this commit, which state is
  this, which records survive, and what is refused?" It never learns that `git` exists.
- `server/runtime/settled-decisions-read.ts` — "run the two git reads through the shared strict
  runner, then hand the rows to the merge." It never learns what a refusal *means*.
- `server/settled-decisions-contract.ts` — "what does the wire look like?" It never learns how the
  answer was produced.
- `components/detail/settled-decisions-section.tsx` — "render one response." It never learns which
  commit is on disk right now.

**Responsibility philosophy — the parse never carries two verdicts.** The scope map is explicit
that the parser validates shape only and the corpus owns the rules. This direction takes that
literally: `parseSettledDecision` returns `{ record } | { refusal }` and is forbidden from knowing
whether an id appears elsewhere. `supersedes` resolution, status filtering, duplicate-id precedence
and the 25-row cap are corpus facts; putting any of them in the parser is how one file would end up
with two opinions. Symmetrically, the corpus module never re-validates a field — it trusts the
parser's contract, and its own tests feed it hand-built rows.

**Intended operator feeling — nothing happens that you did not ask for.** Opening the card costs one
read at mount (the hint needs a count, per the interface receipt's stated reconciliation of AC-15).
Closing and reopening costs exactly one more read and no other state changes. There is no spinner
that outlives the section, no background refresh, no stale number that survives a reopen. When the
read fails, the section says which of five causes it hit and offers the one door that exists:
close and reopen.

**Strategic rationale — onboarding beats cleverness here.** The repo already contains this exact
shape five times over (`lib/*.mjs` + hand-written `.d.mts`, a `server/runtime/*.ts` adapter, a small
contract module, a section component). `server/scope-xray-contract.ts` is 52 lines and exists
precisely so a union does not have to live inside a 396-line file. A newcomer reading this feature
for the first time should be able to predict where a bug lives from the symptom: a wrong field is in
the parser, a wrong row count is in the merge, a wrong state is in the read, a wrong pixel is in the
section. That is the whole bet.

---

## 2. Components and Construction Flow

### Components, ownership, and where each affordance lives

| Rank | File | Owns | Affordance |
|---|---|---|---|
| pure | `lib/settled-decisions.mjs` + `.d.mts` | frontmatter block (via `frontmatterBlock`, `lib/gap-registry.mjs:36-45`), normalisation, the id rule (`ID_PATTERN`, `lib/decision-receipts.mjs:16`), `title` 1–140, `status`, `author`, `date` as a real calendar date, `supersedes` list shape | feeds **N3** |
| pure | `lib/settled-decisions-corpus.mjs` + `.d.mts` | status filter, dangling-edge refusal (record kept), file-level drop, same-id precedence `active` → newest `date` → path, byte-equal collapse, ordering `date` desc then `id`, 25-row cap, the four-state precedence function | **N3** `parseSettledRecords` |
| server | `server/runtime/settled-decisions-read.ts` | repository resolution, one `ls-tree`, N `show` reads, the 100-file cap, cause classification, recorded-commit fallback | **N2** `readCommittedRecordFiles` |
| server | `server/runtime/card-recorded-commit.ts` | the newest `verification_runs` row for a card (`git_root`, `head_sha`) | **N4** `cardWorkspaceGitEvidence` |
| server | `server/runtime/settled-decisions-surface.ts` | the handler factory: `cardId` in, one read out; no logic of its own | **N1** `readSettledDecisions` |
| contract | `server/settled-decisions-contract.ts` | the four-member zod union, `Row`, `Refusal`, `UnreadableCause` | wire shape for **N1** |
| ui | `components/detail/settled-decisions-section.tsx` | `S1` `sectionExpanded`, `S2` `settledDecisionsRead`, `S3` `expandedRowSources`; the summary, refusals, rows, source detail, remainder line, subtitle, state copy | **U1–U8** |

Two of the breadboard's `component` paths name directories this checkout does not contain —
`server/rpc/` and `components/card/surfaces/` are absent, and `lib/settled-records.mjs` does not
exist. This direction keeps each affordance's `place` (`P1`/`P2`), its `wiresOut` wiring and its
name, and places it at the scope map's capability path, which is also the only path
`tests/card-surface-consistency.test.mjs` can see (`SECTION_FILES`, `:45`). The interface is served;
its file strings are reconciled to the tree that exists.

### Stores

`S1`, `S2` and `S3` are React state in the one section file and nowhere else. `S2` — the four-member
response — is written once per fetch and read by every display on the surface: summary hint
(`U1`), refusals (`U2`), rows (`U3`), source detail (`U5`), remainder (`U6`), subtitle (`U7`), state
copy (`U8`). There is no module-level cache, no server-side memo, no store row and no second fetch,
which is what makes AC-14 free instead of a feature: reopening simply calls `N1` again. `S1` gates
the fetch and the render; `S3` is a `Set<string>` of ids whose source line is open, one level only.

### Contract shapes

The read returns exactly one discriminant plus siblings, following
`auditTrailStatus` (`server/lifecycle-rpc-contract.ts:322-333`) in spirit:

```ts
type SettledDecisionsRead =
  | { state: "unreadable"; cause: UnreadableCause; head: string | null;
      recordedHead: string | null }
  | { state: "empty";      head: string; recordedHead: string | null }
  | { state: "refused";    head: string; recordedHead: string | null; refusals: Refusal[] }
  | { state: "populated";  head: string; recordedHead: string | null;
      records: Row[]; refusals: Refusal[]; remaining: number };
```

`remaining` is a field rather than a parsed sentence: the "N more" line is a rendering decision, and
a count derived from `records.length` would be wrong the moment the cap changes. Each `Row` carries
its own `head` (AC-21), so a row quoted into a PR still names the commit that proved it.

### Primary flow

1. The section mounts closed, reads `S1`, and fetches once — `U1` needs a count while closed.
2. `N1` resolves the card, asks `N4` for the recorded commit, asks `N2` for the files.
3. `N2` resolves the repository path: the live workspace when `cardWorkspace(card)` answers, else the
   recorded `git_root`. It runs one `git ls-tree -r <sha> --name-only -- docs/settled` through
   `runGitIn` with `{ strict: true }`, then one `git show <sha>:<path>` per path up to 100.
4. `N3` parses each text through `parseSettledDecision`, then merges: drop non-`active`, resolve
   edges, resolve duplicate ids, order, cap.
5. The response lands in `S2`; every display reads it.

### State, failure modes, feedback

The four states are disjoint by one precedence function, evaluated in this order: nothing readable →
`unreadable`; no files → `empty`; files but no usable record → `refused`; otherwise `populated`
(with refusals allowed alongside). `unreadable` carries one of `no-workspace`, `not-a-repo`,
`unborn-head`, `exec-failed`, `timeout`, each with its pinned copy line and the same door. An absent
`docs/settled/` never reaches that branch: the pathspec exits 0 with zero rows, so there is no second
probe and no way to mistake a first-run install for a broken repository.

### Rollout and migration

Nothing migrates. No schema change, no backfill (the spec measured zero records to backfill), no
feature flag. The one edit to existing code outside the new files is `runGitIn` gaining a trailing
options argument (`server/runtime/git-evidence.ts:62-80`), defaulted so the five existing fail-soft
callers compile and behave identically. Landing order follows the dependency chain already in the
scope map: grammar → corpus → panel, each scope shippable and testable alone.

### Reversibility

Cheap to undo, and deliberately so. Delete the section file and its four registrations and the
feature is gone; `docs/settled/` was always just Markdown a person committed. The parser and the
corpus merge survive as unused pure modules with no side effects, which is what makes the spec's kill
criterion ("delete the section rather than keep a view of nothing") a two-commit operation. What
locks in is the `strict` flag on `runGitIn`: once a second consumer wants it, removing it means
touching a shared module again. That is the one cost this direction accepts permanently.

---

## 3. Main Structure Sketch (ASCII)

```
                       components/detail/
                       settled-decisions-section.tsx
                       ┌──────────────────────────────┐
                       │ S1 sectionExpanded           │
                       │ S3 expandedRowSources        │
                       │ S2 settledDecisionsRead ─────┼──┐
                       └──────────────┬───────────────┘  │
                                      │ N1 (RPC call)    │ every display
                                      ▼                  │ reads S2
                       server/runtime/settled-decisions-surface.ts
                       ┌──────────────────────────────┐
                       │ N1 readSettledDecisions      │
                       └───┬──────────────────────┬───┘
                           │ N4                   │ N2
                           ▼                      ▼
        server/runtime/card-recorded-commit.ts   server/runtime/settled-decisions-read.ts
        ┌──────────────────────────┐            ┌─────────────────────────────────┐
        │ verification_runs        │            │ N2 readCommittedRecordFiles     │
        │ ORDER BY created_at DESC │            │  ls-tree -r <sha> -- docs/settled│
        │ LIMIT 1                  │            │  show <sha>:<path> ×100          │
        └──────────────────────────┘            └──────┬──────────────────────────┘
                                                       │ N3
                                                       ▼
                                    lib/settled-decisions-corpus.mjs
                                    ┌─────────────────────────────────┐
                                    │ N3 parseSettledRecords          │
                                    │  status filter / edges / dupes  │
                                    │  order date desc, id / cap 25   │
                                    └──────────────┬──────────────────┘
                                                   │ per file
                                                   ▼
                                    lib/settled-decisions.mjs
                                    ┌─────────────────────────────────┐
                                    │ parseSettledDecision            │
                                    │  text + filename → record|refusal│
                                    └─────────────────────────────────┘

        shared, below everything:  server/runtime/git-evidence.ts  runGitIn(cwd,args,maxBuffer,{strict})
```

---

## 4. Construction Flow (ASCII)

```
reader clicks the closed summary  (or mounts the card)
        │
        ▼
[S1] expanded? ──no──► fetch once anyway (U1 needs a count) ──┐
        │yes                                                  │
        └──────────────────► fetch (no cache) ────────────────┤
                                                              ▼
                                            N1 readSettledDecisions(cardId)
                                                              │
                     ┌────────────────────────────────────────┤
                     ▼                                        ▼
        N4 recorded commit                      N2 workspace path resolves?
        (verification_runs)                     │yes ─► path, HEAD
                     │                          │no  ─► recorded git_root, recorded sha
                     └──────────────┬───────────┘
                                    ▼
                     ls-tree -r <sha> -- docs/settled   (strict)
                        │exit 0, 0 rows        │exit 128 / timeout / ENOENT
                        ▼                      ▼
                     empty                 unreadable(cause) ──► U8 copy + door
                        │exit 0, N rows
                        ▼
                     show <sha>:<path> × min(N,100)
                        │one path fails ──► file-level refusal, corpus continues
                        ▼
                     N3 parseSettledRecords
                        │
          ┌─────────────┼──────────────────────────────┐
          ▼             ▼                              ▼
     no usable      ≥1 usable                     corpus refusal
     record         record                        (dupe id / dangling edge)
          │             │                              │
          ▼             ▼                              ▼
      refused       populated ──────────────────► U2 refusals above U3 rows
          │             │                              │
          └──────┬──────┘                              ▼
                 ▼                              U6 "N more" if capped
           [S2] one response  ──►  U1 hint / U7 subtitle / U8 copy / U4–U5 sources
                 │
                 ▼
        reopen ──► fetch again (S2 replaced, nothing else retained)
```

---

## 5. Trade-Off Analysis

**Pros.** Every rule has exactly one home, so the tests write themselves at the rank where the rule
lives: parser cases are string-in/object-out, merge cases are rows-in/state-out and need no
repository at all, and only the one e2e test needs `mkdtemp` + `git init` + `git commit`
(`tests/audit-trail-e2e.test.mjs:20, :49-53`). The subprocess budget is honest: one `ls-tree` plus at
most 100 `show` reads, all inside the existing 1 MiB buffer and 15 s timeout
(`server/runtime/git-evidence.ts:65, :71`), with no second runner and no `cat-file --batch` detour.
Because the merge is pure and the read is thin, the recorded-commit fallback (AC-12) is a parameter,
not a branch through the whole stack: the same `ls-tree -r <sha>` serves a live worktree and a
discarded card's immutable commit. Onboarding is the strongest argument — this is the shape the repo
has used five times, so a reviewer recognises every seam before reading a line.

**Cons.** Five files for one disclosure is genuinely more surface than a single 180-line module, and
a change that moves a field from "dropped" to "kept" touches the parser's refusal shape and the
merge's precedence together, which a coarser split would have made one edit. The layering also
invites the classic failure of layered designs: a rank that starts "just peeking" at the one below
it, e.g. the section sorting rows itself because the merge already ordered them and it looks free.
Nothing in the type system stops that; only review does.

**Implementation effort.** Moderate and front-loaded. The parser and its eight fixtures are the bulk
of the typing but the least risk. The read module is ~120 lines including cause classification. The
contract is ~50 lines, mirroring `server/scope-xray-contract.ts`. The section is the largest single
file and the one that must respect `SECTION_SURFACE`, `SUMMARY_ROW`, `min-h-11` and the design-token
scale. The only edit to shared code is the `strict` flag on `runGitIn`.

**Scalability implications.** Row count is capped at 25 and file count at 100, both named and both
surfaced, so the panel's cost does not grow with the corpus. What *does* grow is subprocess count:
100 files is 100 `git show` calls on the first open after a large corpus lands. At the measured
corpus size (zero) this is invisible; at three figures it is the thing to watch, and the fix
(a batched read) is a later, localised change to `N2` alone — the layering makes that a one-file
rewrite rather than a redesign.

**Maintainability considerations.** Two vocabularies for "current" already exist in this repo (the
committed record is status-driven, the receipt store is edge-driven via `resolveLive`). This
direction keeps them apart by import discipline: `lib/settled-decisions*.mjs` imports nothing from
`lib/decision-*.mjs` except the id pattern constant. The comment on that import is the whole
safeguard, and it is the kind that erodes.

**Reversibility cost.** Low. Deleting the section and its registrations removes the feature; the two
pure modules become dead-but-harmless; the fixtures stay as documentation of a grammar nobody reads.
The `strict` flag is the only shared-code residue.

### Recommendation

**Build Direction A.** It is the only construction that makes the spec's two hardest sentences
literally true instead of approximately true: the repository path becomes an argument because the
caller is a different rank, and `unreadable` has one home because subprocesses exist in exactly one
module. It pays one file-count cost and one "review must catch a peeking rank" cost, and buys
testability without git for every rule that can be wrong, a fallback that is a parameter rather than
a parallel path, and a section that can be deleted cleanly when the kill criterion fires. The
alternatives that would compress the file count put the parser and the precedence rules in one
module, which is precisely where "one parse, two verdicts" starts.

---

## 6. Risk and Unknowns Audit

- ✅ **A fourth git runner** — avoided by construction: `N2` calls `runGitIn` and nothing else calls
  `execFile` for this feature. The strict flag is a trailing options argument, so the five fail-soft
  consumers are untouched.
- ✅ **Silent absence** — an absent `docs/settled/` exits 0 with zero rows and lands in `empty`; no
  probe distinguishes it, and `empty` never renders as a zero-count clean corpus on an unreadable
  tree (the discriminator decides, and `unreadable` shows no number).
- ✅ **Worktree-only reading** — reads are commit-addressed (`<sha>:<path>`), so the live workspace and
  a discarded card's commit go through one code path.
- ✅ **Cache drift** — no cache exists at any rank; AC-14 is satisfied by the absence of a mechanism
  rather than by an invalidation rule.
- ✅ **Parser carrying corpus verdicts** — prevented by the module boundary and by the parser's refusal
  shape, which has no field for "duplicate" or "dangling".
- ⚠️ **Recorded-commit fallback needs a surviving object store.** `verification_runs` stores `git_root`
  and `head_sha` (`server/core-migrations.ts:136-147`), but `git_root` is the path git was run in, and
  discard removes the worktree — so the recorded path may be gone even though the commit object
  survives in the main repository. This direction answers `no-workspace` honestly when neither the
  workspace nor the recorded root resolves; storing `common_dir` instead is a schema change and out of
  scope. Named here so the fallback is not advertised as stronger than it is.
- ⚠️ **`cardWorkspaceGitEvidence` does not exist in `question-staleness.ts`.** That module exports
  `createQuestionStaleness` and reads `question_evidence`, whose `git_root`/`head_sha` are nullable and
  only present when an artifact-bearing question was asked. The direction therefore gives `N4` its own
  small module over `verification_runs` (NOT NULL columns, card-scoped index, already read the same way
  at `server/runtime/verify-blockage.ts:46`). This is the scope map's open decision #1, resolved the way
  the map pins it.
- ⚠️ **`server/card-detail-rpc-contract.ts` measures 396 lines against a 400-line budget.** Adding the
  union there leaves two lines of headroom for a union that will keep growing. Mitigation chosen here:
  the schema lives in `server/settled-decisions-contract.ts` and is registered as its own fragment in
  `RPC_FRAGMENTS` (`server/rpc-contract.ts:16-30`); the four registration points AC-16 names are still
  all edited in one commit.
- ⚠️ **100 `git show` subprocesses** — argued from `maxBuffer` arithmetic, not benchmarked (the brief
  says so). Accepted; the cap is a named count, never a silent truncation, and the batch rewrite has a
  single home if it is ever needed.
- ⚠️ **A peeking rank** — nothing enforces that the section does not re-sort or the merge does not
  re-parse. Mitigated only by review and by tests that assert outputs per rank; accepted as the
  standing cost of layering.
- ❌ **A writer, a cache, or an agent-facing transport** — not built, deliberately, per the scope's OUT
  list. This direction has no place to put one without a new rank, which is the point.

---

## 7. Scope Compatibility Table

| Scope | Served by | Notes / friction |
|---|---|---|
| **record-grammar** — `lib/settled-decisions.mjs`, `.d.mts`, `parseSettledDecision`, `SETTLED_DECISION_STATUSES`, `tests/settled-decisions.test.mjs`, `tests/fixtures/decisions/` | The bottom rank, whole. `parseSettledDecision(text, filename)` returns `{ record }` or `{ refusal }` carrying field, value, reason and door; `frontmatterBlock` is imported from `lib/gap-registry.mjs:36-45` and the id rule from `lib/decision-receipts.mjs:16`, so neither file is edited. Fixtures are the parser's table only. | No friction. The one boundary that must hold: the parser must not import the corpus module, or the fixtures would fail for reasons the fixture does not describe. Refusal copy is invented here (the spec pins causes, not sentences), so the door strings are the first thing a reviewer will want to read. |
| **corpus-reader** — `lib/settled-decisions-corpus.mjs`, `.d.mts`, `server/runtime/settled-decisions-read.ts`, `SettledDecisionsRead`, `readSettledDecisions`, `strict` on `runGitIn` | Two ranks. The pure merge owns every rule that is decidable from rows plus a commit: status filter, dangling edges, file-level drops, same-id precedence, ordering, cap, and the four-state precedence function. The server read owns the process boundary: repository resolution, one `ls-tree`, N `show` reads, cause classification, the 100-file cap, the recorded-commit fallback. | This scope carries all the friction the direction has. (1) `runGitIn` is module-private today (`server/runtime/git-evidence.ts:62`) and exposed only through `createGitEvidence()`; the strict flag must be added as a trailing defaulted argument so the five callers compile unchanged. (2) The fallback's `git_root` may point at a removed worktree — see risk 5, answered honestly as `no-workspace`. (3) `unreadable` must classify a `show` failure per file, never promote it to a whole-corpus failure, or one broken record would hide the corpus. |
| **panel** — `components/detail/settled-decisions-section.tsx`, `server/settled-decisions-contract.ts`, `server/runtime/settled-decisions-surface.ts`, both wiring files, `settledDecisions` RPC, `FEATURES.md` | The top three ranks. The contract module is the union and nothing else; the surface factory is `cardId` → one read; the section holds `S1`/`S2`/`S3` and renders every display from `S2`. Registration is the four points AC-16 names: the fragment, the factory, `gate-surfaces.ts` (beside `auditTrailStatus`, `:76`, builder at `:187-202`) and `rpc-surfaces.ts` (`:166`). | Friction, all small and all named: the file must join `SECTION_FILES` (`tests/card-surface-consistency.test.mjs:45`) and `UNEARNED` (`:113`) as two separate assertions; `DisclosureSection` (`components/disclosure.tsx:196`) supplies the surface, chevron and uncontrolled open state so the section must not hand-roll `<details>` with its own border; the mount slot is `BuildCardContent` (`components/detail/build-detail-content.tsx:67-111`) between `BuildArtifacts` (`:100`) and `CardConversation` (`:102`); and the X-ray `Decisions:` line rename plus the `FEATURES.md` template ship in the same commit. |
| *(unmapped)* | — | None. Every committed scope is served by a named rank; no scope is absorbed by another, and no fourth scope is invented. The writer, the agent transport and any committed mirror of the receipt store stay outside all three, per the spec's OUT list. |
