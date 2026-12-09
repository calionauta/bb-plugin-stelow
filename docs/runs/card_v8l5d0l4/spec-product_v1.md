---
name: ask-ownership-shadow
product_type: software
quality: production
exploration_count: 3
exploration_hybrid: true
appetite: Core
appetite_fit: fits
interface: standard
review_mode: Auto
review_mode_source: setup
domains_detected: []
created_at: 2026-12-09
approved: false
generated_by: "harness-coding"
assumptions_resolved:
  - core_flow: "A worker supplies --owner on every ask; the gate validates it; a valid flow ask is shadow-recorded but still opens this cycle."
  - target_user: "bb plugin worker agents (callers of `bb stelow ask`) and the human who answers cards."
  - business_rules: "none — internal agent tooling; no payment, tenancy, or invite model."
  - risk_domain: "agent autonomy safety — a mislabeled flow must never suppress a product question."
  - tech_hints: "Node pure modules under lib/; the CLI seam is server/runtime/cli/cli-ask-gate.ts."
dangers:
  - id: "flow-as-escape-hatch"
    trigger: "A worker labels a product question `flow` to avoid asking."
    mitigation: "Shape check refuses flow when any option changes scope, acceptance, files outside the declared scope, or cost."
---

# Ask ownership — a question reaches the human only when its answer changes what

## Unanswered questions and unexplored issues

- **How sharp is the shape check?** The refusal triggers on option text cues
  ("scope", "acceptance", "cost", a path outside the declared scope). A clever
  product question can be phrased to dodge those cues. This cycle ships the
  deterministic classifier and records what it would do; the shadow number is
  the evidence for whether the cues are too weak before anyone relies on them.
- **Which policy rule owns an ambiguous situation?** A dirty checkout that is
  also host-saturated matches two rules. The table is ordered and first-match
  wins, so the order is a design choice recorded in the module, not a guess
  made at call time.
- **Park time needs a baseline.** "Hours parked on a flow question" requires
  the ask's open time and answer time; both already exist on the question
  rows, so the measurement reads them rather than adding new timers.
- **Shadow has no teeth on suppression.** By construction the card still
  shows a valid `flow` question this cycle. The only immediate behavioural
  change is the shape refusal for a mislabeled `flow`; the rest is
  measurement. This is intentional and stated in OUT.

## Strategic shaping alternatives

- **Enforce now, measure later.** Ship the suppression and decided-row
  immediately, treating the shape check as sufficient proof. Rejected: it
  swaps a measurable hypothesis for a silent override on the first day, and
  the request's own precedent (`preset-tier`) says record first.
- **Record only, no gate change.** Store an ownership field and never refuse
  anything. Rejected: it lets a worker dodge a product question by calling it
  `flow` with no cost, which is the exact failure the feature exists to stop.
- **Shadow plus shape guard (chosen).** Validate the owner and the shape now;
  record the would-be flow decision; let the ask through; measure. The guard
  closes the escape hatch while the measurement earns the right to suppress.

## Problem

A worker parks a card and asks the person a question that only the worker can
answer — a setup choice, a retry, a worktree location. The person cannot judge
it (they do not know what a side worktree costs or whether `done` runs from
one), so the card sits parked for hours and the question can expire into a
phantom wait. Today nothing in the ask path knows the difference between a
question that changes **what** is delivered and one that only changes **how or
when** it is delivered, so every question reaches the person equally. The
contract also lets a worker dodge a real product question by mislabelling it as
a workflow detail, because ownership is not part of the ask at all.

## Solution

Give every ask an explicit owner — `product`, `flow`, or `blocked` — and make
the gate the single place that reads it.

1. **Owner on the ask contract.** `bb stelow ask` gains a required
   `--owner`. `parseAskIntent` threads it into `AskIntent`; a missing or
   unknown owner is refused before any interaction opens, and the refusal names
   both exits: pass one of the three classes, or treat an unclassifiable
   question as `product`.
2. **Classification by shape, not self-label.** The gate (`lib/question-gate.mjs`)
   refuses a `flow` owner when any option would change scope, acceptance, a
   file outside the card's declared scope, or cost. A worker that tries to
   avoid asking a product question by calling it `flow` is told to use
   `product`; the question then reaches the person.
3. **Policy table.** A new `lib/question-policy.mjs` mirrors
   `lib/transient-run-retry.mjs`: named rule ids and one pure resolver.
   Situations map to decisions — dirty shared checkout → side worktree (never
   stash/reset/checkout); transient run failure → retry inside the existing
   budget; an unanswered question → re-ask once, then decide by policy and
   record; host saturated → wait, ask nothing; `done` cannot run from a
   worktree → land when the tree frees.
4. **A registered point.** `question-ownership` joins `lib/decision-points.mjs`
   with `defaultMode: "rules"` and deterministic resolvers first. It is not a
   stage transition and not artifact acceptance; a test asserts the invariant.
   No provider and no new model call are added.
5. **Shadow, then measure.** A valid `flow` ask is recorded as a shadow
   decision naming the rule and the would-be choice, and the ask still opens.
   Measurement reports how many questions per card are `flow` and how long a
   card stays parked on one. Enforcing (suppress the ask, show a decided row,
   open the challenge door) waits for that number, exactly as `preset-tier`
   did.

## Risks — dangers and uncertainties

- **Flow becomes the escape hatch.** A worker wanting to avoid asking labels a
  product question `flow`. Mitigation: the shape refusal inspects options, not
  the label, and the shadow record exposes every flow classification to review.
- **The shape cues are too coarse.** A product question phrased without the
  trigger words slips through. Mitigation: the shadow measurement is the
  evidence gate before enforcement; the classifier is one module, cheap to
  sharpen.
- **Policy rules drift per card.** A worker decides case by case instead of by
  rule. Mitigation: the table is the only source of decisions and every shadow
  record names its rule id.
- **Silent drift.** A flow decision nobody can see or reverse. Mitigation:
  every shadow decision is recorded with its rule and is challengeable through
  the existing `lib/decision-challenge.mjs` door once enforcement lands.
- **Unbounded autonomy.** The same rule answers twice without progress.
  Mitigation: the resolver escalates on the second unanswered application,
  carrying what was already tried.
- **Decision API as a single point of failure.** Mitigation: deterministic
  rules are the default; if an api mode ever fell back, the record states that
  the answer came from rules.

## Out of scope

- **Enforcing suppression.** A valid `flow` question still reaches the card
  this cycle. The decided-row and the suppression flip are deferred until the
  measurement exists.
- **Redesigning the ask UI** beyond the eventual decided-row; no layout work
  now.
- **Routing stage transitions or artifact acceptance** — the invariant that no
  point sits there is preserved, not widened.
- **A new provider or model call.** Deterministic rules only.
- **Changing `product` and `blocked` behaviour.** They pass through unchanged.

## Scope Table

| OUT scope | IN scope |
|-----------|----------|
| Suppressing a valid flow ask this cycle | Recording the would-be flow decision and measuring it |
| Decided-row UI and challenge suppression | Registering the challengeable receipt so the door already fits |
| Routing stage transitions / artifact approval | Keeping that invariant and asserting it in a test |
| New provider or model call | Deterministic rules default, fallback stated |
| Redesigning the ask form | The `--owner` contract and the shape refusal |
| Measuring "product questions" quality | Measuring flow share and parked hours only |

### Ask owner contract

`--owner product|flow|blocked` is required; parsed in `parseAskIntent`,
threaded to `decideAskGate`, refused before any interaction when missing or
unknown, both exits named.

### Ownership classification by shape

`ownershipRefusal({ owner, groups })`: a `flow` owner is refused when an option
changes scope, acceptance, a file outside the declared scope, or cost; the
refusal names `product` as the exit. Pure and unit-tested.

### Policy table

`lib/question-policy.mjs` with named rule ids and one pure
`resolvePolicyDecision(situation)`; ordered, first-match, escalates on a second
application with no progress.

### Question-ownership decision point

Registry entry with `defaultMode: "rules"`, deterministic rules, no transition
or acceptance coupling; test asserts `docs/decision-routing.md` invariant.

### Shadow recorder

On a valid `flow` ask, record `{ ruleId, wouldBeDecision, shadow: true }` as a
trail/receipt and still open the ask. Never for `product` or `blocked`.

### Measurement

Report flow questions per card and parked hours on flow questions from the
recorded rows; the number that decides the enforcing flip.

### Tests and wiring pins

Node tests for the contract refusal, the shape refusal matrix, the policy rule
ids and escalation, the registry defaultMode and no-approval invariant, and the
shadow recorder; CLI wiring pinned where logic cannot be extracted.

## Definition of Done (Product)

- [ ] Every `bb stelow ask` requires an owner and refuses a missing one with both exits named.
- [ ] A `flow` label on options that change scope, acceptance, files outside scope, or cost is refused and redirected to `product`.
- [ ] A valid `flow` ask is shadow-recorded with its rule id and still reaches the person.
- [ ] The policy table answers the five named situations by rule id, first-match, with a second-answer escalation.
- [ ] `question-ownership` is registered with `defaultMode: "rules"` and sits at no transition or acceptance.
- [ ] A measurement reports flow share per card and parked hours on flow questions.
- [ ] `npm run typecheck`, `npm test`, `npm run lint`, `npm run quality:shape` are green.

## Acceptance Criteria

1. Given an ask with no `--owner`, when the gate runs, then the refusal names `product|flow|blocked` and says an unclassifiable question is `product`.
2. Given `--owner flow` and an option whose description changes the scope or a cost, when the gate runs, then it refuses and names `product` as the exit.
3. Given `--owner flow` and options that change only how the same delivery happens, when the gate runs, then the ask opens and a shadow decision naming its rule id is recorded.
4. Given a policy situation matching two rules, when the resolver runs, then the first matching rule id is returned and recorded.
5. Given the same rule answering twice with no progress, when the resolver runs again, then it escalates to the person with what was already tried.
6. Given the registry, when points are enumerated, then `question-ownership` has `defaultMode: "rules"` and no point is coupled to a stage transition or artifact acceptance.
7. Given recorded shadow rows, when measurement runs, then it returns the flow count per card and the parked hours on flow questions.
