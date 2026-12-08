---
name: bucket-gallery-surface-and-toolbar
product_type: software
intent: bugfix
stage: shape
quality: production
appetite: Lean
exploration_count: 3
exploration_hybrid: true
review_mode: Auto
review_mode_source: setup
appetite_fit: fits
appetite_fit_detail: >-
  Six IN scopes, none of them new substrate and none of them a new file: one class string on a
  primitive (three branches), one wrapper row plus a styled class set in a file with 21 lines of
  headroom, one caption line, one new structural pin, one doc entry. This is an ESTIMATE and the
  estimation-bias rules apply. It stops fitting only if the fix is moved off the primitive, which
  buys a pin edit and leaves the next fixed-height dialog to repeat the same defect (§4, §10).
created_at: 2026-12-08
approved: false
assumptions_resolved:
  - core_flow: "CONFIRMED by the card's own two numbered items and the attached before-screenshot. Applied as given: a Bucket with a few cards opens with its tiles halfway down the surface, and its header controls read as an undesigned native dropdown beside an app button. Both are on one surface, opened by one gesture, so neither is re-litigated here."
  - target_user: "CONFIRMED by the surface: one operator supervising a fleet of agent workers on a single host (no auth, no per-user preferences anywhere in the plugin). The Bucket is their parked queue, and the modal is how they scan it."
  - business_rules: "INFERRED — nothing in this card is billable, invited or entitled. The two rules that DO bind are the repo's own: a shared name is imported and never redefined, and a UI rule with no test is not a rule (AGENTS.md, 'UI vocabulary')."
  - risk_domain: "INFERRED — the risk is not regulatory, it is a fix that ships green and still reads centred: the two existing pin files assert source strings and tree shape, not geometry, so only a live one-card and twenty-card pass at wide and narrow widths can prove the first acceptance clause."
  - tech_hints: "INFERRED — Tailwind/CSS only, no dependency, no RPC, no schema. `DialogContent` is the one primitive that creates the free space; `card-gallery.tsx` is at 379 of a 400-line budget, so the toolbar routes through the existing `GalleryHeader` rather than growing a new component."
decision_reads: >
  runs/exec_bmnqg1ae/strategic/context.md (the hand-off synthesis, 10 sections) ·
  recon/setup.md (repository recon, measured at 14265e60) · context/recon-receipt.json ·
  components/ui/dialog.tsx · components/ui/button.tsx · components/ui/icon.tsx ·
  components/board/card-gallery.tsx · components/board/bucket-check-control.tsx ·
  components/board/board-view-toggle.tsx · components/panels/inbox-panel.tsx ·
  lib/design-tokens.ts · lib/bucket-order.mjs · lib/bucket-triage-run.mjs ·
  tests/bucket-topology.test.mjs · tests/bucket-order-modal.test.mjs ·
  scripts/check-source-budgets.mjs · FEATURES.md · session.log
---

# Shape — the Bucket surface and its toolbar

**Stage:** `shape`. Recipe `shape-recon`, task `shape-evidence`, `human_boundary: none`.
**Card:** `card_mra4oo8s`, intent `bugfix`, quality `production`, appetite `Lean`.
**Workspace:** `/home/deploy/repos/bb-plugin-stelow`, branch `fix/bucket-gallery-toolbar`,
HEAD `14265e60`, `package.json` `0.106.0`. Every number below was read at that commit on
2026-12-08; nothing is inherited from a sibling run.
**Inputs:** `recon/setup.md` (measured at the same commit), `runs/exec_bmnqg1ae/strategic/context.md`,
and `context/recon-receipt.json` (`method: cymbal`, `missing: []`, all five optional tools
available). No cymbal call was needed: the blast radius is 16 lines of grep, reproduced in §2.

This document is evidence for shaping. It records who owns each defect, what the fix touches,
and what nothing in the repo can prove. It does not decide the product.

---

## 0. Intent classification (first, per the card)

**`bugfix`, unchanged.** Two owner-visible defects in a shipped surface (`0.106.0`), each with a
named owner in code, neither requiring a new capability. There is no feature hiding in the card:
the sort order, the four options, the persisted choice, the check button and its run line all
already exist and all keep working. What is wrong is *where the free space is distributed* and
*what the controls are made of*.

The temptation to reclassify is real and worth refusing explicitly: "make the header a toolbar"
sounds like design work, but the card's own acceptance says what "toolbar" means here — one
alignment, one density, one component family. That is a class-string change plus one wrapper
element, not a new surface.

---

## 1. What setup measured, and what this pass adds

Setup's four root-cause claims were re-measured here and all four hold. Three additions change
how the fix should be written:

| # | Setup said | Measured at `14265e60` | Effect on the shape |
|---|---|---|---|
| 1 | `DialogContent` is a grid with auto rows and no `align-content` | three grid declarations, `dialog.tsx:296`, `:360`, `:381`; `rg -c "align-content\|content-start" components/ui/dialog.tsx` → **0** | confirmed: the owner is the shell, and it is one defect in three places |
| 2 | `className` is merged last in all three branches | `:296` (`cn(…, className)`), `:360`, `:381` — all three | a caller-scoped fix is **one string**, not two. The base fix still wins on ownership (§4), not on line count |
| 3 | 11 raw `<select>` sites, no `appearance-none` | `rg -ln "<select" components/ \| wc -l` → **11 files**; `rg -c "appearance-none" components/ lib/` → **0** | the styled select has no precedent to copy; its class string must live in exactly one place |
| 4 | the controls are `flex flex-wrap items-start gap-4` | `card-gallery.tsx:204`, inside `DialogHeader` (`flex flex-col space-y-1.5`, `dialog.tsx:407`) | confirmed, and the caption stacks (`card-gallery.tsx:113`, `bucket-check-control.tsx:50`) are what makes `items-start` read ragged |
| 5 | only the gallery sets a fixed height | gallery `md:h-[80dvh]` (`card-gallery.tsx:249`); the other 9 `DialogContent` callers that constrain height use `max-h-*` (§2.3) | the base fix is observable on one desktop surface and two compact ones — the whole blast radius |
| 6 | the topology pin holds a literal className | `tests/bucket-topology.test.mjs:121` matches `className="overflow-y-auto md:h-[80dvh]` | a caller-scoped fix must edit that pin in the same commit; a base fix does not touch it |

Nothing in setup was wrong. The correction is one of emphasis: **`className` is forwarded into
all three branches**, so the "caller vs primitive" choice is a choice about *ownership*, not about
how many strings to write.

---

## 2. Measurement record — executed at `14265e60`, 2026-12-08

### 2.1 The free space is created by `DialogContent`, in three grids

| Branch | Line | Class string (relevant part) | Height source |
|---|---|---|---|
| Compact fullscreen (`fullscreenOnMobile`, every viewport <768px) | `dialog.tsx:296` | `fixed inset-0 z-50 grid h-[100dvh] w-screen grid-cols-[minmax(0,1fr)] gap-4 …`, then `className` | fixed: `h-[100dvh]` |
| Compact drawer (default compact path) | `dialog.tsx:360` | `grid grid-cols-[minmax(0,1fr)] gap-4 overflow-y-auto px-4 …`, then `className` | none: auto height inside the drawer's flex column (`max-h-[92dvh]`, `lib/drawer-side.mjs:25`) |
| Desktop | `dialog.tsx:381` | `fixed … grid w-full max-w-lg grid-cols-[minmax(0,1fr)] … gap-4 …`, then `className` | caller: the gallery passes `md:h-[80dvh]` |

`align-content` is absent from all three (`rg -c` → 0). CSS grid's initial `align-content` is
`normal`, which behaves as `stretch` for grid containers, and `stretch` grows **auto-sized rows**
to consume the free space. The gallery's two rows are both auto (the header, then the `<ul>`), so
at a fixed height the free space is divided between them and the tile row starts at roughly
`header height + half the surplus`.

**This is derived from the cascade, not observed in a browser.** The card's screenshot is the
observation; this pass ran no renderer (§11).

### 2.2 Why the `<ul>`'s `content-start` could never have fixed it

`card-gallery.tsx:158` already carries `grid grid-cols-1 content-start items-start gap-3
sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`, and `tests/bucket-topology.test.mjs:127-142`
pins five of those names plus `items-start`, `gap-3`, and a `doesNotMatch` on
`auto-fit|auto-fill|grid-template-columns`.

`content-start` inside the `<ul>` starts the *tiles* at the top of the `<ul>`. It has no opinion
about where the `<ul>` begins. The surplus is above the list, in the parent grid, which is why
BBP-12's fix went green and the surface still reads centred. The pins sit at
`tests/bucket-topology.test.mjs:117-146` (height/width/scroll at `:118-121`, the ladder at
`:130-147`).

### 2.3 Blast radius: what a base-class fix can reach

| Reach | Count | Evidence |
|---|---|---|
| `fullscreenOnMobile` callers (compact fixed height) | **3** | `card-gallery.tsx:248`, `creation/create-card-shared.tsx:83`, `settings/preset-manager-shell.tsx:40` |
| `DialogContent` callers with a fixed height, desktop | **1** | `card-gallery.tsx:249` (`md:h-[80dvh]`); every other site uses `max-h-*` |
| `mt-auto` consumers (things that would notice a removed stretch) | **0** | `rg -c "mt-auto" components/` → no matches |
| Gallery's own scroll + sizing pinned | 3 asserts | `tests/bucket-topology.test.mjs:118-121` |

A grid with no surplus has nothing for `align-content` to distribute, so the `max-h-*` callers
render identically. The drawer branch is inert for the same reason: its grid has auto height
inside a `flex-col` (`lib/drawer-side.mjs:17-27`).

### 2.4 The header, as it actually renders

```
DialogHeader  (flex flex-col space-y-1.5)                    dialog.tsx:407
├── DialogTitle
├── DialogDescription
└── div  (flex min-w-0 flex-wrap items-start gap-4)          card-gallery.tsx:204
    ├── div (flex min-w-0 flex-col gap-1)                    card-gallery.tsx:100
    │   ├── label (flex min-w-0 items-center gap-2)          :101
    │   │   ├── span TEXT_META  "Sort"                       :102
    │   │   └── select  (h-11 … border bg-background px-2)   :103-106
    │   └── p TEXT_META  {current.hint}                      :113
    └── BucketCheckControl
        └── div (flex min-w-0 flex-col gap-1)                bucket-check-control.tsx:39
            ├── Button variant="outline" (min-h-11)          :40-48
            └── p TEXT_META  {triageRunLine(run)}            :50
```

Two stacks with unequal caption counts (select: label + control + hint; check: control + run
line). `items-start` aligns the tops, which is right, but the row's height is the taller stack, so
one caption always hangs alone. That is the "two widgets on one line" reading the owner reported;
nothing here is a missing component, it is a missing row.

### 2.5 The two controls, measured side by side

| | Sort (`card-gallery.tsx:106`) | Check (`bucket-check-control.tsx:41`) |
|---|---|---|
| element | native `<select>` | `Button variant="outline"` |
| height | `h-11` (44px) | `min-h-11` over the button's `h-9` → 44px |
| border | `border` (default token) | `border-input` (`components/ui/button.tsx:17-18`) |
| background | `bg-background` | `bg-transparent` |
| hover | none (native) | `hover:bg-state-hover` |
| icon | none (the OS draws its own arrow) | `Icon name="Search"` |
| focus | browser default | `focus-visible:ring-1 focus-visible:ring-ring` |
| rounding | `rounded-md` | `rounded-md` |

Same height, different perimeter, different interaction vocabulary. The card's phrase — "a native
control beside the app's own vocabulary" — is literally accurate.

### 2.6 What the tests hold, and therefore what may not move

| Pin | File:line | What it forbids |
|---|---|---|
| Fixed height, width cap, internal scroll, literal caller className | `tests/bucket-topology.test.mjs:118-121` | changing `md:h-[80dvh] md:w-[80vw] md:max-w-[80vw]` or the caller's class string |
| Column ladder, `gap-3`, `items-start`, no content-fit tracks | `tests/bucket-topology.test.mjs:130-147` | changing the `<ul>`'s classes |
| Exactly one header, exactly one `<select>` in it, four options, starting order | `tests/bucket-order-modal.test.mjs:149-186` | moving the control out of the header, adding a second select, losing an option |
| A `<label>` whose text includes "Sort" | `tests/bucket-order-modal.test.mjs:179-183` | replacing the labelled control with an unlabelled one |
| The header's **text** contains the chosen order's hint, and not another order's | `tests/bucket-order-modal.test.mjs:186-205` | deleting the hint, or pasting it once as a constant |

The two last pins are text-shaped, not element-shaped: they survive a caption being moved, but
they fail the moment the hint is dropped. The run line has **no render pin** — only
`tests/bucket-triage.test.mjs:292-316` tests `triageRunLine` as a function. That asymmetry is
D7 below.

### 2.7 Budgets

- `components/board/card-gallery.tsx` — **379 / 400** lines; functions ≤50
  (`scripts/check-source-budgets.mjs:13-14`). 21 lines of headroom.
- `components/ui/dialog.tsx` — 541 lines, but the change is three class strings.
- `components/board/bucket-check-control.tsx` — 94 lines, the precedent for splitting a control
  out of the gallery rather than compressing it.
- `quality:shape`, `lint` and `typecheck` run in the pre-commit hook / CI (§11).

### 2.8 The vocabulary that already exists

| Candidate | Where | Shape |
|---|---|---|
| `Button variant="outline"` | `components/ui/button.tsx:17-18` | `border-input`, `bg-transparent`, `hover:bg-state-hover`, `focus-visible:ring-1 ring-ring`, `CONTROL_HOVER_TRANSITION` |
| `role="group"` | 5 components (`rg -ln`), incl. `board-view-toggle.tsx`, `flow-drawer-details.tsx` | several controls, each its own tab stop |
| Segmented pressed group | `components/panels/inbox-panel.tsx:60-80`, `board-view-toggle.tsx:22-52` | modes/filters as `aria-pressed` buttons, no `role` on the inbox one |
| `Icon` chevron | `components/ui/icon.tsx:304` (`ChevronDown`) | already-imported `Icon` in the gallery (`card-gallery.tsx:19`) |
| Type scale | `lib/design-tokens.ts` | `TEXT_META` is what both captions already wear |
| A styled select | **none** | `appearance-none` → 0 sites in `components/` and `lib/` |

### 2.9 The product record this changes

`FEATURES.md:546-556` describes the Bucket and says the tiles are "top-aligned" — a claim that is
true of the `<ul>` and, today, false of the surface. `:546-551` also says nothing about a toolbar.
The same commit has to make the sentence true of the right box.

---

## 3. Hill chart

**Uphill — not settled here, on purpose:**

- **H1 (uphill) — one caption line, or two aligned captions.** The card asks for one alignment and
  one density, not for one sentence. The recommendation (§4) is one `TEXT_META` line under the row
  carrying both statements: it is the smaller diff, it makes wrapping harmless, and the pins ask
  the header for *text*. The fallback is per-control captions with the row aligned on the
  controls — honest, but it leaves one caption hanging under the shorter stack. Interface
  (or design review) picks; both keep every pin green.
- **H2 (uphill) — what the group is called.** `aria-label` is the only new user-facing string in
  the change. It must name the pile, not the mechanics: "Bucket controls", never "Sorting and
  checking".
- **H3 (uphill) — wrap at compact widths.** Two controls at 360px cannot share a line. `flex-wrap`
  may stay if the caption is shared (wrapping then produces two rows, not two ragged columns); the
  alternative is a deliberate two-row layout below `sm`. The card's acceptance says "one
  alignment", not "one line".

**Downhill — decided by evidence here:**

- **H4 (downhill) — the placement fix belongs to `DialogContent`, not the caller.** §2.1, §2.2, §4.
- **H5 (downhill) — the `<ul>` is not touched.** Already `content-start`, already pinned, already
  correct.
- **H6 (downhill) — the sort control stays a native `<select>`.** §2.6: the a11y baseline and three
  pins are the platform's; only the closed box is painted.
- **H7 (downhill) — the icon comes from `Icon` (`ChevronDown`),** not a CSS background image: the
  file already imports `Icon` and the house precedent is `ReasonLine`'s `ArrowUpDown`
  (`bucket-reason-line.tsx:22`).
- **H8 (downhill) — no new `Select` primitive in `components/ui/`.** One consumer; the third earns
  the primitive (§6).
- **H9 (downhill) — `role="group"`, not `role="toolbar"`.** Two controls with two jobs keep two
  tab stops; `toolbar` implies arrow-key navigation between them, which is a behaviour change the
  card does not ask for and no test would catch.

---

## 4. Proposal

### Problem

Two defects, one surface, one gesture apart.

1. **The tiles do not start at the top of the surface.** `DialogContent` renders a grid with
   auto rows and no `align-content` (`dialog.tsx:296`, `:360`, `:381`; measured absence, §2.1).
   At the gallery's fixed `md:h-[80dvh]` — and at the compact branch's `h-[100dvh]` — the default
   `stretch` divides the surplus between the header row and the tile row, so a small Bucket opens
   with its first tile near the middle. The `<ul>`'s own `content-start` (the BBP-12 fix) is
   correct and could not have fixed a box that is already half empty above it. The owner reads
   "the gallery is not top-aligned"; the code says the shell has no opinion about free space.

2. **The header is two loose stacks, not a toolbar.** A bare `<select>` with the default `border`
   token, `bg-background`, no chevron and no hover, beside a `Button variant="outline"` with
   `border-input`, transparent background and a focus ring — same height, different family
   (§2.5). Each has its own caption, and the row is `items-start` over unequal stacks
   (`card-gallery.tsx:204`), so one caption always hangs alone. The repo has 11 files with a raw
   `<select>` and **zero** `appearance-none` (§2.8): there is no styled select to imitate, which
   is why the control reads unfinished rather than merely plain.

### Solution

Two changes, no new files, no new dependency.

1. **Place the rows where the free space is created.** Add `content-start` to the
   `DialogContent` grid in the desktop branch (`dialog.tsx:381`) and the compact fullscreen branch
   (`:296`), and to the drawer branch (`:360`) for uniformity — inert there, because that grid has
   no surplus (§2.3). One class string per branch, no spacer, no negative margin, no change to the
   `<ul>` or its `content-start`. The primitive now states its rule: **rows start at the top; a
   caller that wants a footer pinned says so.**

2. **Make the header one toolbar.**

   ```
   <div role="group" aria-label="Bucket controls"
        className="flex min-w-0 flex-wrap items-center gap-3">
     <label className="flex min-w-0 items-center gap-2">
       <span className={TEXT_META}>Sort</span>
       <span className="relative inline-flex">
         <select className="min-h-11 cursor-pointer appearance-none rounded-md
                            border border-input bg-transparent pl-2 pr-8 text-sm
                            font-normal text-foreground
                            focus-visible:outline-none focus-visible:ring-1
                            focus-visible:ring-ring">
           …four options, unchanged…
         </select>
         <Icon name="ChevronDown" aria-hidden
               className="pointer-events-none absolute right-2 top-1/2 h-4 w-4
                          -translate-y-1/2 text-muted-foreground" />
       </span>
     </label>
     <BucketCheckControl … />          // button only
   </div>
   <p className={TEXT_META}>{current.hint} · {triageRunLine(run)}</p>
   ```

   - **Row:** `role="group"` with an `aria-label` naming the pile. `items-center`, not
     `items-start`, because the two controls are now the same height and must read on one line.
   - **Sort:** the existing labelled `<select>` with `appearance-none`, the outline perimeter
     (`border-input`, `bg-transparent`, `rounded-md`, `min-h-11`), a focus ring, and the app's own
     `ChevronDown` in a `relative` wrapper. The `<label>` and its "Sort" text stay in the tree; the
     four options and the hint's wording do not change.
   - **Check:** `BucketCheckControl` keeps its button, its state machine and its RPC; only its
     caption moves out so the row has one. The run line is `triageRunLine(run)` either way — the
     same function, rendered one level up.
   - **Caption:** one `TEXT_META` line under the row, carrying the sort hint and the run line,
     separated by a middle dot. One alignment, one density, and a wrap produces a second row rather
     than a second ragged column.
   - **Prose:** `FEATURES.md:546-556` gains the toolbar sentence and moves the top-alignment claim
     from the `<ul>` to the surface.

### Dangers (each with a measured trigger)

| # | Failure | Trigger (measured) | What the design does |
|---|---|---|---|
| D1 | The box is still centred after a green suite | both pin files assert class strings and tree shape, never geometry (`bucket-topology` 117-142, `bucket-order-modal` 149-205) | a live pass at **one** card and **twenty**, at ≥768px and <768px, is the only proof. The card names it; the plan must budget it |
| D2 | The fix lands on the `<ul>` again (the BBP-12 reread) | `card-gallery.tsx:158` already has `content-start`; the surplus is in the parent (§2.2) | only `dialog.tsx` (or, as fallback, the caller's className) may be touched; the `<ul>` is pinned and stays |
| D3 | The caller-scoped fallback breaks the topology pin silently | `bucket-topology.test.mjs:121` matches the literal `className="overflow-y-auto md:h-[80dvh]` | the base fix avoids the pin entirely; if the fallback is chosen the pin is **edited**, never deleted |
| D4 | Two other surfaces shift at compact widths | `fullscreenOnMobile` has 3 callers (§2.3); the compact branch always sets `h-[100dvh]` | eyeball `create-card-shared.tsx:83` and `preset-manager-shell.tsx:40` at a narrow window; this is the whole blast radius |
| D5 | The select loses its label, its hint, or the four options | `bucket-order-modal.test.mjs:149-205` | keep the `<label>`, keep exactly one `<select>` in the header, keep the hint's wording; the tests fail loudly if not |
| D6 | A "styled" select loses keyboard, type-ahead or the mobile picker | `appearance-none` is paint; the element is still a platform `<select>` | no JS, no listbox, no `role="combobox"`; verify in a browser that Tab, arrows, type-ahead and the OS picker still work |
| D7 | The caption merge silently drops the run line | the hint is pinned as header **text**; the run line has **no render pin** (§2.6) — a merge that renders only the hint stays green | the new pin (§5 scope 5) asserts both statements are present in the header's text, and the row's composition |
| D8 | `card-gallery.tsx` crosses its 400-line budget | 379/400, `scripts/check-source-budgets.mjs:13` | the row is a wrapper inside `GalleryHeader` (~4 lines) plus the class set (~1 line); the caption is one line. If it does not fit, the toolbar moves to its own module the way `BucketCheckControl` did — never a compressed class string |
| D9 | A wrap at 360px reintroduces two ragged columns | four order labels of 12–17 characters; the check label is up to 12 (`triageButtonLabel`) | one shared caption (H1) makes the wrapped shape two clean rows; a per-control caption fallback must pair with `items-center` and be eyeballed at 360px |

### Out of scope (stated, not implied)

A new `Select` primitive in `components/ui/`; a listbox, `role="combobox"` or a popover-based
picker; `@supports (appearance: base-select)` theming of the open list; restyling the other 10 raw
selects in the repo; changing the four order options, their persistence, or the value model;
changing the check's RPC, its copy rules or its state machine; the tile layout, the column ladder
or the modal's sizing; a `DialogContent` refactor that collapses the three duplicated grids into
one component; animation or transitions added to the controls.

---

## 5. OUT/IN Scope Table

| IN scope | Outcome | Trade-off (what is sacrificed, and why) |
|---|---|---|
| 1. `content-start` on the `DialogContent` grid — desktop (`dialog.tsx:381`), compact fullscreen (`:296`), drawer (`:360`) | The first tile sits at the top-left of the surface at any card count, wide or narrow | A shared primitive changes for every dialog. Cost: the change is reviewed as a primitive change, and two other compact surfaces need an eyeball pass. Accepted because the alternative — a per-caller class — leaves the next fixed-height dialog to rediscover the same defect, and because `align-content` is a no-op wherever there is no surplus (§2.3) |
| 2. One `role="group"` row in `GalleryHeader` with an `aria-label`, `items-center`, wrap retained | Title block, then controls, on one alignment; a reader can tell "what this pile is" from "what you can do to it" | `role="toolbar"` is rejected, so the two controls keep two tab stops rather than arrow-key navigation — a smaller a11y contract than a toolbar, and the correct one for two unrelated jobs. Cost: the group needs a name, which is the change's only new user-facing string |
| 3. The sort control presented as a product control: `appearance-none`, `border-input`, `bg-transparent`, `min-h-11`, focus ring, `ChevronDown` in a `relative` wrapper, `<label>` and options unchanged | The sort and the check read as the same family, sharing one perimeter and one height | The repo's **first** styled select, so its class string is being established rather than matched. Cost: the class string lives in exactly one place inside `card-gallery.tsx`; the second consumer will copy it and the third will earn the primitive. Accepted because that is the repo's own extraction threshold (§6) |
| 4. One shared `TEXT_META` caption line under the row (sort hint · run line) | One alignment and one density, and wrapping can never produce two ragged columns | Two different statements share a line — "what this order weighs" and "what the last check found" — so they are distinguished only by punctuation. Cost: a reader scanning for the check result reads the hint first. Accepted because the alternative (per-control captions) is exactly the raggedness the card reports; the fallback is named in H1 |
| 5. A structural pin for the row (group contains the select and the check button; both at `min-h-11`; the header's text carries the hint **and** the run line) | The acceptance clause "both controls are the same family of component" has a test, and D7 cannot ship silently | New test surface in a file that currently pins tree shape only. Cost: one more assertion to maintain when the header changes. Authored or red-teamed in a fresh context, per the repo's rule that the implementing agent never certifies its own change |
| 6. `FEATURES.md:546-556` — the Bucket surface and its toolbar, with the top-alignment claim moved to the surface | The product record is true of the box it names, so the next reader can tell which element the sentence is about | Documentation work in the same commit, plus the `AGENTS.md` rule that a user-facing change without its entry does not exist. Cost: none that is defensible; the current sentence is measured at the wrong level |

| OUT scope | Why it is out | Revisit trigger |
|---|---|---|
| A shared `Select` primitive in `components/ui/` | One consumer; the repo's threshold is the third (`bucket-check-control.tsx` was split out for the same reason) | A second surface copies the class string |
| A listbox / `role="combobox"` / popover picker | The card forbids losing the platform keyboard, type-ahead and mobile picker; a listbox costs the three pins that guarantee them (§2.6) | `base-select` support makes the open list themeable, or a design requirement appears that a native select cannot meet |
| Restyling the other 10 raw selects | Not this card; each has its own surface and density | A global control-vocabulary card |
| The four orders, their persistence, the value model | Unchanged behaviour is the card's own a11y clause | A separate ordering card |
| The check's RPC, copy and state machine | `lib/bucket-triage-run.mjs` is a rule module with its own tests (`bucket-triage.test.mjs:292-316`) | The check's evidence changes |
| Collapsing the three `DialogContent` grids into one component | A refactor inside the file that owns the fix; it would double the diff and the review surface for no user-visible outcome | A third duplicated branch appears, or a dialog bug originates in the duplication |
| The tile layout, the 80vw/80dvh sizing, the column ladder | Already correct and pinned (§2.2, §2.6) | A new complaint about the tiles themselves |
| Animation, transitions, hover polish on the new controls | Not asked, and `CONTROL_HOVER_TRANSITION` is a button token; adding it to a select invents a third vocabulary | Design asks for motion |

---

## 6. Alternatives considered

- **A. `content-start` on the `DialogContent` base (recommended).** Owns the defect, is a no-op
  where there is no surplus, and needs no pin edit. Cost: it touches a primitive every dialog
  uses, so it is reviewed as one.
- **B. `content-start` on the gallery's `className`.** One string, forwarded into all three
  branches (§1 row 2), so it fixes desktop and compact identically. Rejected as the primary
  because it treats the symptom at the caller and must repeat for the next fixed-height dialog —
  and it breaks the literal-className pin (`bucket-topology.test.mjs:121`) in the same commit.
  Kept as the fallback if review refuses a primitive change.
- **C. `grid-rows-[auto_1fr]` or `auto-rows-min` on the caller.** Same effect as B with new
  vocabulary nobody else uses. Rejected: two spellings and one meaning.
- **D. A spacer, `mt-auto`, or a negative margin.** Forbidden by the card, and it breaks the
  moment the header grows a line.
- **E. A segmented pressed-button group for the orders** (`InboxToolbar`,
  `inbox-panel.tsx:60-80`). One family and one density already shipped. Rejected: four orders are
  alternatives whose chosen state must read as a sentence, a pressed toggle says "mode", and the
  hint would have nowhere to live.
- **F. `ViewToggle`'s icon-only group** (`board-view-toggle.tsx:22-52`). Smallest and already
  `role="group"`. Rejected: four orders with no words are a memory test, and the card forbids
  losing the label.
- **G. A new `Select` primitive.** The right long-term shape for 11 files. Rejected for this card:
  one consumer, and the class string is being established, not matched.
- **H. Leave the header as-is and only fix the geometry.** Cheapest. Rejected: the card has two
  acceptance clauses and one of them is the toolbar.

---

## 7. Unanswered questions (settled here, with the answer)

1. **Base class or caller class?** **Settled:** base. The caller-scoped string is cheaper by one
   file and costs a pin edit plus a defect that the next fixed-height dialog repeats. If review
   refuses a primitive change, B is the honest answer and its two costs are already named (§6).
2. **One caption line or two aligned captions?** **Settled (recommended):** one line. It is the
   smaller diff, it keeps the pins, and it makes a compact wrap harmless. The fallback is stated
   in H1 and is not worse for the reader who needs the check result first — only for the one who
   needs the hint first.
3. **What does the group's `aria-label` say?** **Settled:** "Bucket controls". It names the pile,
   not the mechanics, and it is the change's only new user-facing string.
4. **Where does the chevron come from?** **Settled:** `Icon name="ChevronDown"`
   (`components/ui/icon.tsx:304`), already imported by this file, in a `relative` wrapper with
   `pointer-events-none`, so the wrapper stays 44px tall and the select keeps its own hit area.
5. **Does the compact toolbar keep `flex-wrap`?** **Settled:** yes, at `gap-3` and `items-center`.
   With one shared caption, a wrap produces two rows with one alignment; the two-row layout below
   `sm` is a design nicety, not a requirement, and it would add a breakpoint the card never asked
   for.
6. **Is `content-start` needed on the drawer branch?** **Settled:** included for uniformity, and
   measured inert (auto height inside a flex column). Excluding it would leave the primitive with
   a rule that holds in two of three branches.
7. **Does anything else depend on the stretch?** **Settled:** no — `mt-auto` has zero matches in
   `components/` (§2.3).

---

## 8. Rabbit holes (timeboxed, must not become scope)

- **R1 — The `DialogContent` refactor.** Three duplicated grid strings are the real smell. Fixing
  them is a good card, not this one. *Timebox:* none. Default: add three tokens, leave the
  duplication.
- **R2 — `base-select`.** `@supports (appearance: base-select)` would let the open list be themed
  and closes the gap a custom listbox exists to fill. *Timebox:* none. Default: native select, one
  closed box.
- **R3 — The other 10 selects.** A shared vocabulary is inevitable; it is a second card.
  *Timebox:* none. Default: one class string in one file.
- **R4 — A visual regression harness for the dialog.** The real reason BBP-12 shipped green is
  that nothing renders. A screenshot pass is infrastructure this card does not own. *Timebox:*
  none. Default: the manual one-card/twenty-card pass, named in D1.
- **R5 — Dark/light token contrast of `border-input` on the new select.** The button already uses
  it and passes review; a select's larger perimeter could read differently. *Timebox:* one glance
  in both themes during the live pass. Default: same token as the button beside it.
- **R6 — The check button's label length at 360px.** `triageButtonLabel` can read "Check again" or
  "Checking…". Two controls plus two labels at 360px will wrap. *Timebox:* one pass. Default: wrap,
  and the shared caption below.

---

## 9. Definition of Done (Product)

- [ ] A Bucket with one card opens with its tile in the top-left corner of the surface.
- [ ] A Bucket with twenty cards fills left to right, row by row, starting at the top-left.
- [ ] Both statements hold at a wide window and at a narrow one, on the same build.
- [ ] The header reads as a toolbar: the title block, then one row carrying the sort and the
      check, on one alignment and one density.
- [ ] The sort control looks like a control of this product — same perimeter and height as the
      button beside it — while still being a labelled native `<select>`.
- [ ] Keyboard, type-ahead, the mobile picker and the screen-reader name of the sort control are
      unchanged or better.
- [ ] `FEATURES.md` describes the surface and the toolbar, and its top-alignment claim names the
      box it is about.

## Acceptance Criteria

1. **Given** a Bucket with exactly one card, **when** the gallery is opened at ≥768px, **then** the
   tile's top edge sits at the top of the content area, with no empty band above it.
2. **Given** the same Bucket, **when** the gallery is opened at <768px (compact branch),
   **then** the tile starts at the top of the surface, not at the vertical middle.
3. **Given** a Bucket with twenty cards, **when** the gallery is opened at ≥768px and at <768px,
   **then** the first tile is at the top-left corner, cards fill left to right then wrap, and no
   row is vertically centred.
4. **Given** any open Bucket, **when** the header is read, **then** the title block is followed by
   one row containing both the sort control and the check button, with one caption line under
   them.
5. **Given** the open gallery, **when** the sort control is inspected, **then** it is the only
   `<select>` in the modal, it is inside a `<label>` whose text includes "Sort", it has the four
   options, and it wears the same border, background and height vocabulary as the button beside it.
6. **Given** the sort control focused, **when** the reader uses Tab, the arrow keys, type-ahead or
   the OS picker, **then** every behaviour matches the shipped native select, and the accessible
   name is still "Sort".
7. **Given** a check that has never run, **when** the header is read, **then** the shared caption
   states that the bucket has not been checked, and it does so beside the chosen order's hint.
8. **Given** a Bucket sorted by "Worth doing first", **when** the header is read, **then** the
   value order's hint is present; **when** "Oldest first" is chosen, **then** the value order's
   hint is gone and the oldest hint is present.
9. **Given** the create-card dialog and the preset manager at a narrow window, **when** they are
   opened, **then** their content starts at the top of the surface and nothing is clipped.
10. **Given** a dialog that sets only `max-h-*` (e.g. the GitHub issues dialog), **when** it is
    opened wide, **then** its layout is unchanged from the previous build.

---

## 10. `appetite_fit` — `fits` (Lean), as an estimate

| Check | Result |
|---|---|
| IN scopes | 6 |
| Files touched | `components/ui/dialog.tsx` (3 class strings), `components/board/card-gallery.tsx` (row + class set + caption), `components/board/bucket-check-control.tsx` (caption removed from the control), `FEATURES.md`, 1–2 test files |
| New files | 0 |
| New dependency / RPC / schema | 0 / 0 / 0 |
| Hill decisions | 6 downhill (H4–H9), 3 uphill (H1 caption discipline, H2 group name, H3 wrap) |
| Highest-risk item | D1 — a green suite over a still-centred box; the mitigation is a live pass, not code |
| Lines of headroom | 21 in `card-gallery.tsx`; the change is ~12–18 lines there |

Nothing here is cut for seeming complex. The geometry fix is three tokens; the toolbar is a
wrapper, a class set and one caption line; the select is the same element with a different box.
The estimation-bias rules apply — this is an estimate, and the model's instinct that "a design
change is a large change" is exactly the bias being corrected.

**The named cut, if the human wants one:** scope 5 (the new structural pin). Dropping it saves one
test file and costs the guarantee that the toolbar stays a toolbar — the acceptance clause would
then live only in review, which is the mechanism `AGENTS.md` says has already failed for
`min-h-11`. **That decision is the human's, not this document's.**

---

## 11. Evidence hygiene

- Every code fact carries `path:line`, read at `14265e60` on 2026-12-08. No file was modified by
  this pass; `state.md`, gates and completion state were not touched.
- **Measured live for this pass:** the three `DialogContent` grids and the absence of
  `align-content`; the `className` forwarding in all three branches; the `fullscreenOnMobile`
  caller inventory; the `max-h-*` caller inventory; `mt-auto` → 0; the 11 files containing a raw
  `<select>` and `appearance-none` → 0; the five `role="group"` components; `ChevronDown` in the
  icon map; the two control class strings; the file/function budgets; the two pin files' exact
  assertions; the `FEATURES.md` lines.
- **Derived, not rendered:** the geometry explanation in §2.1 (grid `align-content: normal` →
  `stretch` over auto rows). The card's screenshot is the observation; this pass ran no browser,
  no dialog and no screenshot. The compact and desktop halves of acceptance 1–3 are therefore a
  prescription to verify, not a measurement.
- **Not run:** `npm test`, `typecheck`, `lint`, `quality:shape`, `test:bucket`. The commands are
  named in §11 of `recon/setup.md`; the shape stage does not execute code.
- **No fabrication:** no test output, no measured pixel, no browser result is asserted. Where a
  claim is an inference (the row heights, the percentage of the surface the tile starts at), the
  text says so.
- **Reproducible greps** (all from the repo root at `14265e60`):

  ```
  rg -n "grid-cols-\[minmax" components/ui/dialog.tsx          # :296, :360, :381
  rg -c "align-content|content-start" components/ui/dialog.tsx   # 0
  rg -c "mt-auto" components/                                    # 0
  rg -ln "<select" components/ | wc -l                           # 11
  rg -c "appearance-none" components/ lib/                       # 0
  rg -ln 'role="group"' components/ | wc -l                      # 5
  rg -n "fullscreenOnMobile" components/                         # 3 callers
  wc -l components/board/card-gallery.tsx                        # 379
  ```

---

```
stage          : shape
description    : Two defects, two owners. The placement defect belongs to DialogContent — all
                three branches are grids with auto rows and no align-content, so at the gallery's
                md:h-[80dvh] (and the compact branch's h-[100dvh]) the default stretch divides the
                surplus between the header row and the tile row and the tiles start mid-surface;
                the <ul>'s content-start (BBP-12) is correct and could not fix it. Fix: three
                tokens on the primitive, nothing on the caller, nothing on the <ul>. The header is
                two loose stacks of unequal captions: a bare <select> (default border,
                bg-background, no chevron) beside a Button variant="outline" (border-input,
                bg-transparent, focus ring), both h-11, in flex flex-wrap items-start gap-4. Fix:
                one role="group" row (aria-label, items-center, wrap retained) with the existing
                labelled select presented through the outline token set (appearance-none,
                ChevronDown from Icon) and one shared TEXT_META caption carrying the sort hint and
                the run line. No new file, no new dependency, no new Select primitive (one
                consumer; the third earns it), no listbox (the card forbids losing the platform
                keyboard/type-ahead/mobile picker, and three pins hold the label and the options).
                Six IN scopes; appetite_fit: fits.
status         : done
artifacts      : runs/exec_gpd1bmfk/recon/shape.md
inputs         : runs/exec_bmnqg1ae/strategic/context.md, recon/setup.md,
                context/recon-receipt.json, components/ui/{dialog,button,icon}.tsx,
                components/board/{card-gallery,bucket-check-control,board-view-toggle}.tsx,
                components/panels/inbox-panel.tsx, lib/{design-tokens.ts,bucket-order.mjs,
                bucket-triage-run.mjs}, tests/{bucket-topology,bucket-order-modal,
                bucket-triage}.test.mjs, scripts/check-source-budgets.mjs, FEATURES.md
next-candidate: critique
gate           : none
rework-on      : shape
```
