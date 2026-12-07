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
---

# UI review — multi-strategy research creation, plan strip, "Let Stelow choose"

## Verdict

**`partial`.** The two user-facing halves the card asked for are on screen and
they read well: research creation now offers an **ordered multi pick** with a
plan strip, and **"Let Stelow choose"** exists as a named affordance driven by
the configured decision route. Explore is untouched. What stops this from being
`done` is not taste — it is three concrete things:

1. **A rendered defect, proven, not argued** (F1): the moment a third strategy
   is picked, every remaining card's one-line summary is replaced by the same
   broken sentence — `cap reached: pick  of 3 — remove one to swap` — with a
   blank where the rank should be. The primary discovery surface goes blank in
   the exact moment the person is choosing.
2. **The card cannot say what its plan is** (F2): nothing in the detail view
   knows a plan exists, so a card chaining three rounds looks identical to a
   one-round card. The technical plan's own SCOPE-2 deliverable — "one status
   line naming the running step and what remains" — is undelivered, and no test
   asserts it.
3. **The suggestion reads a composer that is probably not the dialog's** (F3):
   `useComposerView()` is the deprecated, parameter-less read of "the composer a
   plugin surface is mounted in", while the dialog's draft lives in a
   `NewThreadComposer` keyed `stelow-research-create`. The approved interface
   decision called for matching the draft by key. Two failure modes are
   possible and **neither is excluded by any test**: the button never enables,
   or it suggests for the wrong text.

The defects cluster in one place: the new UI ships with **no UI test at all**
(F8). `tests/track-create-catalog.test.mjs` was taught the new roles and counts
and nothing else. F1 is precisely what the missing cap assertion would have
caught.

## Phase routing (per the skill's decision tree)

| Phase | Ran | Result |
|---|---|---|
| P1 E2E browser | **Not possible** | `bb browser instances --host host_biq5g27emb` → "No connected desktop windows"; `DISPLAY` is unset on this headless host. Confirmed by command, not assumed. |
| P1′ rendered DOM (substitute) | **Yes — 1 probe, deleted after use** | jsdom + `@testing-library/react` render of the real `TrackPanelDialogs → CreateTrackDialog → StrategyPicker` chain with the real 14-entry catalog. This is where F1's evidence comes from. |
| P2 UI quality audit | **Yes — static, 2 lenses** | requirement-coverage lens (the card's four asks) + a11y/consistency lens against the repo's enforced card rules |
| P3 Unit tests | **Yes — UI subsets re-run** | `track-create-catalog` 4/4, `card-design-tokens` + `card-surface-consistency` + `card-information-hierarchy` 27/27. Full suite (1520 pass) is already recorded in `verification/tests.json`; not re-run here. |
| P4 Subagent review | **No** | not available in this worker; the rendered-DOM probe served as the third lens |
| P5 Final checklist | **Yes** | below |

Anything needing pixels — contrast ratios, real keyboard traversal, screen
reader output, visual rhythm, the truncation of long strategy names — is
**unverified and must not be read as passing**.

## Evidence collected

### Rendered-DOM probe (the load-bearing evidence)

Rendered the research creation dialog with the real catalog, clicked three
strategies, and read the resulting DOM:

```
# CHECKBOX COUNT 14
# DISABLED COUNT 11
# DISABLED ROW TEXT :: "🎁Launch promotionscap reached: pick  of 3 — remove one to swap"
# DISABLED ROW TEXT :: "🔭Market analysiscap reached: pick  of 3 — remove one to swap"
# … nine more identical …
# PLAN LINE :: "Plan 3 of 3"
# SUGGEST DISABLED :: true  title :: "Write what you want to research first"
# SUGGEST HEIGHT CLASS :: "min-h-9"
```

Eleven of fourteen rows, all with the same sentence and none with its summary.
The probe file was removed; `git status` is unchanged from what the task found.

### Gates re-run here

| Command | Result |
|---|---|
| `tests/track-create-catalog.test.mjs` (DOM) | ✅ 4 pass, 0 fail — Research = checkbox group, Explore = radio group (AC9) |
| `tests/card-design-tokens.test.mjs` | ✅ 27 pass — new `components/creation/*` files are inside its `components/**/*.tsx` scan and pass (no invented type size, no re-spelled family) |
| `tests/card-surface-consistency.test.mjs` | ✅ pass — the plan strip is a dialog region, not a card section, so the section rule does not apply to it |
| `tests/card-information-hierarchy.test.mjs` | ✅ pass |

### Not verifiable in this workspace

`dist/` is **empty** here (this is the origin workspace, not a build checkout).
The AGENTS.md instruction to prove a change reached users by grepping
`dist/app.js` cannot be satisfied from this tree; the shipped-bundle check is
owed at pack time.

## Requirements verdict — the card's four asks

| # | Ask (from the card) | Verdict |
|---|---|---|
| R1 | Select **more than one** strategy | **DELIVERED** |
| R2 | An option that lets Stelow decide which strategies, via the decision API already configured | **PARTIAL** — the server half is complete and honest; the client half reads a composer that is probably not the dialog's (F3), and no test exercises a non-empty draft |
| R3 | Decision API for **sequence** / parallelisation / a generated bb workflow | **DECLINED, deliberately** — recorded as a decision, not a defect (below) |
| R4 | How does a multi-strategy card's **output** look | **PARTIAL** — the run model and history are right; the card never says what is queued (F2) |

### R1 — DELIVERED

Checkbox cards with a numbered rank chip, a cap of three enforced in the state
hook (`useOrderedPicks.toggle` refuses a fourth, so the disabled row is a
courtesy rather than the protection), the fourth-and-beyond disabled, the plan
strip re-stating order + remaining slots + a per-entry remove control with
`aria-label="Remove X from the plan"`, and Explore keeping its radio group
(asserted by the repo's own AC9 test, which I re-ran). The rank also reaches the
accessible name (`"(2 in the plan)"`), which is the right call.

### R2 — PARTIAL

Working and well-shaped: `suggestResearchStrategies({ prompt })` is
`api`-first with a deterministic keyword shortlist underneath, the result always
names the path that answered (`Stelow picked 3 — edit any of them.` vs
`Stelow used its built-in rules: <reason>.`), it **replaces** rather than merges
and truncates to the cap, and it never submits on the person's behalf. The
failure copy is a sentence, not an exception. The button is disabled with a
visible reason until the draft has text.

The closed question is *which draft*. See F3.

### R3 — DECLINED, and the decline is defensible

Order is the pick order and no model call orders it; parallelism and a
per-card generated bb workflow are deferred with written triggers
(`plans/spec-product_2.md` §2, Direction B/C, plus the `assumptions_resolved`
entry `sequencing`). The user phrased these as questions ("poderia ser
utilizada…?", "talvez valeria…"), not as demands, and the two rejected
directions each carry the cost that justified rejecting them: `research-index.md`
stops being single-writer, readiness has to learn round states with no card
worker behind them, and the research write protocol is not the workflow's.

**Recorded as a decision with a reason, not as an unmet requirement.** The one
thing that would let the person *see* the chosen order was designed
("direction A: order is visible in the plan strip") and R3's decline is what
makes F2 matter more rather than less.

### R4 — PARTIAL

The output model is right and honest: rounds run in the picked order, one
worker at a time, each appending a `###` section; the last planned round also
rewrites `## Summary` as the cross-strategy synthesis; `research_strategies` is
seeded with the **primary only** (`cards-create-persist.ts`, one entry in the
insert), so the `A + B` pills never claim a round that has not run. The refusal
for "Explore another strategy" during a plan names the remaining steps
(`planLine`), so the one place the person could collide with the plan explains
itself.

What is missing is the always-visible half: the card body.

---

## Findings

### F1 — `major` · `new` · `components/creation/strategy-picker.tsx:97` (+ `:126`) — at the cap every unpicked strategy loses its summary and reads a broken sentence

```tsx
order={multiple ? (values.indexOf(entry.id) + 1 || null) : null}          // :126
{disabled && multiple && !selected
  ? `cap reached: pick ${order ?? ""} of 3 — remove one to swap`         // :97
  : entry.blurb}
```

Two faults in one expression, both visible in the probe output above:

1. `order` is **always `null` for an unselected row** — `indexOf` returns `-1`,
   `-1 + 1` is `0`, and `0 || null` is `null`. The sentence therefore renders
   with a blank rank: `pick  of 3` (two spaces).
2. The `3` is **hardcoded** where the component receives `cap` as a prop. If the
   cap ever moves, this copy is the first thing to lie.

The consequence is bigger than the typo: the substituted sentence **replaces
`entry.blurb`** on all eleven remaining rows, so at the moment a person has
used all three slots they can no longer read what the other strategies do — the
only way to learn is to remove a pick. A one-line `truncate` span also means
the substitute text is the first thing an ellipsis eats on a narrow dialog.

**Fix.** Keep the summary; state the reason without a rank, and read the cap
from the prop:

```tsx
{disabled && multiple && !selected ? `${cap} picked — remove one to swap` : entry.blurb}
```

and either keep the blurb on a second line or move the reason into a `title`
plus the checkbox's `aria-label` (see F5). Verify with a rendered assertion at
`values.length === cap` on **two** rows: the text must not contain `pick  of`
and must still contain the blurb.

### F2 — `major` · `new` · missing surface: the card never shows its plan

`research_plan` is written by creation and advanced by the sweep, and it never
reaches a view: no `researchPlan` field in `server/card-detail-rpc-contract.ts`,
`server/card-rpc-contract.ts`, `server/cards.ts:222` or
`server/runtime/card-detail-presentation.ts:265`, and no component reads it
(`grep -rn "researchPlan" components/` → nothing). `lib/research-plan.mjs` even
exports the sentence for it — `planLine` → `"2 planned rounds left: ads, pricing"`
— used only by the server's refusals.

So the shipped state is: a card sits in `running`, the board is quiet, round 2
starts on its own, and the detail body shows one strategy pill and a generic
running hero. The person cannot tell whether the card is on round 1 of 3, stuck,
or nearly done — which is the state-honesty rule in `AGENTS.md` ("any
user-facing wait needs a live question behind it") applied to a *wait the plugin
invented*: chained rounds are a wait nobody can see the shape of.

The technical plan's own acceptance for this — "a fixture card with a plan
renders `Round 2 of 3` and the remaining strategy labels" — has no test
(`grep -rn "Round 2 of 3" tests/` → nothing) and no implementation, so it was
dropped silently rather than declined.

**Fix (small).** Add `researchPlan: z.array(z.string())` to the detail
contract, project it in `card-detail-presentation.ts` next to
`researchStrategies`, and render one line inside `ResearchStatus`
(`components/detail/research-detail-content.tsx`) using `planLine`-shaped copy
plus a completed-of-total count. One line, one prop, one rendered assertion.

### F3 — `major, risk — unverified at runtime` · `components/creation/use-track-picks.ts:39` — the suggestion reads an ambient composer, not the dialog's draft

```ts
const composerView = useComposerView();                       // :39
const draftText = (composerView?.draft?.text ?? "").trim();   // :40
```

Three facts, each checked:

- The installed SDK **documents `useComposerView()` as deprecated** and says the
  replacement is `useComposer()`; for a panel or page reaching a composer the
  user picks, the documented tool is `useComposers()` matched by scope/key
  (`bb-app …/references/frontend-hooks-and-ui.md`, and its `ComposerView` type
  is literally "the composer a plugin surface is mounted in").
- No builtin plugin in the installed bb calls `useComposerView()` at all
  (`grep -rl "useComposerView()" server/dist/builtin-plugins/*/dist/*.js` →
  none), so there is no precedent in the host's own code either.
- The dialog's draft is **a different composer instance**: `CreateCardComposer`
  renders `experimental_NewThreadComposer` with `draftKey="stelow-research-create"`.
  The dialog is mounted in a plugin **nav panel**, which is not a composer
  surface.

Consequence, either way: if the panel has no ambient composer the button is
**permanently disabled** with "Write what you want to research first" no matter
what the person types; if it has one (a thread or new-thread composer behind the
dialog) the suggestion is computed from **that** text, not the request in the
dialog. The approved interface resolution called for exactly this being
answered by key ("`useComposers` matched by draftKey `stelow-research-create`"),
so the deviation is visible against its own decision record.

`tests/last-project.test.mjs` stubs `useComposerView: () => ({ draft: { text: "" } })`
— i.e. the only test in the tree asserts the empty-draft state and therefore
cannot distinguish "correctly disabled" from "always disabled".

**Fix.** Read the dialog's own draft: pass it down from the composer the dialog
owns (an `onDraftChange`/`value` handoff), or use `useComposers()` and select the
handle whose `scope`/`key` matches the dialog's draft key. Then add a test whose
stub returns a non-empty draft and assert the button is **enabled** and the RPC
is called with that text.

### F4 — `minor` · `new` · `components/creation/plan-strip.tsx:67` — the new suggestion button is 36px tall

`className="min-h-9 …"` on a `size="sm"` `ui/Button`. The base has no `min-h-11`;
`h-8` + `min-h-9` resolves to 36px. `AGENTS.md` states the rule ("touch targets
are `min-h-11`") and this component's own sibling — the strip's remove button —
honours it (`min-h-11 min-w-11`), so the convention was known in the same file.
This is a **new** control, not inherited debt. One class: drop `min-h-9`.

### F5 — `minor` · `new` · `strategy-picker.tsx:78` — the cap reason is not in the control's accessible name

The row's `aria-label` is `${label}${ran}${order}` — it never carries the reason
the box is disabled. Because `aria-label` **replaces** the label text, the
visible "cap reached…" span is not announced. At the cap that leaves eleven
disabled checkboxes whose only programmatic state is "dimmed, no reason", which
is the same class of hole `AGENTS.md` names for save boundaries: a state the
person must infer. Fold the reason into the `aria-label` (or drop `aria-label`
and use `aria-describedby` pointing at the visible span).

### F6 — `minor` · `new` · `use-track-picks.ts:52-54` — a suggestion in flight silently discards a pick made meanwhile

`suggest()` snapshots nothing and the picker stays editable while `busy` (the
`disabled` prop is never passed from `StrategiesSection`). A person who toggles
a strategy during the call has it replaced when `onPicks(ids)` lands, with a
note that still reads "edit any of them". Cheap fix: capture the picks at
request time and only apply when they are unchanged, otherwise say
"replaced your selection".

### F7 — `minor` · `new` · `create-track-dialog.tsx:64` — the group is titled "Choose a strategy", the dialog asks for up to three

The section title ("Choose a strategy"), the dialog description ("Pick up to
three strategies…") and the group's accessible name ("Research strategy") use
three different numbers. The title is the one that contradicts.

### F8 — `blocking for done` · `new` · no UI test covers any of the new interaction

`tests/track-create-catalog.test.mjs` asserts roles and counts per track and
nothing else. Missing, all named in `plans/spec-tech_1.md`:

- SCOPE-1 task 1 — cap enforcement in the picker, numeral + accessible label per
  pick, fourth card disabled **with its reason**, radio path unchanged when the
  prop is absent. (F1 is the defect this assertion would have caught.)
- SCOPE-2 task 5 — a fixture card with a plan renders `Round 2 of 3` and the
  remaining strategy labels. (F2.)
- SCOPE-5 task 3 — disabled state on an empty draft, the `Reading your request…`
  busy label, and that a suggestion **replaces** rather than merges. (F3, F6.)

Each is a rendered assertion of a string the component already emits, so none
needs new machinery — the DOM harness that produced the probe above is the
harness.

### N1 — `nit` · `strategy-picker.tsx:182` — `legend?: string;};` on one line

Formatting residue from the prop-type extraction. Not a rule violation (the
shape gate passed); it will read as a typo to the next editor.

---

## What is genuinely good here (so the next pass does not "fix" it)

- **Explore stayed single.** The multi mode is a prop, not a rewrite, and the
  repo's AC9 assertion is what proves it (`radio` vs `checkbox` per track).
- **History honesty.** Seeding `research_strategies` with the primary only means
  the pills are a record of rounds that ran, not of rounds that were asked for.
  The plan carries the queue; the pills stay truthful.
- **The suggestion never acts alone.** Replace-not-merge, truncated to the cap,
  always stating which path answered, never submitting. Verify-by-reading, not
  by trusting: `lib/research-suggest.mjs` is total — every failure has a
  sentence.
- **The strip is a rendering, not a second store** (`useOrderedPicks` is the one
  array), so the checkbox list and the plan cannot disagree.

## Final checklist

- [ ] E2E/browser — **not possible** (no desktop window; `DISPLAY` unset); substituted with a rendered-DOM probe
- [x] UI audited — requirement lens + a11y/consistency lens, statically; card-rule tests re-run green
- [x] Unit tests pass — UI subsets re-run here; full suite recorded green in `verification/tests.json`
- [ ] New tests red-proofed — n/a: **there are no new UI tests to red-proof** (F8)
- [x] Tests co-located — no production code in test files
- [ ] No regressions — ✗ F1 is a new visible regression in the picker at the cap
- [ ] Documentation updated — ✗ `FEATURES.md` describes "the fourth option disabled **with the cap as its stated reason**" and the card as showing a plan; the reason is broken and the plan line does not exist. Documentation is ahead of the product here.
- [ ] AGENTS.md — unchanged; no rule added, nothing owed
- [ ] User's asks met — R1 ✅ R2 ◐ R3 ⏸ (declined, documented) R4 ◐

## Recommended disposition

**Not `done`; `partial`.** Fix in this order; the first two are the whole gap.

1. **F1** — keep the blurb, state the reason without a fabricated rank, read
   `cap` from the prop. Rendered assertion on **two** rows at cap. (~10 lines.)
2. **F3** — read the dialog's own draft by composer key; test with a non-empty
   draft. This is the one item that can turn the shipped feature into a dead
   button, and it is the only finding here that a person would call "broken"
   rather than "untidy".
3. **F2** — expose `researchPlan` on the detail contract and render one line in
   `ResearchStatus`; assert `Round 2 of 3`-shaped copy. This is the SCOPE-2
   deliverable that went missing, and it is what makes R3's "order is the pick
   order" visible instead of merely true.
4. **F8** — the three rendered assertions above; they are the guard for 1–3.
5. **F4/F5/F6/F7** — one class, one attribute, one guard clause, one word.

Then `FEATURES.md` is true again, and the only open item is pixel-level
(contrast of the rank chip, truncation of long labels, real keyboard order),
which needs a desktop BB window and none of these findings depend on it.

### Hand-off (workflow mode)

```
stage          : verification
description    : Verification. Run full test suite, code review, UI audit, browser testing.
status         : partial
artifacts      : runs/exec_6azmn430/verification/ui-review.md
next-candidate : diff-gate
gate           : none
rework-on      : execution
```
