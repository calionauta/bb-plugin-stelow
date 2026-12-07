---
version: 1
product_type: software
generated_by: stelow-workflow-testing-ai-code
generated_at: 2026-12-06
workflow_id: card_r1u468bh
stage: planning
task: planning-testing
recipe: planning-research
quality: production
appetite: Lean
context: hybrid
intent: feature
workspace: /home/deploy/repos/bb-plugin-stelow
shape_version: spec-product_v2
interface: C-hybrid-list-with-plan-strip
decision_reads:
  - dec_7j679nsp (selection: C-hybrid-list-with-plan-strip, scopes 1, 2 and 5)
ac_source: plans/spec-product_2.md §5 (AC1–AC9)
scopes:
  - scope-1-ordered-multi-strategy-creation
  - scope-2-research-plan-and-chaining
  - scope-3-plan-completion-guard
  - scope-4-cross-strategy-summary
  - scope-5-let-stelow-choose
assumptions:
  - "quality=production read from spec-product_2 frontmatter; breadth is full, not Lean-reduced"
  - "context=hybrid: the feature is additive inside a shipped plugin with 605 test files"
  - "no gate was executed while writing this: node_modules/ is absent in this checkout"
---

# Testing Strategy for multi-strategy research cards

## Tech Stack

Detected from the checkout, not chosen here (`stack_source: existing:node`).

| Concern | Tool | Evidence |
|---|---|---|
| Language | node 22.22.2, TypeScript 5.7 strict (`noEmit`), `lib/` as `.mjs` + hand-written `.d.mts` | `package.json`, `tests/declaration-surface.test.mjs` |
| Unit / logic | `node:test` + `node:assert/strict`, `.mjs` modules, `--experimental-strip-types` for `.ts` seams | `tests/research-ready.test.mjs`, `tests/runtime-research-strategy.test.mjs` |
| Rendered UI | happy-dom + `@testing-library/react` + `axe-core` via `NODE_ENV=test … register-tsx.mjs … dom-setup.mjs` | `package.json` `test:rendered-ui`, `test:kanban-layout` |
| Contracts | zod `.strict()` schemas + `tests/research-contracts.test.mjs` topology pins | `server/contracts.ts:181` |
| Coverage | none wired, deliberately (`guard-contract.md`: no 100% target, no diff-cover gate) | `docs`, `scripts/` |
| Security | `oxlint` + `quality:report` (`deadcode`, `duplicates`); no SAST product surface in this scope | `package.json` |
| Shape | `check-source-shape.mjs` (160 chars/line), `check-source-budgets.mjs` (400 file / 50 fn vs `scripts/source-debt.json`) | `quality:shape` |

The suite is a single chain of ~90 named subsets plus one `npm test`. In-loop work
uses the impact subsets; the full chain is the pre-push gate.

## Coverage and Risk Targets

Risk is assigned from `scope-map.json`, not invented. No payment, auth or persistence
boundary is introduced by this feature — the critical risk here is **state honesty**:
a card that reports Done while work is queued, or a plan that silently shortens.

| Path type | Scope | Required evidence |
|---|---|---|
| **Critical** — a card can lie about being finished, or lose queued work | `scope-2`, `scope-3` | Branch-complete unit test on the pure decision function, an integration test on the sweep ordering, fail-observed guard on the completion refusal, and an unchanged-output pin on `isResearchReadyForReview` |
| **Critical** — a strict RPC silently accepts a malformed creation | `scope-1` (contract) | Refusal shapes asserted for both-fields and neither-field; `research_strategy` pinned to the first pick |
| **Standard** — deterministic prompt composition | `scope-4` | Unit test on the prompt builder: final planned round carries the clause and the full list; earlier rounds do not |
| **Standard** — external seam (Decision API) | `scope-5` | Unit test on the shortlist, one-call integration test against the factory fake, payload-cap assertion, and a rendered test for the three states (empty draft, success, fallback) |
| **Regression** — existing research, Explore, fan-out, follow-up rounds | all | The existing subsets must stay green unchanged; Explore's radio group asserted untouched |

Coverage is not a target. Every assertion must name the wrong behaviour it catches
(`guard-contract.md`: unreasoned oracles are rejected, not counted).

## AC → Test Map

Every AC in `spec-product_2.md §5` has exactly one home. An AC with no row here is
not testable and must be rewritten before execution, not after.

| AC | Test type | Where it lands |
|---|---|---|
| AC1 up to 3 ordered picks, 4th disabled with the cap named | `test-behavior` (rendered) | new `tests/strategy-picker-multi.test.mjs` through the real `TrackPanelDialogs → CreateTrackDialog → StrategyPicker` chain (`test:kanban-layout` shape) |
| AC2 round 2 starts from the plan with no user action | `test-integration` | extend `tests/runtime-research-track-sync.test.mjs` (`test:research`) |
| AC3 plan non-empty ⇒ not completed, and round verify unchanged | `test-unit` + `test-regression` | new `tests/research-plan.test.mjs`; unchanged pins in `tests/research-ready.test.mjs` |
| AC4 final round's prompt names every strategy and requires the rewrite | `test-unit` | extend `tests/runtime-track-prompts.test.mjs` (`test:research`) |
| AC5 API path replaces the selection in rank order, names the source | `test-integration` + rendered | `tests/decision-*` fake provider + rendered dialog state |
| AC6 no route / timeout / labels-only ⇒ ranked shortlist, fallback named | `test-unit` + `test-integration` | `tests/research-suggest.test.mjs` (`resolveSuggestion`) and the decision seam |
| AC7 empty draft ⇒ button disabled with that reason | `test-behavior` (rendered) | same picker/dialog test file |
| AC8 pending step ⇒ "Explore another strategy" refused, remaining steps named | `test-unit` on the refusal shape | `tests/runtime-research-strategy.test.mjs` |
| AC9 Explore stays single-select | `test-regression` | existing Explore assertions in `tests/track-create-catalog.test.mjs` |

## Test Scopes

| Scope | Type | Required evidence | Fail-observed? |
|---|---|---|---|
| ordered multi-strategy creation | `test-behavior` | Rendered: checkbox group, numbered chip has an accessible name, 4th option disabled **and** its reason is on screen, order survives filtering, single mode still a radio group | No — rendered |
| ordered multi-strategy creation | `test-contract` | `strategies: 1..3` accepted; both fields refused; neither refused; `research_strategy === strategies[0]`; `.strict()` still rejects an unknown key | Yes — refusal is a planned case |
| plan + chaining | `test-unit` | `nextPlanStep` returns exactly one verb for every branch: `chain`, `complete`, `wait`, `blocked`; attempts roll over at 3; a corrupt cell reads as an empty plan | Yes |
| plan + chaining | `test-integration` | Sweep with a ready round **and** a non-empty plan respawns once and pops exactly one step; with a live worker it returns `wait` and does not respawn; three refusals produce one inbox error naming the step | Yes — on the respawn refusal |
| plan completion guard | `test-integration` | Readiness true + plan non-empty ⇒ `completeCard` not called in that tick; plan empty ⇒ called once | Yes |
| plan completion guard | `test-regression` | `isResearchReadyForReview` outputs byte-identical for a plan-pending index; worker `verify` wording unchanged | No — characterization |
| cross-strategy Summary | `test-unit` | Final planned round carries the cross-strategy clause **and** the full ordered list; a single-strategy prompt carries neither; the clause sits in the card-values block, after the shared prefix | No — test-after on a builder |
| "Let Stelow choose" | `test-unit` | Shortlist: 3–6 candidates, deterministic tie-break (same input twice ⇒ same order), cap 3, empty draft ⇒ empty shortlist | Yes |
| "Let Stelow choose" | `test-integration` | Exactly one decision call per click; one question per candidate; ≤8 000 chars state; labels-only provider and timeout fall back to the shortlist with `source` naming the path; suggestion never writes the card | Yes — on the fallback |
| all | `test-security` | Draft text crosses a trust boundary to the provider: payload carries only the shortlist + the draft excerpt, truncated to the cap; no key or route dumped into a log or the action log | Automated check |
| all | `test-regression` | `test:contracts`, `test:research`, `test:decision`, `test:kanban-layout`, `test:rendered-ui`, `test:action-log`, `test:last-project` stay green with no assertion edited to fit | No |

## Fail-Observed and Freeze (production, `red_first: advisory`)

The config is advisory, so a missing `red_proof` warns instead of blocking — but the
guards that carry the feature's honesty claim are still frozen:

1. **Early Done.** Write the completion-refusal guard from AC3, run it against the
   intact tree, record the observed FAIL, freeze the guard text.
2. **Competing writer.** The `wait` branch of `nextPlanStep` must be demonstrated
   failing when the worker-liveness check is inverted; a guard that stays green on an
   inverted liveness check is rejected.
3. **Dual-accept contract.** Record the RED for "both `strategy` and `strategies`" and
   for "neither" against today's schema, then implement.
4. **Readiness unchanged.** Characterize `isResearchReadyForReview` *before* touching
   the sweep (baseline), then assert equality after. This is a regression guard, not a
   red-proof: the code must not change behaviour at all.

Test-after is correct for the rendered picker, the prompt builder and the decision
seam — they are browser/DOM or text-composition surfaces where a red-proof measures
the harness, not the feature. Do not fabricate a RED for them.

Authoring rule (repo law, and the research agrees): the scope that implements a guard
does not author its test. Each `test-*` scope's cases are described by the planner and
written or red-teamed in a fresh context; the implementing agent materializes the
frozen case and never edits it to go green.

## CI/CD Gates

Blocking, not advisory — each names the condition that stops the pipeline.

| Gate | Condition | Action |
|---|---|---|
| `typecheck` | `tsc --noEmit` reports anything | **BLOCK** |
| `lint` | `oxlint` failure, dead code, duplicate module | **BLOCK** |
| `npm test` | any subset red | **BLOCK** |
| `quality:shape` | changed file >400 lines, function >50, line >160 chars vs `source-debt.json` | **BLOCK** |
| `test:declaration-surface` | a new `lib/*.mjs` ships without its `.d.mts`, or an orphan declaration | **BLOCK** |
| missing critical guard | `scope-2`/`scope-3`/AC3 guard absent or unfrozen | **BLOCK** |
| AC-sem-teste | an AC in §5 with no row in the map above | **REJECT** (never executes) |
| `isResearchReadyForReview` diff | predicate source changes at all in this cycle | **BLOCK** (scope-3's own invariant) |
| docs/prose drift | `FEATURES.md` still says "one strategy per round", or `docs/decision-routing.md` still says "Six registered points" | **BLOCK** |
| security findings | secret/route/key in a log, action-log row or provider payload beyond the cap | **BLOCK** |
| flaky rate | >5% non-deterministic failures across three consecutive runs | **WARN** |
| suite duration | `npm test` >10 min wall clock | **WARN** |
| mutation score | any target at all | not a gate (deliberate) |

Per-scope subsets for the loop: `test:contracts` + `test:research` + `test:decision`
+ `test:kanban-layout` + `test:rendered-ui` + `test:source-shape` +
`test:source-budgets` + `test:declaration-surface`. Anything touching
`components/creation/` also runs `test:last-project` and `test:kanban-layout`.

## Determinism Rules for This Feature

- The 45 s sweep is driven through the existing harness (`tests/helpers/research-track-harness.mjs`,
  `NOW` constant), never a real `setTimeout`. A test that sleeps is a flaky test.
- The Decision API is always the factory fake (`tests/decision-api-factory.test.mjs`
  precedent). No test reaches a provider, no test depends on a key being present.
- Shortlist ordering is asserted twice on the same input; a rank that depends on object
  key order is a bug, and the second call is what catches it.
- No test asserts a count that can drift: 3 is the cap constant, not a catalog length;
  "six registered points" is asserted as a doc sentence only in the doc gate.

## Anti-Patterns (rejected on sight in this cycle)

- Mocks >3 per test, or a mock for a plain object.
- Presence pins: a test that the `research_plan` column exists, that a string appears in
  `create-track-dialog.tsx`, or that a class name is in the picker. Allowed only for
  topology, counts and refusal shapes — with the caught regression named in the file.
- Copy pins ("Stelow picked 3 — edit any of them") in a regex over source. The rendered
  test asserts what the person sees; that is the only place copy is checked.
- Snapshot of the prompt builder's whole output. Assert the clause and the list, and
  assert their absence on a single-strategy card.
- Single-run validation of a non-deterministic path (agent or provider).
- Same agent writing the code and its guard; any mandated red-green micro-cycle inside
  the implementing scope.
- Assertion roulette: one test with six unrelated asserts, none of which names a failure
  mode.
- Suite growth without pruning: if a new test duplicates an existing guard, replace it.
- Treating a green rendered test as proof the RPC refuses: the UI is not the boundary.

## Limitations

- **Nothing was executed to write this document.** `node_modules/` is absent in this
  checkout, so `npm ci` (or a prepared workspace) is a precondition for the first gate
  claim. Every command above is read from `package.json` and the test sources.
- Line budgets and file lengths quoted in the stack research were measured on
  2026-12-06; the executor must re-measure rather than trust a number here.
- `lib/research-plan.mjs` and `lib/research-suggest.mjs` already exist untracked, and
  `research-plan.mjs`'s docstring promises `tests/research-plan.test.mjs`, which does
  **not** exist. If the scope adopts the module, that test file is part of the adoption
  and the docstring's claim becomes true; if the scope deletes the module, the test is
  not owed. Either way it is an explicit decision, never a silent takeover.
- The two extra planning-research tasks (execution order, verification) may add cases;
  this strategy owns test *shape*, not the task breakdown.
