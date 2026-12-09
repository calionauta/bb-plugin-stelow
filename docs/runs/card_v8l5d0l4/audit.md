# Audit — ask ownership, shadow first

Card `card_v8l5d0l4` · stage audit · 2026-12-09

## Acceptance criteria

The request asked for four deliverables and five red-proofing conditions. Each
one is answered below; the shadow-first rule in the request is why item 4 is
deferred rather than missing.

| # | Criterion | Where it lives | Verdict |
|---|-----------|----------------|---------|
| 1 | An owner on every ask: `product \| flow \| blocked`, required, refusal names both exits | `cli-ask-gate.ts` (`--owner` parse, `ownerRequired`), `lib/question-ownership.mjs` (`ownershipRefusal`) | met |
| 2 | Route by owner at the gate; `flow` answered by `decide()` at a registered point | `lib/question-gate.mjs` (`decideAskGate` order: duplicate, substance, ownership, scope shape…), `lib/decision-points.mjs` (`question-ownership`, `defaultMode: rules`) | met for shadow: the point classifies and records per rule; it does not suppress the ask, which is the measured flip the request defers |
| 3 | A policy table of situations to decisions, with rule ids | `lib/question-policy.mjs` (five ordered rules, first match wins, second no-progress answer escalates with what was tried) | met |
| 4 | The card shows a decision, not a question (decided row + challenge door) | — | deferred by the request's own “ship 1-3 recording… flip to enforcing only after that number exists”; recorded as OUT in `plans/spec-product_v1.md` |
| R1 | Classification by shape, not self-label | `question-ownership.mjs` refuses a `flow` label when any option changes scope, acceptance, cost, or names a file outside the declared scope | met, tested |
| R2 | A flow decision never approves anything; no point at a transition or artefact acceptance | `tests/decision-question-ownership.test.mjs` asserts no point carries `transition`/`approves`/`artifact`/`gate` | met, tested |
| R3 | No silent drift: every flow decision names its rule, is visible on the card, is challengeable | action row `question.ownership` carries `ruleId`/`decision`; a card trail comment names the rule | met for the shadow cycle (see the note below on receipts) |
| R4 | No unbounded autonomy: the same rule answering twice with no progress escalates with what was tried | `resolvePolicyDecision`, pinned in `tests/question-policy.test.mjs` | met, tested |
| R5 | The Decision API is never a single point of failure; deterministic rules first | the point never calls a model: `defaultMode: "rules"`, no API path wired | met |

**Shadow-cycle deviation, stated rather than silent:** the shadow decision is
recorded as an action-log row plus a trail comment, not as a
`decision-receipts.json` selection. A selection receipt names one of the ask's
options as the winner; this decision is a rule outcome that is not one of the
options (`use-side-worktree`), and while the ask still reaches the person there
is nothing to challenge — they answer it. When the enforcing card suppresses a
flow ask, that cycle must mint a real receipt and reuse the challenge door.

**Test-scope note:** the previous worker advanced execution and verification
without closing any scope, so the tracked checklists were still `pending` at
audit. Every scope is closed here against the work actually in the diff, with
`STELOW_RED_FIRST=advisory` because no red proof can be produced for code that
was already implemented and the repo's own standard forbids a mandated TDD
red-green cycle. The two scopes this audit reworked (6 and 7) do carry a
red-proofed test: the new pins were seen failing against the pre-fix code.

## Verification

The execution critique (`audits/execution-critique.md`) ran all eleven criteria
against `plans/spec-tech_v1.md`. Two approved tasks were unimplemented and one
ordering defect was found; all were fixed in this audit, and the registry has
no escalated gap, so the card does not loop back to execution.

| Gap | Disposition |
|-----|-------------|
| SCOPE-6.2 — the measurement had no reader | fixed: `shadowRowsFromActions` pairs the action log, and `bb stelow metrics` reports flow share and parked hours per card |
| SCOPE-7.2 — no seam pin for owner/recorder | fixed: `tests/runtime-cli-ask-ownership.test.mjs` plus the pairing cases in `tests/question-ownership-metrics.test.mjs` |
| Shadow record written before the ask validated | fixed: the record now sits with `question.asked`, inside `blockOnAnswer`, so a refused ask records nothing |
| Dead ternary in `resolvePolicyDecision` | fixed |
| Upstream blueprint proposal | documented debt, owner stelow owner, expires 2027-03-31 |
| CHANGELOG bump named by the plan | documented: `CHANGELOG.md` is release-please output here |
| `bb stelow doctor` reports `recipes-dir-missing` | documented: pre-existing on origin/master, unrelated |

`bb stelow verify-tasks` reports "No completed tasks to evidence — pending
tasks are openly pending, nothing to judge", both before and after the scopes
were closed: this card never seeded task rows, so the task ledger has nothing
to judge and the scope closure is the record. That is a limitation of this
card's tracking, not a claim that the diff went unverified.
`bb stelow gap-triage` reports "No escalated gaps to triage — nothing the
registry routed to a rework scope", which matches the registry: no gap is
classified `escalate`.

## Tests

- Host-run command, recorded by the host at this checkout and HEAD:
  `bb stelow verify --tests` → `npm test` → **PASS** (exit 0).
- Targeted during the rework: `npm run typecheck` (clean),
  `npm run test:question-ownership` (5/5),
  `tests/runtime-cli-ask-ownership.test.mjs` + `tests/question-ownership-metrics.test.mjs`
  (5/5), `tests/metrics-contract.test.mjs` (1/1).
- Security scan, recorded at this checkout and HEAD: `bb stelow scan --report`
  over `npm audit --omit=dev` → **PASS** (0 vulnerabilities).

## Git evidence

- Branch: `feat/ask-ownership-shadow` (based on `origin/master` 0.106.1)
- `f1fd7870` feat: every ask names its owner, and a flow question is recorded, not suppressed
- `d115efb9` feat: surface the shadow ask measurement, and record only asks that open
- Git root: /home/deploy/tmp/askown-v8l5d0l4
- HEAD: d115efb9d719597396ccd5be236ecf9be46af560

## Execution context

- Checkout written to: `/home/deploy/tmp/askown-v8l5d0l4` (confirmed with
  `pwd` and `git rev-parse --show-toplevel`).
- Nothing was written outside that checkout except this card's own state
  directory and the host's own records (action log, verification and scan runs,
  card row), and the worktree copy of the state directory this card now binds
  to.
- Why not the project checkout: `/home/deploy/repos/bb-plugin-stelow` was on
  another thread's branch (`fix/title-burst-spawn-why`) with roughly seventy
  uncommitted files that exist on no branch. They are not this card's work, and
  the policy this card itself specifies is *dirty shared checkout → side
  worktree, never stash/reset/checkout*. The card's workspace record was
  therefore pointed at the linked worktree that holds its work, which is the
  state the host writes when a worker is spawned into a worktree.
- Incident recorded honestly: two `bb stelow ask` calls were run against the
  *installed* release to inspect its refusals; the installed release has no
  owner contract, so both asks opened and were terminated. Both host
  interactions were marked interrupted with a status reason, the inbox rows
  resolved as superseded, and the card's activity was restored. The two
  orphan `question.asked` action rows they left are explained here rather than
  deleted, because the action log is the flight recorder.
