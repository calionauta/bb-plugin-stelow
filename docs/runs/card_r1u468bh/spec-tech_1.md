# Technical plan — multi-strategy research cards

Shape `spec-product_v2` · Interface `C-hybrid-list-with-plan-strip` ·
Architecture `plan column + sweep chaining` · Scope map `card-r1u468bh-scope-map-v1`
Branch base: `master` @ `c8f23922` (plugin version 0.104.3)

## Identified Scopes

Five scopes, all type `feature` except the planning test scope. Ordering follows the
dependency graph: creation must exist before a plan can be chained, chaining before the
completion guard can be tested against a real plan, and the Summary clause rides on the plan
that names the last step. The suggestion slice is independent of the server work and can land
first or last.

[SCOPE-1] Ordered multi-strategy creation
[TYPE] feature

`StrategyPicker` gains a `multi` mode (checkbox cards, numbered order chips with accessible
labels, cap 3 with the fourth card disabled and `cap reached: 3` printed on it). The research
dialog opts in; Explore keeps its radio group. `createResearchCard` accepts exactly one of
`strategy` (string, legacy) or `strategies` (1..3, ordered) and refuses both or neither;
`research_strategy` keeps the first pick so every existing reader resolves a primary.

| Task | Done Criterion |
|---|---|
| Add the multi mode to `StrategyPicker` behind a prop | a picker test asserts cap enforcement, numeral + accessible label per pick, fourth card disabled with its reason, and that the radio path is unchanged when the prop is absent |
| Extend the RPC input with `strategies` while keeping `strategy` | a contract test asserts both/neither refused, 1..3 accepted, and `research_strategy` set to the first pick |
| Seed `research_strategies` with the ordered list at creation | card detail shows `A + B` pills for a two-strategy card |
| Rewrite the dialog copy and the FEATURES.md picker entry | no occurrence of "One strategy per round" remains in `components/` or `FEATURES.md` |

Dependencies: none

[SCOPE-2] Persisted round plan with bounded chaining
[TYPE] feature

`cards.research_plan` (TEXT JSON, nullable) holds the ordered remaining steps, appended
through `core-migrations`. The scheduling policy lives in `lib/` as a pure function
`nextPlanStep({ plan, history, workerLive, attempts })` returning `chain | complete | wait |
blocked`. `researchSettled` runs it before considering completion and chains through the
existing append respawn, retrying on later sweeps up to three attempts per step, then writing
one inbox error naming the blocked step. While a step is pending, "Explore another strategy"
is refused with the remaining steps named; a reseed clears the plan. The research detail body
shows one status line naming the running step and what remains.

| Task | Done Criterion |
|---|---|
| Add the `research_plan` column and its migration | a fresh database and an upgraded one both accept a card with and without a plan |
| Implement `nextPlanStep` in `lib/` with a node test | each of the four verbs is asserted, including "complete only when the plan is empty" and "blocked after three attempts" |
| Chain from `researchSettled` through the append respawn | a node test drives two rounds end to end with a fake respawn and asserts the second round started without a user action |
| Refuse the manual round and clear the plan on reseed | refusing names the remaining steps; a reseed leaves a card with no plan and round 1 only |
| One status line in the research detail body | a fixture card with a plan renders `Round 2 of 3` and the remaining strategy labels |

Dependencies: SCOPE-1

[SCOPE-3] Completion-path plan guard
[TYPE] feature

The guard lives in the completion path only: `completeCard`'s research entry refuses while
the plan is non-empty, with wording that names the remaining rounds and never says the index
is unreadable. `isResearchReadyForReview` and its five consumers are untouched, so a worker's
own `bb stelow verify` keeps today's meaning.

| Task | Done Criterion |
|---|---|
| Refuse completion while a plan step remains | a node test asserts a card with readiness true and two planned steps is not completed, and that the same card completes once the plan drains |
| Keep the shared readiness predicate unchanged | the existing readiness tests pass untouched, and a plan-pending card's own verify output is byte-identical to today |

Dependencies: SCOPE-2

[SCOPE-4] `## Summary` owned by the last planned round
[TYPE] feature

The prompt builder places the ordered strategy list and the plan in the card-values block
(after the shared prefix) and adds one clause to the final planned round: append your own
`###` section and rewrite `## Summary` as the cross-strategy synthesis, touching no other
section. No new flavor, no extra worker, no history row, no round renumbering.

| Task | Done Criterion |
|---|---|
| Extend `track-prompts.ts` with the final-round clause and the strategy list | a prompt-builder node test asserts the clause and the full list appear on the last planned round and not on earlier rounds |
| Keep the clause out of the cacheable prefix | the shared-prefix test still passes; the clause appears only in the card-values block |

Dependencies: SCOPE-2

[SCOPE-5] "Let Stelow choose" suggestion
[TYPE] feature

A pure keyword shortlist in `lib/` (3–6 candidates from each strategy's `keywords`), one RPC
`suggestResearchStrategies({ projectId, prompt })` returning `{ picks, source, reason }`, and
a new advisory decision point (`strategy-suggestion`, `noul` questions, `defaultMode: "api"`,
`routeAt` 0.6) that asks one binary question per shortlisted candidate in a single call within
one 8 s budget. The dialog button reads the live draft through the composer handle, is
disabled while the draft is empty, replaces the selection in rank order truncated to the cap,
and always states which path answered. The suggestion is recorded in the action log next to
the submitted set. `docs/decision-routing.md` moves from six registered points to seven.

| Task | Done Criterion |
|---|---|
| Keyword shortlist module + node test | a two-word prompt about pricing and launch returns the pricing and promotion playbooks in the top three, and an off-topic prompt returns a stable ranked list |
| Register the decision point and wire the RPC | a decision-point test asserts the fallback path (no route, timeout, labels-only provider) returns the shortlist with a reason, and that the point's default mode is `api` |
| Dialog affordance: draft read, busy state, replace-in-rank-order, attribution | a UI test asserts the disabled state on an empty draft, the `Reading your request…` busy label, and that a suggestion replaces rather than merges the selection |
| Record the suggestion in the action log | the log carries one row per suggestion and one per submission |

Dependencies: SCOPE-1

## Sequence

Level 0 — SCOPE-1 (creation must exist before a plan can exist).
Level 1 — SCOPE-2 (chaining) and SCOPE-5 (suggestion) run in parallel; they share no file.
Level 2 — SCOPE-3 (guard) and SCOPE-4 (Summary clause) both depend on SCOPE-2 and touch
different files, so they also run in parallel.

```
SCOPE-1 ──▶ SCOPE-2 ──▶ SCOPE-3
              └──▶ SCOPE-4
SCOPE-1 ──▶ SCOPE-5
```

Every scope ends with the repo's gates green: `npm run lint`, `npm run quality:shape`,
`npm run typecheck`, and the targeted test file for its own contract. Full `npm test` runs
once before the push, not per scope.

## Dependencies and risks carried from the plan

- **`research_plan` and history disagree for one sweep** (step popped, respawn not yet
  recorded). Accepted: the window exists today for the append path, and pre-recording rounds
  is the phantom failure the current code avoids.
- **`createResearchCard` is `.strict()`**, so a caller sending the old field keeps working
  (dual-accept) but a caller sending both is refused — the refusal shape is a scope-1 test.
- **Decision-policy deviation:** this is the first point whose default is `api`. It is
  justified in the spec (user-initiated, advisory, editable, no stage transition) and its
  suggestions are recorded for calibration.
- **No new dependency, no new worker model, no native workflow**: if a change starts to
  require one, it has left this plan and belongs in a rework.
