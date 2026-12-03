# Architecture alternatives — Settled decisions view (Slice A)

Three construction directions plus one hybrid, generated for `card_g89gtmwt`.
Inputs: `plans/spec-product_v3.md` (rev 3.1), `scope-map.json` (v1),
`interfaces/selected-interface.md` (H), `interfaces/breadboard.json`, `architecture/brief.md`.

## Generation note (stated, not hidden)

All three directions were generated in fresh, independent contexts by three workers, each
reading only the spec, the scope map, the selected interface and the breadboard:
`direction-a.md` (3,398 words), `direction-b.md` (3,823 words), `direction-d.md` (4,104
words). The orchestrator wrote an interim draft of B and D while the workers were still
running and replaced them with the workers' files before synthesis; the hybrid below cites
only the workers' text. All three converged on one point independently — per-file outcomes
as a construction unit — which is treated as evidence rather than as coincidence.

## The directions in one line each

| | Pattern | Shape |
|---|---|---|
| **A** | Layered, four ranks | parser → corpus merge → thin git read → contract → section |
| **B** | Staged / incremental | listing RPC → page RPC(cursor) → finalise RPC → reducer in the section |
| **D** | Two-module reduction | one pure module (grammar + corpus) → one server module (git + schema) → section |

## Trade-offs that decided it

- **B fails two pinned criteria, not two preferences.** The 25 newest rows ordered by date
  (AC-20) and the closed hint's count including `0` (AC-15) are both statements about the
  whole corpus. A cursor protocol cannot render either before the last page, so it either
  reads the corpus twice or invents `populated-so-far` / `refused-so-far` — partial states
  that let an unfinished read look like an answer. Its one good idea survives below.
- **D fails on the approved map, not on taste.** The scope map names
  `lib/settled-decisions-corpus.mjs`, `server/settled-decisions-contract.ts` and
  `server/runtime/settled-decisions-surface.ts` as capabilities. Collapsing them is a
  boundary change and needs a challenge record; it also puts a record-level defect and a
  corpus-level defect in one module, against the spec's defect table. Its good ideas survive.
- **A's cost is file count and review discipline**, and neither is a correctness risk the
  tests cannot see.

## Hybrid H — what it composes, and its own sketch

Composes **A** (rank separation and the contract module), **D** (rendering straight from the
response; a factory that is only `cardId` → one read) and **B** (each file settles into
`row | refusal` as it is read — as an internal value inside the merge, never as a wire stage).

```
 section (P1)  ── renders S2 literal; no view-model; count, span, remainder and
   │               branch view derived inline from S2          ← D
   │ settledDecisions({cardId})
   ▼
 settled-decisions-surface.ts  ── factory: cardId → one read (thin, no logic)   ← D
   ▼
 settled-decisions-read.ts  (P2)  ── the only rank that spawns a process
   ├─ card-recorded-commit.ts ─► verification_runs ORDER BY created_at DESC LIMIT 1   (N4)
   ├─ ls-tree -r <sha> --name-only -- docs/settled            runGitIn(..., { strict })
   └─ for each path (cap 100, sequential): show <sha>:<path>
                                       → parse → row | refusal   ← B, one pass   ← D: no parallel stampede
                                     │ entries[]
                                     ▼
 lib/settled-decisions-corpus.mjs  ── status filter, dangling edges, dupes, order, cap 25
                                     ▼
 lib/settled-decisions-corpus.mjs  ── precedence fn: unreadable | empty | refused | populated
```

What the hybrid **does not** take: B's cursor and three RPCs (B itself rejects them in
`direction-b.md` §5 and adopts only the per-file construction unit); D's collapse of the two
`lib` modules into one and its removal of the factory file. Both would be legal only as a
scope-map `capabilities` revision, and the map is the approved boundary this stage must not
edit in place — `stages/architecture.md` names that as the one "Do NOT".

What it takes from D even though D's structure is rejected: four things that cost nothing and
are not boundary changes — render from `S2` with inline derivations instead of a view-model;
keep the factory body to `cardId` → one read; read paths **sequentially** so 101 processes
cannot stampede a shared checkout; and isolate a failed `git show` as a file-level refusal
rather than promoting it to a corpus failure.

## Deviations from the breadboard, reconciled rather than smoothed

The breadboard names `server/rpc/settled-decisions.ts`, `lib/settled-records.mjs` and
`components/card/surfaces/settled-decisions.tsx`. None of those paths exist in this
checkout. H keeps every affordance id (`N1`–`N4`), every `place` (`P1`/`P2`), every
`wiresOut` edge and every store (`S1`–`S3`), and places each at the scope map's capability
path — which is also the only path `tests/card-surface-consistency.test.mjs` can see
(`SECTION_FILES`, `:45`). The interface is served; its file strings are corrected to the
tree that exists. This is recorded because a silent rename would make the map a second
truth.

The one substantive correction: `N4` (`cardWorkspaceGitEvidence`) has no home at
`server/runtime/question-staleness.ts`. That module reads `question_evidence`, whose
`git_root`/`head_sha` are nullable and only present when an artifact-bearing question was
asked, and no such function is exported. H gives `N4` its own small module over
`verification_runs` (both columns `NOT NULL`, card-scoped index,
`server/core-migrations.ts:136-147`), read the way `server/runtime/card-ledger.ts:165`
already reads it. This is scope-map open decision #1, resolved the way the map pins it.

## What this comparison cannot settle

All three directions had to invent the same two facts before they could be written, and all
three found the same corrections: `cardWorkspaceGitEvidence` is not exported from
`question-staleness.ts`, and the breadboard's `server/rpc/` and `components/card/surfaces/`
paths do not exist. Agreement across independent workers is evidence about the spec's
citations, not about which construction is right; the pick below rests on the criteria, and
the corrections are carried into the tech plan so they are fixed once.

What remains unmeasured: the cost of up to 101 sequential git subprocesses (argued from
`maxBuffer` arithmetic, never benchmarked), and the populated rendering (no committed corpus
exists).

## Verdict

`ready`. Hybrid **H** is the recommendation; see `architecture/contrast.json` and
`architecture/selected-architecture.md`.
