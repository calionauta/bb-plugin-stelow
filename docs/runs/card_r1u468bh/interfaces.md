# Interface — validated records

Shape `spec-product_v2` · Scope map `card-r1u468bh-scope-map-v1` · Review Mode `Auto`
(agent authority; no human gate ran — this file is the readable rendering of
`contrast.json` and `alternatives.json`, which remain the source of truth).

**Decision:** how does a person pick up to three research strategies, keep the order
visible, and ask Stelow to suggest them — without the dialog growing a second screen?

**Pick (recorded at the selection stage):** `C-hybrid-list-with-plan-strip`.

## Why C

Order, the cap and the suggestion's attribution all answer in one thin line under the search
field, so the pick gesture does not move and the shared picker component keeps working for
Explore. The one-strategy card — the common case — grows by exactly one line, not a pane.
The cost is honest: reordering is remove-and-re-pick, and there is no drag handle.

## The three options, in plain words

| Option | What a person sees | Serves | Costs |
|---|---|---|---|
| A — inline checkbox list | checkbox cards with numerals and a plan strip in the header | scope-1, scope-5 | order only readable from numerals; reorder = untick/re-tick |
| B — plan builder pane | a "Your plan" pane with move and remove buttons above a smaller catalog | scope-1, scope-5 | a permanent second pane and four extra touch targets per row |
| C — hybrid list + strip | the same list, plus one strip that shows the plan and holds the suggestion button | scope-1, scope-2, scope-5 | no drag; the strip must stay derived, not a second store |

## Scope coverage, per option

The approved map has five scopes. Only the three the interface touches are listed; the plan
guard (scope 3) and the Summary clause (scope 4) are invisible surfaces with no interface.

- **scope-1 ordered multi-strategy creation** — served by A, B and C (checkbox cards,
  numerals, cap of 3 on the disabled fourth card).
- **scope-2 persisted round plan with bounded chaining** — served by C (the strip names the
  order the card will run); friction for A and B (A hides the plan behind numerals, B
  duplicates on the dialog what the card itself must show).
- **scope-5 "Let Stelow choose"** — served by all three; C is the only one where the
  suggestion button and its attribution live in the same line as the order they change.

## States C must cover (the picker's test surface)

1. `0` picked — strip reads `Plan 0 of 3`, Start stays disabled, the suggestion button is
   disabled until the draft has text.
2. `1` picked — `Plan 1 of 3 · ① 💰 Pricing ✕`; Explore's radio path unchanged.
3. `3` picked — the fourth card is disabled and says `cap reached: 3` on the card itself.
4. Suggestion running — button label becomes `Reading your request…`; current picks stay
   visible and editable.
5. Suggestion landed — picks are replaced in rank order (never merged), attribution line
   reads `Stelow picked 3 — edit any of them`.
6. Suggestion failed — the ranked shortlist is applied and the line names the path that
   answered (`Used its built-in rules: …`).

## Accepted sacrifice

No drag-to-reorder and no per-row move buttons. A person who wants a different order
removes an entry and picks again — one extra gesture against a control that would otherwise
need a keyboard equivalent, a focus ring and four more touch targets per row inside a
full-viewport modal.
