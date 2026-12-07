# Interface alternatives — multi-strategy research creation

Decision question: **how does a person pick up to three research strategies, keep the order
visible, and ask Stelow to suggest them — without the dialog growing a second screen?**

Shape version `spec-product_v2` · Scope map `card-r1u468bh-scope-map-v1` ·
Review Mode `Auto` (agent authority, no human gate).

Existing surface, for reference — today's picker is a search field over emoji radio-cards,
one pick, no default:

```
┌ New research ──────────────────────────────┐
│ ┌────────────────────────────────────────┐ │
│ │ Search strategies…                   ⊗ │ │
│ └────────────────────────────────────────┘ │
│ ○ 💼 Business models — cost and revenue…   │
│ ○ 🎯 Jobs to be done — job map, outcomes…  │
│ ○ 💰 Pricing — exchange bases, controls…   │
│ [prompt composer…]              Start ▸    │
└────────────────────────────────────────────┘
```

---

## Option A — inline checkbox list

Turn the radios into checkboxes, numeral the picks, add one strip. Smallest possible change;
order is readable but only editable by unticking.

```
┌ New research ───────────────────────────────┐
│ ⭐ Let Stelow choose           (3 of 3)     │
│ ┌─────────────────────────────────────────┐ │
│ │ Search strategies…                    ⊗ │ │
│ └─────────────────────────────────────────┘ │
│ Plan: ① 💰 Pricing   ② 🎯 Jobs to be done   │
│ ┌─────────────────────────────────────────┐ │
│ │ ☑ ① 💰 Pricing — exchange bases…        │ │
│ │ ☑ ② 🎯 Jobs to be done — job map…       │ │
│ │ ☐ ③ 💼 Business models — cost/revenue…  │ │
│ │ ☐ ④ 🔭 Market analysis — cap reached    │ │
│ └─────────────────────────────────────────┘ │
│ [prompt composer…]               Start ▸    │
└─────────────────────────────────────────────┘
```

- **Primary value:** least change, fewest new controls.
- **Related values:** cap legible on the disabled card; attribution line in the header.
- **Cost:** reordering = untick, re-tick; the strip duplicates the list's own numerals.

---

## Option B — plan builder pane

Give the plan its own pane above a smaller catalog: an ordered list with per-row move and
remove controls, and the suggestion fills the plan.

```
┌ New research ─────────────────────────────────────┐
│ Your plan (2 of 3)                                │
│  1 💰 Pricing                    ↑ ↓ ✕            │
│  2 🎯 Jobs to be done            ↑ ↓ ✕            │
│  + Add a strategy        ⭐ Let Stelow choose      │
│ ┌ catalog ────────┐ ┌ detail ───────────────────┐ │
│ │ 🔍 search…      │ │ 💰 Pricing                │ │
│ │ 💼 Business mod.│ │ exchange bases, controls, │ │
│ │ 🎯 Jobs to be…  │ │ consumption tiers         │ │
│ │ 💰 Pricing      │ │ [Add to plan]             │ │
│ └─────────────────┘ └───────────────────────────┘ │
│ [prompt composer…]                       Start ▸  │
└───────────────────────────────────────────────────┘
```

- **Primary value:** order is a first-class object with explicit controls.
- **Related values:** a suggestion has an obvious destination.
- **Cost:** a second list in a full-viewport modal; the common single-pick case pays for
  four extra touch targets per row and a permanently shorter catalog.

---

## Option C — hybrid: list + plan strip (recommended)

A's list, B's readout. The order lives in one thin strip that also carries the suggestion
button and the attribution, so a single-strategy card grows by exactly one line.

```
┌ New research ───────────────────────────────────────┐
│ ┌─────────────────────────────────────────────────┐ │
│ │ Search strategies…                            ⊗ │ │
│ └─────────────────────────────────────────────────┘ │
│ Plan 2 of 3 · ① 💰 Pricing ✕   ② 🎯 Jobs ✕          │
│ ⭐ Let Stelow choose                                │
│ ┌─────────────────────────────────────────────────┐ │
│ │ ☑ ① 💰 Pricing — exchange bases, consumption…   │ │
│ │ ☑ ② 🎯 Jobs to be done — job map, outcomes…     │ │
│ │ ☐ ③ 💼 Business models — cost and revenue…      │ │
│ │ ☐ ④ 🔭 Market analysis — cap reached: 3         │ │
│ └─────────────────────────────────────────────────┘ │
│ [prompt composer…]                       Start ▸    │
└─────────────────────────────────────────────────────┘
```

After a suggestion lands, the strip keeps its shape and gains the attribution:

```
Plan 3 of 3 · ① 🎯 Jobs ✕  ② 💰 Pricing ✕  ③ 🔭 Market ✕
Stelow picked 3 — edit any of them
```

- **Primary value:** order, cap and attribution answered in one line, with the pick gesture
  unchanged.
- **Related values:** no new pane; the strip is derived state (one source of truth).
- **Accepted sacrifice:** reordering is remove-and-re-pick; no drag-and-drop, no move
  buttons, no per-row detail pane.

---

## What differs, in one table

| | A | B | C |
|---|---|---|---|
| New vertical cost (single pick) | one strip | a pane | one strip |
| Order editable | untick/re-tick | move buttons | remove then re-pick |
| Suggestion destination | header button | plan pane | strip |
| Extra touch targets | 1 button | 1 button + 4 per row | 1 button + 1 per entry |
| Risk of a second source of truth | low | medium (plan state) | low (derived) |
