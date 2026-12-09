---
stage: selection
pick: existing-interface-no-comparison
selected_by: llm
disposition: existing-interface-no-comparison
review_gates: []
selected_at: 2026-12-09
---

# Selected interface — no user-facing change this cycle

## Executive Summary

This card ships the *shadow* half of ask ownership: the contract, the shape
guard, the policy table, and the recording. It deliberately ships no interface
change. The one visible difference is a more specific refusal message shown
before an ask opens, not a new screen, control, or layout. The decided row and
its challenge door — the interface half of the feature — are deferred to the
enforcing card, where they will run their own contrast against the measured
flow share. Recording "no interface compared" is the honest disposition: this
cycle has no wireframe to weigh.

## Work Pattern

The ask path, as ASCII, with this cycle's one addition:

```text
worker ── bb stelow ask --owner … ──► pre-call gate
                                        │
                     refused ───────────┤ (no owner, or flow + delivery cue)
                        │               │   -> worker gets the exit, person sees nothing
                        ▼               ▼
                     worker          allowed
                                        │ flow only: shadow row + trail comment
                                        ▼
                                 existing ask form ──► person ──► worker resumes
```

No box in that drawing is new to the person: the form, the answer, and the
resume are the existing ones. The only new text is the refusal the worker sees
in its own terminal, above the fold and outside the card.

The work pattern the ask form already serves is unchanged. A worker reaches a
decision it cannot settle alone, calls `bb stelow ask` with a question and a
small set of options, and the card shows a blocking form. The person reads the
question, optionally opens a per-option document or preview, picks, and submits;
the worker resumes with the answer. The pattern is "interrupt once, with enough
context to answer in one pass."

This cycle adds one thing to that pattern before the form appears: the CLI now
requires the worker to name the question's owner, and it refuses an ask that
omits one or mislabels a delivery-changing question as `flow`. The refusal is
text in the worker's terminal, not a change to the form the person sees. The
work pattern for the human is identical: open, read, answer.

| State | Who sees it | What happened |
|-------|-------------|---------------|
| ask refused (no owner) | worker | the CLI names `product\|flow\|blocked` and the product default; nothing reaches the person |
| ask refused (mislabelled flow) | worker | the CLI names the option that changes what ships and redirects to `product`; nothing reaches the person |
| ask allowed (flow, shadow) | worker + person | a shadow record is written, then the normal form opens; the person answers as usual |
| ask allowed (product/blocked) | worker + person | the normal form opens; no shadow record is written |

## Philosophy

The governing philosophy is *measure before you suppress*. A worker that cannot
tell a product question from a workflow detail will, left alone, ask both, and
the card parks. The tempting fix — silently answer the "obvious" ones — trades a
measurable hypothesis for an invisible override on the first day. Shadow first
inverts that: the classification runs, the would-be decision is recorded and
visible, and the person still gets the question. Only after the number exists
(how many questions per card are `flow`, how many hours a card spends parked on
one) does the workspace earn the right to stop asking.

The second philosophy is *the label is not the evidence*. A worker that wants to
avoid asking will label a product question `flow`. So the guard reads the
options, not the label: scope, acceptance, cost, or a file outside the declared
scope changes *what* ships, and a `flow` label on any of those is refused. The
shape is the fact; the label is the claim.

## Trade-Off

The accepted sacrifice is that this cycle does not reduce the person's
interruptions for a *legitimate* flow question — a real how/when ask still
reaches them, because suppression is deferred. What it does reduce is the
*illegitimate* one: a delivery-changing question cannot hide behind a `flow`
label. In exchange, the workspace gains the measurement that makes the
enforcing flip a decision grounded in data rather than a guess, and it gains it
without a single new screen to design, review, or maintain while the hypothesis
is still unproven.

The alternative — building the decided row and suppressing now — was rejected
for three reasons: it puts an unmeasured override on the first day; it asks the
person to trust a classification they cannot see the accuracy of; and it spends
interface review on a component whose shape may change once the data shows what
`flow` questions actually look like.

## State Coverage

The ask flow's states are covered without new interface work, because the
recorder is additive and the form is untouched:

| State | Covered by | Changed this cycle |
|-------|-----------|--------------------|
| no question pending | existing | no |
| question open, unanswered | existing form | no |
| question answered | existing submit path | no |
| question expired unanswered | existing expired-row path | no |
| ask refused before open | new refusal text in the CLI | yes (text only) |
| flow ask recorded in shadow | action log + card trail comment | yes (not a form) |

The decided row would add a seventh state — "answered by the agent, challengeable"
— and that state is exactly what this cycle does not need, because no ask is
answered by the agent yet. Building its interface now would be building the
view of a decision nobody has made.

## Why no contrast was spent

The `existing-interface-no-comparison` disposition exists for exactly this
shape: a cycle whose delivery does not touch a user-facing surface. A contrast
needs at least two real options to weigh, and "change nothing" has no second
option that is not the deferred card. Spending a focal round here would burn
the person's attention on a choice already made by the shadow-first scope. The
deferred card inherits the obligation: when the decided row ships, it runs its
own contrast, with wireframes, against the measured flow data.
