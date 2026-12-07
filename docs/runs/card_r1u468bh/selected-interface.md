# Selected interface — C: list + plan strip

selected_by: llm (Review Mode = Auto, review_gates [])
selected_at: 2026-12-06T15:00:00Z
proposal: C-hybrid-list-with-plan-strip
route: interface-refinement
scope_map: card-r1u468bh-scope-map-v1
shape_version: spec-product_v2
rejected: A-inline-checkbox-list, B-plan-builder-pane

Decision question: how does a person pick up to three research strategies, keep the order
visible, and ask Stelow to suggest them — without the dialog growing a second screen?

## Work Pattern

The ASCII sketch of the chosen option is below, copied whole from the alternatives brief so
the gate and the implementer look at the same picture.

A person opens **New research** from the Research board and lands in the creation dialog.
The composer is already focused; above it sits the strategy list they have always used —
one search field and a column of emoji cards. The pattern of work is unchanged: search if
they want, tap the method they mean, write what to investigate, press Start. What changes is
that a tap no longer replaces the previous choice, and the order they tapped is stated back
to them in a single line under the search field.

That line is the whole interface addition. It reads `Plan 2 of 3 · ① 💰 Pricing ✕ ② 🎯 Jobs
✕`, so three facts are answered at once without opening anything: how many are chosen, in
which order they will run, and how to take one back. A fourth tap does not fail silently
either — the remaining cards are disabled with `cap reached: 3` printed on the card itself,
so the cap is discoverable before it is hit rather than after.

The second addition sits in the same line: `⭐ Let Stelow choose`. A person who does not know
which of the fourteen playbooks fits their question presses it and the plan fills itself —
in the order the suggestion ranked it, which is also the order the card will run. The strip
then says `Stelow picked 3 — edit any of them`, and every entry keeps its `✕`. Nothing is
locked, nothing is submitted, and the person can remove one and add another before Start.

The card, once created, carries that same plan forward: its detail body shows which strategy
is running and what remains, so the order the strip promised is the order the card keeps.

```
 New research dialog (P1)                          Card detail (P2)
 ┌─────────────────────────────────────────┐       ┌──────────────────────────────┐
 │ ┌─────────────────────────────────────┐ │       │ Research · running           │
 │ │ Search strategies…                ⊗ │ │       │ Round 2 of 3 · 🎯 Jobs       │
 │ └─────────────────────────────────────┘ │  ───▶ │ Remaining: 🔭 Market         │
 │ Plan 2 of 3 · ① 💰 Pricing ✕ ② 🎯 ✕     │       │ ──────────────────────────── │
 │ ⭐ Let Stelow choose                    │       │ Rounds: pricing ✓ jobs ▶     │
 │ ┌─────────────────────────────────────┐ │       └──────────────────────────────┘
 │ │ ☑ ① 💰 Pricing — exchange bases…    │ │
 │ │ ☑ ② 🎯 Jobs to be done — job map…   │ │
 │ │ ☐ ③ 💼 Business models — cost…      │ │
 │ │ ☐ ④ 🔭 Market analysis — cap: 3     │ │
 │ └─────────────────────────────────────┘ │
 │ [ composer… ]                 Start ▸   │
 └─────────────────────────────────────────┘
```

## Philosophy

**The pick gesture is the product; everything else is a readout.** The picker already works —
search, emoji cards, one hand on a phone. Turning its rows into checkboxes is the smallest
change that makes the second pick possible, and every other element on this screen exists
only to answer a question the gesture created: *in what order*, *how many do I have left*,
*what did Stelow do*, *how do I undo it*.

**The plan strip is derived, never stored separately.** There is one array of selected ids in
dialog state; the strip is a rendering of it, the numerals are indices into it, and the
suggestion writes to the same array. A second store for "the plan" would be a second truth,
and the first divergence between the two would be a card that runs something the user did not
see.

**A suggestion must be legible as a suggestion.** The affordance says *Let Stelow choose*,
not *Choose for me*; its result names Stelow as the author and states that any of it can be
edited; and when it cannot answer, the screen says which path answered instead — `Used its
built-in rules: …` — rather than pretending a model spoke. A silent fill reads as the tool
guessing, which is the one failure this repo's state-honesty rule names by example.

**Order is pick order, deliberately.** There is no drag handle and no move button. A person
who wants a different order removes an entry and picks it again — one extra gesture against
four new touch targets per row, a keyboard equivalent, and a focus order to maintain inside a
full-viewport modal. When real users ask for reordering, that is the time to pay for it.

## Trade-Off

| Kept | Sacrificed | Why this way |
|---|---|---|
| Search field, emoji cards, one-tap pick | Drag-to-reorder, move buttons | the gesture stays familiar; reorder is rare, remove-and-re-pick covers it |
| One thin strip for order, cap and attribution | A dedicated plan pane with per-row detail | the single-strategy card is the common case and must not grow a pane |
| Shared `StrategyPicker` for research and Explore | One component with two selection models | Explore's radio is correct for one technique; the mode is a prop, not a fork |
| Disabled fourth card with the cap printed on it | A toast when a fourth is tapped | the cap is discoverable before the gesture, not explained after it |
| Attribution line on every suggestion | A silent fill, or a modal confirm | one click stays one click; the line carries the honesty |
| Buttons disabled until the draft has text | A suggestion from an empty prompt | an empty prompt has nothing to judge; the disabled state says so |

The sacrifice that will be felt first is reordering: a person who picked `Pricing, Jobs` and
wants `Jobs, Pricing` must remove and re-add. That is one extra tap on a path used a minority
of the time, and it keeps the picker's existing keyboard and screen-reader story intact.

## State Coverage

| State | Strip | List | Suggestion button |
|---|---|---|---|
| 0 picked, empty draft | `Plan 0 of 3` | all cards enabled, none ticked | disabled, reason: write what to investigate first |
| 0 picked, draft text | `Plan 0 of 3` | all cards enabled | enabled |
| 1 picked | `Plan 1 of 3 · ① 💰 Pricing ✕` | one ticked with numeral 1 | enabled |
| 2 picked | `Plan 2 of 3 · ① … ✕ ② … ✕` | two ticked, numerals 1-2 | enabled |
| 3 picked (cap) | `Plan 3 of 3 · ①…✕ ②…✕ ③…✕` | others disabled, `cap reached: 3` | enabled |
| suggestion running | unchanged, button label `Reading your request…` | still interactive, picks editable | busy, not pressable |
| suggestion landed | `Plan 3 of 3 · ① 🎯 Jobs ✕ ② 💰 Pricing ✕ ③ 🔭 Market ✕` + `Stelow picked 3 — edit any of them` | three ticked in rank order | enabled |
| suggestion fell back | same shape, line reads `Used its built-in rules: …` | shortlist ticked | enabled |
| suggestion returned nothing usable | strip unchanged, line reads `Stelow found no clear fit — pick one` | unchanged | enabled |
| submitting | strip frozen, entries not removable | disabled | disabled |
| card detail, plan pending | — | — | — (detail body shows `Round 2 of 3`, remaining strategies, and the rounds list) |
| card detail, plan drained | — | — | — (detail body shows rounds, no plan line) |

The suggestion always **replaces** the current selection, never merges: a click is an explicit
replacement, and the removed entries are still one tap away in the list. It truncates to the
cap by rank, so an over-eager answer cannot produce a four-strategy card. When nothing clears
the confidence threshold it applies the deterministic shortlist and says so, because an empty
result would look like a broken button.
