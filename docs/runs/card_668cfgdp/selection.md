# Selection receipt

selected_by: llm
review_mode: Auto (selection in no_human_wait)

## Candidate pool
- [bug] Empty Bucket dialog renders a bare muted paragraph mid-dialog with no affordance
  (card-gallery.tsx:296 empty state; copy from bucketGalleryCopy, card-gallery.tsx:313)

## Decision
One candidate, one workflow. No group, no remainder to route.

## Assumptions resolved
- The empty state is shared with the hill piles, so the action must be optional
  (prop-driven) — an empty hill pile must not render a dead button.
- The composer already exists (components/creation/create-build-dialog.tsx, mounted
  by components/panels/build-panel-dialogs.tsx); the fix wires an existing action,
  it does not build one.
- `emptyText` stays as-is: the sentence is honest about the mechanism.
