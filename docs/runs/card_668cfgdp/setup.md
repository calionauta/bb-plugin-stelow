# Setup recon — the Bucket's empty state

Read-only reconnaissance for `card_668cfgdp`
("Empty Bucket dialog renders a bare muted paragraph mid-dialog with no affordance").
Nothing here is a decision: it is what the tree actually says, so the shaping and
scope stages argue about the fix instead of about the facts.

**Receipt:** `context/recon-receipt.json` (`stelow-recon-v2`, kind `feature-recon`,
generated 2026-12-08T14:09:53Z, method `cymbal`). Tools: cymbal, ripwire, sem,
ast-grep, xerj all available; `missing: []`. Nothing was installed, nothing written
outside this run directory.

---

## 1. Workspace drift — read this before quoting the ticket's line numbers

| Fact | Value |
|---|---|
| `git rev-parse --show-toplevel` | `/home/deploy/repos/bb-plugin-stelow` |
| Branch / HEAD | `feat/research-multi-strategy` @ `4509bb68` |
| Checked-out version | `0.104.3` |
| `origin/master` | `14265e60`, version **0.106.0** |
| Divergence | 1 ahead, **33 behind** |
| Working tree | clean |

The ticket cites `card-gallery.tsx:296` (empty state) and `:313` (`bucketGalleryCopy`) —
neither line exists on this branch:

```
$ wc -l components/board/card-gallery.tsx            # 155  (this branch)
$ git show origin/master:components/board/card-gallery.tsx | wc -l   # 379  (0.106.0)
```

`components/ui/dialog.tsx:381` (the `grid grid-cols-[minmax(0,1fr)] gap-4` line) **does**
match this tree — so the ticket was written against `0.106.0` while the checkout is
two releases behind it. **Any plan that names gallery lines must branch from
`origin/master`, or rebase first.** Editing the 155-line shape would fix a screen the
owner no longer sees.

## 2. Where the empty state actually lives (0.106.0 shape)

- `components/board/card-gallery.tsx` — `CardGalleryDialog` is the single modal, and it
  delegates the body to `GalleryBody`, whose first statement is:

  ```tsx
  if (cards.length === 0) return <p className="text-sm text-muted-foreground">{emptyText}</p>;
  ```

- `bucketGalleryCopy()` returns `title` / `description` / `emptyText`. `emptyText` is
  `"Bucket's empty — new cards land here until their worker starts."` — honest, keep it.
- `CardGalleryDialog` sizes itself with `className="overflow-y-auto md:h-[80dvh] md:w-[80vw] md:max-w-[80vw]"`
  and `fullscreenOnMobile`. The 80dvh box is desktop-only; below 768px the compact
  drawer/fullscreen branch of `DialogContent` owns the viewport.
- `DialogContent` (`components/ui/dialog.tsx:381`) is
  `grid grid-cols-[minmax(0,1fr)] gap-4 p-6 …` — **no** `items-center`, `place-items`,
  `place-content` or `content-*` anywhere on it. So nothing in the tree "centres" the
  empty state by class.

**Mechanism to confirm, not assumed:** with a fixed-height grid, two implicit `auto`
rows (header + body) and `align-content: normal` (which resolves to `stretch`), the
leftover height is distributed across *both* auto rows. The header row therefore grows
too, which pushes the body row — and the sentence — down to roughly the middle. The
tiles are immune because `GalleryTiles`' own `<ul>` carries `content-start`; that
`content-start` is on the *inner* grid, not on `DialogContent`, which is exactly why it
does not help the empty branch.

=> The top-anchoring fix belongs on the dialog's grid (`content-start` in the
`DialogContent` className, beside the `md:h-[80dvh]` sizing), not on the `<p>`. Verify in
the running plugin (`npm run build:reload`, open a Bucket with zero cards at ≥768px)
before writing it down as fact: the reasoning above is from classes, not from a render.

## 3. The two hosts of the shared dialog

| Host | Where | Action? |
|---|---|---|
| Bucket | `useBucketGallery()` → `BucketGalleryButton` → `components/panels/build-header-actions.tsx:37`; mounted from `components/panels/build-panel.tsx:125` | must get the primary affordance |
| Hill piles (Research, Explore) | `components/board/hill-board.tsx:117` (`emptyText="No cards here."`, `sortable` absent) | must render **no** action |

Note the hill pile's empty branch is currently unreachable in practice: the cluster
dialog opens from a cluster that already has cards. The "no action" requirement is
therefore cheap to satisfy and cheap to keep satisfied — it is a prop default, not a
conditional to maintain.

**Phantom-affordance trap (worth a scope item).** The same gallery node is rendered
*twice*: once from the header, and once inside the composer
(`components/creation/create-build-dialog.tsx:144` renders `bucketGallery.bucketGallery`,
fed by `StartImmediatelyCheck` → "View Bucket"). That inner copy exists to show a card
just parked in the Bucket. If the empty state's action calls "open the composer" and the
composer is already open, the reader gets a button that appears to do nothing (it
re-opens the dialog it is sitting inside, or is inert behind a stacked overlay). So the
action has to be supplied by the **host**, not baked into `useBucketGallery`'s single
shared node — which is the same shape the ticket already asks for (prop-driven, no
action when none is passed).

## 4. The exit already exists — it is wiring, not building

`components/panels/build-panel.tsx` (`useBuildDialogController`) already owns both
pieces, three lines apart:

```tsx
const [createOpen, setCreateOpen] = useState(false);
const bucketGallery = useBucketGallery(props.state.grouped.inbox ?? [], (card) => props.onOpenCard(card, card.id));
…
return { dialogs, openCreate: () => setCreateOpen(true), … };
```

So the Bucket's action is a new optional callback threaded
`useBucketGallery(cards, onOpenCard, onCreate?)` → `CardGalleryDialog` →
`GalleryBody`'s empty branch, with `BucketGalleryButton` gaining the same optional prop.
`components/panels/build-panel-dialogs.tsx` and `build-header-actions.tsx` already fan
`onNewIssue`/`openCreate` out to buttons, so precedent for the prop name exists
(`onNewIssue`) — pick one name and use it end to end.

`CreateBuildDialog` is a controlled dialog (`open` / `onOpenChange`), so opening it from
the gallery means closing the gallery in the same gesture — `useBucketGallery` already
does that in `openCard` (`setOpen(false)` before navigating). Follow it.

## 5. House vocabulary to reuse (do not invent a new empty state)

- `components/panels/build-panel-view.tsx:90-118` — `EmptyBuildState`: dashed border,
  `bg-muted/30`, `text-center`, `p-6`, `<h2 className="text-sm font-semibold text-foreground">`,
  muted paragraph with `max-w-xl`, and one primary `<Button>` + a secondary link row.
- `components/panels/inbox-panel.tsx:257` — the same shell at `p-8` with an `h2` + `p`
  and no action (the closest "no affordance" precedent).
- Icons: `components/ui/icon.tsx` is a lucide-renaming map; `PackageReceive` is already
  the Bucket's icon (`BucketGalleryButton`), so the anchor should be that one, or an
  equally literal one from the map — not a new import.
- Type sizes: `lib/design-tokens.ts` (`TEXT_META` = `text-xs text-muted-foreground`).
  `card-design-tokens` forbids a size that is not a named step; the two precedents above
  use `text-sm`, which is allowed, but check the test before choosing `text-[11px]`.

There is **no** `components/ui/empty-state.tsx`. Two call sites do not justify extracting
one — reuse the classes, not a new component, unless the interface stage decides three
or more call sites is the threshold.

## 6. Tests: what pins this today, and what will pin it

- Nothing pins the gallery's empty markup. `rg -n "emptyText" tests/` on `0.106.0` gives
  only `tests/bucket-order-modal.test.mjs:118,337` (a fixture prop), so the change does
  not break an existing pin.
- The render harness the acceptance test needs already exists:
  `tests/bucket-order-modal.test.mjs` renders the real `CardGalleryDialog` via
  `loadComponent` + `renderTree` (`tests/helpers/render-component.mjs`) with ui/dialog,
  Button, Icon and `useState` stubbed. `cards: []` + no `onCreate` → assert no
  `button`/action element in the tree; same fixture with a spy prop → assert exactly one
  action that calls it. That is the `emptyText`-passing harness, so the new pin is a few
  lines, not a new harness.
- Files that read `card-gallery.tsx` and must stay green: `tests/bucket-topology.test.mjs`,
  `tests/selection-mode.test.mjs`, `tests/bulk-bar-placement.test.mjs`,
  `tests/panel-header-responsive.test.mjs`, `tests/explore-panel-state.test.mjs`
  (the last stubs `useBucketGallery` as `() => ({…})` — an **added optional** parameter
  keeps that stub valid; a signature rewrite does not).
- Targeted runs during work:
  `npm run test:bucket`, `npm run test:kanban-layout`, `npm run test:rendered-ui`,
  `npm run test:source-shape`, `npm run lint`, `npm run quality:shape`.
  `npm run typecheck` (~35s) and `npm test` (~3 min) before a push.

## 7. Repo rules that bind this change (from `AGENTS.md`)

- `FEATURES.md` has a `**Bucket**` entry (`FEATURES.md:466`); a changed empty state is a
  user-facing change, so that entry moves in the same commit. A `fix:` here does not
  bump the version — a user-visible affordance added to the Bucket is close enough to a
  feature that the *PR title* is worth choosing deliberately.
- Branch → PR; never push to `master`. The checkout is shared, so re-read
  `git branch --show-current` and `git status` immediately before any commit.
- A rule with no test is not a rule: the "no action when the host passes none" pin ships
  in the same commit as the prop.
- New behaviour tests are authored/red-teamed from a fresh context, not certified by the
  agent that wrote the change.
- `.stelow/` is gitignored (`.gitignore:13`) — run artifacts stay out of the commit.

## 8. Open questions the next stage should settle (not answered here)

1. Where does the top anchoring land — `content-start` on the gallery's `DialogContent`
   className (affects the tiles case too, which already starts at the top) or a
   `self-start`-style wrapper? Confirm in the running UI first; only one of them actually
   collapses the stretched header row.
2. Does the composer-embedded gallery get an action at all (§3)? Recommendation implied by
   the product rule: no — pass it only from the header path.
3. Action label: "New issue" matches the header button and the empty-panel precedent; the
   composer is reached through that same door. Keep one verb across both.
4. Does the primary action *also* need to survive a click on mobile, where the gallery is a
   fullscreen drawer? The drawer branch is `fullscreenOnMobile`, so the empty state is the
   whole screen there — a stronger case for the anchor and the button, not a weaker one.
