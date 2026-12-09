---
stage: shape
card: card_668cfgdp
name: bucket-empty-state-is-composed-and-has-an-exit
intent: bugfix
product_type: software
quality: production
appetite: Lean
appetite_fit: fits
exploration_count: 3
exploration_hybrid: true
review_mode: Auto
interface: standard
created_at: 2026-12-08
base: origin/master 14265e60 (0.106.0) — the release the owner reported against
checkout: /home/deploy/tmp/bco-empty-state (branch fix/bucket-empty-state-action)
assumptions_resolved:
  - core_flow: "confirmed — a defect report about the Bucket gallery's zero-card state, filed by the owner against the shipped 0.106.0 build"
  - target_user: "the operator who has just started using the Bucket, at desktop (80dvh dialog) and on a phone (fullscreenOnMobile drawer); one role"
  - copy: "decided — emptyText stays verbatim ('Bucket's empty — new cards land here until their worker starts.'). It is correct about the mechanism; the defect is presentation and a missing exit, not a false claim"
  - anchor_mechanism: "decided from classes, to be proven by render: content-start on the gallery's own DialogContent className. Nothing in DialogContent sets align-content, and a grid's `normal` resolves to `stretch`, so the two implicit auto rows (header, body) split the leftover 80dvh and the sentence rides down. The tiles escape it only because their own <ul> carries content-start, an inner grid"
  - action_owner: "decided — the action is passed IN by the host that can open a composer, never baked into the shared gallery node. A sibling card on this branch has inflight edits to the same file; a baked-in button would also be a phantom inside the composer"
  - composer_copy: "decided — the gallery node mounted inside the composer gets NO action. That mount exists to show a card just parked in the Bucket while the composer is open; an 'open the composer' button there re-opens the dialog it sits in"
  - host_list: "decided — three triggers, three answers: Build header BucketGalleryButton gets onCreate={onNewIssue}; Track panel BucketGalleryButton gets onCreate={onNewTrack} (both open the same CreateBuildDialog); hill piles (hill-board.tsx) get nothing, so the shared default renders no action"
---

# Shaped proposal — the empty Bucket becomes a composed state with one way out

## Problem

`GalleryBody` (`components/board/card-gallery.tsx:296`) returns, for zero cards:

```tsx
<p className="text-sm text-muted-foreground">{emptyText}</p>
```

inside `DialogContent`, whose own className is
`grid w-full max-w-lg grid-cols-[minmax(0,1fr)] … gap-4 … p-6` plus the gallery's
`overflow-y-auto md:h-[80dvh] md:w-[80vw] md:max-w-[80vw]`.

Nothing on that grid sets `align-content`. For a grid container, `normal`
resolves to `stretch`, so the two implicit `auto` rows — the `DialogHeader` row
and the body row — share the leftover height of the fixed 80dvh box. The header
row grows, the body row is pushed down, and one line of text lands near the
middle of an otherwise empty modal. The tiles case is immune only because
`GalleryTiles`' own `<ul>` carries `content-start` — on the inner grid, not on
`DialogContent`.

`md:h-[80dvh]` arrived in `23a7c93e` (#566). That commit fixed the *tiles* case
and removed the floor under the *zero-cards* case; the one-line empty branch is
original and unchanged. So the fix is a class on the dialog grid, not a margin
on the paragraph.

## Problem, continued — what is wrong beyond the geometry

The empty Bucket offers nothing to do. The Bucket is the surface where cards
wait before a worker starts; with zero cards the only useful next action is to
create one, and today that action exists only in the header, behind the reader's
memory of where it was. The dialog is a dead end.

## Solution shape

**3.1 Anchor.** `content-start` on the gallery's own `DialogContent` className.
One class; it binds the body row to the top for both branches and leaves the
tiles' placement where it already was.

**3.2 Compose the empty state, do not invent a component.** The house already
has this block twice: `EmptyBuildState` (`build-panel-view.tsx:92-114`: dashed
border, `bg-muted/30`, `text-center`, `p-6`, `<h2 className="text-sm font-semibold">`,
muted paragraph, one primary `Button`) and `inbox-panel.tsx:256-259` (the same
shell, no action). The gallery becomes the third site that agrees with them. A
shared `ui/empty-state.tsx` is **out of scope** and named as owed: extraction
redesigns two shipped surfaces and does not belong under a `fix:` title.

Shape of the block, anchored at the top:

```
┌────────────────────────────────────────────┐
│ Bucket · Captured, nothing running yet.  × │   DialogHeader
│ ┌────────────────────────────────────────┐ │
│ │            [ PackageReceive ]          │ │   dashed, bg-muted/30, p-6
│ │         Nothing here yet               │ │   h2, text-sm font-semibold
│ │  Bucket's empty — new cards land here  │ │   emptyText, verbatim
│ │      until their worker starts.        │ │
│ │            [ + New issue ]             │ │   primary Button, only when passed
│ └────────────────────────────────────────┘ │
└────────────────────────────────────────────┘
```

Icon: `PackageReceive` — the Bucket's own icon in `BucketGalleryButton`, already
imported in this module. No new import, no illustration asset.

Copy: headline `Nothing here yet`; supporting line = `emptyText`, unchanged.
Action label `New issue` — the same words as the header button that opens the
same composer, so the empty state teaches the control it stands in for.

**3.3 The action is an optional prop, threaded once.**

```
BucketGalleryButton(onCreate?)                    (card-gallery.tsx)
  └ useBucketGallery(cards, onOpenCard, onCreate?) (card-gallery.tsx)
      └ CardGalleryDialog(onCreate?)               (card-gallery.tsx)
          └ GalleryBody(onCreate?)                 (card-gallery.tsx)
              └ GalleryEmpty({ text, onCreate? })   (card-gallery.tsx)
```

- `onCreate` absent → no button is rendered at all. Not disabled: absent.
- `onCreate` present → one primary button; the click closes the gallery, then
  calls `onCreate`. The close happens **inside the hook**, which owns `setOpen`
  — a caller cannot close a dialog it does not own. This mirrors `openCard`,
  which already does `setOpen(false)` then navigates.
- Hosts: `build-header-actions.tsx` passes `props.onNewIssue`;
  `track-panel-view.tsx` passes `props.onNewTrack`. Both already open
  `CreateBuildDialog`. Hill piles pass nothing.
- The node built by `build-panel.tsx:125` / `track-panel.tsx:62,243` (the copy
  mounted inside the composer) passes nothing on purpose — see §5.

## Scope (IN / OUT)

**IN**
- `content-start` on the gallery's `DialogContent`.
- `GalleryEmpty` block (icon, headline, `emptyText`, optional primary action)
  reusing `EmptyBuildState`'s classes and `lib/design-tokens.ts` size steps.
- Optional `onCreate` threaded through the four functions above.
- Wire it at the two Bucket triggers that have a composer (`build-header-actions.tsx`,
  `track-panel-view.tsx`).
- One test pinning: no action element when the host passes none; exactly one
  when it does, and one call on click.
- `FEATURES.md` entry for the Bucket empty state, same commit.

**OUT**
- `components/ui/empty-state.tsx` extraction (owed, separate card; four sites
  should agree first).
- Any change to `emptyText` wording.
- Any change to `ui/dialog.tsx` — the anchor is the gallery's className, not
  every dialog's. A sibling card is editing that file today (§6).
- The hill piles' copy (`"No cards here."` stays).
- Sorting, checking, or triage behaviour in the gallery.

## 5. The two phantoms this shape refuses

1. **A baked-in button.** `useBucketGallery` builds one node that the Build
   panel mounts inside `CreateBuildDialog` (`create-build-dialog.tsx:144`,
   reached from the "View Bucket" check). An "open the composer" button there
   would open the dialog it is already inside. The prop is what makes that
   impossible by construction: the composer-mounted copy receives nothing.
2. **A button for a pile that cannot create.** `hill-board.tsx:117` renders the
   same dialog with `emptyText="No cards here."`. Passing no `onCreate` means no
   button, not a button that does nothing. A phantom affordance is a product bug
   in this repo, not a cosmetic one.

## Dangers

| Risk | Reading | Response |
|---|---|---|
| A sibling card is editing the same file on `fix/bucket-gallery-toolbar` (uncommitted `content-start`, a `bucket-gallery-header.tsx` extraction, `ui/dialog.tsx`, `ui/button.tsx`, two tests) | Its work overlaps §3.1 and the header | This card works in its own worktree from `origin/master`; whichever lands second rebases. If its `content-start` reaches master first, this card's anchor item collapses to "already satisfied" and is verified rather than written. Overlap named in the PR body |
| The `md:h-[80dvh]` geometry is class-derived, not rendered | The report's own instruction: confirm before changing classes | Verify by render (dev build, zero-card Bucket at ≥768px) during execution; if the computed `align-content` says otherwise, the anchor moves to a wrapper and the receipt records it |
| A UI rule with no test is not a rule (repo AGENTS.md) | The "no action when none is passed" half is the rule that decays | The pin ships with the prop, authored from a fresh context, per repo rule |
| `card-design-tokens` / `card-surface-consistency` tests count spellings and sizes | A hand-spelled dashed shell may trip the "a shared name is imported, never redefined" rule | Reuse the existing classes verbatim, `text-sm`/`TEXT_META` only; run `test:rendered-ui` and `test:source-shape` locally |
| `tests/explore-panel-state.test.mjs` stubs `useBucketGallery` as `() => ({…})` | An added **optional** parameter keeps the stub valid; a signature rewrite does not | Third parameter only, no reordering, no required params |

## Acceptance mapping

| Ticket line | Where it lands |
|---|---|
| composed empty state starting at the top at 80dvh | §3.1 + §3.2 (`content-start`, dashed block first child of the body row) |
| one primary action, which opens the composer | §3.3 (`onCreate` → `openCreate`, close-then-open inside the hook) |
| a created card appears in the Bucket | no new data path: the existing composer already writes the inbox the gallery reads |
| an empty hill pile renders no action | §5.2 (prop absent) |
| a test pins no-action-when-none-passed | §4 IN, fresh-context authored |

---

# v2 — revision after the critique (2026-12-08)

Supersedes §7's acceptance reading and narrows §4's host list. Everything not restated
here stands.

## 8.1 The composer's start default becomes a parameter of the reset (critical fix)

The critique reproduced that the composer starts *started*, so the ticket's own
acceptance line ("from there a created card appears in the Bucket") fails:

- `useCreateBuildSubmit` (`create-build-dialog.tsx:70`) `useState(true)`;
- `resetOnOpen()` (`:105-111`) `setStartImmediately(true)`;
- every open runs that reset through `useProjectSeed.openChange` (`use-project-seed.ts:20-26`,
  "every open resets the dialog to started"), so a seeded `useState(false)` is undone on the
  open that matters.

**Human decision: open the composer parked from the empty Bucket.** Mechanism:

1. `useCreateBuildSubmit({ …, defaultStartImmediately = true })` — the default feeds both
   `useState(defaultStartImmediately)` and `setStartImmediately(defaultStartImmediately)`
   inside `resetOnOpen`. The reset can no longer undo the park.
2. `CreateBuildDialogProps.defaultStartImmediately?: boolean`, passed through to the hook.
3. The Build panel owns a `createParked` boolean beside `createOpen`:
   `openCreate(parked = false)` sets it; the header's "New issue" calls `openCreate()`
   (started, unchanged), the gallery's action calls `openCreate(true)` (parked).
4. `BuildPanelDialogs` forwards `defaultStartImmediately={!createParked}`.

Only the ingress from the empty Bucket changes; the composer opened from the header keeps
the shipped behaviour (FEATURES.md:65 stays true).

## 8.2 Copy and size, after the reachable-duplication finding

At zero cards the header stops rendering its `DialogDescription`. Otherwise the reachable
Bucket reads three statements of one fact: "Captured, nothing running yet." /
"Nothing here yet" / emptyText. With the description suppressed, the composed block is the
single statement and `DialogHeader` still carries the title and the close button:

```
Bucket                                    ×
┌──────────────────────────────────────────┐
│              [ PackageReceive ]          │  dashed border, bg-muted/30, p-6, text-center
│             Nothing here yet             │  h2, text-sm font-semibold
│  Bucket's empty — new cards land here    │  emptyText, verbatim
│       until their worker starts.         │
│              [ + New issue ]             │  primary Button, min-h-11 cursor-pointer
└──────────────────────────────────────────┘
```

- Icon: the existing string `name="PackageReceive"` through the shared `<Icon>`,
  `className="h-4 w-4"` — the same vocabulary as the Bucket's header button.
- The action carries `min-h-11` and `cursor-pointer`. The repo's touch-target rule is
  stated and not tested; `EmptyBuildState`'s bare `<Button>` is `h-9`, which is exactly
  the trap this line avoids.
- Button label comes from the host: `createLabel` (default "New issue"), so Research and
  Explore can pass their own words when they adopt the prop.

## 8.3 Hosts, narrowed

| Host | Action passed | Why |
|---|---|---|
| Build header (`build-header-actions.tsx`) | `onCreate={() => openCreate(true)}`, label "New issue" | the ticket's host; opens the same composer the header button opens |
| Build panel's composer-mounted copy (`build-panel.tsx:125`) | none | a phantom inside the composer |
| Hill piles (`hill-board.tsx:117`) | none | the dialog opens only for clusters with ≥1 card; the prop default is the guarantee |
| Research / Explore triggers (`track-panel-view.tsx:126`) | **none in this card** | their composer (`CreateTrackDialog:194`) also starts *started* and has no parked default; wiring the action without that change would reproduce the exact broken promise this revision fixes. The prop is generic, so adopting it later is a one-line change plus the parked default |

The last row is a deliberate limit, stated instead of a phantom affordance. It is recorded
in `FEATURES.md` and the audit.

## 8.4 Tests (two, named)

`tests/bucket-gallery-empty.test.mjs`, using the inline `loadComponent` + `renderTree` +
`stubs()` pattern of `tests/bucket-order-modal.test.mjs:79-121` (the sibling's
`tests/helpers/bucket-gallery.mjs` does not exist on `origin/master` and is not a
dependency of this card):

1. `CardGalleryDialog` with `cards: []` and no `onCreate` renders **no** button in the body.
2. `CardGalleryDialog` with `cards: []` and an `onCreate` spy renders exactly one action that
   calls the spy once, and the composed block carries the headline and `emptyText`.
3. (host-level guard) `BucketGalleryButton` given `onCreate` renders the action: the prop is
   not dropped between the hook and the dialog.

Authored from a fresh context, not by the implementer (repo rule).

## 8.5 Anchor: one class, both targets

`origin/master` has zero `content-start`. `DialogContent` merges `className` **last** in all
three branches, so `content-start` on the gallery's own className reaches the desktop box and
the compact fullscreen/drawer branches. Verification is by render; if the computed
`align-content` contradicts, the receipt says so and the anchor moves to a wrapper.

## 8.6 Stated limits

- The two-Radix-dialogs swap is not verified by render: no live reload of the shared plugin
  while sibling threads run in that checkout. The click-to-one-call and close-to-toggle
  behaviours are pinned; the focus landing on the composer's textarea is *not* claimed.
- No `components/ui/empty-state.tsx` extraction (owed; three agreeing sites exist).

## Alternatives (considered and rejected)

| Alternative | Why it lost |
|---|---|
| Fix the layer instead of the mechanism: `text-left` / `mt-0` / `self-start` on the paragraph | None of them collapses the stretched header row; the body row still starts where the row boundary is. Rejected after reading what `align-content: normal` does to auto rows |
| `content-start` on `ui/dialog.tsx` for every dialog | Changes every modal in the product to fix one screen, and a sibling card already owns edits in that file |
| A shared `components/ui/empty-state.tsx` | Three agreeing sites now exist (EmptyBuildState, inbox-panel, this one) so the extraction is owed — but it redesigns two shipped surfaces and does not belong under a defect fix. Recorded as a separate card |
| Bake the create button into the shared gallery node | The node is mounted twice per Build path and also inside the composer: an "open the composer" button there opens the dialog it sits in — a phantom affordance, which this repo treats as a defect |
| Open the composer with its shipped default (`startImmediately = true`) | The card would land in Triage, not in the Bucket that promised it. The user chose parked |
| Wire Research/Explore too | Their composer (`CreateTrackDialog:194`) also starts *started* and has no parked default; wiring the action without that change reproduces the same broken promise |
| Rewrite `emptyText` | It is correct about the mechanism; the defect was presentation and a missing exit |

## Out of scope

- `components/ui/empty-state.tsx` extraction (owed: four sites should agree first).
- Any change to `emptyText` wording.
- Any change to `ui/dialog.tsx`.
- The hill piles' copy (`"No cards here."` stays).
- Research/Explore wiring (see Alternatives; one line once their composer has a parked default).
- Sorting, checking, or triage behaviour in the gallery.

## Unanswered questions

None are open at completion. Every question this card raised was answered by a person and recorded:

1. *Strategic analysis for this defect?* — **No strategic analysis** (asked in-context, answered).
2. *Where should the fix be built, given the checkout was 33 commits behind?* — **Fresh worktree from origin/master**; built at `/home/deploy/tmp/bco-empty-state` on `fix/bucket-empty-state-action`, base `14265e60` (0.106.0).
3. *Does the empty state's action open the composer parked?* — **Yes, parked**, because the ticket's own acceptance is that a created card appears in the Bucket.
4. *What does the action say in Research/Explore?* — **Each panel's own label**; the prop carries `{label, run}` so a host can never pair the wrong word with the wrong door. Those hosts are not wired yet.

The critique's open question about the hill piles was answered by measurement: their empty branch is unreachable (`hill-board.tsx` opens the dialog only for clusters with at least one card), so the prop default is the guarantee, and the copy is untouched.

## Scope Table

| Scope | Status | Files |
|---|---|---|
| Anchor the empty state at the top | done | `components/board/card-gallery.tsx` |
| Compose the empty state (icon, headline, mechanism line, optional action) | done | `components/board/gallery-empty.tsx` (new), `components/board/gallery-tiles.tsx` (moved out of the dialog for the 400-line budget) |
| Optional action prop threaded from the host | done | `components/board/card-gallery.tsx`, `components/panels/build-header-actions.tsx`, `components/panels/build-panel-view.tsx`, `components/panels/build-panel.tsx` |
| Open the composer parked from the empty state | done | `components/creation/create-build-dialog.tsx`, `components/panels/build-panel-dialogs.tsx` |
| Pins for both halves plus the reset | done | `tests/bucket-gallery-empty.test.mjs` (new), `tests/bucket-topology.test.mjs`, `tests/debt-baseline.test.mjs`, `package.json` |
| Feature inventory | done | `FEATURES.md` |
| Security gate: patch the two inherited advisories so the scan can run clean | done | `package-lock.json` (hono 4.13.13→4.13.24, ws 8.22.0→8.23.1) |
