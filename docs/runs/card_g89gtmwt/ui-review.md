# UI review — Settled decisions section (Slice A)

**Stage:** verification · **Mode:** codebase (rendered DOM + source), no live browser
**Card:** `card_g89gtmwt` · **Scope reviewed:** `panel`
**Branch:** `feat/settled-decisions-view` at `d6a988a0`
**Inputs read:** `scopes/panel.json`, `plans/spec-product_v3.md`, `plans/spec-tech.md`,
`interfaces/selected-interface.md`, `decision-receipts.json` (`dec_dpprl8fv`), `execution/scope-results.json`,
`verification/tests.json`, the changed source, `FEATURES.md`.
**Evidence produced for this review:** `npm run test:settled-section` (19/19 green), an axe pass over the
rendered section in all five states (throwaway probe, deleted), and DOM/text captures of each state.

> **What this review could not do.** No live browser was opened (the workflow has no app surface to
> drive), so keyboard feel, animation, real computed contrast and viewport wrapping are reasoned from
> source and flagged `[needs browser]`. The axe pass is structural only: happy-dom loads no stylesheet,
> so axe's `color-contrast` rule never runs; claim nothing about contrast from its clean result. The
> contrast numbers below are computed from the palette directly.

## 🎯 Executive Summary

The section's *honesty* is unusually good — a failed read shows no number, an empty corpus shows `0
settled`, and a retired record is provably absent from the parsed DOM rather than hidden. What it does
not yet do is satisfy the interface it was approved against: the age signal the chosen direction was
selected for ("settled over N weeks") is absent from the code, from `FEATURES.md` and from every
artifact, and the recorded-commit fallback renders identically to a live read, so a discarded checkout
is presented as current. The rest is refinement: a per-row control with an ambiguous accessible name,
a summary hint whose position changes when a refusal exists, and the one disambiguating sentence that
is missing exactly where two counters collide.

**Accessibility:** 3/4 — structurally clean (axe: 0 violations across all states; 44px targets; native
`details`/`summary`), but repeated identical accessible names and no announcement of the async count.
**Design Quality:** 2/4 — good state vocabulary and row anatomy, but a missing approved fact, a hint
that moves, and a free-floating control per row.
**Overall:** 5/8 — sound skeleton, one unrecorded contract drop and one misleading state label.

## 🚨 Critical Issues (Blocking)

- **The approved age signal is missing, with no receipt saying so**`[design]`(P1 Major)
  - **What:** the selected interface (`interfaces/selected-interface.md:24`, option H "Ledger rows, **one
    age signal**, source on the row") says the summary carries "the count, *settled over N weeks*, and
    the commit the set was read at". `plans/spec-tech.md:48` (pin C5) then assigned that phrase an owner
    (the section), a derivation (returned rows' dates) and an absence rule (`0 weeks` for one date,
    omitted at 0 rows). The shipped summary is `<n> settled[ · <n> refused]` plus a subtitle naming the
    commit; no age appears anywhere in `lib/settled-decisions-presentation.mjs`,
    `components/detail/settled-decisions-section.tsx` or `FEATURES.md`, and
    `execution/scope-results.json` S3 does not mention dropping it.
  - **Flagged by:** spec/interface conformance (review gate `interface`), and the reason option A was
    rejected in the same document: "nothing answers *how fresh is this set* without reading every date."
  - **Recommendation:** either implement it in `settledSubtitle`/`settledCounts` (computed from the
    returned `date` values, pure, with the C5 absence rule and a test), or record the drop explicitly —
    a decision receipt or a plan amendment — because right now the card ships a fact its approved
    interface says is the reason for the pick, and nobody decided to remove it.
  - **Why blocking:** this review's gate is `Product Spec + Interface + Scopes`; an approved interface
    item silently absent is a gate failure regardless of how small the UI change is.

## 🤔 Important Issues (Refinement)

- **A discarded checkout reads as the current one**`[design]`(P2 Major)
  - **What:** on the recorded-commit fallback (`server/runtime/settled-decisions-surface.ts:46-50` the
    read is pinned to `recorded.headSha`, and the response carries `head === recordedHead`), the caption
    is `Read at <sha> · uncommitted records are not shown` — byte-identical to a live read at that
    commit. AC-12 requires the section to be "labelled accordingly"; AC-13's branch label cannot fire
    because the two commits are equal. A card whose worktree was reclaimed therefore shows a snapshot
    of the card's commit with no signal that the project has moved on.
  - **Flagged by:** `spec-product_v3.md` AC-12 / AC-13; state-honesty principle (the card must not
    assert a project fact it cannot support).
  - **Recommendation:** add a third caption case, e.g. `Snapshot at <sha> · read from the card's
    recorded commit; this checkout is gone`, driven by the fallback rather than by comparing commits
    (the comparison cannot see it). One presentation function, one test.

- **A slow mount read can overwrite a fresher open read**`[design]`(P2 Major)
  - **What:** `load()` is `setRead(await rpc.call(...))` with no request sequencing
    (`settled-decisions-section.tsx:117-135`). Mount issues read #1; opening issues read #2. If #2
    returns first and #1 lands afterwards, the older payload wins and the subtitle then states an older
    commit as "Read at". The same ordering blanks a good list when a late error arrives.
  - **Flagged by:** Nielsen #1 (visibility of system status) plus the section's own claim that the
    subtitle names the commit that was read.
  - **Recommendation:** guard with a monotonically increasing request id (or an `AbortController`-style
    `if (id !== latest) return;`) and, while a re-read is in flight over existing rows, keep the old
    rows but mark the caption as refreshing rather than restating the old commit as current. Note the
    harness's stub resolves in the same tick, so the existing suite cannot catch this — a
    deferred-promise test would.

- **Twenty-five buttons all named "Source"**`[accessibility]`(P2 Major)
  - **What:** each row renders `<Button>Source</Button>` / `Hide source`
    (`settled-decisions-section.tsx:79-88`); the rendered accessible names are exactly `Source`,
    `Source`, … A screen-reader user in the list hears a run of identical names and cannot tell which
    decision each one reveals. axe does not flag it (the name exists), so the 19-test suite is green.
  - **Flagged by:** WCAG 2.4.6 (Headings and Labels) / 1.3.1 (Info and Relationships); ambiguous names in
    a repeated list.
  - **Recommendation:** `aria-label={`Source for ${row.title}`}` (and `Hide source for …`), keeping the
    visible word short. One-line change, one assertion on the rendered name.

- **The summary hint changes position when a refusal exists**`[design]`(P2 Minor)
  - **What:** the same fact is two different flex shapes: without refusals the hint is `<span
    class="ml-2 truncate …">` (left-adjacent, truncating); with refusals `summaryHint()` returns an
    element and `SectionSummary` renders it as `<span class="ml-auto inline-flex shrink-0
    overflow-visible pl-2 …">` (right-aligned, non-shrinking, non-truncating). Captured in the rendered
    DOM: `…subtitle</span><span class="ml-2 truncate">1 settled</span>` versus
    `<span class="ml-auto inline-flex shrink-0 …"><span class="text-amber-700 …">1 settled · 1
    refused</span></span>`. On a narrow card the title block (`min-w-0`, `components/disclosure.tsx:175`)
    must absorb the whole squeeze while a non-shrinking hint holds its width — the failure mode the
    repo already names in `inbox-row-layout` ("the text keeps a non-zero measure").
  - **Flagged by:** `[needs browser]` at 320/360px; consistency of one element across states.
  - **Recommendation:** one shape for both branches (`ml-auto shrink-0` plus `min-w-0` and a real
    measure on the title block), or let the hint wrap under the subtitle instead of competing with it.
    Compare the two renderings side by side before choosing.

- **The sentence that separates the two counters is missing where they collide**`[design]`(P2 Minor)
  - **What:** `PopulatedBody` ends with "Decision receipts counted elsewhere on this card are a
    different set." (`settled-decisions-section.tsx:182`). The `empty` and `unreadable` branches do not
    carry it — and `empty` is exactly the state where the summary says **0 settled** on the same card
    whose X-ray header says **Decision receipts: N**. The spec's own risk note (R, `spec-product_v3.md`
    ~361) says two numbers answering different questions must be defused; the rename does half the job
    and the explanatory line is absent in the half where the numbers are most contradictory.
  - **Flagged by:** `card-information-hierarchy` intent ("every fact has exactly one home") and the
    spec's contradiction risk.
  - **Recommendation:** move the line out of `PopulatedBody` into the section wrapper so it renders in
    every readable state (it is already true in all of them).

## 🔎 Minor Clarifications

- **The async count arrives with no announcement**`[accessibility]`(P3)
  - **What:** the closed summary's hint is absent at first paint and appears after the mount read; there
    is no `aria-live` region, so a screen-reader user already parked on the summary is not told the
    count changed.
  - **Recommendation:** `aria-live="polite"` on the hint container, or accept and state it.

- **A per-row 44px underlined button, 25 times**`[design]`(P3) `[needs browser]`
  - **What:** `Button variant="ghost" size="sm"` plus `SUMMARY_LINK` yields `h-8 … px-3` overridden by
    `min-h-11` and a dotted underline — 44px of button chrome plus link decoration under every row,
    i.e. up to 25 full-height controls inside a 25-row section, each competing with the row's own two
    lines of text.
  - **Recommendation:** decide from a screenshot whether the source control should be quieter (muted,
    no underline, inline with the meta line) rather than a full-width ghost button.

- **Three statements of one omission in the empty state**`[design]`(P3)
  - **What:** subtitle "uncommitted records are not shown", empty copy "No settled decision is
    committed…", and the second paragraph "This view reads committed files only" all say the same
    thing within one open section.
  - **Recommendation:** drop the third; the subtitle already carries the rule.

- **"this section shows the 1 newest"**`[design]`(P3)
  - **What:** the remainder line interpolates `rows.length`, so a capped corpus showing one row reads
    "7 more in docs/settled — this section shows the 1 newest."
  - **Recommendation:** use the cap (`25`) or pluralise across both numbers.

- **The refusal fixture pins a shape the reader never emits**`[design]`(P3, evidence quality)
  - **What:** `tests/helpers/settled-section-harness.mjs:104` uses `field: "status", value: "dec_7"` for a
    corpus collision, while `lib/settled-decisions-corpus.mjs:129` always emits `field: "id"`, `value:
    <id>`. The rendered `field = value` line is therefore verified only against data production cannot
    produce (captured output: `docs/settled/a.md, docs/settled/b.md · status = dec_7`).
  - **Recommendation:** make the fixture match the fold's real refusal shape; the component needs no
    change.

## ✅ Strengths

- **State honesty is the section's best quality.** Unreadable renders no number at all, `empty` renders
  `0 settled`, `refused` renders `0 settled · 1 refused` — the three cannot be confused at a glance, and
  the amber tone carries the refusal count on exactly one element instead of two muted counters.
- **Provenance is visible without a click.** Every row carries `author · date · 12-char commit`, and the
  subtitle repeats the commit the whole set was read at; the per-row *Source* only adds id and path,
  which is the declared nesting ceiling.
- **Retirement is structural, not cosmetic.** The rendered test asserts a superseded record's title, id,
  author *and* path are absent from the parsed DOM, with the active record in the same DOM to keep the
  assertion non-vacuous.
- **It uses the card's vocabulary.** One `DisclosureSection` + `SECTION_SURFACE`, closed by default, no
  hand-rolled `<details>`, named type steps only, native `details`/`summary` semantics — axe reports zero
  violations in all five states, and the shared summary keeps a 44px target with `cursor-pointer` and a
  visible focus outline.
- **Computed palette contrast passes:** amber-700 on the amber-500/10 surface is 4.75:1 (AA for 13px
  text), amber-300 on a dark surface 12.1:1, muted meta 4.83:1 on white — no contrast debt introduced by
  the refusal tone.

## [needs browser] Flag Summary

1. Hint position/truncation at 320–360px in the `populated + refusal` state (title measure, hint hold).
2. Row density with 25 rows: the always-visible 44px *Source* control vs the two text lines above it.
3. Focus order and visible focus ring when tabbing summary → 2–25 Source buttons → next section.
4. Real computed contrast of amber-700 on the actual card surface (the palette computation assumes a
   near-white muted/20 over `background`; a tinted page background moves it).
5. Screen-reader announcement of the count arriving after mount (structural absence is confirmed; the
   experience is not).

## Verdict

**Not clean — blocked on one gate item, one misleading label, one race.** The two P1-shaped findings are
small in code and large in contract: the age signal that justified the chosen interface is absent with no
receipt, and the recorded-commit fallback is indistinguishable from a live read. Everything else is
refinement that can land in the same follow-up. Accessibility is genuinely close: fix the repeated
accessible name and the moving hint, then re-run this review against a real browser before the diff gate.
