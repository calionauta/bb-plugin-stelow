# Context analysis — the Bucket gallery: a surface that reads centred, and a header with no vocabulary

**Card:** `card_mra4oo8s` (workflow `sw-card_mra4oo8s`) · **Stage:** `context` · **Intent:** bugfix
**Subject:** the Bucket gallery modal in `components/board/card-gallery.tsx` — vertical placement of its
tiles, and the design of its header controls
**Variant applied:** Variant 1 — General Deep Analysis (3 horizons × PESTLE / Foresight / Delphi / Wardley)
**Date:** 2026-12-08 · **Workspace:** `/home/deploy/repos/bb-plugin-stelow` @ `14265e60` (release 0.106.0),
branch `fix/bucket-gallery-toolbar`

> **Why Variant 1 and not Variant 2.** The Weekly Intelligence Canvas tracks a 7-day news cycle in a
> moving external market. This subject has no news cycle: the surface is a modal in a host plugin, the
> comparables (native form controls, toolbar patterns) have been stable for a decade, and the report is
> about *this repository's own component vocabulary*. A canvas would produce announcement rows for a
> landscape that is stationary. Variant 1's horizon structure is what the question needs.
>
> **Why no ask round.** The card supplied topic, intent, quality (`production`) and review mode (`Auto`),
> and `humanBoundary: none`. The ask contract exists to avoid *guessing* the question, not to re-ask one
> already answered in the card body.

---

## 1. The job, stated as a job (JTBD)

The card carries two complaints that are not one ticket. They share a surface and nothing else.

**Job A — placement.** *"When I open a Bucket that holds three cards, I need the pile to start where a
pile starts — top-left — so that the size of the bucket reads as the size of the pile, not as whitespace
above it."* This is a **geometry** job. The reader is not asking for a nicer modal; they are reading an
empty upper half as a signal ("is it loading?", "did my cards go somewhere?").

**Job B — vocabulary.** *"When I look at the header, I need to see one bar that tells me what this pile
is and lets me act on it, in this product's own language — not a native dropdown dropped next to a
styled button."* This is a **legibility of authority** job. A native `<select>` inside an otherwise
designed surface reads as unfinished, and an unfinished header invites the reader to distrust the
control's effect on the order of their own cards.

There is a third job the card states only implicitly, and it is the one that decides the shape: **do not
fix A by breaking the thing that works.** BBP-12 (#566) already taught the tile grid to fill left to
right (`content-start items-start`, one explicit column ladder). The geometry still reads centred, so
the placement owner is *upstream of the `<ul>`*, and a fix that adds a spacer or a negative margin to
the `<ul>` would re-break what BBP-12 established.

## 2. Domain detection

The surface sits in a domain collision, and naming it decides the vocabulary:

| domain | the artifact | what "correct" means | where this repo stands |
|---|---|---|---|
| **Dialog shell / layout primitive** | a `DialogContent` grid, three branches (desktop, drawer, compact fullscreen) | rows must not absorb free space the caller did not ask to fill | `components/ui/dialog.tsx`, `grid grid-cols-[minmax(0,1fr)] gap-4` ×3, **`align-content` appears 0 times** |
| **Gallery / grid** | equal tracks on a declared ladder, one gap | tiles fill left→right, then wrap; no content-fitted tracks | already correct (`card-gallery.tsx:158`; pinned by `tests/bucket-topology.test.mjs`) |
| **App toolbar** | a row of controls over a dataset, one density, one alignment | the controls read as one family and one bar | absent as a primitive — the closest precedents are `InboxToolbar` (`components/panels/inbox-panel.tsx:60`) and `ViewToggle` (`components/board/board-view-toggle.tsx`, `role="group"` in 5 components) |
| **Native form control** | a `<select>` with a real label | keyboard, type-ahead and AT behaviour for free; every custom listbox is measured against it | 11 files use a raw `<select>`; **`appearance-none` appears 0 times** — the repo has no styled-select precedent at all |

The fourth row is the finding. The card asks that the sort control "look like a control of this product
(the `<select>` may stay underneath for behaviour and accessibility, but it must be presented as one)".
Here the card is right for a reason it does not state: **the accessibility baseline the card wants to
keep is exactly what the platform already gives.** Native `<select>` is universally described as the
baseline — full keyboard, type-ahead, mobile wheel picker, voice-control labels — and the standard
practitioner advice is *style it, do not replace it*
([ariaprobe](https://ariaprobe.com/en/guides/accessible-select),
[MDN, custom form controls](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/How_to_build_custom_form_controls)).
Building a listbox from buttons would cost the guarantee the test at
`tests/bucket-order-modal.test.mjs:150` was written to protect, and would buy pixels the CSS can paint.

## 3. Recent Past (through 0.106.0)

**PESTLE.** *Political:* the standing rules that govern this change are written down, and together they
forbid both shortcuts a reviewer would reach for. `AGENTS.md`: *"Never satisfy a LoC budget with minified
JSX, …"*, and the file this change touches is at 379 of 400 lines — so the fix may not be bought by
compressing the header. And `FEATURES.md` discipline (*"a feature without an entry does not exist"*) has
already committed the doc to a claim this card shows to be false (below).
*Economic:* the cost unit in this repo is not CPU, it is the **file budget**: `card-gallery.tsx` is 379
lines against a 400-line ceiling, and `quality:shape` runs in a pre-commit hook. Any fix that adds
layout markup to that file spends the scarcest budget in the change — which argues for fixing the
primitive, not the caller. *Social:* the reader arrives from three call sites (the Build header, the
bucket group, the hill piles — see `BucketCheckControl`'s docstring), so the header has to work as a
modal *and* as the thing a reader compares across those three entries. *Technological:* `DialogContent`
has three layout branches and **three** `grid-cols-[minmax(0,1fr)]` declarations, none of which sets
`align-content` (measured: `rg -c "align-content|content-start" components/ui/dialog.tsx` → `0`).
*Legal:* none material beyond accessibility expectations already encoded in the existing test.
*Environmental:* the envelope is fixed by a pinned test — `md:h-[80dvh] md:w-[80vw] md:max-w-[80vw]`,
internal scroll, and the compact branch's `h-[100dvh]`.

**Foresight (weak signals).** Three, each of which predicts this defect's return:
(i) **The doc already claimed the property.** `FEATURES.md:546-551` says the gallery is *"top-aligned,
filling left to right then wrapping"* — written when BBP-12 landed. The claim was true of the `<ul>` and
false of the surface, so the sentence survived review by being *locally* true. A property stated at one
level of the box tree and verified at another reads green while the reader sees centring.
(ii) **Zero `align-content` anywhere in `dialog.tsx`** means every fixed-height dialog that ever holds a
short body inherits the same defect; the gallery is the first surface large enough for anyone to notice.
(iii) **Zero `appearance-none` in `components/`** means the sort control cannot be "presented as one" by
copying a neighbour — there is no neighbour. Whatever is done is the repo's first styled select, and the
other 10 select sites will want the same treatment the moment it exists.

**Delphi (consensus of the recorded authorities).** The repository and the published guidance agree,
unanimously, on three points and disagree on none:
- On the primitive: *the base class owns the default, because a caller cannot know the primitive's rows
  stretch.* `dialog.tsx` already writes its own `[&>*]:min-w-0` in the compact branch — the file
  establishes defaults for its children rather than asking callers to. `align-content` is the same kind
  of default, and the same file's own docstring for the drawer records the cost of the alternative:
  *"ignore any desktop max-width override a caller passes so content fills the drawer"* — i.e. when the
  surface knows better than the caller, the surface says so.
- On the control: *keep the native element.* Card says "may stay underneath"; the a11y sources above
  say "style it rather than replace it"; the existing test asserts exactly one `<select>` in the header.
  Three authorities, one answer.
- On the pattern name: *a bar that arranges a dataset is a toolbar, not a `role="toolbar"`.*
  `role="toolbar"` is one tab stop moved through with arrow keys; the guidance distinguishes it from a
  filter bar where *"every control keeps its own Tab stop"*
  ([PatternFly, toolbar design guidelines](https://www.patternfly.org/components/toolbar/design-guidelines/);
  [Simbolik, filter bar](https://design.simbolik.ai/components/filter-bar/)). Two controls with two
  distinct jobs must keep two tab stops — `role="group" aria-label` is the repo's already-established
  shape (5 components), and it is the correct one here.

**Wardley.** The capability chain was, and is: `Dialog primitive` (**product**) → `Grid layout`
(**product**) → `Tile grid` (**product**, after BBP-12) → `Header controls` (**custom**) → `Reader`.

## 4. Current Trends (today → 12 months)

**PESTLE.** The *technological* dimension again carries the finding, and it is **measured**:

```console
$ rg -c "grid-cols-\[minmax\(0,1fr\)\]" components/ui/dialog.tsx        → 3
$ rg -c "align-content|content-start" components/ui/dialog.tsx          → 0
$ rg -l "<select" components/ | wc -l                                   → 11
$ rg -c "appearance-none" components/ | wc -l                           → 0
$ rg -c 'role="group"' components/ | wc -l                              → 5
```

The mechanism is now unambiguous and it lives at the **surface**, not at an ancestor:
`DialogContent` renders `grid` with **auto rows and no `align-content`**. With a fixed height
(`md:h-[80dvh]`, and `h-[100dvh]` on the compact branch), the default `align-content: normal` behaves as
`stretch` for auto-sized rows — *"any [auto] items have their size increased equally … while still
respecting the constraints"*
([MDN, `align-content`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/align-content)).
Two rows into free space means the **header row absorbs the surplus**, and the tile row begins below a
stretched header — visually mid-surface. The `<ul>`'s own `content-start` cannot help: it correctly
starts its rows at the top *of a box that now begins halfway down the dialog*. That is why BBP-12 looks
like it did nothing: it fixed the inner grid, and the outer grid was the one placing the box.

*Social:* the density mismatch is measurable too. The select is `h-11` with `border bg-background
px-2`; the Check `Button` is `min-h-11` on a `variant="outline"` base of `border border-input
bg-transparent hover:bg-state-hover` (`components/ui/button.tsx`). Same height, **different border
tokens, different background, no icon, no chevron** — two components that are the same height and not
the same family, which is precisely the sentence "a native control beside the app's own vocabulary".

**Delphi (consensus of the recorded authorities).** On the *presentation* question the authorities in
this repository agree, and their agreement has a shape: **the control does not owe the reader a new
interaction, it owes the reader its own perimeter.** `bucket-order-modal.test.mjs` pins one `<select>`, one
label saying "Sort", one hint `<p>` that changes with the choice; `board-view-toggle.tsx` shows the
house way to say "a control" — `role="group"`, `min-h-11`, `focus-visible` outline, hover tone; `Button`'s
`outline` variant names the perimeter (`border-input`, `bg-transparent`, `hover:bg-state-hover`). Three
documents, one instruction: **reuse the perimeter, keep the behaviour.** The card's own wording ("the
`<select>` may stay underneath") is the fourth voice, and it is the only one that could have gone either
way — the card settles it.

**Foresight (strong signal).** The platform is closing the gap that made this a code problem at all:
`@supports (appearance: base-select)` now lets the *open list* be styled by CSS, with the closed box
styled as a fallback where support is absent
([utilitybend, the customizable select](https://utilitybend.com/blog/the-customizable-select-part-one-history-trickery-and-styling-the-select-with-css/)).
Implication for this card: **do not build a listbox.** A closed-box treatment (appearance reset, border
token, chevron, `min-h-11`) is portable today and becomes fully themed when `base-select` lands — the
upgrade is CSS, not a rewrite. Any button-listbox built now is a component to delete later.

*Environmental:* the compact branch is a second surface with the same defect and a different class list
(`grid h-[100dvh] …`), which is the strongest argument for a primitive-level fix: two branches, one
sentence, and a caller-scoped fix has to be written twice — and will be forgotten on the third branch
whenever one is added.

**Wardley (today).** The chain has one segment at *custom* and two at *product/build*:

```
Reader
  → Header controls      [custom]   ← two controls, no shared perimeter
  → Tile grid            [product]  ← BBP-12, tested, correct
  → Dialog primitive     [product]  ← grid with auto rows, no opinion on free space
  → Native <select>      [commodity] ← the platform's own, unstyled
```

*Evolution pressure this month:* the native `<select>` is already commodity — it is the *presentation*
that is custom, and it is custom for eleven call sites at once, not one. That is the tension this card
sits on: a per-surface fix in a place where the missing capability is shared.

## 5. Future Predictions (next 5 years)

**PESTLE.** *Political:* the repository's enforcement direction is one-way — `AGENTS.md` states that
*"a design rule with no test is not a rule"*, and the table there lists the rules that have already been
converted into gates. A toolbar pattern introduced now will be expected to arrive with its test, and
this card's three acceptance clauses are the draft of that test. *Economic:* the `text-[11px]` debt
(92 sites, ceiling ratchets down) shows how this repo retires a design decision: **name it, count it,
migrate it on touch**. A one-off class list inside `card-gallery.tsx` is the version that never gets
migrated; a named constant in `lib/design-tokens.ts` or a shared component is the version that does.
*Technological:* if `base-select` ships broadly, the select's *open list* styling arrives free and the
remaining work becomes token alignment — which means the durable asset is the token set, not the markup.

**Foresight.** The prediction with the most leverage: **the modal shell is the reusable part.** Fifteen
component files already size a surface in `dvh`/`vh` terms (measured: `rg -l "dvh|h-\[[0-9]+vh\]"
components/ | wc -l` → `15`), and none of the `DialogContent` branches sets `align-content`.
The signal is not "this dialog is broken", it is "the primitive has no opinion about free space, and
every future fixed-height dialog will meet the same blank half".

**Delphi.** On the horizon, the recorded authorities predict the *scope* of the answer: `AGENTS.md`
requires the PR to justify the primitive against the alternatives the repo already has, and
`docs/`-versus-`FEATURES.md` discipline requires the prose to be updated in the same commit. So the
deliverable is not "a nicer header" but **a decision with its rejected alternatives written down**, and
the alternatives that must be named are the four the repo actually contains: a `Button variant="outline"`
row, `InboxToolbar`'s segmented pressed-button group, `ViewToggle`'s icon-only `role="group"`, and a
native `<select>` left bare.

**Wardley.** Where it must move by the end of this change:

```
Reader
  ↑
Header controls        custom ──────▶ product      (a bar with two families, one density)
Tile grid              product
Dialog primitive       commodity                   (owns align-content for its own rows)
Sort control           commodity                   (native <select>, styled; never rebuilt)
```

The two arrows are the whole card: one capability moves right (invention → convention), the other stops
being confused for a design decision.

## 6. Competitive and hidden landscape (JTBD displacement)

The card's two complaints have three "competitors" inside this repo — solutions that already exist and
would *appear* to answer the job. Naming why each loses is the PR justification the card demands.

| Candidate | What it does for the job | Why it loses |
|---|---|---|
| **Spacer / `mt-auto` / negative margin inside the gallery** | moves the tiles up | fixes the symptom at the wrong level; breaks the moment the header grows, and the card forbids it explicitly ("do not paper over it") |
| **A segmented pressed-button group** (`InboxToolbar`) | one family, one density — genuinely the repo's toolbar | four *orders* are alternatives whose chosen state must read as a *sentence* ("worth doing first"), not as a pressed toggle; and the label + hint contract in `bucket-order-modal.test.mjs` is about an order you can re-read, not a filter you flip |
| **`ViewToggle`'s icon-only group** | smallest, consistent, `role="group"` | icons can carry three views; four orders with no words are a memory test, and the card requires the label to survive |
| **A new `Select` primitive in `components/ui/`** | the "right" long-term shape for 11 call sites | scope: this card is one surface, and a primitive with one consumer is speculative. The honest threshold is the third consumer — record it, do not pre-build it |

The displacement risk is the quiet one: **fixing the placement without touching the header** would close
the geometry and leave the "unfinished" reading intact — and the `FEATURES.md` sentence that already
claims top-alignment would then be *true*, which makes the next reader trust a doc about a header they
can still see is raw. Both halves are one change because the surface is one surface.

## 7. What this analysis forces on the shape stage

1. **Placement is `align-content` on the grid that owns the free space** — `content-start` on the
   `DialogContent` base (three branches; a no-op where there is no free space, which is why it is safe
   to put in the base). Caller-scoped is the fallback, and it must be applied twice.
2. **The toolbar is one row of controls, one density, one alignment**, `role="group"` with an
   `aria-label`, both items at `min-h-11`, sharing `border-input` / `bg-transparent` /
   `hover:bg-state-hover` with the `outline` button beside them.
3. **The sort control stays a labelled `<select>`** — `appearance-none`, a chevron `Icon`, the outline
   token set — because the accessible behaviour is the platform's and the existing test pins it.
4. **The hint and the run line move out of the per-control columns** into one shared meta line under the
   row: two `flex-col` stacks with different content heights is what made the header ragged in the first
   place, and the hint is a statement about the *pile*, not a caption under a widget.
5. **FEATURES.md's Bucket entry gains the toolbar sentence** — and it should stop implying the surface
   was already top-aligned; the fixed sentence is the evidence that the old one was measured at the
   wrong level.

## Evidence coverage and limitations

- The screenshot attached to the card was **not available to this run**; the "before" state is
  reconstructed from the code path (`DialogContent`'s auto-row stretch) and the owner's description, and
  is confirmed by the owner's own observation that BBP-12's fix did not change it.
- Placement was derived from the CSS cascade and measured by inspection of all three `DialogContent`
  branches, **not** reproduced in a browser in this environment.
- Accessibility positions are cited from published practitioner guidance, not from a screen-reader run;
  the card's "unchanged or better" bar is met by *keeping* the native element rather than by rebuilding
  it, which is the weaker claim and the safer one.
- Delphi here means the consensus of the repository's recorded decisions plus published guidance. No
  practitioner was surveyed for this analysis, and the section says so rather than implying a panel.
