---
stage: context
task: context-synthesis
recipe: strategic-context
skill: stelow-workflow-orchestrator
workflow_id: card_668cfgdp
generated_at: 2026-12-08T16:42:39Z
workspace: /home/deploy/repos/bb-plugin-stelow
commit: 14265e60 (package.json 0.106.0, branch fix/bucket-gallery-toolbar)
inputs:
  - strategic/context-analysis.md (4,256 words, Variant 1 adapted in-domain, 4 methodologies × 3 horizons)
intent: bugfix
appetite: Lean
review_mode: Auto
human_boundary: none
workspace_state: >
  Working tree DIRTY at synthesis time (11 entries). Another thread on this same branch has
  inflight edits that already change this card's surface: `content-start` added to every
  `DialogContent` branch (`components/ui/dialog.tsx`, 3 hunks) and to the gallery's own
  className (`card-gallery.tsx:175`), the header extracted to
  `components/board/bucket-gallery-header.tsx`, a new shared test helper
  `tests/helpers/bucket-gallery.mjs`, a new `tests/bucket-gallery-toolbar.test.mjs`, and a
  rewritten `FEATURES.md` Bucket entry. Every measurement below was read from the live tree
  and re-checked against `git show HEAD:` where the two differ.
verification: no render. The anchor claim is derived from classes; nothing here was
  observed in a running plugin.
---

# Context synthesis — the empty Bucket: what survived re-measurement

Consolidates [`context-analysis.md`](./context-analysis.md) into ranked decisions, and
re-executes its load-bearing measurements against the checkout. Two of the analysis's
claims are **corrected** (§2), one whole half of its recommendation has been **overtaken by
a parallel thread** (§1.1), and one wiring fact it got wrong changes the cheapest
implementation (§3).

---

## 1. Executive summary

1. **One of the two halves of this card is already being built by someone else, on this
   branch.** The analysis's recommendation #1 — "anchor on the gallery's own `DialogContent`
   className beside `md:h-[80dvh]`" — is present in the working tree today
   (`card-gallery.tsx:175`, `className="content-start overflow-y-auto md:h-[80dvh] …"`),
   landed by the sibling thread as a side effect of "the tiles sit in the top-left corner".
   So the card's *anchor* claim is not work to schedule; it is a **claim to verify** before
   this card spends anything on it. What is genuinely unbuilt is the composition and the
   exit.
2. **The centring diagnosis survives re-measurement.** `DialogContent`'s base className still
   carries no `items-center`/`place-*` (`dialog.tsx:381` at HEAD and live); the empty branch
   is still the one-line `<p>` (`card-gallery.tsx:296` HEAD → `:222` live); the 80dvh class
   is still the gallery's (`:248-249` HEAD → `:175` live). The cause — `align-content:
   normal`→`stretch` over two implicit `auto` rows in a fixed-height grid — is intact, and
   `23a7c93e` (#566) is still the commit that gave the box a floor the sentence never had.
3. **The invariant the ticket demands is exactly as binding as stated, for a reason the
   ticket only implies.** The gallery node is built in *four* places (`build-panel.tsx:125`,
   `track-panel.tsx:62` and `:243`, `BucketGalleryButton` at `card-gallery.tsx:279`) and
   mounted twice per build path — header trigger *and* `create-build-dialog.tsx:144`, behind
   "View Bucket". A baked-in button is dead in the composer mount by construction, because
   the composer's copy is a *different instance*, built by the controller that owns
   `createOpen`. The prop is not defensive style; it is the only shape that survives.
4. **New: the create verb already sits in the same props object as the trigger.** Every host
   header renders the trigger three lines below its own create button:
   `build-header-actions.tsx:34` passes `props.onNewIssue` (= `build-panel.tsx:188`
   `dialogs.openCreate`) and `track-panel-view.tsx:122` passes `props.onNewTrack`
   (= `track-panel.tsx:202` `openCreate`). Both open the same `CreateBuildDialog`
   (`track-panel-dialogs.tsx:65`). No panel-level wiring is needed; the value is in scope.
5. **New: the close must be owned by the hook, not by the panel.** `useBucketGallery` holds
   `setOpen`; its `openCard` already does `setOpen(false)` then navigates
   (`card-gallery.tsx:254-257` live; `:328-331` HEAD). A caller cannot close a dialog it does
   not own, so an `onCreate` that only opens the composer stacks two overlays and the button
   looks inert — the phantom-affordance failure by a second route. `useBucketGallery(cards,
   onOpenCard, onCreate?)` with `function create() { setOpen(false); onCreate(); }` is the
   cheapest correct shape.
6. **Corrected: the empty-state vocabulary is not three drifting spellings, it is two
   consistent ones plus a different family.** `EmptyBuildState`
   (`build-panel-view.tsx:92-114`, `p-6`, `h2`+`p`+`Button`+link) and `inbox-panel.tsx:256-259`
   (`p-8`, `h2`+`p`, no action) are both *cold-start* shells and differ only in padding and
   whether an exit exists. `strategy-picker.tsx:59`'s `StrategyEmptyState` is a **filtered**
   empty ("No X match "query"" + Clear search); its cold-start case is a count line
   (`strategy-picker.tsx:49`), not a block. So the gallery would be the **third** cold-start
   site, agreeing rather than diverging — the extraction threshold is met at three, and the
   extraction is cheaper than the analysis thought (one padding to choose, one tag), while
   still being a redesign of a shipped surface under a `fix:` title.
7. **The card is `fix:`-titled and `feat:`-shaped.** A new affordance is what the release
   notes call a feature, and `AGENTS.md` requires the PR title to carry the highest change
   type the branch holds. The sibling thread has already edited the same `FEATURES.md`
   Bucket entry, so the prose change and the title decision belong to whichever card lands
   last, not to both.
8. **The test pin has a home it did not have at analysis time.** The sibling thread extracted
   the shared fixture and stub map to `tests/helpers/bucket-gallery.mjs`, and
   `bucket-order-modal.test.mjs` now loads the real `CardGalleryDialog` through it
   (`:207`, `emptyText` fixture at `:223`). The both-halves pin — action absent without the
   prop, exactly one present with it, one call on click — belongs there, not in a new file.
9. **The branch is shared, and this card's files are the ones being edited.** `card-gallery.tsx`,
   `FEATURES.md`, `package.json` (`test:bucket` script) and `bucket-order-modal.test.mjs` are
   all dirty from the sibling thread right now. Sequence, never rebase over, and re-read
   `git status` immediately before any write to those paths.
10. **Nothing in this card needs the market, a competitor, or a metric.** The analysis is
    right that Variant 2 is inapplicable and that the evidence is `file:line`, commits, and
    enforced tests. The synthesis adds no external claim and makes none.

---

## 2. Re-verification record

Re-executed against this checkout at 16:35–16:42Z, not inherited from the analysis.

| claim | how checked | result |
|---|---|---|
| `DialogContent` centres nothing | `dialog.tsx:381` (HEAD + live) | **reproduces** — no `items-center`/`place-*`; live adds `cn("content-start", className)` in the same prop |
| the empty state is a bare `<p>` | `card-gallery.tsx` HEAD `:296`, live `:222` | **reproduces**, unchanged by the sibling thread |
| the 80dvh class is the gallery's | HEAD `:248-249`, live `:175` | **reproduces** — live now reads `content-start overflow-y-auto md:h-[80dvh] md:w-[80vw] md:max-w-[80vw]` |
| `emptyText` copy is honest and untouched | HEAD `:315`, live `:241` | **reproduces** — "Bucket's empty — new cards land there until their worker starts." |
| `PackageReceive` already available | HEAD `:370`, live `:296` | **reproduces** — used by `BucketGalleryButton` itself |
| `openCard` closes before navigating | HEAD `:328-331`, live `:254-257` | **reproduces** — `setOpen(false)` then `onOpenCard(card)` |
| the node is built in one place | `rg useBucketGallery` | **corrected — four build sites.** `build-panel.tsx:125`, `track-panel.tsx:62`, `track-panel.tsx:243`, `BucketGalleryButton` (`card-gallery.tsx:279`). The analysis's "one node, two mounts" is true per build path, false of the tree |
| the composer mounts a second copy | `create-build-dialog.tsx:144`; node from `build-panel-dialogs.tsx:101` / `track-panel-dialogs.tsx:72` | **reproduces** |
| hill piles mount the dialog with no action | `hill-board.tsx:117` | **reproduces** — `CardGalleryDialog` with no create prop |
| three hand-spelled dashed shells | `rg bg-muted/30` | **corrected to two cold-start shells + one filtered-empty**, see §1.6. `inbox-panel.tsx:257` and `build-panel-view.tsx:94` carry `bg-muted/30`; `strategy-picker.tsx:59-63` is a `div p-4` with no `bg-muted/30` **and is a search-miss, not a cold start** |
| no `components/ui/empty-state` | `ls components/ui \| grep -i empty` | **reproduces** — none |
| the test harness can render the real dialog | `bucket-order-modal.test.mjs:207,223` + `tests/helpers/bucket-gallery.mjs` | **reproduces, and improved** — shared fixture/stub map now exists |
| **new:** the anchor is already in the tree | `rg "content-start" components/board/card-gallery.tsx components/ui/dialog.tsx` | **NEW — `content-start` on all three `DialogContent` branches and on the gallery's own className.** Unowned by this card |

**Perishability.** Items 1 and "the anchor is already in the tree" are the two most likely to
be wrong by the time the next stage reads this. Re-run `git status` and
`rg -n "content-start" components/board/card-gallery.tsx` before quoting either.

---

## 3. Wiring map (the cheapest implementation, as the tree actually is)

| host | builds the node | renders the trigger | has a create verb in scope | should pass it? |
|---|---|---|---|---|
| Build panel header | `build-panel.tsx:125` (also feeds the composer mount) + `BucketGalleryButton`'s own | `build-header-actions.tsx:37` | `props.onNewIssue` = `dialogs.openCreate` (`build-panel.tsx:188`), on the line above | **yes** — the card's acceptance case |
| Track panel header (Research / Explore) | `track-panel.tsx:243` + `BucketGalleryButton`'s own | `track-panel-view.tsx:126` | `props.onNewTrack` = `openCreate` (`track-panel.tsx:202`) → same `CreateBuildDialog` | **shape decides** — see §5.4 |
| Hill piles | — | — | none | **no** — the ticket's "empty hill pile renders no action" |
| Composer's embedded copy | controller that owns `createOpen` | `create-build-dialog.tsx:144` | `openCreate` exists but is the dialog it sits in | **no** — an action here opens itself |

Threading path in all cases: `onCreate?` → `useBucketGallery` (owns `setOpen`, does
close-then-open) → `CardGalleryDialog` → `GalleryBody`. `bucketGalleryCopy` untouched.

---

## 4. Disposition of the analysis's open items

| item | disposition | routed to |
|---|---|---|
| Anchor at the top of the dialog | **Overtaken, not owned.** `content-start` is in the working tree from a sibling thread. Verify by render; do not add a second anchor. If it is proven there, this card's scope shrinks to composition + exit. | `shape` (scope), verification |
| Compose the empty state (icon + headline + honest supporting line) | **Accepted as the card's core.** Reuse `EmptyBuildState`'s vocabulary at the same size steps; `PackageReceive` as the anchor; `emptyText` unchanged. | `shape` |
| One primary affordance, prop-gated | **Accepted, with the ingress corrected** (§1.5): the hook owns the close, so the prop goes in at `useBucketGallery`, not at the button. | `shape` |
| Extract `components/ui/empty-state.tsx` | **Deferred, deliberately.** Threshold met at three cold-start sites (§1.6), but it redesigns a shipped surface under a `fix:` title. This card's contribution is to be the third *agreeing* site. | separate card |
| Give the composer's embedded copy an action | **Rejected** — dead by construction. | — |
| Copy rewrite | **Rejected** — `emptyText` is correct about the mechanism; the missing thing is the exit. | — |
| Render verification of the anchor | **Still owed, by whoever lands the anchor.** No render was run here. | verification |
| PR title / `FEATURES.md` | **Open, and entangled** with the sibling thread's edit to the same entry. | `shape` → release |

---

## 5. Recommended focus for `shape`

1. **Verify the anchor before scoping it.** One render of an empty Bucket at ≥768px, computed
   `align-content` on `DialogContent`. If the sibling thread's `content-start` already puts
   the block at the top, the card loses a work item and gains a regression check — and its
   title stays honest as `fix:`. **This is the decision that most changes the shape.**
2. **Scope to composition + exit, and say so.** The composed block (icon, `h2`, `emptyText`,
   one `Button`), the optional prop, the close-then-open ordering, one test pinning both
   halves, `FEATURES.md`. Nothing else.
3. **Thread the prop through the hook.** `useBucketGallery(cards, onOpenCard, onCreate?)`
   with the close inside it; pass it from `build-header-actions.tsx` where `onNewIssue`
   already is. Anything that puts the close in the panel is a second source of truth for
   `open`.
4. **Name the third host explicitly.** The ticket distinguishes "Bucket" from "hill pile" and
   never mentions the Track panel's Bucket trigger (`track-panel-view.tsx:126`), which has a
   live create verb. Either pass `onNewTrack` (consistent: an empty track Bucket offers its
   track's capture) or state in the spec why not. Silence here is how the next reader
   discovers an inconsistent surface.
5. **Pin both halves in `tests/helpers/bucket-gallery.mjs`'s harness**, asserting structure
   not text: no action element with no prop; exactly one with one; a click calls it once and
   closes first. The absence half is the half that protects the composer mount.
6. **Sequence against the sibling thread, do not merge over it.** Re-read `git status`
   immediately before every commit; `card-gallery.tsx`, `FEATURES.md`, `package.json` and
   `bucket-order-modal.test.mjs` are contested paths on this branch today.

---

## 6. Risks and live disconfirmers

- **The anchor may be someone else's, and theirs may be wrong for other dialogs.** The
  sibling thread applied `content-start` to the **shared** `DialogContent` base
  (`dialog.tsx:381`, `cn("content-start", className)`), which is exactly the global change
  the analysis flagged as the risk. Whether any other dialog depended on stretched rows is
  now their test to write. This card must not "fix" it twice or revert it blind.
- **No render was run.** Every anchoring statement here is class-derived. The difference
  between `content-start` and a wrapper `self-start` is exactly whether the stretched header
  row collapses — `npm run build:reload`, empty Bucket at ≥768px, inspect computed
  `align-content`.
- **The two mounts are different instances, not one node twice.** That is *better* for the
  invariant (the composer's copy cannot inherit the action by accident) and *worse* for a
  test that assumes one instance — the pin must render the component it means to pin.
- **A shared branch means a silent commit collision.** `AGENTS.md` names it; it is live here.
- **Empty-Bucket traffic is unmeasured** (no analytics in this checkout). The honesty argument
  survives without it; the cost argument does not.
- **Over-extraction remains the product risk.** A registry, a context, or a `useEmptyState`
  hook turns a Lean `fix:` into a refactor. The prop is the whole abstraction.

---

## 7. Evidence coverage and limitations

- **Internal code facts** carry `file:line`, read at `14265e60` and re-read in the dirty
  working tree; every load-bearing item is in §2. Nothing external is claimed, so the
  Evidence Policy is satisfied by not making market assertions at all.
- **This document is a synthesis, not new research.** Where it adds value it does so by
  re-measuring (§2, one new fact, two corrections) and by reading the wiring the analysis
  summarised (§1.4–1.5, §3).
- **Inherited limitation:** no render verification, no analytics, and no reconciliation with
  the sibling thread's intent — their reason for touching `content-start` is readable only
  from their diff, not from their card.
- **Only this file was written.** `state.md`, gates and completion state were not touched.

---

## Hand-off (workflow mode)

```
stage          : context
description    : Strategic context. Consolidates the Multi-Method Market Analysis into ranked
                 decisions, re-measures its load-bearing claims, and corrects two of them
                 (empty-state count, node-build sites) while adding two wiring facts
                 (create verb already in host props; close must be owned by the hook).
                 No user ask required: quality=production, review_mode=Auto,
                 human_boundary=none — context:5 takes the full path, and the ask contract
                 exists to avoid guessing the question, not to re-ask an answered one.
status         : done
artifacts      : .stelow/2026-12-08/sw-card_668cfgdp/runs/exec_kvz3wr93/strategic/context.md
inputs         : .stelow/2026-12-08/sw-card_668cfgdp/runs/exec_kvz3wr93/strategic/context-analysis.md
next-candidate : shape
gate           : none
rework-on      : setup
```

**Carried to `shape`, unresolved by design:** whether the anchor is still this card's work
(the sibling thread may have landed it), the Track-panel host decision, and the title type
(`fix:` scope vs `feat:` affordance) — all three are scope, not research, and §5 states the
order that closes them cheapest.
