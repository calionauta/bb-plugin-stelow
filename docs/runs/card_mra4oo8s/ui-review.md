# UI review — Bucket gallery: tile placement and header control band

Task: `ui-review` (verification, `ui_scope_present`). Reviewed the working tree of
`fix/bucket-gallery-toolbar` against base `14265e60`, not the description of it.

**Verdict: ship-blocking problem of the card is fixed; one P1 alignment defect and
three P2 nits remain in the new header.** Placement (AC1), keyboard/screen-reader
behaviour (AC3) and FEATURES.md (AC4) pass. AC2 ("one alignment") does not hold as
implemented — see F1.

## Method and what I could not measure

| Reviewed | How |
|---|---|
| Rendered tree of the gallery (band, caption, controls) | `tests/helpers/bucket-gallery.mjs` → `renderGallery()`, read the tree directly, not grep |
| Placement claim, both axes | CSS reasoning over `dialog.tsx` branches + `bucket-topology` pins, re-run green |
| Design-vocabulary compliance | `card-design-tokens`, `card-surface-consistency`, `card-information-hierarchy` re-run: 49 tests, 0 fail |
| Blast radius of the shared `DialogContent` change | every `DialogContent` consumer with a fixed height, a flex override, or a stretch-dependent child |
| Contrast, dark mode, forced colours | **not measured** — the colour tokens (`--muted-foreground`, `--input`) are injected by the host app, not in this repo, and there is no browser/driver on this host. No new pairing was introduced (`TEXT_META` on `SECTION_SURFACE`, `text-foreground` on `bg-muted/20`), so this is a precedent-following risk, not a new one |

## Acceptance criteria

| AC | Verdict | Evidence |
|---|---|---|
| First tile top-left at 1 and 20 cards, wide and narrow | **pass (structural)** | The element doing the placement was the `DialogContent` grid itself, and that is the one changed: `content-start` on all three branches — `CompactFullscreenContent` `h-[100dvh]` (dialog.tsx:296), the compact drawer (dialog.tsx:360), and the desktop branch via `cn("content-start", className)` (dialog.tsx:382) — so `grid-cols-[minmax(0,1fr)]` no longer lets auto rows `stretch` to fill a pinned height. Narrow window goes through the fullscreen branch, wide through the desktop one: both covered. The gallery's own `className` also names it (`card-gallery.tsx:175`), so the fix does not depend on which branch renders. No spacer and no negative margin (`mt-2` on the band is plain spacing; `-translate-y-1/2` is the chevron's centring). Not eyeballed: no browser here |
| Header reads as a toolbar, both controls one family | **partial** | One band (`role="group"`, `SECTION_SURFACE`, `p-2`), both controls inside, select painted with the outline `Button`'s own `CONTROL_PERIMETER` token — the family is literally shared code, not re-spelled (F4). But the two controls are not on one alignment: F1 |
| Keyboard/SR of the sort control unchanged or better | **pass** | Still a native `<select>` inside `<label>` with visible text "Sort" (label not lost), decorative chevron `aria-hidden` + `pointer-events-none`, `focus-visible:ring-1 focus-visible:ring-ring` matching the Button, `role="group"` rather than `role="toolbar"` (no promised roving), tab order sort → check, both 44px. One erosion outside the control: F3 |
| FEATURES.md updated | **pass** | Diff states `content-start` on all three branches and the top-left claim, the control band on `SECTION_SURFACE`, the painted select, and moves "gallery header" → "control band". Wording matches the code I read |

## Findings

### F1 — P1 (major): the band's two controls are 10px out of alignment

`components/board/bucket-gallery-header.tsx:70,115` + `components/board/bucket-check-control.tsx:36`

The band is `flex items-center`. Its two children are not the same height:

- the sort child is a `flex flex-col gap-1` label block: `text-xs` line (16px) + 4px
  gap + `h-11` select (44px) = **64px**;
- the check child is a `Button` with `min-h-11` **44px** and no caption of its own.

`items-center` aligns each item's *centre* to the 64px line box, so the button spans
y=10..54 while the select spans y=20..64: the check reads ~10px higher than the
control beside it, at a quarter of a 44px control's height. This is the same class of
defect the card opened on ("no alignment, no density"), reduced but not removed — and
the button is not baseline-aligned to the select either, because one of the two
carries a caption above it and the other does not.

Fix, one class: `items-end` on the band (aligns the control boxes' bottoms, keeps the
single density). Alternative, if the caption is meant to sit above the row:
`aria-hidden` the in-band "Sort" word into a visually hidden span and give it no line
box — but visible labels are worth more than a tidy flexbox, so `items-end` first.

Not asserted by any test: `bucket-gallery-toolbar` pins topology, and a class list
cannot pin layout. Whoever fixes it should also decide whether `items-end` deserves
the same kind of pin the grid got in `bucket-topology`.

### F2 — P2 (minor): the "reserved box" the caption claims does not exist

`components/board/bucket-gallery-header.tsx:75`

`line-clamp-2` clamps; it does not reserve. The hints run from 50 to ~200 characters
(`lib/bucket-order.mjs:42-57`) and the run line can carry a `Check failed: <message>`.
At a width where one hint is one line and another is two, the caption changes height
and the tiles move by a line — the opposite of the docstring's "changing the order
never moves a card". Either add `min-h-8` (two `text-xs` lines) or drop the claim.

### F3 — P2 (minor): the merged caption has no word boundary for a screen reader

`components/board/bucket-gallery-header.tsx:75-79`

The three spans are adjacent (`<span>{hint}</span><span aria-hidden>·</span><span>
{runLine}</span>`): JSX drops the whitespace-only text between them, and the only
separator is `aria-hidden`, so it is removed from the accessibility tree. A screen
reader reads "…the board keeps.Not checked yet — …". Measured from the rendered tree,
where the helper's space-joining (which masks it) is why the test passes: this is the
one place the test cannot see what a reader gets. Fix: `{" "}` on either side of the
hidden dash, or drop `aria-hidden` and keep the dash as text.

### F4 — observation (no action): the family construction is the right one

`CONTROL_PERIMETER` exported from `components/ui/button.tsx:16` and composed by both
`outline` and the painted select is the correct answer to "same family": one token,
two consumers, no re-spelling, and `card-design-tokens` ("a shared name is imported,
never redefined locally") stays green. `h-11` + `text-sm font-medium` + `rounded-md`
match the Button, and both are 44px touch targets with `cursor-pointer`. This is why
AC2's *look* passes while its *alignment* does not.

### F5 — observation (deliberate, accepted): the band scrolls away

The band lives inside `DialogContent`'s scroll container, so a 20-card bucket scrolls
its controls off the top. Documented as a decision ("the band scrolls away with the
title"). Worth naming in the PR as a known cost; `sticky top-0` on the header is the
obvious upgrade if it annoys anyone, and it costs the header a background.

## Blast radius of the shared `DialogContent` change (reviewed, not a finding)

`content-start` lands in a primitive every dialog uses, so it was checked against
consumers, not just the gallery:

- content-height dialogs (github issues, create-card, research details, commit diff,
  stage reference, preset manager/shell, about panel): unaffected — with no pinned
  height the grid is already content-sized, so there is no free space to distribute;
- `artifact-viewer-dialog` overrides `display` to `flex` — `content-start` is inert
  for a non-wrapping flex column;
- no consumer found with `h-full`/`self-stretch` children relying on row stretch;
- the desktop branch prefixes via `cn("content-start", className)`, so a future dialog
  that *needs* stretch can still opt back in;
- every dialog-consumer test passes (per `verification/tests.json`), and the three
  branches are pinned by the new `bucket-topology` case.

## Scores (ui-audit-dimensions)

| Dimension | Score | Why not higher |
|---|---|---|
| Accessibility | **3 / 4** — WCAG AA mostly met | F3 (caption reads as one run-on word); F2's clamped text is reached only by `title` on hover — keyboard and touch users cannot read a truncated failed-check message. Labels, roles, focus ring, touch targets, tab order are all correct |
| Design quality | **3 / 4** | F1 (10px misalignment inside what the card called a toolbar); F2 (caption box not reserved, so the tiles can shift). Surface, tokens, density, and hierarchy above the band are consistent with the card's own vocabulary |

## What is genuinely better than before, verified

- The vertical placement is fixed at the element that owns it, in all three branches,
  and the old `<select className="…border bg-background…">` + loose `flex-wrap
  items-start gap-4` header is gone.
- One caption replaced two of unequal length; the check's run line no longer stacks
  under its button.
- The empty Bucket keeps no band (no phantom Sort over no cards) — pinned.
- Header extraction: `card-gallery.tsx` lost 79 lines and the header found its own
  file, so the gallery is body-only now.

## Recommended before merge

1. F1 — `items-end` on the band (one class); re-read the band at 1280px and 390px.
2. F2 — `min-h-8` on the caption, or delete the claim from the docstring.
3. F3 — a real space around the separator.

Nothing here blocks behaviour, tests, or the placement claim; all three are one-line
edits in `bucket-gallery-header.tsx`.
