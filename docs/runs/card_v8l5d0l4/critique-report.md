---
gaps:
  - severity: critical
    tag: system
    title: "Requiring --owner breaks every worker ask in flight"
    description: "Making --owner required refuses asks from any worker not yet updated; a plugin reload applies the refusal to in-flight cards immediately."
    recommendation: "Accept the break: the refusal names both exits (pass product|flow|blocked, or default an unclassifiable question to product), and the CHANGELOG/FEATURES entry declares the contract change. No silent default."
    resolved: true
  - severity: critical
    tag: data
    title: "Where a shadow decision is stored is unnamed"
    description: "The spec says 'trail/receipt' but does not commit to a store; receipts and trail comments are different seams."
    recommendation: "Record one decision receipt at point question-ownership (shadow: true) plus one action-log trail line. Measurement reads the action log; the receipt is the challengeable object."
    resolved: true
  - severity: important
    tag: feasibility
    title: "The shape check needs the card's declared scope"
    description: "Refusing a flow option that touches 'files outside the declared scope' needs a readable scope source at ask time; the gate currently reads only review mode."
    recommendation: "Read declared scope from the card's scope-map/state via the same card-workspace seam as reviewMode; if unreadable, fail open (flag only obvious cues, never block)."
    resolved: true
  - severity: important
    tag: system
    title: "blocked vs product is undefined"
    description: "Three owner classes are named; the meaning of blocked is not stated."
    recommendation: "blocked = the worker cannot proceed without the answer (external access, a credential, a business fact only they hold). product = a taste/scope/priority question that should be decided but does not block the worker. Both reach the human unchanged; only flow is routed."
    resolved: true
  - severity: important
    tag: flow
    title: "Second-answer escalation has no progress signal"
    description: "Escalating when 'the same rule answers twice with no progress' needs a definition of progress."
    recommendation: "Progress = a new artifact or stage advance recorded between the two applications. The resolver takes an attempt counter plus a progress flag; absent progress, it escalates and carries the prior rule id and what was tried."
    resolved: true
  - severity: minor
    tag: system
    title: "No enforce toggle this cycle"
    description: "A flag could exist but nobody asked for one, and an unused flag invites silent drift."
    recommendation: "Shadow is unconditional this cycle; the enforcing flip is a later card. Decision point stays defaultMode rules."
    resolved: true
strengths:
  - "Scope is explicitly shadow-first: the measurement is named as the gate to enforcement, matching the preset-tier precedent."
  - "The escape-hatch red-proof (shape over self-label) is the one behavioural change that lands immediately."
  - "IN/OUT states plainly that suppression and the decided-row are deferred, so no reader expects the card to behave differently yet."
verdict: "has gaps"
---

# Plan critique — ask ownership (shadow first)

## Executive Summary

**Flow coverage:** 5/6 — the ask open/refuse path is complete; the resolve
path is deliberately absent this cycle.
**State coverage:** 6/7 — the shadow receipt and exempt classes are defined;
the enforcing decided-row is out of scope.
**Feasibility coverage:** 5/6 — scope readability is the one open dependency;
resolved by failing open.
**Overall verdict:** has gaps, all auto-resolved under Auto mode (no user
questions). Two are contract-level and stated in the CHANGELOG/FEATURES entry.

## Critical gaps

- **[system] Requiring `--owner` breaks in-flight asks** — resolved: the
  refusal names both exits and the change is declared as a contract change.
- **[data] Shadow decision store unnamed** — resolved: a decision receipt at
  `question-ownership` (shadow flag) plus an action-log line; measurement reads
  the log, the receipt is challengeable.

## Important gaps

- **[feasibility] Shape check needs declared scope** — resolved: read scope via
  the card-workspace seam; fail open when unreadable.
- **[system] `blocked` vs `product` undefined** — resolved as above.
- **[flow] Escalation needs a progress signal** — resolved: an artifact or stage
  advance between applications; otherwise escalate with prior evidence.

## Minor gaps

- **[system] No enforce toggle** — resolved: shadow unconditional; flip is a
  later card.
