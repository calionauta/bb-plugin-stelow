# Architecture brief — Settled decisions view (Slice A)

Written before any direction was generated, so the decision-maker's invariants are
recorded ahead of the agent's synthesis. Versions read: `plans/spec-product_v3.md`
(rev 3.1), `scope-map.json` (mapId `card-g89gtmwt-scope-map-v1`, status `draft`),
`interfaces/selected-interface.md` (pick H, human, 2026-11-23),
`interfaces/breadboard.json` (17 ids, 14 referenced, `bb stelow check breadboard`: 0 error).

## Decision question

How is the settled-decisions read constructed so that one closed card section can list
committed active records with their refusals, state the commit it read, and stay correct for
a discarded workspace — without adding a second git runner, a cache, or a writer?

## Fixed constraints (not open to a direction)

| name | value | source |
|---|---|---|
| Read source | committed `docs/settled/*.md` at git HEAD only, never the worktree, never `.stelow/` | spec §"The read", AC-11, AC-19 |
| State model | four disjoint states `unreadable \| empty \| refused \| populated` | spec §"Reader response" |
| Absent directory | `docs/settled/` missing is `empty`, not a failure, with no second probe | spec AC-8, pass-4 CRIT-01 |
| Currentness rule | the record's own `status` decides; `supersedes` is evidence only | spec §"Status decides", AC-1..AC-3 |
| Git runner | one shared runner with an explicit strictness flag; the five fail-soft consumers untouched | spec AC-18, `server/runtime/git-evidence.ts:62` |
| Refresh | reopening the section re-reads with no cache | spec AC-14 |
| Ordering and cap | newest `date` first then `id`, 25 rows, "N more" line, 100-file read cap | spec AC-20, scope-map `corpus-reader` |
| Registry | all four RPC registration points edited in one commit | spec AC-16, scope map `panel` |
| Design vocabulary | `SECTION_SURFACE` / `DisclosureSection`, closed by default, `min-h-11`, design-token type sizes | spec AC-17, AC-26; `components/disclosure.tsx:22, :196` |
| Boundaries | three approved scopes; boundary changes travel as a challenge, never an in-place edit | `scope-map.json` |

## Invariants that hold regardless of direction

1. Every display is fed from one read. The summary hint, the refusal rows, the decision rows,
   the source detail, the remainder line and the state copy all read the same response
   (`S2` in the breadboard). No second fetch, no derived number the reader did not return.
2. Failure is a named state with a door. No path may render a failed read as a clean corpus,
   and none may produce a string with no action behind it.
3. The read is path-scoped and commit-addressed, so the same code answers a live workspace and
   a discarded card's recorded commit.
4. The interface is not re-decided here. `P1`/`P2` and `N1..N4` keep their places; the
   construction names where they live, it does not move them.

## Criteria (how a direction is judged)

- Carries the breadboard: each of `N1..N4` has a named file, and `S1..S3` still live where they
  are read.
- Keeps the pure layers testable without git, per scope-map `corpus-reader` IN scope.
- Respects the repo's own budgets: 400-line file / 50-line function
  (`scripts/check-source-budgets.mjs`), and the 400-line contract file headroom
  (`server/card-detail-rpc-contract.ts` measures **396** today — 4 lines of headroom).
- Does not force a spec criterion to change. A direction that needs AC-14 or AC-20 rewritten
  is a shape-level proposal, not an architecture pick.
- Reversibility: what is cheap to undo if the section is deleted per the kill criteria.

## Missing evidence (named, not invented)

- **No committed corpus exists.** `docs/settled/` does not exist in this checkout, so populated
  behaviour is judged from fixtures, not observed (spec, *Evidence hygiene*).
- **No measured cost for N content reads.** The 100-file cap is an argument from `maxBuffer`
  arithmetic (spec §"The read"), not a benchmark of `git show` per path.
- **No viewport measurement** for the four-field mono meta line (selected-interface,
  "What remains unverified").

## Provenance

A reference architecture is provenance for a direction already named, never a source of new
directions. The precedents cited in the directions (`auditTrailStatus`, `scope-xray-contract`,
`card-audit-trail`) are existing repo shapes a direction may align with; they did not generate
the direction list.
