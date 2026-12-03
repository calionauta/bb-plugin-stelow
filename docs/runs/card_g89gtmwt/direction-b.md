# Direction B — Decoupled / incremental flow

## 0. Construction Pattern Declaration

**Construction Pattern:** Staged pipeline with per-item outcome units (fan-out and fold), served over one unary request/response RPC.

**Implication:** Responsibility splits on stage boundaries rather than on feature boundaries. One module discovers which paths exist, a second settles each path into a row or a refusal on its own, and a third owns every corpus-level rule (status filtering, same-id precedence, date ordering, the 25-row cap). No stage knows the next stage's rules, and the wire carries the fold's result, not the stages.

**Structure Choice:** The pipeline is a consequence of the spec's defect table, not a preference for pipelines. The table says a bad file is dropped and refused at file level while the rest of the corpus still returns (AC-6), and the scope map already pins a failed `git show` as a file-level refusal rather than a whole-corpus `unreadable`. A per-item failure unit therefore has to exist somewhere. Once it exists, the read is naturally two stages with a settle in between, and the fold becomes a pure function over settled units. If a single file's failure were allowed to fail the whole read, one atomic `git cat-file` call plus one fold would be simpler and no unit type would be needed. The pattern earns its keep exactly to the extent that per-item outcomes are real, which is why this direction's honest verdict in section 5 is narrower than its seed framing.

---

## 1. Philosophy and Construction Guidelines

**Construction philosophy.** Build the read as a sequence of small settlements rather than one verdict. A listing settles: this commit either has a `docs/settled/` tree or it does not, and how many paths it holds. A file settles: this path is a usable record, or it is a named refusal, or it is one file that could not be read. A fold settles: given everything the first two stages produced, which of the four disjoint states is true, in which order, and with which remainder.

The reason to construct it this way is not performance theatre. It is that the three questions have different failure modes and different evidence. Conflating them is what produces the failure class the spec spends its longest section preventing: a read that cannot distinguish "there are no records" from "I could not read the records". A stage that only answers its own question cannot make that mistake.

**Responsibility philosophy.** The pure layer owns meaning; the git layer owns subprocesses; the surface owns transport; the section owns display. Concretely, `lib/` decides that `status: superseded` is dropped and that two records sharing an id resolve active-first, then newest date, then path. `server/runtime/` decides that a path is read with `git show <sha>:<path>` through the one shared runner. `server/settled-decisions-surface.ts` decides nothing; it resolves the card, calls the read, and returns the union. The section decides nothing either; it renders the union it was given.

That asymmetry is deliberate. The stage that touches a subprocess is the stage that is hardest to test, so it is kept to the smallest possible set of decisions: which commit, which pathspec, which paths. Everything a test wants to assert lives on the other side of that line.

**Intended operator feeling.** Opening a card should feel like the answer was waiting. The section is closed, so the visible cost is one number in the summary. When it opens there is no spinner the reader has to wait through and no "reading..." that resolves into an apology: either there are rows, or there is a named state with a door. A defect in one file should read as one bad row above the list, not as a vanished list.

**Strategic rationale.** The corpus today is empty (the spec measures 0 committed records), so the expensive path is unexercised and will be judged by fixtures. The direction that is cheap to build for the empty case and still honest at 100 files is worth more than the one that is fastest at 0 files. Staging also puts the one seam a future cache would need at a single place (the fold's input), even though AC-14 forbids using it now.

---

## 2. Components and Construction Flow

### Components and responsibilities

| id | component | responsibility |
|---|---|---|
| N1 | `readSettledDecisions` in `server/runtime/settled-decisions-surface.ts`, schema in `server/settled-decisions-contract.ts` | The section's own RPC. Resolves the card, calls N4, calls N2, returns the four-state union unchanged. Registered at the four contract points. |
| N2 | `server/runtime/settled-decisions-read.ts` | The staged git half: stage 1 listing, stage 2 per-path settle with a bounded pool and one read-level deadline, stage 3 hands units to N3. Thin by policy: no ordering, no status rule, no copy. |
| N3 | `lib/settled-decisions.mjs` (per-file) and `lib/settled-decisions-corpus.mjs` (fold) | Per-file: text plus filename in, `{unit}` out. Fold: settled units plus commit in, `SettledDecisionsRead` out, with all corpus rules. No git, no React, no knowledge of the surface. |
| N4 | workspace and recorded commit | `core.cardWorkspace(card)` for the live path, and a recorded-commit resolver reading `verification_runs` (see the correction below). |
| P1 | `components/detail/settled-decisions-section.tsx` | The section. Owns S1, S2, S3 and every display. Calls N1 once at mount and once per open. |

**A verified correction to the breadboard, stated rather than smoothed over.** The breadboard names N4 as `cardWorkspaceGitEvidence` in `server/runtime/question-staleness.ts`. No such export exists at HEAD. `question-staleness.ts` only *consumes* `git_root`/`head_sha` from `question_evidence` (which has rows only when an artifact-bearing question was asked) and delegates current HEAD to `deps.recoveryGitEvidence`. The approved scope map already noticed this and picked the real source: the newest `verification_runs` row for the card, whose `git_root` and `head_sha` are both `NOT NULL` (`server/core-migrations.ts:136-145`), with `server/runtime/card-ledger.ts:165` as the existing precedent for exactly that query. N4's *role* - supply the workspace path and the commit the card recorded - is unchanged; only its file citation is corrected. The same applies to two other breadboard `component` strings: `components/card/surfaces/` and `server/rpc/` do not exist in this repo, so the approved scope map's paths are the construction binding. Ids, places and stores are untouched.

### Primary construction flow

1. The section mounts closed and fetches once for the hint (AC-15, and the reconciliation in `selected-interface.md`).
2. N1 resolves the card, then N4. Workspace path wins; if it is gone, the recorded commit is used and the response says both.
3. Stage 1 runs one `git ls-tree -r <sha> --name-only -- docs/settled`. Zero paths is `empty` and stops here: no second probe, no content stage.
4. Stage 2 reads each path with `git show <sha>:<path>` through the exported strict runner. Each path settles to a unit: a parsed row, a file-level refusal, or one unreadable file.
5. Stage 3 folds units into exactly one of `populated | refused | empty | unreadable`.
6. The response is one JSON object. Rows carry their own `head`.

### Data ownership and contract shapes

The wire shape is the spec's discriminant plus siblings, unchanged. No cursor, no envelope, no partial frame. The *internal* unit is this direction's addition:

```
FileUnit =
  | { kind: "row";      row: Row }
  | { kind: "refusal";  refusal: Refusal }
  | { kind: "unreadable-file"; path: string; cause: "exec-failed" | "timeout" }
```

`FileUnit` never crosses the RPC boundary. That is the whole point: the increment is a construction unit, not a protocol.

### State, failure modes, feedback

The four aggregate states are decided in one pure precedence function, in this order: `unreadable` (the listing could not run), `empty` (listing ran, zero paths), `refused` (units exist, none produced a row), `populated` (at least one row). A file-level `unreadable-file` unit is a refusal in the response, per the scope map's pin, because the tree was readable and one path was not.

Two failure modes are specific to staging and are named rather than discovered later:

- **Wall-clock multiplication.** `runGitIn` hard-codes a 15 s per-exec timeout (`server/runtime/git-evidence.ts:71`) and the scope map forbids changing it. One hundred paths therefore have a theoretical 1,500 s worst case. Stage 2 must carry its own read-level deadline, checked between settlements, and passing a shrinking budget down. A deadline breach is `unreadable: "timeout"`, which is the honest answer but discards rows already settled. This direction chooses to discard them, because a partial list presented as the corpus is exactly the false-absence claim AC-9 forbids.
- **Mount cost.** AC-15 plus the interface pick means a closed section reads the whole corpus at mount. That cost is not B's invention; it is the interface's stated reconciliation. B makes it observable (stage boundaries are loggable) and bounds it (100-path cap, one deadline).

### Rollout and migration

The three scopes land in the order the scope map already fixes: grammar, reader, panel. Nothing migrates: no table is added, no column is written, `verification_runs` is only read, and the receipts store is untouched. A card whose read is `unreadable` because it never ran verification answers `no-workspace`, which is the map's named honest limit.

### Reversibility notes

Cheap to undo: the section (one file, one contract module, one surface factory, two wiring lines), because the kill criterion may delete it. Expensive to undo: only the exported strict flag on `runGitIn`, which is additive and whose five fail-soft consumers keep their two-argument calls. Nothing in this direction creates durable state, so there is no queue to drain, no cursor to expire, no cache to invalidate.

---

## 3. Main Structure Sketch (ASCII)

```
  P1  components/detail/settled-decisions-section.tsx        (closed by default)
  +---------------------------------------------------------------------------+
  | S1 sectionExpanded      S2 settledDecisionsRead     S3 expandedRowSources |
  |                                                                           |
  | U1 summary  <- S2 (count, age span, commit, refusal count)                |
  | U7 subtitle <- S2 (commit read; not a count of receipts)                   |
  | U2 refusal rows   U3 decision rows   U4 row source   U5 source detail     |
  | U6 remainder line U8 state copy + door                                    |
  +-----------------------------------+---------------------------------------+
                                      | rpc.call("settledDecisions", { cardId })
                                      v
  P2  N1  server/runtime/settled-decisions-surface.ts
      +   server/settled-decisions-contract.ts        (schema, one union)
      |   registered: server/runtime/wiring/gate-surfaces.ts:76
      |               server/runtime/wiring/rpc-surfaces.ts:166
      |
      +--> N4  workspace + recorded commit
      |        core.cardWorkspace(card)                 -> { path } | null
      |        recordedCommitFor(cardId)                -> verification_runs
      |                                                   (core-migrations.ts:136-145;
      |                                                    card-ledger.ts:165 precedent)
      v
  N2  server/runtime/settled-decisions-read.ts         (uncached, per open)
      +-- stage 1  git ls-tree -r <sha> --name-only -- docs/settled   -> Listing
      +-- stage 2  git show <sha>:<path>  x N   pool=4, one deadline
      |            each path settles -> FileUnit (row | refusal | unreadable-file)
      +-- stage 3  fold(units, sha)                         -> N3
      |
      v
  N3  lib/settled-decisions.mjs          per-file shape only (record-grammar)
      lib/settled-decisions-corpus.mjs   status filter, same-id precedence,
                                         dangling-edge refusal, date desc then id,
                                         cap 25, remainder counts
      |
      v
      SettledDecisionsRead  (one unary JSON response, four disjoint states)
```

---

## 4. Construction Flow (ASCII)

```
  card opens
     |
     v
  section mounts, closed  --- fetch once for the hint (AC-15) ---> N1(cardId)
                                                                     |
                                        +----------------------------+
                                        v
                                   N4 resolve
                                        |
              no workspace path --------+-------- workspace path
                    |                                    |
                    v                                    v
        recorded commit? -- no --> unreadable            sha = recorded
                    |             / no-workspace              |
                    |  yes  (label branch view, AC-12/13)     |
                    +-----------------------------------------+
                                        |
                                        v
                              stage 1: ls-tree <sha> -- docs/settled
                                        |
          +-----------------+-----------+---------------+------------------+
          |                 |                           |                  |
    unborn HEAD        exec failed                 0 paths            M paths
    (exit 128)         or deadline                  |                  |
          |                 |                        v                  v
          v                 v                     empty(head)     cap 100, note M-100
     unreadable         unreadable                                     |
    /unborn-head      /exec-failed|timeout                              v
                                                            stage 2: settle each path
                                                                       |
                        +------------------+------------------+--------+
                        |                  |                  |
                    show ok             show fails        deadline hit
                        |                  |                  |
                        v                  v                  v
                 parse --> row      refusal(file)      stop, remaining paths
                 parse --> refusal  (one bad file)     -> unreadable/timeout
                        |                  |                  |
                        +------------------+------------------+
                                           |
                                           v
                                  stage 3: pure fold
                                           |
             +-----------------+-----------+-------------+
             |                 |                         |
        >= 1 row         0 rows + refusal         0 rows, no refusal
             |                 |                         |
             v                 v                         v
        populated          refused                   empty(head)
     (refusals above)   (refusals only)
             |                 |                         |
             +-----------------+-------------+-----------+
                                             |
                                             v
                                  one response -> S2
                                             |
                     +-----------------------+-----------------------+
                     |                       |                       |
              hint paints count        open renders rows      reopen: all three
              (never 0 in flight)      from S2, no refetch    stages re-run, AC-14
```

---

## 5. Trade-Off Analysis

**What the seed framing genuinely buys.** Three things, and only one of them survives contact with the spec.

*Per-file failure isolation survives, and it is the strongest argument in this document.* The spec's defect table already says one bad file must not hide the rest (AC-6), and the scope map already pins a failed `git show` as a file-level refusal rather than a whole-corpus `unreadable`. A staged read is the direct construction of that rule. Under an atomic read, "one path failed" has to be reverse-engineered inside the fold from an error string; under staging it is a unit the fold can count.

*A slow file does not block the list - in construction, not on the wire.* With a bounded pool and a shared deadline, one slow path costs one deadline slice, not the corpus. But the reader does not see rows as they settle, because the RPC is unary. The benefit is realised as partial-failure tolerance, not as early paint.

*The staging seam is the future cache seam.* If a later slice ever relaxes AC-14, the fold's input is the one place a cache belongs, and no wire change is needed. That is real option value and costs nothing now.

**What the seed framing costs, stated without softening.**

- **AC-20 cannot survive a page/cursor wire contract.** The list is ordered newest `date` first, then `id`, capped at the newest 25 with an "N more" line naming the remainder. A cursor emits paths in `ls-tree` order. You cannot emit the newest row first without having parsed every date first. So paging and date ordering are mutually exclusive, and picking paging rewrites AC-20.
- **AC-15 cannot survive a stream.** The closed hint shows the active count, including `0`; that count is a fact about the whole corpus. A stream has no count until the last file settles. Either the hint shows a placeholder (not what AC-15 says) or the panel issues a second, complete read for the count, which deletes the whole benefit of staging.
- **The four disjoint states are already a terminal aggregate.** `refused` is "files were present and none was usable" - unknowable until every unit has settled. So a stream's last frame must be a full four-state verdict, which means the wire eventually carries exactly the response a single call would have carried, plus a cursor lifecycle and client state machine around it. The increment is presentation-only, and the repo has no cursor, paging or subscription infrastructure anywhere: `bb.rpc.register` is documented as unary POST with a single `{ ok: true, result }`, and `bb.realtime.publish` is a broadcast to every connected client with no per-channel subscription in V1. A "stream" here would be a client-driven loop of unary calls wearing a stream's name, or a broadcast bus that delivers one card's file events to every open card.
- **AC-14 is unaffected** and is in fact easier: no stage caches anything.
- **Subprocess cost is unbenchmarked.** Staging multiplies exec count by path count, on every card open, because AC-15 forces a mount fetch. The brief already lists this as missing evidence. B does not create the cost, but it makes it legible, which is the honest form of the trade.

**Verdict on the seed, plainly.** Direction B as literally seeded - independent wire-level stages, a per-file event stream, a page/cursor RPC - **does not survive the spec.** It forces AC-20 (ordering and the remainder line) and AC-15 (the closed count) to change, and it leaves the four-state contract as a duplicate terminal message. Per the architecture brief, a direction that needs AC-14 or AC-20 rewritten is a shape-level proposal, not an architecture pick. So the seed's transport half is rejected here rather than carried into a build.

What survives is B's construction half, and it is worth keeping: **two explicit stages and per-file outcome units inside one unary response.** The listing settles, each path settles, the fold decides. The increment becomes a unit of construction rather than a unit of transport. Every AC is satisfied as written, the per-file failure rule the scope map already pinned is realised directly instead of inferred from an error string, and the cache seam exists without being used.

**Implementation effort.** Moderate, and concentrated in one file. Grammar is a pure parser plus fixtures. The reader is three functions (listing, settle loop, fold handoff) plus a deadline helper, which is more code than an atomic call but each piece fits the 50-line function budget. The panel is a normal RPC-fed section. The contract module exists to keep `server/card-detail-rpc-contract.ts` (396 of 400 lines) from absorbing the union.

**Scalability.** Linear in paths at 100 rows, with a fixed pool and a hard deadline. Correctness is stable; latency is not benchmarked. At the current corpus of zero it is one `ls-tree`.

**Maintainability.** Stage boundaries are named, so a future reader can answer "which layer decides ordering" without reading all three. The risk is the opposite of a monolith: three places to look. Mitigated by keeping every corpus rule in the fold and asserting the fold's precedence table in a node test, and by the fact that the surface contains no logic.

**Reversibility cost.** Low. Deleting the section removes one component, one contract module, one factory and two wiring lines; `FileUnit` dies with the reader. The only thing that outlives a deletion is the exported strict flag on the shared runner, which is the change AC-18 wants anyway.

**Recommendation: one direction.** Adopt **B in its amended form - staged reader, per-file outcome units, one unary aggregate response** - and reject the seed's page/cursor transport explicitly, in writing, in the same commit that lands the reader. Reasons, in order of weight: (1) it is the only form of B that satisfies AC-20, AC-15 and the four-state contract as written, so it does not spend a gate on a spec rewrite; (2) it constructs the spec's per-file defect rule directly rather than reverse-engineering it from an error string, which is the failure this slice exists to avoid; (3) it leaves the cache seam intact for a future slice at zero present cost; (4) it is cheap to reverse if the kill criterion deletes the section. The transport half of the seed is not a smaller version of this - it is a different direction with a different spec, and it should be named as such rather than merged back in at build time.

---

## 6. Risk and Unknowns Audit

- ✅ **HEAD only, commit-addressed** — both stages take `<sha>` explicitly, so the live workspace and a discarded card's recorded commit run identical code. No worktree path is ever passed to git.
- ✅ **One shared runner, strict flag** — stage 1 and stage 2 call the exported `runGitIn(cwd, args, { strict })`; the five fail-soft consumers keep their two-argument calls and are not edited (AC-18).
- ✅ **Absent directory is `empty`** — stage 1 exits 0 with zero paths and the flow stops; no second probe, no content stage (AC-8).
- ✅ **No `.stelow/` read, repo path as argument** — the only pathspec is `docs/settled`; the root is a parameter of the settle loop, never a module constant (AC-19).
- ✅ **No cache** — every open re-runs all three stages; the fold holds no module-level state (AC-14).
- ⚠️ **Four disjoint states under a per-unit model** — the aggregate is a fold, so the risk is a UI that derives `refused` from "no rows rendered". Mitigated by one precedence function, a fold test table, and a panel that only reads `state`.
- ⚠️ **Read-level deadline can discard a partial success** — a deadline hit is `unreadable: "timeout"` even with rows already settled. Accepted deliberately: presenting a truncated list as the corpus is the false-absence claim AC-9 forbids. Named here because it is a real loss.
- ⚠️ **Subprocess count at mount** — AC-15 forces a full read on a closed section; N reads per card open. Bounded by the 100-path cap and the deadline; unbenchmarked (brief, missing evidence).
- ⚠️ **The 100-path read cap versus AC-20** — reading the first 100 paths in tree order and then taking the newest 25 is not "the newest 25 of the corpus" once M exceeds 100. No direction fixes this without reading everything; B at least reports the two remainders separately instead of silently mixing them. This is a scope-map open decision, carried forward, not resolved here.
- ⚠️ **AC-15 has no loading clause** — the closed hint is fetched at mount, so there is a window with no count. The panel must render no number in flight, never `0`. Consistent with AC-15's unreadable rule; a clarification the panel scope owes, not a criterion change.
- ⚠️ **N4's breadboard file citation does not exist** — `cardWorkspaceGitEvidence` is not exported from `question-staleness.ts` at HEAD; the recorded commit comes from `verification_runs`. Corrected above, role preserved.
- ⚠️ **Two path sets in the interface inputs** — breadboard `components/card/surfaces/` and `server/rpc/` do not exist; the scope map's paths bind. Affordance ids unchanged.
- ❌ **Wire-level stream / page cursor** — rejected. Cannot serve AC-20 or AC-15, and the repo has no cursor or per-client subscription infrastructure to build it on.
- ❌ **A second git runner for batch content** — rejected. `cat-file --batch` needs stdin, which `execFile` does not provide, and a second runner is what AC-18 exists to prevent.

---

## 7. Scope Compatibility Table

| Scope | Served by | Notes / friction |
|---|---|---|
| `record-grammar` | N3's per-file half: `lib/settled-decisions.mjs`, its `.d.mts`, fixtures, `frontmatterBlock` reuse | Served exactly, and made more useful by this direction: the parser's return value *is* the `FileUnit` payload, so "one parse can never produce two verdicts" is enforced by the unit type rather than by convention. No git, no corpus rule, no React, as the scope demands. Friction: none. |
| `corpus-reader` | N2 `server/runtime/settled-decisions-read.ts` (stage 1 + stage 2) and N3's fold `lib/settled-decisions-corpus.mjs` | Served within its IN boundary: repository path is an argument, one `ls-tree`, N `show` reads, one pure call. Friction to name: the read-level deadline is a new construct the scope map does not enumerate. It belongs here (it is part of "the strict read"), but it is an addition, and the settle loop's bounded pool is a second addition. Both are inside the scope's outcome and outside its capability list, so the build should say so rather than let them appear silently. |
| `panel` | P1 `components/detail/settled-decisions-section.tsx`, N1 surface + contract, the two wiring edits, the hint, the rename | Served. S2 holds the four-state read where it is read; S1 and S3 stay local. Unary transport keeps the contract at `{ cardId }` in and one union out, so `server/card-detail-rpc-contract.ts` (396/400) keeps its headroom via `server/settled-decisions-contract.ts`. Friction: the loading window named in section 6 needs one sentence of panel copy, and the `min-h-11` / token rules apply as usual. |

**Scopes not mapped:** none. All three approved scopes are served, and no scope is silently absorbed: `record-grammar` and `corpus-reader` are consumed by `panel` through S2, exactly as `scope-map.json` orders them.
