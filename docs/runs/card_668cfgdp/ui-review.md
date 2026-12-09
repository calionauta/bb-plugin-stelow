---
stage: verification
task: ui-review
skill: stelow-workflow-testing-execution
appetite: Lean
review_mode: Auto
ui_scope_present: true
product_type: software
status: pass
checkout_of_record: /home/deploy/tmp/bco-empty-state
branch: fix/bucket-empty-state-action
head: b2c37703
base: 14265e60 (0.106.0)
reviewed_at: 2026-12-08
origin_workspace_note: /home/deploy/repos/bb-plugin-stelow is on fix/bucket-gallery-toolbar and does not contain the change; it holds the stelow state and this artifact only.
inputs:
  - plans/spec-product.md (§162 acceptance mapping, §8.2 copy and size, §8.4 tests, §8.5 anchor)
  - verification/tests.json (this run, sibling task)
  - ../verification/ui-review.md (the earlier review of this surface, at 14265e60 + a dirty tree)
---

# UI review — the Bucket's empty state

## Verdict

**`pass`.** No blocking UI defect. The empty Bucket is a composed block
(icon, headline, the mechanism line verbatim, one primary action) that starts at
the top of the 80dvh dialog; the action is reachable only from the host that can
keep it; a hill pile and the composer-mounted copy render the same block with no
button at all. Every gate that can run here is green at `b2c37703`, and the
no-action pin this ticket demands is a *rendered-tree* assertion, not a grep.

Two of the three asks in the earlier review are closed on this head:

| Earlier finding | State at `b2c37703` |
|---|---|
| **B1** `quality:shape` red on an unused `dialogBody` helper | **closed** — helper is gone; `npm run quality:shape` exits 0 |
| **S1** "New issue" opened a composer titled "Start new issue" while parked | **closed** — `create-build-dialog.tsx:196` now derives the title: `defaultStartImmediately ? "Start new issue" : "Park a card in the Bucket"`. Label, title, checkbox and toast ("Card parked in Bucket…") agree end to end |
| **S3** description suppressed → dialog loses its accessible description | **open, restated below as S1** — and it is worse on the compact shell than the earlier review recorded |

One recommended, one-class rework (S1 below). Everything else is polish or a
stated limit of static review.

## Phase routing (skill decision tree)

| Phase | Ran | Result |
|---|---|---|
| P1 E2E browser | **Skipped — not available** | no browser driver resolves in this checkout (`playwright` absent from every `node_modules`; `~/.cache/ms-playwright` holds browsers 1248 but no driver), and no `dist/app.css` exists to style a static capture. Cached Chromium alone cannot render Tailwind classes it never received |
| P2 UI quality audit | **Yes — Codebase mode, + the repo's own render rig** | two lenses (affordance/honesty, a11y/semantics); every structural claim below was asked of the rendered tree via `tests/helpers/render-component.mjs`, not of source text |
| P3 Unit tests | **Yes — impact subset, re-run here at this head** | `bucket-gallery-empty` 4/4, `card-design-tokens` + `card-surface-consistency` + `card-information-hierarchy` + `inbox-row-layout` 37/37 |
| P4 Subagent review | **Folded into P2/P3** | `verification/tests.json` carries the red-proofs; both mutations fail exactly one test, so the pins are load-bearing |
| P5 Final checklist | **Yes** | bottom of this file |

Because Live Site mode was unavailable, **contrast ratios, real keyboard
traversal, the gallery→composer focus hand-off and the 80dvh rhythm are
unmeasured** and are not claimed as passing.

## Rendered evidence (probe at `b2c37703`, clean tree)

The repo renders `.tsx` to a plain tree with no DOM (`tests/helpers/render-component.mjs`).
Loading the real `CardGalleryDialog` into it gives:

```
BUCKET / empty / action supplied
<dialog-content> .content-start overflow-y-auto md:h-[80dvh] md:w-[80vw] md:max-w-[80vw]
  <dialog-header>
    <h2> "Bucket"
  <section> .rounded-md border border-dashed bg-muted/30 p-6 text-center
    <icon>  .mx-auto h-6 w-6 text-muted-foreground
    <h2>    .mt-3 text-sm font-semibold text-foreground   "Nothing here yet"
    <p>     .mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground
            "Bucket's empty — new cards land here until their worker starts."
    <button> .mt-4 min-h-11 cursor-pointer   [icon] "New issue"
tree text: Bucket · Nothing here yet · Bucket's empty — new cards land here until their worker starts. · New issue

HILL / empty / no action
tree text: Research · Nothing here yet · No cards here.
node types present: dialog-content, dialog-header, h2, section, p           (no button)

heading list: ["Bucket", "Nothing here yet"]   buttons: 1 with action, 0 without
```

Two facts this settles that the source alone could not:

- **The block is the sole body child and the last child of the content grid**
  (header, then section). "Anchored at the top like the tiles" is therefore a
  property of the grid, not of an inner list.
- **The host's `action` is the only thing that produces a button.** Same probe,
  same empty cards, `action` omitted → zero buttons; `action` supplied → exactly
  one, labelled with the host's string and wired to the host's `run`.

## What was verified, and how

| Claim | Evidence |
|---|---|
| Correct lever for the centring, before changing classes | the ticket asked to confirm *which* element centres the block. It is the `DialogContent` grid: `grid grid-cols-[minmax(0,1fr)] gap-4` (`components/ui/dialog.tsx:382`) has auto rows and a fixed `md:h-[80dvh]`, and `align-content` defaults to `normal` (= stretch), so the free height is split across the two auto rows and the body row starts ~halfway down. `content-start` (`card-gallery.tsx:202`) is `align-content: start`, i.e. exactly the property that was distributing the slack — not a wrapper hack |
| One class reaches all three dialog branches | `className` is merged last in every branch: desktop `:382`, compact drawer `:361`, compact fullscreen `:297`; the gallery passes `fullscreenOnMobile`, so phones get the same anchor |
| One primary affordance, and it is a real control | `ui/Button` (`variant` defaults to `default`), native `<button>`, text label + `aria-hidden` icon, `min-h-11` (44px) and `cursor-pointer` — the repo's touch-target rule, which `EmptyBuildState`'s bare `<Button>` (`h-9`) would have missed |
| No phantom affordance on any other host | only `components/panels/build-header-actions.tsx:45` supplies `createAction`; `hill-board.tsx:122`, `track-panel-view.tsx:126` and `build-panel.tsx:139` pass none, and the hook collapses absent → `undefined` for the dialog |
| Header controls do not act on nothing | with `cards: []` and `sortable: true` the rendered header is the `h2` alone — sort and Bucket-check are behind `sortable && !empty` (`card-gallery.tsx:155`) |
| The block is the design system's vocabulary, not a new one | the surface classes are `EmptyBuildState`'s verbatim (`components/panels/build-panel-view.tsx:97`); `PackageReceive` is the Bucket trigger's own icon (`card-gallery.tsx:340`); type sizes are named steps → `card-design-tokens` green |
| Copy stays honest about the mechanism | `emptyText` is unchanged and shown verbatim; the block adds a headline that claims nothing new |
| The action lands the card where the reader is standing | `build-panel.tsx:135` `openParkedCreate` → `createParked` → `build-panel-dialogs.tsx:92` `defaultStartImmediately={!createParked}` → `create-build-dialog.tsx:87,115` seed **and** every-open reset; toast at `:104` names the park. Mechanism only — not E2E verified |
| A test pins no-action-when-none-passed | `tests/bucket-gallery-empty.test.mjs` test 1 counts buttons inside `[data-gallery-empty]` of a rendered tree; the red-proof in this run's `tests.json` makes that test fail alone when the conditional is removed |
| Feature recorded | `FEATURES.md` carries the block, the parked action, and the no-button rule for hill piles and the composer-mounted copy |
| Gates at this head | `quality:shape` exit 0 (11 changed owned files; `useCreateBuildSubmit` 53 lines against a 57 baseline — ratcheted down, not raised), `lint` exit 0 (39 inherited), `typecheck` exit 0 |

## Findings

### 🤔 S1 — the suppressed description leaves the dialog without one, and the phone shell points at an id that is not there

`card-gallery.tsx:152-154` renders `DialogDescription` only when the gallery is
non-empty. Consequences differ by branch, and the compact one is the worse half:

- **Desktop** (Radix): `aria-describedby` is set only when a description is
  present (`node_modules/@radix-ui/react-dialog/dist/index.mjs:232`), so an
  empty Bucket announces as *"Bucket, dialog"*. Allowed — a description is
  optional.
- **Compact / phone** (`components/ui/dialog.tsx:293`): the custom fullscreen
  shell sets `aria-describedby={descriptionId || undefined}` **unconditionally**,
  and `descriptionId` is `useId()`'s value, which is never empty. With no
  `DialogDescription` in the tree, that attribute is a dangling IDREF. Screen
  readers ignore it, so the practical impact is nil, but the markup is invalid
  and every other dialog in this repo has always rendered a description, so this
  change is what introduces it.

The spec's §8.2 reason for suppressing was duplication, and it is only
half-true: the suppressed line is "Captured, nothing running yet." — the pile's
*state* — not the mechanism sentence the block already shows. Nothing is gained
by deleting it from the accessibility tree, and a third visual line is not
required either.

**Fix, one class:** keep the element and hide it —
`<DialogDescription className={empty ? "sr-only" : undefined}>`. The duplicate
sentence leaves the screen, and the dialog keeps a name *and* a description on
every branch. Not blocking; recommended because "every reader hears why the
Bucket is empty" is what the suppression was reaching for.

### 🔎 N1 — an empty hill pile says one fact twice

Rendered above: `Research · Nothing here yet · No cards here.`
(`hill-board.tsx:122` supplies a fragment, the block hard-codes the headline at
`gallery-empty.tsx:29`). The exposure is small — a hill cluster exists only
because cards do, so that dialog is practically unreachable — and the reachable
case (the composer-mounted copy, where the text is the mechanism sentence) reads
correctly. If it ever matters: let the host pass the headline, or drop the
built-in one when `text` already reads as a headline.

### 🔎 N2 — 80vw of dashed border around a 24rem column

The block spans the dialog's whole content width, while its paragraph is capped
at `max-w-sm` (`gallery-empty.tsx:30`). On a ~1400px window the dashed box is
~1100px wide wrapped around a 384px column, which reads as a banner rather than
a card. `EmptyBuildState` never met this because its panel is far narrower. One
class on the section (`mx-auto w-full max-w-md`, or `max-w-xl` to match its
sibling's measure) would keep it a card at every width. Computed from the class
pair; unmeasured (no stylesheet build here).

### 🔎 N3 — two `h2`s in one dialog

Heading list is `["Bucket", "Nothing here yet"]` (`DialogTitle` → `h2`,
`gallery-empty.tsx:29` → `h2`). Siblings rather than a skipped level, and it
matches the `EmptyBuildState` precedent; an `h3` (or a styled `<p>`) would keep
the outline flat. Cosmetic.

### 🔎 N4 — the anchor is pinned by a class string, not by placement

The only guard that the block sits at the top is the regex in
`tests/bucket-topology.test.mjs` (`/className="content-start overflow-y-auto md:h-\[80dvh\]/`).
`AGENTS.md` bans CSS-shaped pins because they pass on broken logic and break on
refactors. The render rig now makes the real assertion cheap: *the empty block
is the dialog content's last child, and the header is the only sibling above
it* — six lines, done while writing this review, and it fails when the block is
moved rather than when a class is renamed. Inherited debt, not a regression.

### 🔎 N5 — unverified by construction

- **Contrast.** No colour token is declared in this checkout —
  `components/app-support/stelow-styles.css` has zero `--muted*`/`--foreground`
  declarations; the host supplies the theme. The block reuses
  `EmptyBuildState`'s token pair (`text-muted-foreground` on `bg-muted/30`), so
  it inherits that surface's ratio, whatever the host makes it.
- **Gallery → composer focus hand-off.** `createFromEmpty()` closes the gallery
  and runs the action in one commit, so two Radix dialogs swap: the closing
  scope restores focus to the Bucket trigger while the composer's scope focuses
  itself. The spec (§8.6) already declines to claim the textarea lands focused;
  this review does not either. Needs a browser.
- **Keyboard traversal, 80dvh rhythm, compact drawer rendering** — same limit.

### Deviation from the spec, kept deliberately

§8.2's sketch drew the icon at `h-4 w-4` (the header button's size); the
implementation uses `h-6 w-6`. That is the right call for a visual anchor — a
16px glyph reads as an inline affordance — and it is the only difference
between the sketch and the shipped block that changes the design.

## Final checklist

| Item | Result |
|---|---|
| Composed empty state, not an announcement | ✅ icon + headline + one supporting line + action (rendered) |
| Starts at the top of the dialog | ✅ statically (`content-start` on the grid that was stretching its rows); rendered check unavailable, structure confirmed (header, then block) |
| Exactly one primary affordance | ✅ rendered: one `button`, labelled by the host, wired to the host's `run` |
| Action opens the existing composer | ✅ same `CreateBuildDialog`, opened parked |
| A created card lands in the Bucket | ✅ mechanism verified in source (`defaultStartImmediately=false` + parked toast); **not pinned by a test** — recorded as skipped in `tests.json` |
| No action on a hill pile | ✅ none passed, none rendered (probe), pinned by test 1 |
| No action in the composer-mounted copy | ✅ 2-arg call; same pin covers the render |
| Honest copy | ✅ label → title → checkbox → toast now agree; S1 is about the a11y tree only |
| Design-system vocabulary | ✅ existing surface, existing icons, named type steps |
| Touch targets / cursor | ✅ `min-h-11` + `cursor-pointer` on the action |
| Gates | ✅ `quality:shape` 0, `lint` 0 (39 inherited), `typecheck` 0, UI + gallery tests 41/41 |
| Docs | ✅ `FEATURES.md` updated in the same change |
| Destructive surface | n/a — nothing destructive |

## Rework requested

1. **S1 (recommended, one class)** — keep `DialogDescription` and hide it with
   `sr-only` when the gallery is empty, instead of unmounting it: the dialog
   regains a description on desktop and the compact shell stops carrying a
   dangling `aria-describedby`.
2. **N4 (optional, same commit as anything touching the anchor)** — convert the
   class-string pin into a placement assertion using the existing render rig.

N1, N2, N3 and N5 are recorded, not demanded: the appetite is `Lean`, none of
them is a defect in behaviour, and no UI regression was found.
