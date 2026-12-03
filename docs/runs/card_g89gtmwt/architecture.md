# Architecture — Settled decisions view (Slice A)

Readable rendering of `architecture/contrast.json`. The JSON is the record; this file is the view.

Decision question: *how is the settled-decisions read constructed so one closed card section can
list committed active records with their refusals, state the commit it read, and stay correct for
a discarded workspace — without a second git runner, a cache, or a writer?*

Versions read: `plans/spec-product_v3.md` rev 3.1, `scope-map.json` `card-g89gtmwt-scope-map-v1`,
`interfaces/selected-interface.md` (H, human, 2026-11-23), `interfaces/breadboard.json`.

## The three directions, and what each would cost

| | Pattern | Would buy | Would cost |
|---|---|---|---|
| **A** | Layered: parser → corpus merge → thin git read → contract → section | every rule testable without git; the repository path is an argument by construction | five files plus two declarations |
| **B** | Staged: discovery → per-file units → fold, three RPC stages with a cursor | first content before the last read | AC-20 and AC-15 need the whole corpus, so either a double read or `populated-so-far` states the spec forbids |
| **D** | Reduction: parse+fold in one module, git in another, no factory file | three modules instead of eight; cheapest to delete | collapsing the map's named capabilities needs a scope-map revision, and the parser and the fold ship in one review |

All three workers converged independently on one point: **each file should settle into
`row | refusal` as it is read**, in one pass, rather than in a second traversal. That is adopted.
B's worker, and D's, both reject their own most aggressive move as a cost the spec (or the map)
does not pay.

## The pick

**Hybrid H** — A's rank separation, with B's per-file construction unit kept inside one unary
aggregate response, and D's cheap reductions taken where they are not boundary changes:

- the parse stays separate from the corpus fold, because the spec's defect table assigns record,
  file and corpus levels to different places;
- `N4` gets its own small reader over `verification_runs` — `cardWorkspaceGitEvidence` does not
  exist in `question-staleness.ts`, which reads nullable `question_evidence` rows;
- the contract is its own fragment (`server/rpc-contract.ts:16 RPC_FRAGMENTS`), because
  `card-detail-rpc-contract.ts` measures 396/400 at `4faec0f2`;
- reads are sequential and a failed `git show` is a file-level refusal, never a corpus failure;
- the section renders from the response with inline derivations and no view-model.

## Fixed constraints and what was not invented

Ten fixed constraints are recorded in `contrast.json` (read source, four states, absent
directory, status decides, one runner, no cache, ordering and caps, four registration points,
design vocabulary, scope boundaries). Nothing in the directions changes one of them.

Missing evidence, named rather than filled in: no committed corpus exists (populated rendering is
fixture-only), no benchmark for up to 101 sequential git subprocesses, no viewport measurement of
the four-field meta line.

## Accepted sacrifice

Five production files plus two `.d.mts` where a two-module reduction would fit the budget, and
review is the only thing that stops a rank from peeking at the one below it.

## Next

Tech planning writes `plans/spec-tech.md` with the three scopes in the map's dependency order —
`record-grammar` → `corpus-reader` → `panel` — carrying the `N4` correction and the contract
fragment registration. It cites `architecture/selected-architecture.md` and does not regenerate it.
