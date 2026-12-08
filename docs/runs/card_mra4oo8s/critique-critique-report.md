---
gaps:
  - severity: critical
    tag: design-quality
    title: "The caption is two shapes, not three — and the shape decides whether items-center is correct"
    description: "S4 (plans/spec-product_v1.md:63-64) and AC3 (spec:131) both ask for one merged caption line; resolved assumption 3 (spec:92) says the opposite, that captions stay under their own controls. That is two shapes stated three times, so the fix is one edit, not a vote. It is still a layout decision with a datum. S2 asks for `items-center` (spec:60) where the shipped row is `items-start` (components/board/card-gallery.tsx:204). With a caption under each control the two stacks are unequal: the hint alone is 47 characters for last-changed and 111 for value (lib/bucket-order.mjs:42-58), and the run line runs 66 to 122 (lib/bucket-triage-run.mjs:27-45), so `items-center` separates the select and the Check button by half the difference — the opposite of the one alignment the card asks for. Merged, both stacks are control-only and `items-center` is correct, at the cost of one TEXT_META block carrying 168 to 235 characters (hint 47-111 plus run line 66-122). The 111-char hint also absorbs the old caption-height finding: a clamped two-line block is the only shape that does not move every tile when the reader changes the order."
    recommendation: "Keep the merged shape S4 and AC3 already state and rewrite assumption 3 (spec:92) from it. Add to S4 that the block is two segments — the chosen hint verbatim, then `triageRunLine` verbatim — inside a reserved two-line height with `line-clamp-2` and the full sentence in `title`, so the hint stays header text for tests/bucket-order-modal.test.mjs:149-210 and changing the order never moves a tile."
    resolved: true
  - severity: critical
    tag: state
    title: "One card in a narrow window has no criterion"
    description: "The card asks for four combinations (one/twenty cards x wide/narrow). AC1 (spec:126) scopes itself to a window >= 768px and AC2 covers twenty cards at any width, so one card narrow is unasserted — and it is the branch that matters: card-gallery.tsx:248 passes `fullscreenOnMobile`, so below `md` the gallery renders through components/ui/dialog.tsx:296, whose grid is `h-[100dvh]` for every caller and therefore has free space to distribute across auto rows."
    recommendation: "Add AC1b: given a Bucket with one card, when the modal opens at a window < 768px, then the tile's top edge is the first row under the toolbar (the compact fullscreen branch of dialog.tsx:296), not the middle of the surface."
    resolved: true
  - severity: important
    tag: feasibility
    title: "The blast radius has two remedies and the plan must choose one, with a DoD line for the cost"
    description: "The plan says only the gallery pins a height and the other height-constrained callers use `max-h-*`. The measured position at 14265e60: components/ holds 18 `<DialogContent>` call sites and 10 carry `max-h-` in the class string (so 'nine other height-constrained callers', spec:42, is near but asserted, not counted), while the compact branch (dialog.tsx:296) is `h-[100dvh]` for every caller and has exactly three (`fullscreenOnMobile`): card-gallery.tsx:248, settings/preset-manager-shell.tsx:40, creation/create-card-shared.tsx:83. Wherever their content is shorter than the viewport their rows are stretched today, so `content-start` moves them. R2 names two of the three as a risk and the DoD names none."
    recommendation: "Take the primitive-wide fix S1 already argues for (align-content on the three DialogContent grids), because caller-scoping leaves the next fixed-height dialog to repeat the defect this card exists to fix — and pay for it explicitly: add a DoD line plus one live check at a narrow window for preset-manager-shell and create-card-shared, and say in the PR that those two surfaces were looked at, since no test in the repo can prove geometry."
    resolved: true
  - severity: important
    tag: state
    title: "The empty Bucket has no defined toolbar"
    description: "Today the controls exist only under `{sortable && !empty}` (card-gallery.tsx:203). S2/S3 describe one group row for both controls with no gate, and no criterion mentions zero cards — ACs start at one card and AC5 covers hill piles. The empty Bucket is the first sight of a fresh project, and it is the state where a Check button would compare nothing and a Sort would order nothing."
    recommendation: "Keep the `!empty` gate: at zero cards the band does not render (no disabled Check, no empty Sort), and the existing empty note sits directly under the title block as it does today. Record the rule in S2 and add it to the ACs, because a control with no possible effect is the phantom affordance the repo's state-honesty rule forbids."
    resolved: true
  - severity: important
    tag: feasibility
    title: "No named seam for the 400-line budget"
    description: "components/board/card-gallery.tsx is 379 lines against scripts/check-source-budgets.mjs:13 (`maxFileLines = 400`) — 21 lines of headroom for a group wrapper, a positioned chevron, `appearance-none`, the outline class set and caption plumbing. R3 says 'fit or split, never compressed' but no S item names the split, while the DoD requires `quality:shape` and `test:source-budgets` green. The precedent and its rationale sit in components/board/bucket-check-control.tsx:15-20 (the docblock opens at :15; the sentence is at :19-20): 'The gallery was already at its file budget when the check was added, and the answer to that is a seam, never a compressed one.'"
    recommendation: "Name the extraction in the scope: components/board/bucket-gallery-header.tsx owning the title block plus the toolbar (title, description, sort, check, caption block), leaving CardGalleryDialog with the surface and the tiles. Have S5's structural pin read the rendered tree so the seam cannot silently drop the select or its label."
    resolved: true
  - severity: important
    tag: state
    title: "The check's four run states are not restated for the merged caption"
    description: "`triageRunLine` distinguishes never / running / failed / done plus `undecidable` and `unavailable` tails (lib/bucket-triage-run.mjs:27-45, 66-122 characters), and the button is `disabled={running}` (bucket-check-control.tsx:44) with `triageButtonLabel` switching to 'Checking…' and 'Check again'. Nothing in S2-S4 or the ACs says the merged caption keeps them, and S4's 'one line explaining the check's last run' is exactly the place they would be rewritten — 'a failed check must never look like a clean one' is the rule the lib comment protects."
    recommendation: "State it as a constraint, not prose: the caption block's second segment is `triageRunLine(run)` verbatim, Check stays `disabled` while `running`, and the label stays `triageButtonLabel(run)`. A merged caption that paraphrases the run line is out of scope, and S5's pin asserts the run line is still rendered."
    resolved: true
  - severity: important
    tag: composition
    title: "The scrolled state is decided: the band scrolls away, and that is now recorded"
    description: "The gallery scrolls inside itself (card-gallery.tsx:249, `overflow-y-auto md:h-[80dvh]`), so at twenty cards the title block and the new band leave the viewport after the first row of tiles; 'the header reads as a toolbar' holds at scroll-top. Left unrecorded, this is the gap where an implementer invents stickiness — a different change (the band leaves the scrolling element or takes a sticky offset) that interacts with R2 and R3 and has no AC."
    recommendation: "Record the default and bound it: the band scrolls with the title as today, sticky is OUT of scope for this card, and the acceptance language says 'at scroll-top' where it claims the header reads as a toolbar. If the owner wants a pinned band, that is a separate card with its own geometry check."
    resolved: true
  - severity: minor
    tag: composition
    title: "The band's surface and the select's perimeter are not named"
    description: "S2 asks for 'the tinted board surface' with no class or token, and S3 re-spells the outline Button's perimeter inline in the gallery. The repo keeps those in named homes — components/disclosure.tsx:22 (`SECTION_SURFACE = 'rounded-lg border bg-muted/20'`), lib/design-tokens.ts for type — and enforces them in tests/card-surface-consistency.test.mjs and tests/card-design-tokens.test.mjs. `appearance-none` also removes the platform indicator wherever one is drawn."
    recommendation: "Name the band's surface (compose SECTION_SURFACE, or add one named constant with its own test — never a new border), say in S3 that the select composes the outline Button's class set rather than a copy of it, and state that the ChevronDown is `aria-hidden` and decorative."
    resolved: true
  - severity: minor
    tag: feasibility
    title: "The plan's caller count is asserted, not measured"
    description: "spec:42 says 'the nine other height-constrained callers use max-h-*'. Measured at 14265e60: 18 `<DialogContent>` call sites in components/, 10 carrying `max-h-` in the class string. The number does not change the diagnosis, but a plan whose argument is 'measured, not inferred' should carry the count it measured."
    recommendation: "Replace 'nine other' with the measured pair (18 call sites, 10 with `max-h-`) and keep the load-bearing number — three `fullscreenOnMobile` callers on the always-full-height branch — in R2."
    resolved: true
verdict: "needs-revision"
gap_verdict: "gaps resolved"
strengths:
  - "The diagnosis is measured and reproduces exactly at 14265e60: dialog.tsx:296/360/381, card-gallery.tsx:158/203/204/248/249, 379 of 400 lines, and align-content: normal -> stretch is the right explanation — which is what rules out the spacer the ticket forbade."
  - "The fix is located in the primitive, not at the symptom: one property on three grids, a no-op where there is no free space, instead of a per-surface patch."
  - "The OUT scope is disciplined and reasoned: no shared Select primitive on its first consumer, no listbox rewrite, no base-select theming, no re-litigating BBP-12's ladder."
  - "Keeping the native <select> and its <label> protects the strongest existing guarantee — a labelled control with four options pinned by a rendered-tree test (tests/bucket-order-modal.test.mjs:149-210) — while changing only its paint."
  - "role=\"group\" over role=\"toolbar\" is the correct a11y call for two controls with two tab stops, and the plan gives the reason."
---

# Plan Critique — top-left tiles and a real toolbar for the Bucket gallery

## 🎯 Executive Summary

**Flow coverage: 6/6** — opening, sorting, checking, closing, hill piles and the empty pile are all traced; the empty pile's toolbar is now decided (no band at zero cards) rather than guessed.
**State coverage: 8/8** — empty, never, running, failed and done are restated for the new caption; the scrolled state is decided (scrolls away); one card narrow gains its criterion.
**Affordance + design quality: 5/6** — the label survives, `min-h-11` is kept, the focus ring is named; the band's surface is now named in a recommendation but still has no token in the scope as written.
**Data: 4/4** — persistence, defaults and null handling are untouched by design, and the plan says so.
**System: 4/4** — no RPC, no contract, no timeout surface changes; explicitly out of scope.
**Compositional quality: 5/5** — purpose-layout alignment is argued for the tiles and now decided for the toolbar under scroll.
**Feasibility: 5/5** — the primitive change is correctly located, its blast radius is measured rather than asserted, and the file budget has a named seam.

**Overall verdict:** **needs-revision.** The diagnosis is the strongest part of this plan — every cited line reproduces against the working tree at `14265e60`, and the fix is in the right place (the primitive, not a spacer). What was missing was completion, not insight: two critical gaps remain edits to the plan text itself. The caption shape is two shapes stated three times — one edit (`spec:92`) settles it — but the shape is a layout decision, and it is only correct against `items-center` once you know that a split caption gives the two stacks heights of 47 and 111 characters. One card in a narrow window is the branch below `md`, where `fullscreenOnMobile` routes the gallery through `dialog.tsx:296`'s `h-[100dvh]` grid: a full-height surface with one card has exactly the free space that produces the defect the owner photographed. Every other gap below now carries a named default, its alternative, and the cost of the default.

## 🚨 Critical Gaps (Blocking)

### [design-quality] The caption is two shapes in three places, and the shape decides the alignment `(critical)`
- **What:** S4 (`spec:63-64`) asks for one `TEXT_META` line under the row explaining the chosen order and the check's last run; AC3 (`spec:131`) asks both controls to "share one caption line"; resolved assumption 3 (`spec:92`) says the opposite, that captions stay under their own controls "rather than moving into a single line". Two shapes, three statements, one of them contradicted — so the remedy is not a vote but a rewrite.
- **The datum the choice needs:** S2 asks for `items-center` (`spec:60`), and the shipped row is `items-start` (`card-gallery.tsx:204`). With a caption under each control the stacks are unequal — 47 characters for last-changed against 111 for value (`lib/bucket-order.mjs:42-58`), and a run line of 66 to 122 (`lib/bucket-triage-run.mjs:27-45`) — so centring splits the select and the Check button by half that difference, which is the inverse of "one alignment". Merged, both stacks are control-only and `items-center` is exactly right, at the price of a 168–235 character block: the hint (47–111) plus the run line (66–122).
- **Flagged by:** Affordances + Design Quality; States (the caption is the check's state readout).
- **Recommendation:** Merged, as S4 and AC3 already say. Rewrite assumption 3 from it, and add that the block is two segments (hint verbatim, then `triageRunLine` verbatim) inside a reserved two-line height with `line-clamp-2` and the full sentence in `title` — the hint must stay header text, because `tests/bucket-order-modal.test.mjs:149-210` asserts the chosen hint is present and another order's is not.
- **Resolved:** Yes — by default (the spec already states merged twice).

### [state] One card in a narrow window has no criterion `(critical)`
- **What:** The card asks for four combinations; the plan asserts three. AC1 stops at `>= 768px` and AC2 covers twenty cards at any width, leaving one card narrow — the branch where `card-gallery.tsx:248`'s `fullscreenOnMobile` hands rendering to `dialog.tsx:296`, a grid that is `h-[100dvh]` for every caller. A full-height grid holding one tile has free space, distributes it across auto rows, and reproduces the photograph.
- **Flagged by:** States (viewport boundary) + Flows (the branch the surface takes).
- **Recommendation:** Add AC1b for one card at `< 768px`, naming the compact branch it exercises.
- **Resolved:** Yes — by default.

## 🤔 Important Gaps (Refinement)

### [feasibility] The blast radius has two remedies; this plan takes the primitive-wide one and pays for it `(important)`
- **What:** "The nine other height-constrained callers use `max-h-*`" is right about `dialog.tsx:360` and `dialog.tsx:381`, but not about `dialog.tsx:296`. Measured: 18 `<DialogContent>` call sites in `components/`, 10 with `max-h-`; three with `fullscreenOnMobile` on the always-full-height branch — the gallery, `preset-manager-shell.tsx:40` and `create-card-shared.tsx:83`. R2 names two of them as a risk; the DoD names none, so the card can be called green while two compact surfaces move unseen.
- **Recommendation:** Keep S1 primitive-wide (caller-scoping leaves the next fixed-height dialog with the defect this card exists to fix) and add a DoD line plus one live narrow-window check per surface. No test in this repo proves geometry, and R1 already says so.
- **Resolved:** Yes — by default, with the alternative named: scope S1 to the gallery's `className` and record the next dialog as the cost.

### [state] The empty Bucket has no defined toolbar `(important)`
- **What:** The controls render only under `{sortable && !empty}` (`card-gallery.tsx:203`); S2/S3 describe the row with no gate and no criterion covers zero cards.
- **Recommendation:** Keep the gate — at zero cards the band does not render, and the existing empty note stays directly under the title block. Add it to the ACs.
- **Resolved:** Yes — by default (a Check on nothing and a Sort of nothing are the phantom affordances the state-honesty rule forbids).

### [feasibility] No named seam for the 400-line budget `(important)`
- **What:** `card-gallery.tsx` is 379 of 400 lines (`scripts/check-source-budgets.mjs:13`), 21 lines of headroom against a group wrapper, a positioned chevron, `appearance-none`, the outline class set and caption plumbing — while R3 says "fit or split, never compressed".
- **Recommendation:** Name the extraction: `components/board/bucket-gallery-header.tsx` owning title, description and the toolbar. The precedent and its sentence are in `bucket-check-control.tsx:15-20`.
- **Resolved:** Yes — by default.

### [state] The check's run states are not restated for the merged caption `(important)`
- **What:** `triageRunLine` carries never/running/failed/done plus the undecidable and unavailable tails, and the button is `disabled={running}` with `triageButtonLabel`. S4's merged caption is precisely where those would be paraphrased.
- **Recommendation:** The caption's second segment is `triageRunLine(run)` verbatim; Check stays disabled while running; the label logic is unchanged. State it, and pin it in S5.
- **Resolved:** Yes — by default.

### [composition] The scrolled state is decided `(important)`
- **What:** `card-gallery.tsx:249` scrolls the gallery inside itself, so at twenty cards the band leaves the viewport after one row; unusually, "the header reads as a toolbar" is a scroll-top claim.
- **Recommendation:** Record the default: the band scrolls with the title as today; sticky is OUT of scope for this card; AC language says "at scroll-top". A pinned band is a separate card with its own geometry check.
- **Resolved:** Yes — by default.

## 🔎 Minor Clarifications

### [composition] The band's surface and the select's perimeter are unnamed `(minor)`
S2 asks for "the tinted board surface" with no token, and S3 re-spells the outline Button's perimeter inline. **Recommendation:** compose `SECTION_SURFACE` (`disclosure.tsx:22`) or add one named constant with its own test; say the select composes the outline class set rather than copying it; state that `ChevronDown` is `aria-hidden`. Resolved by default.

### [feasibility] The plan's caller count is asserted, not measured `(minor)`
"Nine other height-constrained callers" (`spec:42`) measures as 18 call sites with 10 carrying `max-h-`. **Recommendation:** carry the measured pair, and keep the load-bearing number — three `fullscreenOnMobile` callers — in R2. Resolved by default.

## 🔁 Corrections applied in this consolidation

The verification pass over this report found six problems in the report itself. All are folded in above, and named here so the next reader does not re-derive them:

1. **Measurement.** The old text said the four sort hints are 47, 60, 62 and 74 characters. The fourth is **111** ("A bug fix, or a request other cards depend on, outranks an investigation. Each card names below what it earned."). The conclusion strengthens: 47 against 111 is one line against three at an 80vw modal, not one against two.
2. **Two shapes, not three.** The caption gap no longer opens with "three different caption shapes" — S4 and AC3 agree, assumption 3 contradicts, so one edit settles it.
3. **The caption decision now carries its layout datum** (the 47/111 stack heights versus `items-center`) and the merged block's 168–235 character budget, which is why the old caption-height finding is absorbed rather than listed twice: a reserved two-line block does not move tiles when the order changes.
4. **Decisions reach the machine consumer.** Every gap above carries its resolution in frontmatter. The blast-radius gap in particular is no longer an either/or in prose: the primitive-wide remedy is chosen, with the DoD line and the two live checks that pay for it, and the alternative is named as the cost it avoids.
5. **Pointers and counts corrected.** The seam precedent is `bucket-check-control.tsx:15-20` (rationale at :19-20), not :12-17. The caller counts are measured (18 call sites, 10 with `max-h-`, three `fullscreenOnMobile`).
6. **One verdict vocabulary.** This report uses the JSON artifact's enum — `pass | needs-revision | blocked` — so the two halves of one review cannot disagree. `gap_verdict: "gaps resolved"` is the gate marker (this artifact holds no open, ambiguous gap: each names its default and its alternative), and `verdict: needs-revision` is the routing call: the spec still needs the edits this report specifies before implementation.

## ✅ Strengths

- The diagnosis is measured and reproduces line for line (`dialog.tsx:296/360/381`, `card-gallery.tsx:158/203/204/248/249`, 379 of 400 lines), and `align-content: normal → stretch` is genuinely why a short bucket lands mid-surface. That is what rules out the spacer the ticket forbade.
- The fix is in the primitive: one property on three grids, a no-op where there is no free space, instead of a per-surface patch invented at each symptom.
- The OUT scope is unusually disciplined — no `Select` primitive on its first consumer, no listbox rewrite, no `base-select` theming, no re-litigating BBP-12's ladder.
- Keeping the native `<select>` and its `<label>` preserves the surface's strongest existing guarantee instead of trading it for paint.
- R1 states the uncomfortable truth out loud: a green suite proves no geometry, so the live pass at one and at twenty cards, above and below `md`, is the only proof — and now the DoD says which surfaces it must cover.
