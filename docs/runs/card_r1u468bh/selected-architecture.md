# Selected architecture — plan column + sweep chaining

selected_by: llm (Review Mode = Auto, review_gates [])
selected_at: 2026-12-06T15:20:00Z
interface: C-hybrid-list-with-plan-strip (`interfaces/selected-interface.md`)
scope_map: card-r1u468bh-scope-map-v1
shape_version: spec-product_v2

## Construction Pattern

**One column holds the schedule; one sweep advances it; one predicate both chains and
finishes.**

The card already stores what *has run* — `research_strategies` is a history of recorded
rounds. What it has never stored is what is *queued*, which is exactly the question a
multi-strategy card makes load-bearing. So the construction is additive at the three points
where the answer is needed, and nowhere else:

1. **`cards.research_plan`** (TEXT, JSON array of strategy ids, nullable) — the ordered
   remaining steps. Created with the card (`strategies.slice(1)`); popped when a step starts;
   cleared by a reseed. Appended through the existing `core-migrations` list, so no table
   rewrite.
2. **A pure decision function in `lib/`** — `nextPlanStep({ plan, history, workerLive,
   attempts })` returning `chain | complete | wait | blocked`. It is the whole scheduling
   policy, it has no I/O, and a node test pins every branch. `researchSettled` calls it
   before it considers completion: `chain` respawns through the *existing* append path
   (same handler the "Explore another strategy" action uses), `complete` falls through to
   today's `completeCard`, `wait` does nothing, `blocked` writes one inbox error naming the
   step after three failed attempts.
3. **A single guard at completion** — `completeCard`'s research entry refuses while
   `research_plan` is non-empty, with wording that names the remaining rounds. The shared
   readiness predicate is untouched, so no worker's `bb stelow verify` changes meaning and
   no worker is pushed into a fix-forever loop.

The Summary rule needs no new machinery at all: the prompt builder already composes the
round prompt from the card's values, so the final planned round simply carries an extra
clause (its own `###` section *plus* the cross-strategy `## Summary` rewrite) and the full
ordered strategy list. That is one conditional in `track-prompts.ts`, pinned by a
prompt-builder test, against a new flavor, a synthetic strategy id, a history row whose round
file would never validate, and a pre-synthesis snapshot nothing persists.

The suggestion path is a second, independent slice: a pure keyword shortlist in `lib/`, one
RPC that returns `{ picks, source, reason }`, and a new registered decision point that asks
one binary question per shortlisted candidate inside a single call and one 8-second budget.
The RPC never writes: the dialog applies the result to the same ordered selection array the
picker already owns, so there is exactly one place the plan being submitted can live.

**Wiring, in one table:**

| Step | Trigger | Reads | Writes | Failure exit |
|---|---|---|---|---|
| Round starts | worker starts a round | plan[0] | history row (existing path) | respawn refusal → attempt counter |
| Sweep chains | `researchSettled` when artifacts are ready | plan, history, worker liveness, attempts | plan (popped), respawn | 3 attempts → inbox error naming the step |
| Sweep completes | readiness true **and** plan empty | readiness, plan | card status (existing `completeCard`) | plan non-empty → stays in Doing |
| Last round writes Summary | the round's own prompt | strategy list | index (`## Summary` + its `###`) | prompt-builder test, review surface |
| Suggestion | button click | prompt draft, catalog keywords | nothing (returns picks) | shortlist fallback with named reason |

## Trade-Off

| Chosen | Rejected alternative | What the rejection protects |
|---|---|---|
| Plan column + idle-sweep chaining | A native execution run per round (the run ledger as the scheduler) | one active run per card and the ledger's own retry semantics stay untouched; a research round is not a workflow |
| Chaining inside `researchSettled` | A new scheduler process/tick | no second clock, no second writer to `cards`, and the sweep already runs every 45 s with the card in hand |
| Pure `nextPlanStep` in `lib/` | Branching inline in the sweep | the repo's rule that logic which matters lives in `lib/` with a node test; the sweep is then a thin caller |
| Guard at `completeCard` | Making readiness plan-aware | the worker's own `verify` keeps today's meaning; a plan-pending card is never told its index is unreadable |
| Prompt clause on the final round | An extra synthesis worker round | no new flavor, no unknown strategy id, no history row that the round-file validator rejects, no snapshot to diff |
| One RPC, one decision call | N calls, or a generated workflow | one 8 s budget instead of 16–48 s, and no orchestration surface for a four-item list |

The cost of this construction is that the plan and the history can disagree for one sweep:
a step is popped when its worker starts, and recorded when the respawn succeeds. A render in
that window shows one fewer queued step than will run. It is the same window the existing
append path already has between respawn and record, it lasts one tick, and the alternative —
pre-recording rounds — is the failure the current code deliberately avoids (a planned round
with no worker in history is a phantom).

## Scope Compatibility

| Scope | Construction it uses | Conflict risk |
|---|---|---|
| scope-1 ordered multi-strategy creation | `strategies[]` on the RPC, `research_strategies` seeded as history, `research_plan` seeded with the tail | none — both columns already exist or are appended |
| scope-2 plan + chaining | `research_plan`, `nextPlanStep`, `researchSettled`, existing append respawn, one status line in the detail body | the refused manual round is the only behaviour change on an existing action |
| scope-3 completion guard | `completeCard` research entry + the plan predicate | must be ordered *after* the chain decision in the same sweep, which the pure function enforces by returning one verb |
| scope-4 Summary clause | `track-prompts.ts` card-values block | none — additive text, placed after the shared prefix |
| scope-5 suggestion | `lib/` shortlist, one RPC, one decision point, dialog strip | none — never writes, never submits |

No scope needs a shared file the other scopes rewrite: the only file two scopes touch is the
sweep (`scope-2`, `scope-3`), and the pure function is what keeps their edits to one call
each. The suggestion slice touches the dialog and the decision registry only, so it can land
independently of the server work.
