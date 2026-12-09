# Critique report — receipt (card owner)

Stage: critique · reviewed: `plans/spec-product.md` · verdict: **has gaps** (plan-critique run
`wfr_1e08f2f9`, whose verify call re-checked every finding and marked the gaps resolved).

The recipe's report follows verbatim under `## Recipe report`. The card owner's dispositions
come first.

## Dispositions (decided 2026-12-08; two by the human)

| Finding | Severity | Disposition |
|---|---|---|
| composer default starts, so a card from the empty Bucket never lands there | critical | **Accepted — fixed in spec v2.** Human chose "open the composer parked". `defaultStartImmediately` becomes a parameter of `useCreateBuildSubmit` and of `resetOnOpen`, so the reset can no longer undo it; the Build panel passes `!createParked` and the gallery's action sets it |
| no positive wiring pin | high | **Accepted.** Two tests in `tests/bucket-gallery-empty.test.mjs`: (a) `CardGalleryDialog` with and without `onCreate`, (b) a host-level render asserting one call on click. A negative pin alone cannot fail when a host forgets the prop |
| action label contradicts Research/Explore headers | medium | **Accepted — human chose "use each panel's own label".** The action carries `createLabel`; Build passes "New issue". Research/Explore are not wired in this card (§8.3 of spec v2) |
| hill empty copy duplicates the headline | medium | **Note, no change.** The hill branch is unreachable (`hill-board.tsx` opens the dialog only for clusters with ≥1 card). `emptyText` untouched, per the ticket |
| reachable copy triplication on the Bucket (description + headline + emptyText) | found by the recipe's verify call | **Accepted.** At zero cards the header stops rendering its description, so the composed block is the single statement |
| primary action below the `min-h-11` floor | medium | **Accepted.** The new action carries `min-h-11 cursor-pointer`, like every header control it stands in for |
| close-then-open dialog swap unverified | medium | **Accepted as a limit.** The click is pinned (one call) and the close is owned by the hook; the focus behaviour of two Radix dialogs swapping in one commit is not verified by render, and the audit says so rather than claiming it |
| anchor duplicates the sibling card's inflight work | low | **Accepted.** `origin/master` has zero `content-start`; the class is this card's. `className` merges last in all three `DialogContent` branches, so it also covers the phone drawer — one class, both targets |
| icon claim / test-harness naming / p-6 vs p-8 | low | **Accepted.** No icon import exists (the string `PackageReceive` goes to the shared `Icon`); `h-4 w-4`; p-6; the test file is named above |

---

## Recipe report

---
card: card_668cfgdp
stage: critique
reviewed: plans/spec-product.md
review_mode: Auto
verdict: "has gaps"
gap_verdict: "gaps resolved"
verified_against: critique-review:acceptance-default-starts-not-parks
gaps:
  - severity: critical
    tag: state
    title: "The parked default is overwritten on every composer open"
    description: >-
      The plan threads nothing into the composer's default: create-build-dialog.tsx
      initialises startImmediately to true (useState(true)) and resetOnOpen() sets it
      back to true, while every open runs that reset through use-project-seed.ts
      openChange ('every open resets the dialog to started'). A seeded useState(false)
      therefore no-ops on the open that matters, the submit calls createCard with
      start:true, and the card ships to Triage — so the acceptance line 'from there a
      created card appears in the Bucket' fails on the happy path while the empty
      state still promises 'new cards land here until their worker starts'.
    recommendation: >-
      Make the default a parameter of the reset, not of the first render. Add
      `defaultStartImmediately = true` to useCreateBuildSubmit (create-build-dialog.tsx)
      and use it in both `useState(defaultStartImmediately)` and
      `resetOnOpen()` → `setStartImmediately(defaultStartImmediately)`; add
      `defaultStartImmediately?: boolean` to CreateBuildDialogProps and pass it through
      from build-panel-dialogs.tsx. Each panel controller gains
      `openCreate({ parked } = {})` storing a `createParked` state that feeds that prop
      (build-panel.tsx openCreate, track-panel.tsx openCreate). The gallery's
      `onCreate` stays `() => void`: the Bucket host wires the empty-state action to
      `() => openCreate({ parked: true })` and leaves the header button on
      `openCreate()`. Acceptance adds one line: opening the composer from the empty
      Bucket arrives with 'Start immediately' unchecked.
    resolved: true
  - severity: critical
    tag: affordance
    title: "No test proves the hosts pass the action"
    description: >-
      §4 IN ships one pin, for the negative half ('no action when the host passes
      none'). Nothing pins that build-header-actions.tsx or track-panel-view.tsx
      actually pass onCreate, nor that the composer-mounted copies do not. Because
      onCreate is optional by design, dropping either host's prop compiles, quietly
      restores the dead end the card exists to fix, and keeps the shipped pin green.
      The obvious homes are green by construction: tests/helpers/build-panel-stubs.mjs
      replaces the gallery with a marker part, and
      panel-header-responsive.test.mjs asserts the header's children as a literal list.
    recommendation: >-
      Name the file and make it two tests: tests/bucket-gallery-empty.test.mjs.
      (a) Render the real CardGalleryDialog twice, with and without onCreate, and
      assert zero buttons vs exactly one button plus one call on click. (b) Render each
      host (BuildHeaderActions, TrackPanelView) with the real BucketGalleryButton and a
      recording onCreate, using the statefulRenderer pattern already in
      tests/bucket-order-modal.test.mjs:312-330 (per-call-order useState slots) — one
      call proves wiring, zero calls proves decay. Add one topology pin that the
      composer-mounted gallery copies pass no onCreate. Update §4 IN from 'one test'
      to 'two tests in tests/bucket-gallery-empty.test.mjs'.
    resolved: true
  - severity: important
    tag: composition
    title: "The composed empty state says 'empty' three times"
    description: >-
      BucketGalleryHeader always renders its DialogDescription, and at zero cards
      bucketGalleryCopy(0).description is 'Captured, nothing running yet.'. Adding §3.2's
      block yields title, that description, the new headline 'Nothing here yet', and
      emptyText — three statements of one fact inside one 80dvh box, which the plan's own
      mockup draws together. The critique's duplicate-copy finding fired instead at a hill
      branch that cannot render, so the reachable duplication went unflagged.
    recommendation: >-
      Keep the headline (the ticket asks for one) and drop the description for the empty
      case: bucketGalleryCopy(0) returns description '' and BucketGalleryHeader renders
      `<DialogDescription>` only when description is non-empty. The block then carries
      headline 'Nothing here yet' + emptyText as the supporting line + optional action,
      which is the ticket's headline-plus-one-supporting-line shape. Risk: a sibling card
      is extracting bucket-gallery-header.tsx; rebase and re-apply the one conditional.
    resolved: true
  - severity: important
    tag: affordance
    title: "The only exit ships below the touch-target floor"
    description: >-
      §3.2 reuses EmptyBuildState's classes 'verbatim' and EmptyBuildState renders a bare
      `<Button>` — Button's default size is h-9 (36px), under this repo's stated min-h-11
      rule, which every header control the new action must resemble carries explicitly
      (BucketGalleryButton, build-header-actions, track-panel-view). No gate measures height
      (card-design-tokens and rendered-ui count spellings and sizes, not targets), and
      AGENTS.md records min-h-11 as stated-and-not-tested, so the copy lands as-is.
    recommendation: >-
      In the same line that says 'reuse EmptyBuildState's classes', state the exception:
      the new action is `<Button className="min-h-11" …>`. Leave EmptyBuildState's own
      36px button alone — it is pre-existing debt on a different surface, recorded in the
      report rather than fixed under a `fix:` title.
    resolved: true
  - severity: important
    tag: affordance
    title: "A fixed 'New issue' label contradicts the Track headers"
    description: >-
      §3.2 fixes the label as 'New issue — the same words as the header button'. That holds
      only in the Build panel. Track panels are config-driven: track-panel-view.tsx sets
      newLabel 'New exploration' / 'New research' and renders it in the header while the same
      panel opens CreateBuildDialog. An empty Bucket opened from Research would show 'New
      issue' beside a header that says 'New research'.
    recommendation: >-
      Thread `createLabel?: string` alongside `onCreate` (default 'New issue'), and have
      track-panel-view.tsx pass `viewConfig.newLabel` while build-header-actions.tsx keeps
      the default. Keep the optionality identical to onCreate: no onCreate, no label.
      Alternative (one neutral word such as 'New card') is rejected: it matches neither
      header and teaches no control.
    resolved: true
  - severity: important
    tag: state
    title: "The hill-empty acceptance line is not reachable by hand"
    description: >-
      Acceptance says 'An empty hill pile renders the state with no action', but
      hill-board.tsx mounts CardGalleryDialog only for an openCluster whose title is built
      from openCluster.cards[0], so a zero-card cluster throws or never opens. The guarantee
      is still worth keeping — the gallery is shared — but it cannot be reproduced by the
      executor as a manual step.
    recommendation: >-
      Restate that acceptance line as a component-level guarantee demonstrated in
      tests/bucket-gallery-empty.test.mjs test (a): rendering the empty composition with no
      onCreate produces no button element. Drop the manual repro from the acceptance table
      and from §5.2's parenthetical claim that it is a live surface.
    resolved: true
  - severity: important
    tag: flow
    title: "Close-then-open swaps two Radix roots in one commit"
    description: >-
      §3.3 puts setOpen(false) inside useBucketGallery and the host's setCreateOpen(true) in
      the same handler, so both dialogs change in one React commit. Both are Radix
      DialogContent and the repo has zero onCloseAutoFocus precedent, so there is no existing
      mitigation to reuse. Failure is not established — the gallery is controlled, has no
      DialogTrigger, and Radix's restore targets the element focused at open (the header
      Bucket button) — so the finding is a real unverified gap, not a proven bug.
    recommendation: >-
      Add the acceptance line 'the composer opens focused and typeable, with no stuck
      body pointer-events', and record the ordering in §3.3: close the gallery first, then
      call onCreate in the same handler; if the render check shows focus stolen, defer
      onCreate by requestAnimationFrame or fire it from the gallery Dialog's
      onOpenChange(false). Name that mitigation as new shape (no repo precedent), not reuse.
    resolved: true
  - severity: minor
    tag: design-quality
    title: "Hill copy would duplicate the headline — if the branch were reachable"
    description: >-
      GalleryEmpty's fixed headline plus the hill's emptyText 'No cards here.' would read
      'Nothing here yet' / 'No cards here.' — but that branch cannot render (see the
      hill-empty gap), so the finding describes a shape no user can reach today.
    recommendation: >-
      Keep it as a copy-hygiene note at minor; leave the hill string untouched (§4 OUT
      stands). Re-open only if hill piles become openable at zero cards.
    resolved: true
  - severity: minor
    tag: feasibility
    title: "The content-start anchor is a pre-check, and one class covers mobile"
    description: >-
      origin/master has zero `content-start` in components/ui/dialog.tsx, while this
      checkout's sibling diff already adds it to all three DialogContent branches, including
      the desktop branch's cn("content-start", className). Because every branch merges
      className last, content-start passed on the gallery's own DialogContent reaches the
      compact fullscreen and drawer branches too, so §3.1 as written already covers the phone.
    recommendation: >-
      Make §3.1 an explicit pre-check step: `grep -n content-start components/ui/dialog.tsx`
      on the base branch; if present, record verified and skip the edit. Then render-check
      both widths (375px fullscreen, ≥768px 80dvh) and record the computed align-content in
      the receipt. No per-branch edit, no dialog.tsx change.
    resolved: true
  - severity: minor
    tag: design-quality
    title: "Icon: no import to save, but its size class must be stated"
    description: >-
      §3.2 claims PackageReceive is 'already imported in this module'. There is no import:
      BucketGalleryButton passes the string name="PackageReceive" to the shared <Icon>
      component (card-gallery.tsx:295-303), which resolves names internally. The plan also
      resolves p-6 vs p-8 by naming EmptyBuildState's p-6; inbox-panel is p-8 and stays the
      odd one out.
    recommendation: >-
      Rewrite that sentence as: 'Icon: <Icon name="PackageReceive" className="h-4 w-4" />,
      the same vocabulary as the header button, no new import.' Record p-6 as the chosen
      padding and inbox-panel's p-8 as pre-existing, out of scope.
    resolved: true
  - severity: minor
    tag: data
    title: "Test citations drift and assume an untracked harness"
    description: >-
      §4 IN's 'one test' names no file or harness, and tests/helpers/bucket-gallery.mjs is
      untracked work on the sibling branch — absent from origin/master. The two citations
      quoted in the shape file point elsewhere than claimed: the gallery harness is
      tests/bucket-order-modal.test.mjs renderGallery (:79-121), and :207-230 is the
      hill-pile-order test. The explore-panel-state stub of useBucketGallery is compatible
      with an added optional parameter, as §6 claims.
    recommendation: >-
      Cite renderGallery (:79-121) and statefulRenderer (:312-330) in
      tests/bucket-order-modal.test.mjs, and build the new test file on the inline
      loadComponent/stubs pattern rather than on tests/helpers/bucket-gallery.mjs, which the
      executor will not find on the base branch.
    resolved: true
strengths:
  - "The centring diagnosis is derived from the classes and names the exact mechanism (implicit auto rows + align-content: normal → stretch), with the commit that removed the floor (23a7c93e / #566) identified."
  - "The two phantom refusals are the strongest part of the shape: the action is a prop passed by the host that owns the composer, and the composer-mounted gallery copy deliberately receives nothing."
  - "IN/OUT boundaries are lean and honest: no ui/empty-state.tsx extraction under a fix title, no dialog.tsx edit, no change to emptyText's wording."
  - "Optional-parameter-only signature change keeps the existing tests/explore-panel-state.test.mjs stub valid — verified."
  - "The overlapping sibling card is named in the risk table with a rebase rather than a merge strategy, which is the right disposition for a shared file."
---
# Plan critique — the empty Bucket becomes a composed state with one way out

## 1. 🎯 Executive Summary

The shape gets the diagnosis right and the product call right, and then hands the
executor three things that would fail in reproduction: a parked default the composer
overwrites on open, a pin that only guards the harmless half of the wiring, and a
composition that states emptiness three times in one dialog. All are fixable inside
the declared IN scope; none requires reshaping.

**Flow coverage:** 3/6 — the create path is described end to end, but the close-then-open
handoff between two Radix dialogs is unverified and unspecified in ordering; no error
or rollback path exists for a submit that fails from the empty state.

**State coverage:** 5/7 — empty, populated, and the two host variants are covered; the
composer's own start/park state is the gap (critical), and the "empty" state is now
rendered in three places at once.

**Affordance + design quality:** 4/6 — one primary action with absence-not-disabled
semantics is the right rule; the action's touch target (36px) and its label in Track
panels are wrong as written.

**Data:** 5/6 — no new data path, correctly; only the composer's default contradicts
the acceptance line. **System:** 5/6 — nothing new crosses an RPC boundary. **Feasibility:
5/6** — the anchor item is a pre-check against inflight sibling work, not a deliverable;
every other item is a few lines in files the card already reads.

**Compositional quality:** 4/6 — the block belongs in the surface, but it duplicates a
header sentence it should replace.

**Overall verdict:** the plan has gaps. Two are blocking (the parked default, the
positive wiring pin); five are refinement; four are minor.

**Decisions taken (Auto mode, auto-resolved with a default):**

- *Parked default* — thread it through `reset()`, not just the initial state (gap 1). The
  cheap alternative (restate acceptance as "uncheck Start immediately") is rejected: it
  fails the card's own acceptance line on the happy path and leaves the empty state's
  sentence contradicted by its only button.
- *Duplicated copy* — keep the headline, drop the empty case's header description (gap 3).
- *Wiring pin* — a named new test file with two tests, not one (gap 2).

## 2. 🚨 Critical Gaps (Blocking)

- **[state] The parked default is overwritten on every composer open** (critical)
  - **What:** `create-build-dialog.tsx` initialises `startImmediately` to `true`, and
    `resetOnOpen()` restores `true`; `use-project-seed.ts` `openChange` calls that reset on
    every open ("every open resets the dialog to started"). A seeded `useState(false)` dies
    on the open that matters, the card is created with `start:true`, and it leaves the Bucket
    for Triage — the opposite of what the empty state promises.
  - **Flagged by:** States checklist (data state vs. created state), reproduced by critique-review.
  - **Recommendation:** add `defaultStartImmediately = true` to `useCreateBuildSubmit` and use
    it in both the `useState` initialiser and `resetOnOpen()`; expose it on
    `CreateBuildDialogProps`; give each panel controller `openCreate({ parked } = {})` and let
    the Bucket host wire the empty-state action to `openCreate({ parked: true })` while the
    header button keeps `openCreate()`. Add the acceptance line "opened from the empty Bucket,
    'Start immediately' arrives unchecked".
  - **Resolved:** Yes (auto-resolve — the declared acceptance requires it).

- **[affordance] No test proves the hosts pass the action** (critical)
  - **What:** the shipped pin covers "no action when none is passed". Nothing covers
    "an action when one is", so dropping `onCreate` from either host compiles and silently
    restores the dead end. The panel test helpers are green by construction —
    `build-panel-stubs.mjs` replaces the gallery with a marker and
    `panel-header-responsive.test.mjs` asserts a literal children list.
  - **Flagged by:** Feasibility checklist (guard with no door) and critique-review.
  - **Recommendation:** `tests/bucket-gallery-empty.test.mjs`, two tests:
    (a) real `CardGalleryDialog` with and without `onCreate` → no button vs one button plus
    one call; (b) each host rendered with the real `BucketGalleryButton` and a recording
    `onCreate`, using `statefulRenderer` from `tests/bucket-order-modal.test.mjs:312-330`.
    Update §4 IN to name the file and the count.
  - **Resolved:** Yes (auto-resolve — the repo rule "a UI rule with no test is not a rule").

## 3. 🤔 Important Gaps (Refinement)

- **[composition] Emptiness stated three times** — header description, new headline, and
  `emptyText` all sit in one dialog. Fix: `bucketGalleryCopy(0).description` returns `''`
  and `BucketGalleryHeader` renders `DialogDescription` only when non-empty; the block carries
  headline + `emptyText` + optional action. *Resolved: Yes.*
- **[affordance] The only exit is 36px tall** — `EmptyBuildState`'s bare `<Button>` is 36px under a
  repository `min-h-11` rule no gate measures. Fix: `<Button className="min-h-11">` on the new
  action; leave the sibling's debt alone. *Resolved: Yes.*
- **[affordance] 'New issue' contradicts Track headers** — thread `createLabel` beside
  `onCreate`, `track-panel-view.tsx` passing `viewConfig.newLabel`. *Resolved: Yes.*
- **[state] The hill-empty acceptance line has no manual repro** — restate as a component-level
  guarantee demonstrated by test (a). *Resolved: Yes.*
- **[flow] Close-then-open swaps two Radix roots in one commit** — add the acceptance line
  "the composer opens focused and typeable, no stuck body pointer-events", record the ordering
  (close, then `onCreate`), and name the frame-defer or `onOpenChange(false)` mitigation as
  new shape. Failure is *unproven*, not established. *Resolved: Yes.*

## 4. 🔎 Minor Clarifications

- **[design-quality] Hill copy duplication** — unreachable branch; keep `"No cards here."` and
  re-open the item only if hill piles become openable at zero cards. *Resolved: Yes.*
- **[feasibility] `content-start` is a pre-check** — `grep -n content-start components/ui/dialog.tsx`
  on the base branch first; the gallery's own `className` already reaches every `DialogContent`
  branch (className is merged last), so the phone is covered by the same class. Render-check
  375px and ≥768px. *Resolved: Yes.*
- **[design-quality] Icon sentence is wrong, conclusion is free** — no import exists; state
  `<Icon name="PackageReceive" className="h-4 w-4" />` and keep `p-6`, recording inbox-panel's
  `p-8` as pre-existing. *Resolved: Yes.*
- **[data] Test citations drift** — cite `renderGallery` (:79-121) and `statefulRenderer` (:312-330)
  in `tests/bucket-order-modal.test.mjs`; do not build on `tests/helpers/bucket-gallery.mjs`,
  which is untracked sibling work absent from `origin/master`. *Resolved: Yes.*

## 5. ✅ Strengths

- The centring diagnosis is derived from the classes and names the mechanism exactly (implicit
  `auto` rows, `align-content: normal` → `stretch`), with the commit that removed the floor
  (`23a7c93e`, #566) identified — that is why the fix is one class rather than a wrapper.
- The two phantom refusals are the strongest part of the shape: the action arrives as a prop from
  the host that owns the composer, absence rather than a disabled button, and the
  composer-mounted gallery copy deliberately receives nothing.
- IN/OUT is lean and honest: no `ui/empty-state.tsx` extraction under a `fix:` title, no
  `dialog.tsx` edit, no rewording of `emptyText`.
- The signature change is additive-only (optional third parameter), which keeps the existing
  `tests/explore-panel-state.test.mjs` stub valid — verified, not assumed.
- The overlapping sibling card is handled as a rebase risk with a named likely outcome (a
  zero-diff anchor item), which is the right disposition for a shared file.
