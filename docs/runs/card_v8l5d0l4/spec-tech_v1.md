---
name: ask-ownership-shadow
product_type: software
quality: production
exploration_count: 3
exploration_hybrid: true
review_mode: Auto
approved: true
approved_at: 2026-12-09
approved_via: auto (Review Mode=Auto)
spec_product: plans/spec-product_v1.md
stack:
  language: "Node 22 ESM (lib/*.mjs) + TypeScript 5.7 (server/runtime/cli)"
  runtime: "bb plugin host (better-sqlite3)"
  new_dependencies: none
---

# Technical plan — ask ownership (shadow first)

## 0. Product Context

**Problem.** A worker parks a card and asks the person a question only the
worker can answer; the person cannot judge it, so the card waits and the
question can expire. The ask path cannot tell a question that changes **what**
is delivered from one that changes only **how or when**, and a worker can dodge
a product question by mislabelling it.

**Scope (IN/OUT).** IN: required owner on every ask; classification by shape;
a policy table of situations to decisions; a registered `question-ownership`
point; a shadow recorder for valid `flow` asks; measurement of flow share and
parked hours; tests. OUT: suppressing a valid flow ask, the decided-row UI, its
challenge suppression, any provider or model call, and rerouting stage
transitions or artifact acceptance.

**Business rules.** A question reaches the human only if its answer changes
what is delivered or commits someone. A flow question is recorded and never
suppresses a product one. Shadow is unconditional this cycle.

**Interface direction.** `existing-interface-no-comparison`: no UI change; only
new pre-call refusal text.

**Risks.** The shape cues are textual; the shadow data is the evidence gate
before enforcement. A mislabeled flow must be refused, never trusted.

## 1. Identified Scopes

Critical initial spikes: none — the seams are all read and stable.

```
[SCOPE-1] Ask owner contract: required --owner on every ask
[TYPE] feature
[MAX_ITERATIONS] 3
[TARGET_FILES]
- server/runtime/cli/cli-ask-gate.ts
- lib/question-gate.mjs
Dependencies: none

[SCOPE-2] Ownership classification by shape (gate)
[TYPE] feature
[MAX_ITERATIONS] 3
[TARGET_FILES]
- lib/question-ownership.mjs
- lib/question-ownership.d.mts
- lib/question-gate.mjs
Dependencies: SCOPE-1

[SCOPE-3] Policy table of situations to decisions
[TYPE] feature
[MAX_ITERATIONS] 3
[TARGET_FILES]
- lib/question-policy.mjs
- lib/question-policy.d.mts
Dependencies: none

[SCOPE-4] question-ownership decision point (rules default)
[TYPE] feature
[MAX_ITERATIONS] 2
[TARGET_FILES]
- lib/decision-points.mjs
Dependencies: none

[SCOPE-5] Shadow recorder for a valid flow ask
[TYPE] feature
[MAX_ITERATIONS] 3
[TARGET_FILES]
- server/runtime/cli/cli-ask.ts
- server/runtime/cli/cli-ask-gate.ts
- lib/decision-receipts.mjs
Dependencies: SCOPE-2, SCOPE-4

[SCOPE-6] Measurement: flow share and parked hours
[TYPE] feature
[MAX_ITERATIONS] 3
[TARGET_FILES]
- lib/question-ownership-metrics.mjs
- lib/question-ownership-metrics.d.mts
Dependencies: SCOPE-5

[SCOPE-7] Behavior-first tests and wiring pins
[TYPE] test-behavior
[MAX_ITERATIONS] 3
[TARGET_FILES]
- tests/question-ownership.test.mjs
- tests/question-policy.test.mjs
- tests/decision-question-ownership.test.mjs
- tests/question-ownership-metrics.test.mjs
- tests/ask-gate.test.mjs
Dependencies: SCOPE-1, SCOPE-2, SCOPE-3, SCOPE-4, SCOPE-5, SCOPE-6
```

## 2. High-Level Sequence

```
Level 0 (no dependencies)      : SCOPE-1, SCOPE-3, SCOPE-4
Level 1 (unblocked by level 0) : SCOPE-2
Level 2 (unblocked by level 1) : SCOPE-5
Level 3 (unblocked by level 2) : SCOPE-6, SCOPE-7
```

A level with two or three scopes is real independence (the pure modules do not
import each other), not a guess. SCOPE-7 covers all of them because the tests
pin behavior that must exist first; the test *files* are written alongside each
scope, and SCOPE-7 is the consolidation pass.

## 3. Detailed Development Sequence per Scope

### SCOPE-1: Ask owner contract

- **Risk Score:** 3 (a required field touches every caller)
- **Overall Scope Goal:** every ask carries an owner and a missing/unknown one is refused with both exits.
- **Scope DoD:** `bb stelow ask` without `--owner` is refused naming `product|flow|blocked` and the default exit; a known owner reaches the gate.
- **Dependencies:** none

| # | Task | Components | Risk | Done Criterion | Order Rationale |
|---|------|-----------|------|---------------|-----------------|
| 1.1 | Add `owner` to `AskIntent` and `--owner` parse in `parseAskIntent`; list it in `ASK_USAGE` | cli-ask | LOW (2) | `parseAskIntent` returns owner; usage lists the three classes | P2: parser is the enabler |
| 1.2 | Forward `owner` from `gateAsk` into `decideAskGate` | cli-gate | LOW (2) | gate receives owner on every ask | P2: depends on 1.1 |
| 1.3 | Refuse a missing/unknown owner in `decideAskGate`, both exits named | gate | MED (3) | refusal names the three classes and "treat as product" | P3: the rule lives in one place |

### SCOPE-2: Ownership classification by shape

- **Risk Score:** 4 (the anti-self-label guard is the red-proof)
- **Overall Scope Goal:** a flow label is refused when any option changes scope, acceptance, files outside declared scope, or cost.
- **Scope DoD:** a flow option touching scope/cost/files is refused and redirected to product; a shape-clean flow passes.
- **Dependencies:** SCOPE-1

| # | Task | Components | Risk | Done Criterion | Order Rationale |
|---|------|-----------|------|---------------|-----------------|
| 2.1 | `lib/question-ownership.mjs` with classes, cues, `ownershipRefusal` | lib | HIGH (4) | pure fn returns refusal for flow+scope/cost cue, null otherwise | P3: highest risk first |
| 2.2 | Wire `ownershipRefusal` into `decideAskGate` after substance, before scope shape | gate | MED (3) | precedence unchanged for non-ownership refusals | P2: eable on 2.1 |
| 2.3 | Fail open when declared scope is unreadable | gate | LOW (2) | scopeReadable=false fires cues only, never blocks a real ask | P4: edge case after main |

### SCOPE-3: Policy table

- **Risk Score:** 2
- **Overall Scope Goal:** five named situations answer by rule id, first-match, and a second no-progress answer escalates.
- **Scope DoD:** `resolvePolicyDecision` returns the first matching rule id and escalates on the second application without progress.
- **Dependencies:** none

| # | Task | Components | Risk | Done Criterion | Order Rationale |
|---|------|-----------|------|---------------|-----------------|
| 3.1 | Define the frozen rules array with ids and decisions | lib | LOW (2) | five rules, ids unique, order fixed | P2: data first |
| 3.2 | `resolvePolicyDecision({situation, attempts, madeProgress})` with escalation | lib | MED (3) | second + no-progress → escalate carries prior evidence | P3: logic after data |

### SCOPE-4: question-ownership decision point

- **Risk Score:** 1
- **Overall Scope Goal:** the point is registered with `defaultMode: "rules"` and no transition/acceptance coupling.
- **Scope DoD:** registry enumerates it with rules default; no point sits at a transition or acceptance.
- **Dependencies:** none

| # | Task | Components | Risk | Done Criterion | Order Rationale |
|---|------|-----------|------|---------------|-----------------|
| 4.1 | Add constant, registry entry, question-kind entry | decision-points | LOW (1) | `getDecisionPoint("question-ownership").defaultMode === "rules"` | P5: tiny, no blockers |

### SCOPE-5: Shadow recorder

- **Risk Score:** 4 (writes on the live ask path)
- **Overall Scope Goal:** a valid flow ask records a shadow decision and still opens; product/blocked record nothing extra.
- **Scope DoD:** a flow ask writes one receipt at question-ownership (shadow:true) + one action-log line and still opens.
- **Dependencies:** SCOPE-2, SCOPE-4

| # | Task | Components | Risk | Done Criterion | Order Rationale |
|---|------|-----------|------|---------------|-----------------|
| 5.1 | `recordShadowOwnership` step in `askRefusals` after the gate | cli | HIGH (4) | fires only when owner===flow and gate allowed | P3: risk + placement |
| 5.2 | Write the receipt via the existing decision seam and one action-log line | decision | MED (3) | receipt has shadow:true and the rule id; log line names both | P2: after placement |
| 5.3 | Keep `blockOnAnswer` untouched | cli | LOW (2) | the ask still opens exactly as before | P4: verify no regression |

### SCOPE-6: Measurement

- **Risk Score:** 2
- **Overall Scope Goal:** report flow share per card and parked hours on flow questions from recorded rows, no new timer.
- **Scope DoD:** `aggregateShadow(rows)` returns per-card flow/total and parked hours on flow questions.
- **Dependencies:** SCOPE-5

| # | Task | Components | Risk | Done Criterion | Order Rationale |
|---|------|-----------|------|---------------|-----------------|
| 6.1 | Pure `aggregateShadow` over shadow rows + ask open/answer times | lib | LOW (2) | returns per-card counts and parked hours | P2: pure first |
| 6.2 | Wire to the lightest read surface | cli | LOW (2) | a worker can obtain the number | P4: wiring after logic |

### SCOPE-7: Tests and wiring pins

- **Risk Score:** 3
- **Overall Scope Goal:** every behavior above fails a test when broken.
- **Scope DoD:** the contract refusal, shape matrix, policy ids/escalation, registry invariant, shadow recorder, and metrics have passing node tests.
- **Dependencies:** SCOPE-1..6

| # | Task | Components | Risk | Done Criterion | Order Rationale |
|---|------|-----------|------|---------------|-----------------|
| 7.1 | Pure-module tests (ownership, policy, metrics, point) | tests | MED (3) | each asserts outputs and fails when inverted | P3: core behavior |
| 7.2 | One wiring pin for owner threading and the recorder call site | tests | LOW (2) | owner reaches the gate; recorder fires once for flow | P4: wiring after behavior |

## 4. Final Summary — Main Functional Scope Names

Ask owner contract · Ownership classification by shape · Policy table ·
question-ownership decision point · Shadow recorder · Measurement · Tests.

## Risks and rollout

- **Contract change.** `--owner` is required, so `bump` the CHANGELOG entry as
  a breaking ask-contract change; the refusal names the fix, so no worker
  dead-ends.
- **Shadow, not enforce.** Nothing suppresses an ask this cycle; the
  measurement is the gate to the enforcing card.
- **No new dependency, no model call.** Deterministic rules only.
