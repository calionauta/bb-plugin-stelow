# Setup recon — Bucket gallery surface

Origin: own recon (the native `stelow-setup-recon` run stalled; its child thread
`thr_ksmfvjgkij` stayed `pending` with no output for 30+ minutes and the run was
cancelled). Recon receipt: `context/recon-receipt.json` (method cymbal, nothing missing).

## Workspace
Base: `origin/master` @ `14265e60` (release 0.106.0) in branch `fix/bucket-gallery-toolbar`.
The card report is written against that tree; the checkout was on
`feat/research-multi-strategy`, two commits behind, where neither reported symptom exists.

## Files in scope
- `components/board/card-gallery.tsx` (379 lines) — dialog, header, sort control, tiles.
- `components/board/bucket-check-control.tsx` (94) — the Check button + run line.
- `components/ui/dialog.tsx` — `DialogContent`: `grid grid-cols-[minmax(0,1fr)] gap-4`;
  desktop branch `md:`-sized by the caller, compact branch `FullscreenContent` grid with
  `h-[100dvh]`. Both merge the caller's `className` last.
- `lib/design-tokens.ts` — `TEXT_STATE / TEXT_TAB / TEXT_SECTION / TEXT_BODY / TEXT_META`.
- `components/ui/button.tsx` — variants (`outline`, `ghost`), `min-h-11` touch rule.

## Root causes
1. Vertical placement: `DialogContent` is a CSS grid with **auto rows** and no
   `align-content`; at a fixed height the default `stretch` grows each auto row to share
   the free space, so the tile row begins at the midpoint. Not an ancestor: the dialog
   element itself. Two rows -> tiles start at ~50% of the surface.
2. Header: `BucketSortControl` renders a bare `<select className="h-11 … border bg-background">`
   and the pair sits in `flex flex-wrap items-start gap-4` directly under
   `DialogDescription`; no surface, no shared control family.

## Invariants to preserve
- One header `<select>` with its `<label>` ("Sort") and a hint `<p>` that changes with the
  choice — `tests/bucket-order-modal.test.mjs` asserts all three, plus that a hill pile
  (`sortable: false`) renders no select and no `<p>`.
- `tests/bucket-topology.test.mjs` pins the modal's `md:h-[80dvh] md:w-[80vw] md:max-w-[80vw]`,
  internal scroll, the tile column ladder, and `doesNotMatch /auto-fit|auto-fill|grid-template-columns/`.
- No second namer in the gallery (`heuristicDisplayName|validateCardName` absent).
- File budget 400 lines (379 used), function budget 50, pre-commit `quality:shape`.
- Touch: `min-h-11` on interactive controls; native control keeps its cursor-pointer.

## Design vocabulary available
`Button` (outline/ghost, `border-input`, `hover:bg-state-hover`, `CONTROL_HOVER_TRANSITION`),
`Card` (`rounded-lg border bg-card`), board surface tone `rounded-lg border bg-muted/20`,
`role="group" aria-label` precedent in `board-view-toggle.tsx`. There is no Select
primitive in `components/ui/`; four other components use a styled native `<select>`.

## Commands
`npm run typecheck` · `npm run test:bucket` · `npm run test:kanban-layout` ·
`npm run test:source-budgets` · `npm run lint` · `npm run quality:shape` · `npm test` (CI gate).
