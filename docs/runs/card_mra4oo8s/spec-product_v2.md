---
name: The Bucket gallery reads top-aligned and its header is a toolbar
intent: bugfix
quality: production
product_type: software
appetite: production
appetite_fit: fits
review_mode: Auto
exploration: 3
exploration_hybrid: true
model: harness-coding
supersedes: plans/spec-product_v1.md (removed; its content is carried here and cited in critiques/critique-report.md)
inputs:
  - runs/exec_gpd1bmfk/recon/shape.md
  - runs/exec_bmnqg1ae/strategic/context.md
  - runs/exec_u66gs1n4/critiques/critique-report.md
  - context/recon-receipt.json
---

# The Bucket gallery reads top-aligned, and its header is a toolbar (v2)

## Problem

Two complaints from the same screenshot of the shipped 0.106.0 Bucket:

1. A bucket with one, two or four cards lands mid-surface instead of in the top-left
   corner. BBP-12 (#566) fixed the tile grid's own tracks and left the box that places
   the grid alone.
2. The header's controls are a raw `<select>` and a loose `flex-wrap` row directly under
   the description: no surface, no boundary, and a native control beside the product's
   own button vocabulary.

The first cause is measured, not inferred: `DialogContent` renders `grid` with auto rows
and no `align-content` in all three of its branches (`dialog.tsx:296/:360/:381`). At a
fixed height the CSS default `align-content: normal` resolves to `stretch`, so the header
row absorbs the free space and the tile row — already correct after BBP-12 — starts
halfway down. The second is a vocabulary gap: 11 files in `components/` use a raw
`<select>` and `appearance-none` appears nowhere, so there is no styled-select precedent
to copy.

## Solution

The modal is one surface with three bands on one alignment: **title block**, **control
band** on its own tinted surface, then the tile grid starting at the top-left corner and
filling left to right, row by row, at any card count and any window width. The band
scrolls away with the title (it is not sticky); the claim holds at scroll-top.

Measured at `14265e60`: `components/` holds 18 `<DialogContent>` call sites, 10 carry
`max-h-` (where `align-content` is a no-op), and exactly 3 pass `fullscreenOnMobile`,
which renders through the always-`h-[100dvh]` compact branch: `card-gallery.tsx:248`,
`settings/preset-manager-shell.tsx:40`, `creation/create-card-shared.tsx:83`. `mt-auto`
has zero matches in `components/`, so nothing depends on the stretch.

The order control stays a native `<select>`: it is the platform's screen-reader and
keyboard baseline, a pin asserts exactly one labelled header select, and a future
`base-select` stylesheet can theme the open list without a rewrite. It is *presented* as
a product control instead — the outline Button's own perimeter, `min-h-11`, and a
chevron behind `appearance-none` — so it reads as the same family as the Check button.

## Scope Table

| Scope | Outcome | Type | Depends on |
|---|---|---|---|
| S1 dialog primitive | `content-start` on the three `DialogContent` grids; fixed-height surfaces pack rows at the top | feature | — |
| S2 control band | both controls in one `role="group"` band on `SECTION_SURFACE`, one alignment, one density | feature | S1 |
| S3 painted select | the native select wears the outline Button's perimeter, `min-h-11`, decorative chevron, label kept | feature | S2 |
| S4 merged caption | one `TEXT_META` block: the chosen hint verbatim, then `triageRunLine` verbatim, clamped with full text in `title` | feature | S2 |
| S5 seam + pin | `bucket-gallery-header.tsx` owns title + band; a rendered-tree pin fails if the check leaves the band | test | S2, S3, S4 |
| S6 features entry | `FEATURES.md` states what the Bucket surface now is | docs | S1–S5 |

## IN scope

### S1 — the dialog primitive stops centring auto rows
`content-start` (align-content: start) on the three `DialogContent` grids, so every
fixed-height surface packs its rows at the top. Caller-scoping was rejected: it leaves the
next fixed-height dialog with the defect this card exists to fix.

### S2 — one control band instead of two loose stacks
Both controls in a single `role="group" aria-label="Bucket controls"` band composing
`SECTION_SURFACE` (`components/disclosure.tsx:22`, `rounded-lg border bg-muted/20`),
`items-end`, wrap kept for narrow modals. The band renders only when the pile has
something to control: the existing `sortable && !empty` gate stays, so an empty Bucket
shows no disabled Check and no Sort over nothing, and its empty note sits directly under
the title block.

### S3 — the order control is painted, still native
The `<select>` keeps its `<label>` and its four options; it composes the outline Button's
perimeter class set as one shared constant (`CONTROL_PERIMETER`, exported from
`components/ui/button.tsx`, which the outline variant also uses), gains `min-h-11`,
`appearance-none` and a decorative `ChevronDown` (`aria-hidden`, `pointer-events-none`,
inside a `relative` wrapper). Focus ring and hover match the Check button beside it.

### S4 — one merged caption under the band
One `TEXT_META` block in a reserved two-line height (`min-h-8`) holds two segments
verbatim: the chosen order's `hint`, then `triageRunLine(run)`, separated by a real dash
text node so a screen reader hears a boundary. `line-clamp-2` (never sharing a class list
with `block`) plus the full sentence in `title` keeps the value order's 111-character hint
inside the block. The check's states are a constraint, not a rewrite: Check stays
`disabled` while `running`, its label stays `triageButtonLabel(run)`, and the run line is
never paraphrased — a failed check must never look like a clean one.

### S5 — a named seam, and one structural pin
`components/board/bucket-gallery-header.tsx` owns the title block plus the band (title,
description, sort, check, caption), following the `bucket-check-control.tsx:15-20`
precedent, because `card-gallery.tsx` was 379 of 400 lines. The new pin lives in
`tests/bucket-gallery-toolbar.test.mjs` (fixture shared through
`tests/helpers/bucket-gallery.mjs`), asks the rendered tree, and fails if the check leaves
the band or the labelled select stops being in the header.

### S6 — FEATURES.md states what the surface now is
The Bucket entry records top-aligned tiles, the band, and that it scrolls with the title,
in the same commit.

## Out of scope

- A shared `Select` primitive — this is its first consumer; the third earns it.
- A listbox / popover replacement for the native select — behaviour and a11y regression risk.
- `base-select` theming of the open list — a later, additive change.
- A sticky band, or moving the band outside the scrolling element — a separate card.
- Any change to ordering, the check's RPC, the run line's wording, or the tile content.
- Re-litigating the column ladder or the 80% sizing that BBP-12 settled.

## Alternatives

| Alternative | Why it lost |
|---|---|
| A spacer or `mt-auto`/negative margin inside the gallery | The card forbids papering over it; the stretch comes from the surface, and `mt-auto` has zero consumers, so nothing needed the behaviour. |
| A caller-scoped `content-start` string on the gallery | Same one string (className reaches all three branches), but it leaves the next fixed-height dialog with the defect and costs an edit to the pin that asserts the literal caller className. |
| `role="toolbar"` for the band | A toolbar role promises arrow-key roving between controls, and this band has two tab stops and no roving implementation; `role="group"` states the grouping without promising navigation. |
| A segmented button group, or `ViewToggle`'s icon group, for the order | Four orders with sentences, not toggles, and the chosen one has to read as a sentence plus a hint; a segmented group also costs four tab stops instead of one. |
| A new `Select` primitive wrapping the native control | One consumer. The repo's rule is the third consumer earns the abstraction; the perimeter token is the shared part today. |
| Per-control captions (the shipped shape) | Two stacks of unequal height (hint 47–111 characters against a run line of 66–122) leave the two 44px controls ~10px apart under any single alignment; one caption makes the row control-only. |

## Dangers

- **D1 — a green suite proves no geometry.** Both pin files assert class strings and tree
  shape. Position must be checked live at one and twenty cards, above and below `md`.
- **D2 — the compact branch has three callers.** The primitive change lands on
  `h-[100dvh]` for `preset-manager-shell` and `create-card-shared` too, wherever their
  content is shorter than the viewport; both need a live narrow-window check.
- **D3 — file budget.** `card-gallery.tsx` is 379 of 400 lines and `dialog.tsx` sits at
  its recorded 541; the seam in S5 is the answer, never compression.
- **D4 — the select's paint.** `bg-transparent` over the tinted band must read as the
  outline Button; a hover state that reads as a different family would defeat S3.
- **D5 — FEATURES.md already claims "top-aligned".** The sentence was measured at the
  wrong box; S6 makes the claim true rather than delete it.
- **D6 — the caption can grow.** `min-h-8` reserves two lines; a very long failed-check
  message is clamped, with the full sentence available in `title` only.

## Unanswered questions

- **Is the band supposed to stay visible while a twenty-card Bucket scrolls?** Decided no
  for this card (it scrolls with the title, matching the shipped behaviour); making it
  sticky is a separate card with its own geometry check.
- **Does a third non-button control need `CONTROL_PERIMETER`?** Not yet; that is the point
  at which a `Select` primitive becomes cheaper than the token.
- **Can the placement be asserted in a browser here?** Not on this host — no browser or
  driver is installed — so the live one-card/twenty-card pass is owed to the owner.

## Assumptions (resolved, selected_by: llm)

- **Merged caption, not per-control captions.** The band holds control-only stacks, which
  is why one alignment is possible. Per-control captions would separate the select and the
  Check button by half a caption.
- **Base class rather than caller string.** See Alternatives.
- **`role="group"`, not `role="toolbar"`.** See Alternatives.
- **No screenshot in the workspace.** The before is reconstructed from the cascade and the
  owner's text; the live pass below is the only proof of geometry.

## Definition of Done

- [ ] At one card and at twenty, the first tile sits at the top-left corner of the surface,
      in a wide (> `md`) and a narrow (`< md`, compact fullscreen) window.
- [ ] `preset-manager-shell` and `create-card-shared` were opened at a narrow window and
      their content still starts at the top; the PR says they were looked at.
- [ ] The header reads as title block, then a band; both controls are one family, one
      alignment, one density; the band scrolls with the title.
- [ ] The sort control is still a labelled `<select>`: keyboard, screen reader and its four
      options behave exactly as before.
- [ ] The check's four run states still read as before (`triageRunLine` verbatim), and Check
      is disabled while running.
- [ ] An empty Bucket renders no band, and its empty note sits under the title.
- [ ] `FEATURES.md` describes the Bucket surface as it now is.
- [ ] `npm run typecheck`, `npm run test:bucket`, `npm run test:kanban-layout`,
      `npm run test:source-budgets`, `npm run lint` and `quality:shape` are green.

## Acceptance Criteria

| # | Given / when / then |
|---|---|
| AC1 | Given a Bucket with one card, when the modal opens in a window ≥ 768px, then the tile's top edge is the first row under the band, not the middle of the surface. |
| AC2 | Given a Bucket with one card, when the modal opens in a window < 768px (the compact fullscreen branch, `h-[100dvh]`), then the tile's top edge is the first row under the band, not the middle. |
| AC3 | Given a Bucket with twenty cards, when the modal opens at any width, then tiles fill left to right and wrap, with the first tile still at the top-left at scroll-top. |
| AC4 | Given the Bucket header at scroll-top, then the order select and the Check button are children of one `role="group"` band, and one merged caption under them carries the hint followed by the run line. |
| AC5 | Given the order control, when it is reached by keyboard, then it is one tab stop, its `<label>` reads "Sort", and the four orders still change the tile order in place without moving a tile. |
| AC6 | Given a Bucket with no cards, when the modal opens, then no band renders and the empty note sits directly under the title block. |
| AC7 | Given a hill pile, when its gallery opens, then it still has no order control, no caption band, and no reason lines. |
| AC8 | Given a change to the header shape, when the new pin runs, then it fails if the check leaves the band or the labelled select stops being in the header. |
