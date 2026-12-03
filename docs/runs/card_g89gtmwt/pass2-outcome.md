# Pass-2 critique outcome and dispatch anomaly

## What the pass-2 critique says

Source: `runs/exec_a5sf1xna/critiques/critique-report.json`, written **2026-10-12T12:57Z**.
Verdict **`needs-revision`** — 16 findings (3 critical / 7 high / 5 medium / 1 low), 6 questions
(Q1–Q6). Canonical copy: `critiques/critique-report-pass2.json`.

v2 moved from 10 criticals to 3. The state enum, the pinned grammar, the allowlist locator,
the fixture relocation and the HEAD-only rule all survived. What remains is the layer *under*
them: the reader response is not implementable as written, the status enum has no defined
effect, and the panel's one DoD clause is still vacuous on commit one.

### The three criticals

- **CRIT-01 — the panel DoD clause is vacuous on commit one.** Three spec decisions compose
  to guarantee it: the fixture corpus is committed *outside* the locator, the locator is an
  exact-path rule the underscore directory fails by construction, and the writer is OUT.
  Verified: `docs/decisions` does not exist in this checkout, and
  `git ls-tree -r HEAD --name-only -- docs/decisions` returns 0 rows. At merge the panel
  renders `empty` on every card, so "the current decision set is visible with per-row
  provenance" is met by a panel with no row to attribute. **v1 flagged this as LOW-02 and the
  rework relocated the fixture instead of resolving the tension** — that is the honest reading.
- **CRIT-02 — the state enum is self-contradictory.** `{ ok | unreadable | empty | populated }`
  puts `ok` in a set with the three states it subsumes, then uses `ok` as an orthogonal axis
  ("row-scoped refusal ⊂ `ok`"). Three shapes implement that sentence and none is derivable.
  The repo's precedent is unambiguous: `auditTrailStatus`
  (`server/lifecycle-rpc-contract.ts:317-318`) is a disjoint discriminant plus sibling
  detail fields.
- **CRIT-03 — status members have no defined effect.** The enum is closed at
  `active | superseded | withdrawn` and the spec is proud of the closure, yet it defines the
  effect of exactly one member. AC-1 drops edge-driven ("read from the supersede edge"); the
  status field implies status-driven; nothing says which runs, in what order, or whether both
  must agree. Three holes follow, none covered by any AC.

### The questions the critique refuses to decide

Q1 panel clause falsifiability · Q2 the exact response shape · Q3 the three identity rules
(status effect, dangling edges, dedup winner) · Q4 refusal carrier and failure copy ·
Q5 appetite `cuts_needed` — which surface comes off, and does the agent path stay IN with an
undefined surface form · Q6 three small items (cache policy, `SECTION_FILES` registration,
strict reader vs a fourth copy of the runner).

All six carry a repo-grounded AI recommendation. They are recorded in the JSON and will be put
to the user as one batched ask.

## Dispatch anomaly — result delivery failed, the work succeeded

**This must be named in `audit.md` and is not the same failure as a task that never ran.**

Timeline, verified:

| Time | Event |
|---|---|
| 2026-10-12T12:57Z | `exec_a5sf1xna` writes `critique-report.json` — **complete**, 28989 bytes, 16 findings, 6 questions, verdict present |
| after | Host returns **no result** for the task; the run is marked failed |
| — | `retry-run` reports the run is "still working" while the file is already complete on disk |
| — | Two further retries run and also fail with empty results |

The pattern is **result delivery failed, side effect succeeded**. A task that never ran would
leave no artifact; this one left a finished, well-formed report and then failed to return it.
Any dispatch health check that infers "did work happen?" from the returned result — rather than
from the artifact — will conclude, as I did, that nothing ran.

**The error this caused, stated plainly:** I inspected the run directory, saw only
`critique-report.json` with no `.md` beside it, judged it partial, and retried three times over
a complete report — including telling the user the retry "did not land" and asking them to
choose between four options built on that wrong premise. The missing `.md` was a formatting
expectation of mine, not evidence of a partial run. **A side-effect artifact landing complete
is not evidence that the task did not run; it is evidence it did.** I should have read the file
before concluding anything from the run's status.

## Routing

`critique → reject → shape`. v3 must rework against Q1–Q6, prioritising CRIT-01, CRIT-02
(adopting the `auditTrailStatus` disjoint-discriminant precedent) and CRIT-03/HIGH-01/HIGH-02
(the three identity rules).

No further blind retry. `exec_a5sf1xna`'s work is ingested, not repeated.