---
stage: audit
task: audit-receipt
card: card_668cfgdp
workflow: card_668cfgdp
verified_at: 2026-12-09
verdict: pass
---

# Audit — the Bucket's empty state is composed and offers one way out

This is the host receipt for `card_668cfgdp`, the card filed after using 0.106.0:
an empty Bucket opened an 80dvh dialog that held one muted sentence and nothing
to click. The change composes the empty state (icon, headline, the existing
mechanism line, one optional action) and gives the Build Bucket's action a
parked-composer exit, while hill piles and the composer-mounted gallery render
the same block with no action.

## Acceptance criteria

| Ticket line | Status | Evidence |
|---|---|---|
| An empty Bucket at 80dvh shows a composed empty state starting at the top of the dialog | met (structural + rendered tree) | `components/board/card-gallery.tsx:187` passes `content-start overflow-y-auto md:h-[80dvh] md:w-[80vw] md:max-w-[80vw]`; `DialogContent` merges the caller class last in both shells; `components/board/gallery-empty.tsx` is the first child of the body row. The rendered-tree probe in `verification/ui-review.md` shows the block's node order. The live 80dvh render is not observed (no browser driver on this host) and is recorded as documented gap #1. |
| The action is one primary affordance | met | `gallery-empty.tsx` renders a single `ui/Button` (`min-h-11 cursor-pointer`) only under `action ? … : null`; test 2 pins exactly one button and one call. |
| The action opens the composer | met (mechanism pinned) | `createFromEmpty` closes the gallery, then runs the host's `openParkedCreate` (`components/panels/build-panel.tsx`), which opens `CreateBuildDialog` with `defaultStartImmediately={false}`. Path pinned by tests 3 and 4. |
| From there a created card appears in the Bucket | met (mechanism pinned) | The parked default survives `resetOnOpen`, so the created card goes to the existing inbox the gallery reads. Not observed in a browser; recorded as documented gap #1. |
| An empty hill pile renders the state with no action | met | `components/board/hill-board.tsx` calls `CardGalleryDialog` with no action; `track-panel.tsx` and the composer-mounted copy call `useBucketGallery` with two arguments. Only `build-header-actions.tsx` supplies `createAction`. |
| A test pins no action when the host passes none | met | `tests/bucket-gallery-empty.test.mjs` test 1, red-proofed by removing the conditional and observing exactly that test fail. |
| `emptyText` stays honest | met | `bucketGalleryCopy.emptyText` is unchanged; the sentence is the same claim inside a composed block. |
| Documentation updates with the change | met | `FEATURES.md` is in the branch diff; `scripts/source-debt.json` and its baseline test are lowered with the extracted helper. |

## Verification

Verified at the card's own checkout, on the reconciled tree that merges cleanly
with `origin/master` (`git merge-tree --write-tree HEAD origin/master` exits 0).
The verification report on disk was written before the reconcile and records
`status: fail` against a head (`b2c37703`) that no longer exists; it is
superseded by this audit, which re-ran every gate at the branch tip. The
execution critique in `runs/exec_yh5amldj/audit/report.md` carries the full
11-criterion review, the gap registry and the decision.

The four documented limits are: no browser render of the 80dvh dialog and the
created card, the gallery-to-composer focus hand-off unobserved, the new block's
contrast unmeasured (CSS variables absent from this checkout), and the owed
`components/ui/empty-state.tsx` extraction. None is high or critical; none
escalates. The three fixed findings are the post-#570 merge conflict, the
duplicated `content-start` anchor, and the accessible-description regression on
the compact shell (the description is `sr-only`, not unmounted).

## Tests

Host-run command: `npm test` — recorded by `bb stelow verify --tests` from this
checkout at this HEAD, exit 0. Tally from the run log: 1839 tests, 1839 pass,
0 fail, 0 `^not ok`.

Supporting gates, all exit 0 on the same tree:

| Gate | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | exit 0, no diagnostics |
| Bucket bands + new pins | `npm run test:bucket` | exit 0; the new file passes 4/4 and the toolbar file from master passes against this `card-gallery.tsx` |
| Source shape + lint baseline | `npm run quality:shape` | exit 0; 39 inherited lint findings, no new ones |
| Security scan | `bb stelow scan --report .stelow/2026-12-08/sw-card_668cfgdp/verification/security-scan.json` | PASS, 0 findings; `npm audit` clean for the production and full trees |

The new pins are `tests/bucket-gallery-empty.test.mjs` (4 tests: no action
without a host, exactly one action and one call with a host, the prop reaches
the dialog, the composer reset keeps the parked default). The no-action pin and
the prop pin were each red-proofed by mutation; the reset pin was red-proofed by
forcing `setStartImmediately(true)`.

## Git evidence

- Git root: /home/deploy/repos/bb-plugin-stelow
- HEAD: 3ebb11e3641419a0230f44f2993f12315250d20b
- Branch: fix/bucket-empty-state (the audit checkout); the same commit is the tip of fix/bucket-empty-state-action, pushed to origin
- Base: origin/master 91941e86 (0.106.1), which contains the sibling #570 gallery work
- Top commit: `fix: reconcile the empty state with the extracted gallery header`, on top of the feature commit and the advisory patch

The host samples the Git root and HEAD again at completion; this receipt names
the identity the gates ran against. The audit bundle under `docs/runs/card_668cfgdp/`
is exported by `done` and committed with the same checkout.

## Execution context

- Checkout written to: /home/deploy/repos/bb-plugin-stelow
- All writes for this audit pass (the fresh `npm ci`, the host test run, the
  scan report, this receipt and the critique) happened inside
  /home/deploy/repos/bb-plugin-stelow. No file outside it was modified.
- The implementation was authored earlier in the linked worktree
  /home/deploy/tmp/bco-empty-state (branch `fix/bucket-empty-state-action`),
  which is a worktree of this same repository; its three commits are present at
  the HEAD recorded above. The audit pass did not write there.

## Decision

Close the cycle at audit: the acceptance lines that can be evidenced here hold,
the four limits are documented with owners and expiry dates, and no gap
escalates. The card's work is complete on `fix/bucket-empty-state-action`; it is
ready for review and merge through the repository's normal branch-and-PR flow.
