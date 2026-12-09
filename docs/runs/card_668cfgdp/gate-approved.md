# Gate receipt — product gate

Date: 2026-12-08
Stage: gate
Review mode: Auto
review_gates: [] (declared in state.md at seed time)

## Selection

No product gate is selected for this card (`review_gates: []`). Under the review-mode
rule the gate therefore does not park: the agent decides, records this receipt, and
advances. **selected_by: llm**

## What was decided

The product shape in `plans/spec-product.md` (v2, including the post-critique revision) is
approved as the thing to build, on this basis:

- The user's own acceptance list is met line for line (spec §7 + §8.1/§8.3): a composed
  empty state anchored at the top, one primary action, an empty hill pile with no action,
  and a test pinning the no-action-when-none-passed half.
- Two decisions were put to the human rather than assumed, and both are recorded:
  the composer opens **parked** from the empty Bucket (so a created card actually appears
  there), and the action's label comes **from the host**, so Research/Explore can use their
  own words when they adopt it.
- The scope is bounded by what the ticket asked: no new empty-state component, no rewrite of
  `emptyText`, no change to `ui/dialog.tsx` (a sibling card owns edits there), and no action
  wired where no composer can honor it (hill piles; Research/Explore in this card).

## Assumptions resolved

- `emptyText` is honest about the mechanism and is not edited.
- The anchor is one class on the gallery's own dialog surface, not a global dialog change.
- A phantom affordance is treated as a defect: an unwired prop renders no button at all.

## Not approved / deferred

- `components/ui/empty-state.tsx` extraction: owed, separate card.
- Research/Explore wiring: deferred with the reason in spec §8.3.
