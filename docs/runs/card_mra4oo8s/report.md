---
stage: verification
task: verification-report
skill: stelow-workflow-testing-execution
quality: production
review_mode: Auto
ui_scope_present: true
product_type: software
status: partial
passed: false
checkout_of_record: /home/deploy/repos/bb-plugin-stelow
branch: fix/bucket-gallery-toolbar
head: 14265e60
base: 14265e60 (working tree uncommitted; no commits ahead of origin/master)
detected_at: 2026-12-08
depends_on: [tests, ui-review]
artifacts:
  - runs/exec_5fj2ir7i/verification/report.md
  - runs/exec_5fj2ir7i/verification/tests.json
  - runs/exec_5fj2ir7i/verification/ui-review.md
---

# Verification report — Bucket gallery: tile placement and the header control band

Card: `sw-card_mra4oo8s` · Run: `exec_5fj2ir7i` · Stage: `verification`

**Verdict: `partial` — do not advance as done.** The card's ship-blocking defect is
fixed and every executable gate is green. One acceptance criterion (AC2, "one
alignment") is not met by the code in this working tree, and it is a one-class fix.
Browser confirmation of the placement claim is still owed by a human.

## Phase ledger (`stelow-workflow-testing-execution`)

Decision tree: interactive UI (dialog, sort select, check button) → P1 applies;
visual interface → P2 applies; existing suite → P3; 5 changed files + 3 new → P4;
P5 below.

| Phase | Result | Basis |
|---|---|---|
| **P1 E2E browser** | **skipped — not runnable here** | No `agent-browser`, playwright, puppeteer, chromium or chrome on PATH or in `node_modules/.bin`. Re-checked, same result as the `tests` gate recorded |
| **P2 UI quality** | **partial — Codebase mode (~80%)** | No browser and no screenshot driver; contrast/dark-mode/forced-colours not measurable (the colour tokens are injected by the host app, not this repo) |
| **P3 Unit tests (impact subset)** | **passed** | `npm run test:bucket` exit 0 (48 + 21 + 11, 0 fail) including the new `tests/bucket-gallery-toolbar.test.mjs`; re-ran `bucket-gallery-toolbar` (3/3) and `bucket-topology` (8/8) myself in this tree |
| **P4 Review (fresh context)** | **passed with findings** | `ui-review.md` reviewed the rendered tree via `tests/helpers/bucket-gallery.mjs`, not the diff prose; the `tests` gate red-proofed the new tests against base `14265e60` in a detached worktree (2 of 3 fail without the fix; both dialog-placement pins fail without `content-start`) |
| **P5 Final checklist** | **partial** | see below — one AC unmet, E2E unverifiable |

## Acceptance criteria

| AC | Verdict | Evidence |
|---|---|---|
| First tile top-left at 1 and 20 cards, wide and narrow | **pass (structural)** | The element doing the vertical placement was `DialogContent`'s own `grid grid-cols-[minmax(0,1fr)]` with auto rows stretching into `md:h-[80dvh]`, and that is the element changed: `content-start` on all three branches (`dialog.tsx:296`, `:360`, `cn("content-start", className)` at `:382`). Narrow window renders the fullscreen branch, wide the desktop one — both covered. The gallery's own `className` names it too (`card-gallery.tsx:175`). No spacer, no negative margin. Not measured in a browser |
| Header reads as a toolbar; both controls one family, one alignment | **partial — family yes, alignment no** | One `role="group"` band on `SECTION_SURFACE`, both controls inside; the select is painted with `CONTROL_PERIMETER` exported from `ui/button.tsx`, i.e. the family is shared code, not a re-spelling. But the two controls sit 10px apart vertically: **F1** |
| Keyboard / screen-reader behaviour of the sort control unchanged or better | **pass, with one erosion** | Native `<select>` inside `<label>` whose visible text is "Sort" (label kept, asserted), decorative chevron `aria-hidden` + `pointer-events-none`, `focus-visible:ring-1 ring-ring` matching the Button, `role="group"` deliberately not `role="toolbar"` (no roving tabindex implemented), tab order sort → check, both 44px. Erosion: **F3** |
| FEATURES.md updated | **pass** | The Bucket entry now states the top-left placement and `content-start` on all three branches, the band on `SECTION_SURFACE`, the painted select, and moves "gallery header" → "control band". Wording matches the code read here |

## Findings (confirmed in this tree, not merely inherited)

### F1 — P1, blocks AC2: the band's two controls are ~10px out of alignment

`components/board/bucket-gallery-header.tsx:70` + `bucket-check-control.tsx:36`

The band is `flex items-center`. Its children are not the same height: the sort child
is a `flex flex-col gap-1` label block — 16px text line + 4px gap + 44px select = **64px**
— and the check child is a `Button` at `min-h-11` = **44px** with no caption of its own.
`items-center` aligns centres, so the select spans y≈20..64 and the button y≈10..54.
This is the same defect class the card opened on ("no alignment, no density"), reduced
but not removed, and no test can see it (a class list does not measure layout).

Fix: `items-end` on the band (aligns the control boxes' bottoms, keeps one density).
Worth a pin only if it can constrain something real; otherwise say in the PR that
layout is eyeballed at 1280px and 390px.

### F2 — P2: the "reserved box" the caption claims does not exist

`bucket-gallery-header.tsx:75` — `line-clamp-2` clamps but does not reserve. Hints run
50–~200 characters and the run line can carry `Check failed: <message>`, so the caption
changes height by a line between orders and the tiles move — the opposite of the
docstring's "changing the order never moves a card". Either `min-h-8` (two `text-xs`
lines) or drop the claim.

### F3 — P2: the merged caption reads as one run-on word to a screen reader

`bucket-gallery-header.tsx:75-79` — the three spans are adjacent and the only separator
is `aria-hidden`, so it leaves the accessibility tree; a reader gets
"…the board keeps.Not checked yet — …". `mx-1.5` is a margin, not a word boundary. The
rendered-tree test joins with spaces itself, which is exactly why it cannot see this.
Fix: `{" "}` around the separator, or keep the dash as text.

### F4 — observation, no action: the family construction is the right one

One `CONTROL_PERIMETER` token, two consumers (outline `Button`, painted select), so
`card-design-tokens` ("a shared name is imported, never redefined locally") stays green.
This is why AC2's *look* passes while its *alignment* does not.

### F5 — accepted cost: the band scrolls away

The band lives inside `DialogContent`'s scroll container, so a 20-card bucket scrolls
its controls off the top. Documented as a decision; `sticky top-0` is the upgrade if it
annoys anyone. Name it in the PR.

## Blast radius of the shared `DialogContent` change — reviewed, not a finding

`content-start` lands in a primitive every dialog uses. Content-height dialogs are
unaffected (no pinned height → no free space to distribute); `artifact-viewer-dialog`
overrides `display: flex`, where `content-start` is inert; no consumer relies on row
stretch; the desktop branch prefixes via `cn(...)` so a future dialog can opt back in;
all dialog-consumer tests pass. Pinned by the new `bucket-topology` case.

## Final checklist

- [x] Unit tests pass (impact subset), including the new toolbar file
- [x] New tests red-proofed against base `14265e60` (2 of 3 toolbar tests, 2 dialog-placement pins)
- [x] UI vocabulary guards green: `card-design-tokens` 14, `card-surface-consistency` 9, `card-information-hierarchy` 7, `inbox-row-layout` 7
- [x] `npm run quality:shape` exit 0; oxlint on the five changed components exit 0; typecheck exit 0
- [x] Reviewed against the card's stated intent, not the diff
- [x] Documentation updated in the same change (`FEATURES.md`)
- [ ] **AC2 "one alignment" — F1 open**
- [ ] **E2E browser confirmation of the placement claim — not runnable here**

## What I did not verify (and who owes it)

- The rendered surface at 1280px and 390px, one card and twenty. The placement claim is
  pinned structurally (all three branches + the gallery's own class); a human look at the
  shipped build is the only evidence for the screenshot case.
- Contrast, dark mode, forced colours of the new pairings (`TEXT_META` on
  `SECTION_SURFACE`, `text-foreground` on `bg-muted/20`). Both follow existing precedent;
  neither is measurable on this host.

## Recommended before merge

1. **F1** — `items-end` on the band (one class), then read the band at 1280px and 390px.
2. **F2** — `min-h-8` on the caption, or delete the "reserved box" claim.
3. **F3** — a real space around the separator.

All three are one-line edits in `bucket-gallery-header.tsx`; none touches behaviour,
tests, or the placement fix. With F1 closed this report becomes `done`.

## Hand-off

```
stage          : verification
description    : Verification. Run full test suite, code review, UI audit, browser testing.
status         : partial
artifacts      : runs/exec_5fj2ir7i/verification/report.md, runs/exec_5fj2ir7i/verification/tests.json, runs/exec_5fj2ir7i/verification/ui-review.md
next-candidate : audit (rework route: execution — F1, then F2/F3)
gate           : none
rework-on      : execution
```
