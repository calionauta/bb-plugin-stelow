---
stage: context
task: context-synthesis
recipe: strategic-context
skill: stelow-workflow-orchestrator
workflow_id: card_mra4oo8s
generated_at: 2026-12-08T15:11:11Z
workspace: /home/deploy/repos/bb-plugin-stelow
commit: 14265e60 (package.json 0.106.0)
inputs:
  - strategic/context-analysis.md
intent: bugfix
appetite: Lean
review_mode: Auto
outputs_for: shape
---

# Strategic context — two complaints, two owners, and one primitive that has no opinion about free space

Synthesis of `strategic/context-analysis.md` (multi-method market analysis, Variant 1, adapted in-domain).
This is the hand-off document: **Shape reads this**, and follows a link into the analysis only when it
needs the argument behind a bullet.

---

## 1. The card in one paragraph

The owner reports two things about the same modal: the tiles of a small Bucket start halfway down the
surface, and the header controls look like a native dropdown dropped beside the app's own button. They are
not one ticket. Complaint 1 is a **geometry defect whose owner is the dialog shell** — `DialogContent`
renders `grid` with auto rows and no `align-content` in any of its three branches, so at a fixed height the
header row absorbs the free space and the `<ul>` begins below a stretched header; the `<ul>`'s own
`content-start` (BBP-12) is correct and could never have fixed it. Complaint 2 is a **missing vocabulary**:
the repo has 11 raw `<select>` sites and **zero** `appearance-none` — there is no styled select anywhere to
copy, so the sort control cannot be "presented as one" by imitation, only by building the first one.
Both are cheap; the expensive mistake is fixing either at the wrong level.

**Thesis handed to Shape:** put `content-start` where the free space is created (the `DialogContent` base,
all branches), style the existing labelled `<select>` rather than replacing it, and put both controls in one
`role="group"` row with one shared meta line — then let the two existing test files keep pinning the
behaviour the card says must not change.

---

## 2. Executive summary (the twelve bullets Shaping needs)

1. **The placement owner is the shell, proven by inspection of all three branches.** `DialogContent` has
   three `grid-cols-[minmax(0,1fr)]` declarations — compact fullscreen `h-[100dvh]`
   (`components/ui/dialog.tsx:296`), drawer interior (`:360`), desktop content (`:381`) — and
   `rg -c "align-content|content-start" components/ui/dialog.tsx` → **0**.
2. **Only one call site sets a fixed height; the rest cannot show the defect.** The gallery sets
   `md:h-[80dvh]` (`components/board/card-gallery.tsx:249`); the other **10** height-setting call sites use
   `max-h-*` (measured across `components/`), where there is no free space for `align-content` to
   distribute. So the gallery is the first surface large enough to expose a primitive that has no opinion.
3. **Nothing depends on the stretch being there.** `rg -n "mt-auto" components/` → **no matches**: no dialog
   pins a footer to the bottom with `margin-top: auto`, so removing the stretch breaks no consumer.
4. **A caller-scoped fix is one string, not two — the analysis was wrong on this point, and it matters.**
   `className` is forwarded into all three branches (`:296` via `className={className}` in `cn`, `:360`,
   `:381`), so one addition on `card-gallery.tsx:249` covers desktop *and* compact. Measured, not inferred.
   The base-class fix is still preferred, but for the right reason: it is the owner of the defect, not the
   cheaper spelling of it.
5. **The base fix is observable in exactly one other place.** Three callers pass `fullscreenOnMobile`
   (`create-card-shared.tsx:83`, `preset-manager-shell.tsx:40`, `card-gallery.tsx:248`); the compact branch's
   fixed `h-[100dvh]` means those two other surfaces also stop stretching. That is the change's whole blast
   radius, and it is a two-surface visual check, not a code risk.
6. **One pinned test will fail if the fix is written in the caller's className.** `tests/bucket-topology.test.mjs:118,121`
   assert the source literally contains `className="overflow-y-auto md:h-[80dvh]`, so a caller-scoped class must
   update that pin in the same commit; a base-class fix leaves the pin untouched. *This is the cost of the
   fallback, and Shape should know it before choosing.*
7. **The header is ragged by construction, not by accident.** `DialogHeader` is `flex flex-col space-y-1.5`
   (`dialog.tsx:402`) and the controls are `flex min-w-0 flex-wrap items-start gap-4` (`card-gallery.tsx:204`),
   each a `flex-col gap-1` stack: the sort stack carries a one-line hint, the check stack carries a run line
   (`bucket-check-control.tsx:39-50`). Unequal caption heights with `items-start` is exactly the ragged
   two-column reading the owner reported.
8. **The two controls are the same height and not the same family — measurably.** Select:
   `h-11 … rounded-md border bg-background px-2` (`card-gallery.tsx:106`). Button `variant="outline"`:
   `border border-input bg-transparent hover:bg-state-hover` (`components/ui/button.tsx:17-18`) with
   `min-h-11 cursor-pointer` (`bucket-check-control.tsx:41`). Same height, different border token, different
   background, no chevron, no icon, no shared perimeter.
9. **The repo's own answer to "a bar over a dataset" already exists three times, and none of them fits.**
   `role="group"` appears in **5** components; the closest are `ViewToggle` (`board-view-toggle.tsx:26`,
   icon-only, `aria-pressed`, `min-h-11`) and `InboxToolbar` (`components/panels/inbox-panel.tsx:60-80`, a
   bordered segmented group of pressed buttons, labelled by `aria-label` alone — no `role`). Both are *modes and filters*; four sort orders are alternatives whose chosen state must
   read as a sentence, which is what the `<select>` was chosen for in the first place (its own docstring,
   `card-gallery.tsx:89-98`).
10. **The a11y guarantee is the reason not to rebuild the control, and the card already says so.** The card
    permits "the `<select>` may stay underneath"; the platform gives keyboard, type-ahead, mobile picker and
    AT labelling for free; `bucket-order-modal.test.mjs:146-177` pins exactly one `<select>` in the header,
    one `<label>` whose text includes "Sort", the four options, and the starting order. A button-listbox
    would cost that pin and buy pixels CSS can paint.
11. **The hint and the run line are both statements about the pile, and they are captions of two different
    things.** Keeping them per-control is defensible only if the row aligns them; collapsing them into one
    meta line is the cheaper reading and the smaller diff, but it merges "what this order weighs" with
    "what the last check found". The pins survive either way — `bucket-order-modal.test.mjs:186-205` asks the
    **header's text** for the hint, not a particular `<p>`.
12. **The file budget decides where the code may live.** `card-gallery.tsx` is at **379 of 400** lines and
    `quality:shape` runs in the pre-commit hook (`scripts/check-source-budgets.mjs:13-14`). The existing
    `BucketCheckControl` split is the precedent: a seam, never a compressed line. A toolbar row and a styled
    select add roughly 12–18 lines to this file — inside budget, but only if the select's classes are not
    written twice.

---

## 3. Where the two complaints land

| # | Claim | Verdict | Cost class | Why |
|---|---|---|---|---|
| **C1** | first tile must sit top-left of the surface | **Ship at the primitive** — `align-content` on the grid that owns the free space | **S** | One class string ×3 branches; no consumer depends on the stretch (measured) |
| **C2** | sort control must look like this product | **Ship as first styled `<select>`** — `appearance-none`, chevron, `border-input` perimeter, `min-h-11` | **S** | The behaviour is the platform's; only the closed box is new |
| **C3** | check action belongs in the same toolbar | **Ship** — one `role="group"` row, not a second surface | **S** | The header already owns both controls; the fix is alignment and perimeter, not relocation |
| **C4** | both controls share one alignment and density | **Ship, with a decision left to design** — shared meta line vs. baseline-aligned captions | **S** | See §5; the pins do not care, the reader does |
| **C5** | FEATURES.md updated | **Ship in the same commit** | **S** | The Bucket entry (`FEATURES.md:546-551`) already claims "top-aligned" and says nothing about a toolbar |

---

## 4. Decision A — who places the tiles

Four candidates; only the first is the owner.

| Candidate | Where the change lands | Desktop gallery | Compact gallery | Other surfaces | Test impact |
|---|---|---|---|---|---|
| **A. `content-start` in the `DialogContent` base, all three branches** | `dialog.tsx:296,360,381` | fixed | fixed | the 2 other `fullscreenOnMobile` callers stop stretching at compact widths | none |
| **B. `content-start` on the caller's `className`** | `card-gallery.tsx:249` — **one string, forwarded to all three branches** | fixed | fixed | none | breaks `bucket-topology.test.mjs:118,121` → pin must move in the same commit |
| C. `grid-rows-[auto_1fr]` / `auto-rows-min` on the caller | same as B | fixed | fixed | none | same pin break; new vocabulary for the same result |
| D. spacer, `mt-auto`, negative margin | inside the gallery | looks fixed | looks fixed | none | forbidden by the card ("do not paper over it"), and it breaks the moment the header grows |

**Recommendation: A**, with B written down as the fallback and its two costs named (a pin edit, and a fix
that the next fixed-height dialog will have to repeat).

Why A wins on the merits rather than on line count:

- **The defect is a property of the primitive.** Every `DialogContent` branch is a `grid` with auto rows and
  no `align-content`; the gallery is simply the first caller whose content is shorter than its box. The
  compact branch already sets `h-[100dvh]` for every caller — a primitive that fixes a height and then leaves
  row distribution to chance is the bug, and it is one sentence in each branch.
- **It is a no-op where there is no free space.** `align-content` only distributes surplus; the 10 `max-h-*`
  callers never have surplus, so they render identically. That is the proof that the base is safe, and it is
  measured (the call-site inventory above), not hoped for.
- **The two other compact callers are checked, not assumed.** The create-card dialog and the preset manager
  get a top-aligned body on narrow viewports — the reading a fullscreen sheet should have had anyway. The
  card's own acceptance ("one card and twenty, a wide and a narrow window") already forces that pass; extend
  it to those two surfaces and the change is verified rather than reasoned.

**What Shape must not do:** reach for `align-content` on the `<ul>`. It is already `content-start`
(`card-gallery.tsx:158`) and pinned by `bucket-topology.test.mjs`; the free space is above it, not inside it.
That is precisely the misreading that let BBP-12 ship green.

---

## 5. Decision B — what the toolbar is made of

**Chosen shape: one `role="group"` row, two controls, one perimeter vocabulary, one caption discipline.**

- **Row:** `role="group"` with an `aria-label` naming the pile's controls ("Bucket controls"). `role="group"`
  is the repo's established shape for "several controls, each with its own Tab stop" (5 components), and it
  is the correct one here: two controls with two jobs must keep two tab stops, unlike `role="toolbar"`.
- **Sort:** the existing labelled `<select>`, `appearance-none`, a chevron `Icon` positioned in a wrapping
  relative element, `border border-input bg-transparent`, `rounded-md`, `min-h-11`, `cursor-pointer`, and a
  `focus-visible` outline — i.e. the same tokens as `Button variant="outline"` beside it. **Keep the
  `<label>` in the tree**: the pin asks the header for a `<label>` whose text includes "Sort".
- **Check:** `Button variant="outline"` unchanged. Its own docstring and state machine stay; only its container
  changes.
- **Density:** both at `min-h-11`, `items-center` on the row (`items-start` is what made two unequal caption
  stacks ragged). `flex-wrap` may stay for compact widths — at 360px two controls cannot share a line — but
  the wrap must not reintroduce two ragged columns; that is the argument for one meta line.
- **Captions:** *one* meta line under the row, carrying the sort hint and the run line, is the recommendation
  (smaller diff, one alignment, and it makes wrapping harmless). The alternative — keep each caption under its
  control and align the row on a shared baseline — is the honest fallback if design judges that "what this
  order weighs" and "what the check found" are too different to share a line. Either way the pins survive,
  because they assert the header's *text*.

**The four alternatives the repo already has, and why each loses** (this table is the PR justification the
card asks for):

| Alternative | What it gives | Why it loses |
|---|---|---|
| **A segmented pressed-button group** (`InboxToolbar`, `inbox-panel.tsx:60-80`) | one family, one density, already shipped | four orders are alternatives with a *sentence* each; a pressed toggle says "mode", and the hint has nowhere to live. It would also cast the check — an action — into the same vocabulary as a mode |
| **`ViewToggle`'s icon-only group** (`board-view-toggle.tsx:22-52`) | smallest, `role="group"`, `min-h-11`, focus ring | three icons can carry three views; four orders with no words are a memory test, and the card forbids losing the label |
| **A native `<select>` left bare** (today) | zero work, the a11y baseline | the complaint itself: `border` + `bg-background` + no chevron is not the app's perimeter, and the surface then teaches the reader that its controls are unfinished |
| **A new `Select` primitive in `components/ui/`** | the right long-term shape for 11 call sites | one consumer. The honest threshold is the third; start it here and a second surface copies the classes, the third earns the primitive |

**Stated consequences Shape should inherit:** this is the repository's **first** styled select
(`appearance-none` → 0 in `components/`), so the token set is being established, not matched — which is a
reason to keep the class string in exactly one place inside `card-gallery.tsx` and to leave extraction to
the third consumer. And `@supports (appearance: base-select)` is closing the remaining gap (the open list
becomes themeable by CSS), so a button-listbox built today is a component to delete later.

---

## 6. Recommended focus areas (a Lean appetite's worth of work)

**Must be in the shaped scope — the card is incoherent without them:**

- **F1 · Placement at the primitive.** `content-start` on the `DialogContent` grid in all three branches;
  verified on the gallery at one card and at twenty, wide and narrow; the two other compact callers
  eyeballed.
- **F2 · One toolbar row.** `role="group"` with an `aria-label`; sort and check in it; `items-center`;
  `flex-wrap` retained for compact.
- **F3 · The styled select.** `appearance-none` + chevron + `border-input`/`bg-transparent`/`min-h-11` +
  `focus-visible`, `<label>` preserved, the four options and the hint unchanged in content.
- **F4 · One caption discipline** (shared meta line, or baseline-aligned captions — design's call, one of the
  two, not both).
- **F5 · The same-commit prose.** `FEATURES.md:546-551` gains the toolbar sentence and states that the
  *surface* owns the top alignment, so the next reader can tell which box the claim is about.

**Should be in scope, cheap and already decided by existing pins:**

- **F6 · Keep both pins green without weakening them.** `bucket-topology.test.mjs` (fixed height, internal
  scroll, the column ladder, no `auto-fit|auto-fill`) and `bucket-order-modal.test.mjs` (one header
  `<select>`, a "Sort" label, the four options, the hint's text). If Shape chooses the caller-scoped fix, the
  topology pin's literal className must be updated — *not* deleted or loosened.
- **F7 · A new pin for the row.** The card's acceptance has a structural half ("both controls are the same
  family of component") that no test currently holds. One assertion on the header: the group carries both
  controls, at `min-h-11`. This is the rule that would otherwise rot the way `text-[11px]` did.

**Explicitly out of scope now, with the trigger that changes it:**

- A shared `Select` primitive (trigger: a **third** consumer), a listbox, `base-select` styling, and a
  token constant in `lib/design-tokens.ts` (trigger: the second site copying the class string). Each is a
  real future; none is the card.

---

## 7. Consolidated opportunities (ranked, for Shape/Critique to attack)

| Rank | Opportunity | Why it matters | Effort | Evidence |
|---|---|---|---|---|
| 1 | `content-start` on the `DialogContent` grid | The card's first acceptance clause, and the fix BBP-12 could not make from below | S | `dialog.tsx:296,360,381`; `align-content` count 0 |
| 2 | The styled, still-native select | The card's second clause without spending the a11y guarantee | S | `card-gallery.tsx:106`; `appearance-none` count 0 |
| 3 | One `role="group"` toolbar row | Turns two loose stacks into one bar; kills the ragged caption columns | S | `card-gallery.tsx:204`; `DialogHeader` at `dialog.tsx:402` |
| 4 | One caption discipline | The difference between "a toolbar" and "two widgets on one line" | S | hint `card-gallery.tsx:113`; run line `bucket-check-control.tsx:50` |
| 5 | A pin for the row's composition | The acceptance clause that no test holds today | S | `tests/bucket-order-modal.test.mjs` has no per-control placement/isolation assertion |
| 6 | `FEATURES.md` toolbar sentence + surface-level alignment claim | The doc's current sentence is true only of the `<ul>`; after this change it is true of the surface | S | `FEATURES.md:546-551` |
| — | Shared `Select` primitive / listbox / `base-select` theming | Deferred with named triggers; one consumer today | M–L | §5, §6 |

---

## 8. Open questions Shape/Design should resolve (deliberately not resolved here)

1. **Base class or caller class?** (§4) The synthesis recommends base; the fallback costs one pin edit. If
   design wants zero visible change on two unrelated surfaces in this card, B is the honest answer.
2. **One meta line or two aligned captions?** (§5) Both keep the pins; only one keeps the wrap harmless.
3. **What the `aria-label` says.** It must name the pile, not the controls' mechanics ("Bucket controls",
   not "Sorting and checking"), and it is the only new user-facing string in the change.
4. **Does the chevron come from `Icon`?** `Icon` is already imported by this file (`card-gallery.tsx:18`) and
   `ReasonLine` draws its `ArrowUpDown` the same way (`bucket-reason-line.tsx:22`); reusing it is the house
   answer, and it decides whether the wrapping element is `relative` or a CSS background is used.
5. **Whether the compact branch's toolbar keeps `flex-wrap`** or goes to a two-row layout deliberately at
   `sm` and below. The card's acceptance says "one alignment", not "one line".

---

## 9. Risks Shape must carry

| Risk | Severity | Mitigation |
|---|---|---|
| Fix lands on the `<ul>` again (the BBP-12 reread) | **High** | Only touch `dialog.tsx` (or the caller's `className`); the `<ul>` is already correct and pinned |
| A green test suite with the still-centred box | **High** | The pins assert source strings and tree shape, not geometry — a live one-card and twenty-card pass, wide *and* narrow, is the only proof. Do it, don't infer it |
| The two other `fullscreenOnMobile` callers regress at compact widths | Medium | Base fix's whole blast radius; eyeball create-card and the preset manager on a narrow window |
| The styled select loses the label or the pin | Medium | Keep `<label>` in the tree; keep exactly one `<select>`; assert "Sort" text survives |
| `card-gallery.tsx` crosses 400 lines | Medium | 21 lines of headroom; the `BucketCheckControl` seam is the precedent, and the row is ~10 lines |
| Toolbar wraps and reintroduces two ragged columns | Medium | One shared meta line, or a deliberate two-row compact layout — decide, don't leave it to `flex-wrap` |
| `FEATURES.md` keeps a claim measured at the wrong level | Medium | F5: name the surface, in the same commit |

**Falsifiers that would overturn the thesis:** if the live one-card pass shows the tiles already at the top
(then the owner's screenshot is of something else and §4 is moot); if `content-start` on the base visibly
breaks a `max-h` dialog (then the no-free-space argument is wrong and the caller-scoped fix is the answer);
if the styled select loses any keyboard behaviour in a real browser (then the modelling was wrong and the
`<select>` must revert to bare while the toolbar keeps its perimeter).

---

## 10. Evidence and provenance

- **Primary input:** `strategic/context-analysis.md` (this run; `stelow-product-multi-method-market-analysis`,
  Variant 1 adapted in-domain — Variant 2's news cycle does not exist for a modal in a host plugin).
- **Independently re-verified for this synthesis** (not inherited): the three `DialogContent` branches, their
  exact class strings and the **absence** of `align-content` (`dialog.tsx:296,360,381`); that `className` is
  forwarded into all three branches (`:296` `cn(…, className)`, `:360`, `:381`) — the measurement that
  corrects the analysis's "must be written twice"; the fixed-height call-site inventory (gallery `md:h-[80dvh]`
  vs. **10** `max-h-*` sites); `mt-auto` → 0 matches; the 3 `fullscreenOnMobile` callers; `DialogHeader`'s
  `flex flex-col space-y-1.5`; the header wrapper and the two caption stacks
  (`card-gallery.tsx:204`, `:97-116`, `bucket-check-control.tsx:39-50`); the `outline` button tokens
  (`button.tsx:17-18`); `role="group"` in 5 components, and both house toolbars
  (`inbox-panel.tsx:60-80`, `board-view-toggle.tsx:22-52`); the two pin files
  (`tests/bucket-topology.test.mjs:118,121,146`, `tests/bucket-order-modal.test.mjs:146-205`); the file/function
  budgets (`scripts/check-source-budgets.mjs:13-14`) against `card-gallery.tsx` at 379 lines; and the
  `FEATURES.md` Bucket entry at `:546-551`.
- **External evidence:** published guidance only — native `<select>` as the accessible baseline, and
  `@supports (appearance: base-select)` for theming the open list — both already cited in the analysis.
  No market size, competitor or statistic is asserted anywhere in this chain, because the subject has no
  market.
- **Not done:** the card's screenshot was **not available to this run**, so "before" is derived from the CSS
  cascade plus the owner's text; nothing was reproduced in a browser; no dialog was rendered, so the
  two-surface compact check is a prescription, not a measurement. No `state.md`, gate or completion file was
  read for mutation or written.
