---
gaps:
  - type: incomplete
    area: measurement read surface
    description: SCOPE-6 task 6.2 was unimplemented - aggregateShadow had no production caller, so neither the flow share nor the parked hours could be read by anyone
    impact: low
    effort: moderate
    resolution: fixed
    owner: execution
  - type: missing-tests
    area: ask wiring pin
    description: SCOPE-7 task 7.2 was missing - nothing proved the owner reaches the gate or that the shadow recorder fires once at the ask seam; the contract test exercised the pure gate only
    impact: low
    effort: trivial
    resolution: fixed
    owner: execution
  - type: quality
    area: shadow record ordering
    description: The shadow record was written before the ask validated, so a question refused by the contract or split shape still left "decided by the agent" on the card and polluted the measurement with an ask that never opened
    impact: medium
    effort: trivial
    resolution: fixed
    owner: execution
  - type: quality
    area: policy resolver
    description: resolvePolicyDecision carried `escalate ? tried : tried`, a dead ternary that implied a distinction the code did not make
    impact: low
    effort: trivial
    resolution: fixed
    owner: execution
  - type: debt
    area: upstream blueprint
    description: The upstream host-plugin blueprint has no entry for the ask-ownership rule, and AGENTS.md requires a separate upstream proposal for a new portable lifecycle rule
    impact: low
    effort: moderate
    resolution: documented
    owner: stelow owner
    expires: 2027-03-31
  - type: debt
    area: changelog
    description: The plan asked for a CHANGELOG bump for the breaking ask contract, but CHANGELOG.md is release-please output on this repo; a hand edit would be overwritten and would desync the release PR
    impact: low
    effort: trivial
    resolution: documented
    owner: repo owner
    expires: 2027-03-31
  - type: debt
    area: host tooling
    description: "`bb stelow doctor` reports recipes-dir-missing (no recipes/ in the checkout); it is pre-existing on origin/master and unrelated to this card"
    impact: low
    effort: trivial
    resolution: documented
    owner: repo owner
    expires: 2027-06-30
stage: audit
task: execution-critique
skill: stelow-workflow-execution-critique
card: sw-card_v8l5d0l4
lessons_learned:
  - A pure aggregator with no caller is not a measurement - the number has to be reachable from a command somebody types
  - A record written before the decision it describes is a claim about a question that may never have been asked
  - A contract test on the pure function does not prove the seam calls it; wiring needs its own pin
---

# Execution Critique Report

**Date:** 2026-12-09
**Mode:** workflow (source of truth: `plans/spec-tech_v1.md`, `plans/spec-product_v1.md`, and the card request)
**Checkout audited:** the card's linked worktree, `feat/ask-ownership-shadow`

## Summary

| Metric | Value |
|--------|-------|
| Scopes evaluated | 7 |
| Scopes complete | 7 after the rework below |
| Partial on first pass | 2 (SCOPE-6 read surface, SCOPE-7 wiring pin) |
| Gaps identified | 7 |
| Fixed inline | 4 |
| Documented debt | 3 |
| Escalated | 0 |

The card asked for four things: an owner on every ask, classification by
shape, a policy table of situations to decisions, and a card that shows a
decision instead of a question — with the first three shipped in shadow and
measured before anything is suppressed. What is present checks out: the
`--owner` contract refuses a missing or unknown owner naming both exits; a
`flow` label is refused when any option changes scope, acceptance, cost, or a
file outside the declared scope; the `question-ownership` point is registered
`rules` first with no model call; and a valid flow ask still reaches the person
while its would-be decision is recorded. Two pieces of the approved plan were
not actually delivered, and the audit is where that showed.

## Evaluation

### 1. Scope/Plan Completeness

| Scope | Status | Notes |
|-------|--------|-------|
| 1 Ask owner contract | ✅ | `--owner` parsed, forwarded, refused when missing, both exits named |
| 2 Ownership by shape | ✅ | pure cues + declared-scope path check, fail-open on an unreadable scope |
| 3 Policy table | ✅ | five ordered rules, first match wins, second no-progress answer escalates |
| 4 `question-ownership` point | ✅ | `defaultMode: rules`, Choice kind, no transition/acceptance coupling |
| 5 Shadow recorder | ✅ | one action row + one trail comment, the ask still opens |
| 6 Measurement | ✅ after fix | the aggregator existed; its read surface did not (gap 1) |
| 7 Tests and wiring pins | ✅ after fix | pure tests existed; the seam pin did not (gap 2) |

### 2. Implementation Quality

The pure modules are small and single-purpose (`question-ownership.mjs`,
`question-policy.mjs`, `question-ownership-metrics.mjs`), and the gate change
sits in the one place the codebase already declares as the decision point. The
only quality defect found was the dead ternary in `resolvePolicyDecision`,
removed. No new dependency, no model call, no schema change.

### 3. Invisible 20%

| Dimension | Status | Notes |
|-----------|--------|-------|
| Error handling | ✅ | an unreadable scope fails open to the explicit cues only, so it can never silence an ask |
| Observability | ✅ | one action kind (`question.ownership`) plus a trail comment naming the rule |
| Security | ✅ | no new input surface; the refusal text is static |
| Input validation | ✅ | owner and options go through the existing ask parser before the gate |

### 4. Edge Cases

A machine-tagged ask (`split`, `scope-adjust`) defaults to `product` because
its content changes scope by definition. An ownership record whose ask never
opened is dropped by the pairing rather than counted. A card with no asks
reports no number instead of a measured zero. Legacy callers that pass no owner
at all keep their previous behaviour, which is what keeps the existing gate
precedence matrix green.

### 5. Doc & Tests

`FEATURES.md` and `docs/decision-routing.md` describe the shadow behaviour and
the eight registered points. Tests cover the refusal contract, the shape
matrix, the policy ids, the registry invariant, the shadow record, and the
aggregator; the rework adds the pairing and the seam pin.

### 6. Gap Registry

| Gap type | Description | Impact | Effort | Action | Status |
|----------|-------------|--------|--------|--------|--------|
| incomplete | SCOPE-6 read surface absent | low | moderate | FIX | FIXED |
| missing-tests | SCOPE-7 seam pin absent | low | trivial | FIX | FIXED |
| quality | record written before the ask opened | medium | trivial | FIX | FIXED |
| quality | dead ternary in the resolver | low | trivial | FIX | FIXED |
| debt | upstream blueprint proposal owed | low | moderate | DOC | DOCUMENTED |
| debt | CHANGELOG owned by release-please | low | trivial | DOC | DOCUMENTED |
| debt | `recipes/` drift reported by doctor | low | trivial | DOC | DOCUMENTED |

### 7. Lessons Learned

What went well: the shape-over-label guard is the part that would have rotted
first, and it is the part with the most tests. The policy table is data, so the
escalation rule is readable without tracing a call path.

What could improve: a pure module with a test and no caller passed the first
pass as "done". The audit found it by grepping for consumers, not by reading
the scope list, because the scope said the file existed and it did.

Issues to watch: the shadow record is only useful if the enforcing flip can
read the number, which is now possible per card via `bb stelow metrics`. The
pairing assumes one live ask per card, which `questionOpenGuard` enforces; if
that changes, the pairing needs a real id.

### 8. Gap Conversion Summary

| Fixed | Documented | Escalated (new scopes) |
|-------|------------|------------------------|
| 4 | 3 | 0 |

## Decision

All four substantive gaps were fixed inside this audit and re-verified by the
full suite; the three documented items are dated debt with an owner, each
outside this checkout's reach. No escalated gap remains, so the card does not
loop back to execution: it closes at audit.
