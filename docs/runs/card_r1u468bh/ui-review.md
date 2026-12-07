---
stage: verification
task: ui-review
skill: stelow-workflow-testing-execution
appetite: Lean
review_mode: Auto
ui_scope_present: true
product_type: software
status: partial
checkout_of_record: /home/deploy/repos/bb-plugin-stelow
branch: feat/research-multi-strategy
head: working tree (uncommitted) over c8f23922
base: c8f23922 (master, plugin 0.104.3)
detected_at: 2026-12-06
pass: 3 (rework since runs/exec_ykzogh7q)
reads:
  - verification/ui-review.md (pass 1 — runs/exec_6azmn430)
  - runs/exec_ykzogh7q/verification/ui-review.md (pass 2)
  - runs/exec_8c1y16g7/verification/tests.json (this run's gate results)
  - plans/spec-tech_1.md, interfaces/selected-interface.md
  - decision-receipts.json (dec_7j679nsp, selection C-hybrid-list-with-plan-strip)
artifacts:
  - runs/exec_8c1y16g7/verification/ui-review.md
---

# UI review — multi-strategy research creation, plan strip, "Let Stelow choose"

## Verdict

**`partial` — two small items and one thing no static review can settle.**

The rework landed, and both blockers from pass 2 are addressed:

- **F3 (was major, risk)** — the suggestion no longer reads the ambient
  composer. `useComposerDraftText()` reads the editor the dialog itself renders
  (`components/creation/use-track-picks.ts:47`), and the enable path is now
  **asserted**, not argued: `tests/strategy-picker-multi.test.mjs:116` types into
  the rendered composer and asserts the button flips to enabled. The wiring is
  proven; what the host actually renders is not (U3).
- **F5′ (was major — raw ids as copy)** — fixed.
  `ResearchPlanLine` (`components/detail/research-detail-content.tsx:66`) now
  passes the catalog label map into `planLine`, so the card reads
  `Next: 2 planned rounds left: Jobs to be done, Advertising`, never
  `job-to-be-done, market-analysis`. `FEATURES.md` quotes exactly that string
  and is true.

What keeps this from `done` is that the fix which was *already once wrong* is
still the one line with **no test at all** (U1), and the line now promises an
automatic next round on a card where no automation can run (U2).

## Phase routing (per the skill's decision tree)

| Phase | Ran | Result |
|---|---|---|
| P1 E2E browser | **Not possible** | `echo $DISPLAY` → empty; `bb browser instances --host host_biq5g27emb` → "No connected desktop windows". Confirmed by running both |
| P1′ rendered DOM (substitute) | **Yes — the repo's own 9 rendered cases**, re-run here | `track-create-catalog` + `strategy-picker-multi`: 9/9 pass on this tree (5 in the picker file: cap + reason, remove frees a slot, disabled reason, typing enables, replace-in-rank-order) |
| P2 UI quality audit | **Yes — static, 2 lenses** | requirement-coverage lens (the card's four asks + spec-tech ACs) and a11y/consistency lens against the repo's enforced card rules |
| P3 Unit tests | **Yes — UI subsets re-run** | the 9 rendered cases above; `card-information-hierarchy` + `card-surface-consistency` + `card-design-tokens` 27/27. Full suite green in `verification/tests.json` (1543 pass) |
| P4 Subagent review | **No** | not available in this worker; the rendered cases served as the independent lens |
| P5 Final checklist | **Yes** | below |

Pixel-level facts stay **unverified and must not be read as passing**: contrast
of the rank chip, real keyboard traversal order, screen-reader output, and the
truncation of long strategy names (headless host — Phase 1).

## Evidence collected

### Rendered cases re-run on this tree

```
$ NODE_ENV=test node … --test tests/track-create-catalog.test.mjs tests/strategy-picker-multi.test.mjs
# tests 9 / # pass 9 / # fail 0

$ node --test tests/card-information-hierarchy.test.mjs tests/card-surface-consistency.test.mjs tests/card-design-tokens.test.mjs
# tests 27 / # pass 27 / # fail 0
```

The picker's five cases are the guard that pass 1 said was missing (F8): cap
enforcement **with** the reason, rank in the accessible name, a freed slot,
the disabled-with-reason suggestion, and that a suggestion **replaces** rather
than merges.

### Pass-2 findings, re-verified against this tree

| Was | Now | Where |
|---|---|---|
| F1 cap row lost its summary and read `pick  of 3` | **fixed** — the blurb stays, the reason has no rank, no hardcoded cap: `cap reached — remove one to swap` | `strategy-picker.tsx:84,98` |
| F4 suggestion button 36px | **fixed** — `min-h-11` (44px) | `plan-strip.tsx:67` |
| F5 cap reason absent from the accessible name | **fixed** — `optionLabel()` appends it | `strategy-picker.tsx:145` |
| F7 title said "a strategy" for a three-pick group | **fixed** — `Choose up to three strategies` | `create-track-dialog.tsx:62` |
| F5′ raw ids on the card | **fixed** — labels map | `research-detail-content.tsx:70` |
| F3 ambient composer | **rebuilt** on the dialog's own DOM, with the enable path asserted | `use-track-picks.ts:47`, `strategy-picker-multi.test.mjs:116` |

---

## Findings

### U1 — `major` · `new` · the card's plan line has no test, and it is the one line that was already wrong once

`grep -rn "Next: \|researchPlan" tests/` returns exactly one hit, and it is a
fixture (`tests/card-insert-contract.test.mjs:52`, an empty plan). Nothing
renders `ResearchStatus` with a pending plan, so:

- nothing asserts the label mapping pass 2 demanded — the regression that
  produced `Next: 2 planned rounds left: job-to-be-done, market-analysis` can
  come straight back with the suite green;
- nothing asserts the line is **absent** for a single-strategy card (an empty
  plan renders nothing — currently true by `planPending`, asserted nowhere);
- nothing asserts the position wording a reader relies on.

`plans/spec-tech_1.md` SCOPE-2 task 5 asked for a fixture card with a plan
rendering round copy and the remaining labels. `tests/research-plan.test.mjs`
proves `planLine()` and `planPending()` as pure functions (9 cases) — which is
the resolver, not the surface. This is the same shape as the pass-1 gap that
let F1 ship: the string exists, no test reads it.

**Fix (small).** One rendered case in the existing DOM harness: render
`ResearchStatus`'s host (`ResearchDetailContent`) or lift the line into an
exported unit, with `research_plan = [ads, pricing]` and a catalog of labels,
and assert the text contains the labels and **not** the ids; plus one with an
empty plan asserting no "planned round" text.

### U2 — `minor` · `new` · an archived card keeps its plan and the line promises a round that cannot start

Three facts, each checked:

- `ResearchPlanLine` gates on `planPending(plan)` only
  (`research-detail-content.tsx:67`) — not on card status.
- `ResearchDetailContent` renders `ResearchStatus` for **every** status
  (`research-detail-content.tsx:297`); only the artifact-review toggle is
  status-aware (`:281`).
- Archiving a card mid-plan is reachable and does **not** clear the plan:
  `moveStatus` writes `status`/`activity` only (`server/runtime/card-operations.ts:239-250`),
  and the round that would consume it refuses an archived card
  (`server/runtime/research-strategy-rounds.ts:58`).

So a card archived on round 2 of 3 keeps the row
`Next: 2 planned rounds left: … The card starts the next round itself.` — a
future action that nothing will perform, on the one card state the repo's own
rules call terminal. `AGENTS.md` names this class: a user-facing wait with
nothing behind it is a bug, and here the copy invents a wait rather than
reporting one.

**Fix (one guard).** Render the line only when a next round can actually start
— `card.status` not in `completed`/`archived` — and keep the queued plan
visible in a past-tense form if the card is put away (`2 rounds were still
queued`). Assert the archived case in the same test U1 adds.

### U3 — `major, risk — unverified at runtime` · `use-track-picks.ts:31-58` — the draft read depends on three host DOM facts, one of which the test actually proves

The new read is honest — it asks the dialog's own DOM instead of the ambient
composer — and the test proves the middle of it. What remains is the host's
side of the contract:

```ts
const editor = node.querySelector<HTMLElement>('[contenteditable="true"]');
if (editor) return (editor.textContent ?? "").trim();
const area = node.querySelector<HTMLTextAreaElement>("textarea");
```

1. **Placement** — the test stub (`tests/helpers/plugin-sdk-app-stub.mjs:42`)
   renders the editor as a plain child of the wrapper. The real
   `experimental_NewThreadComposer` is host-owned; if it portals its editor to
   a host container, `querySelector` inside the wrapper finds nothing and the
   button is dead again — silently, because "no draft" and "no editor" both
   render the same disabled state.
2. **Attribute value** — the selector is an exact match on `contenteditable="true"`.
   `contenteditable="plaintext-only"` or an empty attribute misses it.
3. **Restore timing** — the callback ref reads once, at attach. A draft restored
   by `draftKey` (`stelow-research-create`) after that first paint reads as
   empty until the person types. The person sees text in the box and a button
   that says "Write what you want to research first".

The dialog does remount its composer on open (Radix unmounts `DialogContent`),
so a stale read **across** dialogs is not a risk — only a stale read **within**
one.

**How to settle it.** One minute in a real window: open Research, type nothing,
click "Let Stelow choose" after pasting text, and read the button. That is the
only evidence that clears this finding; this worker cannot produce it.

**Cheap hardening, independent of the answer.** Widen the selector
(`[contenteditable]:not([contenteditable="false"])`, or `input, textarea` in the
fallback chain) and re-read on `focusin`/`pointerdown` on the wrapper as well as
on `input`. Both are one-liners and neither needs a browser.

### U4 — `minor` · `new` · every keystroke in the composer re-renders the whole dialog

`useComposerDraftText()` holds the draft **text** in state at
`CreateTrackDialog` (`create-track-dialog.tsx:339`), so `onInput` sets state on
each character and re-renders `CreateTrackSettings` — the 14-row picker and the
plan strip — for a value only the click handler needs.

**Fix.** Keep the text in a ref; keep one boolean in state
(`setDraftReady(next !== "")` bails out on every non-empty→non-empty
keystroke). The button cares whether there is text, not what it is, until the
click.

### U5 — `minor` · carried from pass 1 (F6) · the selection stays editable while a suggestion is in flight, and the result overwrites a pick made meanwhile

`suggest()` snapshots nothing and `StrategiesSection` never passes `disabled`
to `StrategyPicker` or `PlanStrip` (`strategies-section.tsx:47-65`). Toggle a
strategy during the call and `onPicks(ids)` replaces it; the note still reads
"edit any of them".

**Fix.** Either pass `disabled={suggestBusy}` down (one prop, closes it
completely), or capture the picks at request time and say
"replaced your selection" when they moved.

### U6 — `nit` · `use-track-picks.ts:107` — dead `disabledReason`, and its sentence has a second home

`useStrategySuggestion()` returns `disabledReason`, nothing consumes it, and
`strategies-section.tsx:45` re-spells the same sentence. One fact, two homes: a
copy edit to one leaves the other lying. Delete the returned field (the
independent tests run already flagged it as dead code found by mutation).

### U7 — `nit` · two small copy items

- `Next: 2 planned rounds left: Ads, Pricing.` — two colons in one clause.
  Drop the leading `Next: `; `planLine` already opens with the count.
- `Choose up to three strategies` / the dialog description hardcode "three"
  while `RESEARCH_PLAN_CAP` is the constant that decides it
  (`create-track-dialog.tsx:62,69`). Same drift class the cap sentence just
  stopped suffering from. Interpolate the constant.

---

## Requirements verdict — the card's four asks

| # | Ask (from the card) | Verdict |
|---|---|---|
| R1 | Select **more than one** strategy | **DELIVERED** — and now guarded (rendered tests) |
| R2 | An option that lets Stelow decide, via the configured decision API | **DELIVERED in substance**; runtime host-DOM risk U3 remains, and the decision route itself is exercised in `test:decision` |
| R3 | Decision API for sequence / parallelisation / a generated bb workflow | **DECLINED, deliberately** — recorded (dec_7j679nsp scope, `plans/spec-product_2.md` §2 `assumptions_resolved: sequencing`); order = pick order, no model call orders it |
| R4 | How a multi-strategy card's output looks | **DELIVERED** — ordered rounds, one worker at a time, each appending a `###` section, the last planned round rewriting `## Summary`, pills seeded with the primary only, and the card now naming what is still queued (U1's test gap and U2's archived case aside) |

The one place the shipped copy diverges from `plans/spec-tech_1.md` is wording,
not information: the spec asked for `Round 2 of 3`; the product says
`2 planned rounds left: …`. Combined with the completed-strategy pills, the
position is readable, so this is not a finding — noted so the next pass does
not "fix" it back.

## What is genuinely good here (so the next pass does not "fix" it)

- **The suggestion reads the dialog's own editor.** It is the right answer to
  the ambient-composer trap, and it is now asserted in the direction that
  distinguishes "disabled" from "always disabled" — the exact distinction
  pass 2 could not make.
- **Replace, not merge; never submits.** Two rendered cases pin it, and the
  copy names the path that answered.
- **One array is the truth.** `useOrderedPicks` owns the picks; the strip and
  the rows are renderings, so they cannot disagree.
- **Explore stayed single.** The multi model is a prop, and the repo's own AC9
  case is what proves it (`radio` vs `checkbox` per track).
- **Docs are true.** `FEATURES.md` quotes the plan line the code actually
  renders, and the suggestion section states the composer-binding reason
  rather than hiding it.

## Final checklist

- [ ] E2E/browser — **not possible** (no desktop window; `DISPLAY` unset); substituted with the repo's rendered cases
- [x] UI audited — requirement lens + a11y/consistency lens, statically; card-rule tests green
- [x] Unit tests pass — 9 rendered + 27 card-rule cases re-run here; full suite in `verification/tests.json`
- [ ] New tests red-proofed — the picker's five cases are (mutation `cappedAll → false` turns one red, per `verification/tests.json`); the plan line has no test to red-proof (U1)
- [x] Tests co-located — no production code in test files
- [ ] No regressions — ✗ U2: an archived card claims a round it will never run
- [x] Documentation updated — `FEATURES.md` + `docs/decision-routing.md` quote what ships; no stale "one strategy per round" string in the changed files
- [x] AGENTS.md — unchanged; no UI rule added, nothing owed
- [ ] User's asks met — R1 ✅ R2 ✅(U3 risk) R3 ⏸ declined+documented R4 ✅(U1/U2)

## Recommended disposition

**`partial`, narrowly.** Three items, in this order, and the first two are the
whole gap:

1. **U2** — one guard so the plan line only promises a round a live card can
   start. (3 lines.)
2. **U1** — one rendered case: labels not ids, and no line for an empty plan.
   This is the guard for the fix that already regressed once, and U2's archived
   assertion rides on the same harness. (~25 lines.)
3. **U4 + U5 + U6 + U7** — a boolean instead of a string, one `disabled` prop,
   one deleted field, two copy edits. All one-liners.

**U3 is not fixable here** — it needs a desktop window to answer. The cheap
hardening (selector + `focusin`) reduces the blast radius without an answer,
so ship it and verify on the next real run.

### Hand-off (workflow mode)

```
stage          : verification
description    : Verification. Run full test suite, code review, UI audit, browser testing.
status         : partial
artifacts      : runs/exec_8c1y16g7/verification/ui-review.md
next-candidate : diff-gate
gate           : none
rework-on      : execution
```
