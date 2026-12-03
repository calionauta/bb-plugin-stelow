---
stage: int-gate
gate: interface
answered_at: 2026-11-23
answer: "Hybrid (recommended)"
artifact: interfaces/alternatives.md (4 proposals with wireframes, contrasting section 0-7 each, hybrid recommended)
source: card question "Which of these four should the Settled decisions section be?"
verdict: approved
selected_by: human
---

# Interface gate — proposals reviewed, Hybrid carries forward

The proposals file was put to the card with all four wireframes, their trade-offs and the
hybrid recommendation. The answer on the card was **Hybrid (recommended)**: ledger rows, one age
phrase in the subtitle, and a per-row source link for the id and path.

## What was under review

`interfaces/alternatives.md` — A (the ledger), B (the standing-truth board), C (the one-line
answer) and H (the hybrid), each with a wireframe, a work pattern, a philosophy block, a
breadboarding section, a trade-off analysis, a design-smell audit and a state table. `interfaces.md`
is the readable receipt of the contrast pass and was not the review subject.

## What the answer settles

- The row keeps **title + author + date + commit** on one line: the spec's non-negotiable (the
  commit a record was read at is visible without a click) survives the pick.
- The closed summary carries the count and the age span ("settled over 6 weeks"), so the freshness
  question is answered in the slot the card already has, with no month grouping.
- The per-row `source` disclosure carries id and path. It is the nesting ceiling: section → row
  source → file, and it must not gain a fourth level.
- Refusals stay above the list and counted in the hint; the 25-row cap plus an "N more" line is
  unchanged.

## What this approval does not cover

- **The selection receipt.** This gate approved the proposal set and recorded the direction; the
  binding pick is written by `selection` as `interfaces/selected-interface.md` plus the breadboard.
- **Mobile width.** No viewport was tested against the hybrid's meta line. The wrap-not-truncate
  rule is a design constraint, not a measured result, and execution has to honour it or say so.
- **Corpus realism.** Zero records are committed today, so "reads well at 25 rows" is judged, not
  observed. The empty state is the only one that can be seen in this checkout.
- **Scope.** The pick serves `panel` only; `record-grammar` and `corpus-reader` are untouched by it.

## Method note, recorded rather than smoothed over

No human first reaction was captured before the proposals were synthesized — the method wants it
before synthesis and it arrived after. This gate question therefore carried the first reaction, and
`interfaces/contrast.json` already states that. The answer to it is a pick, not a bare approve/
annotate verdict, so this receipt records both: the proposals were reviewed and accepted, and the
direction that carries forward was chosen by the person, not by the worker.
