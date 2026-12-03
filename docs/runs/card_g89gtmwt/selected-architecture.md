---
stage: architecture
decision: architecture
selected: H
selected_title: Layered ranks with per-file settling inside one response
selected_by: agent
authority: agent (Product Spec + Interface + Scopes — below the tech-review threshold, so the
  worker adopts with a receipt instead of parking for a pick nobody mandated)
rejected: [A, B, D]
scopes: [record-grammar, corpus-reader, panel]
shape: plans/spec-product_v3.md rev 3.1
scope_map: card-g89gtmwt-scope-map-v1
interface: interfaces/selected-interface.md (H)
receipt: architecture/contrast.json
---

# Selected architecture — Hybrid H

## Construction Pattern

**Layered ranks, one transformation each, with per-file settling in a single pass.**
`lib/` grammar → `lib/` corpus fold → thin server read (the only rank that spawns a process) →
own contract fragment → one closed section fed by one response. Each rank calls only downward.

The pattern is a consequence of two constraints, not a default: "HEAD only, everything unreadable
in one place" puts every subprocess in a single module, and "the repository path is an argument of
the pure resolver" (AC-19) is unsatisfiable inside a module that also owns `execFile`.

## Components, and where each breadboard affordance lives

| Rank | File | Owns | Affordance |
|---|---|---|---|
| pure | `lib/settled-decisions.mjs` (+ `.d.mts`) | `frontmatterBlock` (imported, `lib/gap-registry.mjs:36-45`), normalisation, id rule (`lib/decision-receipts.mjs:16`), title 1–140, status, author, date as a real calendar date, `supersedes` shape | feeds **N3** |
| pure | `lib/settled-decisions-corpus.mjs` (+ `.d.mts`) | status filter, dangling-edge refusal (record kept), same-id precedence `active` → newest `date` → path, byte-equal collapse, ordering `date` desc then `id`, 25-row cap, the four-state precedence function | **N3** |
| server | `server/runtime/settled-decisions-read.ts` | repository resolution, one `ls-tree`, N sequential `show` reads (cap 100), cause classification, recorded-commit fallback | **N2** |
| server | `server/runtime/card-recorded-commit.ts` | newest `verification_runs` row per card (`git_root`, `head_sha`) | **N4** |
| server | `server/runtime/settled-decisions-surface.ts` | the factory: `cardId` in, one read out, no logic | **N1** |
| contract | `server/settled-decisions-contract.ts` | the four-member union, `Row`, `Refusal`, `UnreadableCause`; registered in `RPC_FRAGMENTS` (`server/rpc-contract.ts:16`) | wire shape for **N1** |
| ui | `components/detail/settled-decisions-section.tsx` | `S1`/`S2`/`S3`, `U1`–`U8`; renders from `S2` with inline derivations | **U1–U8** |

Registration: the fragment (`server/rpc-contract.ts:16`), the factory
(`server/runtime/wiring/gate-surfaces.ts:76`), `wiring/rpc-surfaces.ts:166` — and the mount slot
`BuildCardContent` (`components/detail/build-detail-content.tsx:67-111`), between `BuildArtifacts`
and `CardConversation`.

## Wire shape

```ts
type SettledDecisionsRead =
  | { state: "unreadable"; cause: UnreadableCause; head: string | null; recordedHead: string | null }
  | { state: "empty";      head: string; recordedHead: string | null }
  | { state: "refused";    head: string; recordedHead: string | null; refusals: Refusal[] }
  | { state: "populated";  head: string; recordedHead: string | null;
      records: Row[]; refusals: Refusal[]; remaining: number };
```

`remaining` is a field, not a parsed sentence. Every `Row` carries its own `head` (AC-21).

## Construction flow

1. The section mounts closed and fetches once — the hint needs a count (AC-15).
2. `N1` resolves the card and asks `N4` for the recorded commit.
3. `N2` resolves the repository: the live workspace when it answers, else the recorded root; one
   `git ls-tree -r <sha> --name-only -- docs/settled` through `runGitIn` with `{ strict: true }`,
   then one `git show <sha>:<path>` per path, sequential, capped at 100.
4. Each text is parsed; a parse failure is a **file-level refusal**, never a corpus failure.
5. `N3` folds: drop non-`active`, resolve dangling edges as refusals with the record kept, resolve
   same-id disagreements, order, cap at 25.
6. `S2` receives one response; every display reads it. Reopening fetches again, uncached (AC-14).

## Trade-off accepted

More files than the smallest possible build, in exchange for the spec's defect levels living in
separately provable places and every rule being testable without a subprocess. Review, not the
type system, keeps a rank from peeking at the one below it.

## Risks this direction carries

- ⚠️ **Recorded-commit fallback needs a surviving object store.** `verification_runs.git_root` is
  the path git ran in; discard removes the worktree, so the path may be gone while the commit
  object survives. This direction answers `no-workspace` honestly instead of overclaiming.
- ⚠️ **Up to 101 sequential git subprocesses** per fetch — argued from `maxBuffer` arithmetic,
  never benchmarked; the cap is named, never silent.
- ⚠️ **`cat-file --batch` is deliberately not used** — it would need a second runner (AC-18).
- ⚠️ **Two vocabularies for "current"** (status-driven here, edge-driven in the receipts store)
  kept apart by import discipline only.
- ⚠️ **`.d.mts` drift** — hand-written declarations can fall behind, per the repo's existing
  `lib/*.mjs` convention.

## What this rules out

- A staged/cursor wire transport (B), any cache or background refresh, any writer, any
  `.stelow/` read, and any agent-facing transport.
- Collapsing the parser and the corpus fold into one module, or removing the factory file (D) —
  both would be a scope-map `capabilities` revision, not an architecture choice.
- A fourth git runner, and any change to the five fail-soft consumers of `runGitIn`.

## Corrections carried into planning

1. `cardWorkspaceGitEvidence` does not exist; `N4` is a new small reader over `verification_runs`
   (columns `NOT NULL`, card index at `server/core-migrations.ts:136-147`; query shape at
   `server/runtime/card-ledger.ts:165`). This is scope-map open decision #1.
2. The breadboard's `server/rpc/`, `lib/settled-records.mjs` and `components/card/surfaces/` paths
   do not exist in this checkout; affordance ids, places, edges and stores are preserved and each
   is placed at the scope map's capability path.
3. `card-detail-rpc-contract.ts` is **396/400** at `4faec0f2` (the map measured 374 — 22 lines of
   drift), so the union registers as its own fragment.

## Scope Compatibility

| Scope | Served by | Friction |
|---|---|---|
| `record-grammar` | `lib/settled-decisions.mjs` + `.d.mts` + fixture corpus | none: shape only, no git, no corpus |
| `corpus-reader` | `lib/settled-decisions-corpus.mjs` (pure) + `server/runtime/settled-decisions-read.ts` (thin) + `strict` on the shared runner | the recorded-commit path may be gone; answered honestly as `no-workspace` |
| `panel` | contract fragment, factory, both wiring files, one section, `FEATURES.md`, the counter rename | file must join `SECTION_FILES` and `UNEARNED`; match the mount slot |

Unmapped: none. The writer, the agent transport and any committed mirror of the store stay outside
all three scopes, per the spec's OUT list.
