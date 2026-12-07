---
stage: verification
task: verification-report
skill: stelow-workflow-testing-execution
appetite: Lean
review_mode: Auto
ui_scope_present: true
product_type: software
status: partial
passed: false
checkout_of_record: /home/deploy/repos/bb-plugin-stelow
branch: feat/research-multi-strategy
head: working tree (uncommitted) over c8f23922
base: c8f23922 (master, plugin 0.104.3)
detected_at: 2026-12-06
depends_on: [tests]
reads: [verification/tests.json, verification/ui-review.md, plans/testing-strategy.md]
artifacts:
  - runs/exec_6azmn430/verification/report.md
  - runs/exec_6azmn430/verification/tests.json
  - runs/exec_6azmn430/verification/ui-review.md
---

# Verification report — multi-strategy research cards (creation, plan, "Let Stelow choose")

Card: `sw-card_r1u468bh` · Run: `exec_6azmn430` · Stage: `verification`
Spec: `plans/spec-product_2.md` (AC1–AC9) · Plan: `plans/testing-strategy.md`

**Verdict: `partial` — not `done`. Rework on `execution`.**

The code is largely there and every executable gate is green: I ran the full
suite, the typecheck, both lint/shape gates and the declaration-surface gate
myself in this pass, and all of them pass. What is missing is not code volume —
it is **proof**. Six of the nine acceptance criteria carry no assertion at all,
and the two that protect the feature's honesty claim (*a card is not Done while
it owes rounds*, *a queued round actually starts*) are not merely untested: I
removed them and the suite stayed green. Two users of this card would experience
that as a card that says Done with research outstanding, or a card that silently
stops after round 1.

The failures come in three kinds, and they deserve different treatment:

1. **A visible defect** (F1): at the cap, every unselected strategy's one-line
   summary becomes `cap reached: pick  of 3 — remove one to swap` — the rank is
   blank and the cap is hardcoded. This is the surface a person looks at exactly
   when they are choosing. Found by the UI review's rendered probe, and confirmed
   by me in source (`components/creation/strategy-picker.tsx:97`).
2. **Unproven behaviour** (AC1 rendered, AC1 contract, AC2, AC3, AC4, AC5/7,
   AC8): implemented, readable, and asserted nowhere. AC2's "the card body names
   the remaining steps" is additionally *not implemented* — the detail contract
   has no plan field.
3. **An unverifiable seam** (F3): the "Let Stelow choose" button reads
   `useComposerView()`, which is parameter-less and returns whatever composer the
   surface is mounted in, while the dialog's own draft lives in an uncontrolled
   `NewThreadComposer draftKey="stelow-research-create"`. I traced this into the
   SDK types myself (`bb-plugin-sdk-app.d.ts:2119,2992` — `ComposerView` has
   `scope` but `PluginComposerScope` has no new-thread kind, and
   `NewThreadComposerProps` offers no `value`/`onChange`). Whether the button
   ever enables **cannot be settled from this checkout**, and no test excludes
   either failure mode.

## Phase ledger (skill: `stelow-workflow-testing-execution`)

| Phase | Result | Basis |
|---|---|---|
| **P1 E2E browser** | **not runnable** | Headless host: no desktop window for `bb browser instances`, `DISPLAY` unset (recorded with the command in `verification/ui-review.md`). Substituted by a jsdom probe of the real `TrackPanelDialogs → CreateTrackDialog → StrategyPicker` chain — that probe is where F1 comes from. |
| **P2 UI quality audit** | **partial — static, 2 lenses** | Requirement lens + a11y/consistency lens; no pixels, contrast, screen-reader output or keyboard traversal. Re-ran the repo's UI rule subsets green. |
| **P3 Unit tests** | **passed, and insufficient** | `npm test` exit 0, 1520/1520. The suite is green *because* the new seams are unasserted — proven below by mutation, not inferred. |
| **P4 Parallel review** | **substituted** | Not available in this worker; the UI review's rendered probe and this pass's mutation trials serve as the third lens. |
| **P5 Checklist** | 4/9 — see below | |

## What I re-measured in this pass

Nothing below is inherited from `verification/tests.json`; every line is a command
I ran at the working tree described in the frontmatter, after restoring the
mutations described in the next section (md5-verified).

| Command | Result |
|---|---|
| `npm test` | exit 0 — **1520 `ok`, 0 `not ok`, 0 `# fail [1-9]`** |
| `npx tsc --noEmit` | exit 0, no output |
| `npm run lint` | exit 0 — `39 finding(s), all inherited`, baseline matches |
| `npm run quality:shape` | exit 0 — ceiling 99.8%, no changed-file or function budget violation |
| `npm run test:declaration-surface` | exit 0 — `323 files, no orphan declaration`; `lib/research-plan.d.mts` and `lib/research-suggest.d.mts` ship with their `.mjs` |
| `npm run test:research` | exit 0 (run twice: clean, then mutated — see below) |
| `grep -rln 'research_plan\|nextPlanStep\|planPending' tests/` | 2 files only: `tests/card-insert-contract.test.mjs`, `tests/research-plan.test.mjs` |
| `grep -rn 'not both\|either strategy' tests/` | no matches |
| `grep -rn 'owes research rounds\|still running its plan' tests/` | no matches |
| `grep -rn 'research_plan\|researchPlan' components/` | no matches — no card-body plan line exists |

## New evidence: the two honesty guards survive deletion

The testing strategy's own rule is that a guard which stays green on inverted
behaviour is rejected. The existing red-proof (`verification/tests.json`,
`red-proof-research-plan`) covers `lib/research-plan.mjs` — the pure decision
function. It says nothing about the two call sites that give that function any
effect. So I inverted both, at once, and ran the subset that owns them:

| Mutation | File | Expected if guarded | Observed |
|---|---|---|---|
| Manual round allowed while the plan owes steps (`if (false && !viaPlan && planPending(...))`) | `server/runtime/research-strategy-rounds.ts:63` | a red refusal test | **green** |
| Plan chaining removed entirely (`chainPlannedRound` returns early) | `server/runtime/research-track-sync.ts:262` | a red chaining/integration test | **green** |

`npm run test:research` → **exit 0, 0 `not ok`** with both guards deleted. Files
were restored from `/tmp` backups and verified byte-identical
(`md5 -c`: `research-strategy-rounds.ts 30c2091a…`, `research-track-sync.ts
bfdd0692…` — OK), and the full suite was then re-run green.

Consequence, stated plainly: **AC2 and AC8 have no test, and AC3's guard is
reachable only through the same untested sweep.** The feature can lose its
chaining and its early-Done refusal and CI will not say a word. That is the
blocker this report exists to record.

## AC ledger

| AC | Implementation | Assertion | Verdict |
|---|---|---|---|
| **AC1** up to 3 ordered picks, 4th disabled **with the cap named** | present (`strategy-picker.tsx`, `use-track-picks.ts`, `plan-strip.tsx`) | none — promised `tests/strategy-picker-multi.test.mjs` does not exist; `track-create-catalog` only counts members | **failed** — and F1 is the defect that assertion would have caught |
| **AC1-contract** exactly one of `strategy`/`strategies`, 1..3, `research_strategy === strategies[0]` | present, with `.strict()` + `superRefine` (`lifecycle-rpc-contract.ts:163-175`) | none; the string `Send either strategy or strategies` appears in no test | **failed** — a "Critical" row of the testing strategy |
| **AC2** round 2 starts from the plan with no user action; card body names remaining steps | chaining present (`research-track-sync.ts:255-300`); **card body line absent** — no `researchPlan` on the detail contract, zero `research_plan` refs under `components/` | none; `runtime-research-track-sync.test.mjs` untouched; proven unguarded by mutation | **failed** (half unimplemented) |
| **AC3** plan non-empty ⇒ not completed; round verify unchanged | present (`cli-done.ts:91` `researchPlanRefusal`, sweep guard) | none; readiness "unchanged" holds only by construction (`track-sync-core.ts` not in the diff), no characterization pin added to `research-ready.test.mjs` | **failed** |
| **AC4** final planned round names every strategy and requires the `## Summary` rewrite | present (`track-prompts.ts:52,143,204-218`) | none; `runtime-track-prompts.test.mjs` untouched | **failed** |
| **AC5** suggestion replaces the selection in rank order + states the source | present (`use-track-picks.ts:52-58`, note text `Stelow picked N — edit any of them.`) | none on the affordance; one-decision-call-per-click unasserted | **failed** |
| **AC6** no route / timeout / labels-only ⇒ ranked shortlist, fallback named | present (`lib/research-suggest.mjs`, total) | **unit half covered** — 9 cases in `research-suggest.test.mjs` (shortlist, determinism, cap, wrapped noul, both fallbacks); the rendered fallback line is unasserted | **partial** |
| **AC7** empty draft ⇒ button disabled with that reason | present (`draftReady`, `disabledReason`) | `tests/last-project.test.mjs:186` stubs an empty draft but asserts no disabled state — it cannot distinguish "correctly disabled" from "always disabled" (F3) | **failed** |
| **AC8** manual round while plan pending ⇒ refused, remaining steps named | present (`research-strategy-rounds.ts:63-66`) | none; proven unguarded by mutation | **failed** |
| **AC9** Explore stays single-select | present (multi mode is a prop) | **covered** — `track-create-catalog.test.mjs` asserts radio vs checkbox per track; `last-project` sends Explore as `stageId` | **passed** |

## Findings, in rework order

1. **F1 — the cap copy is broken and hardcodes 3.** `strategy-picker.tsx:97`
   interpolates `order ?? ""` for every unselected row while `disabled`, so at the
   cap all eleven rows lose their blurb and show `pick  of 3`. `cap` is a prop
   (`:195`) and is ignored here. The rendered probe in `ui-review.md` carries the
   DOM output; I confirmed the expression in source. Fix: keep the blurb, state the
   reason without a fabricated rank, read `cap`.
2. **F3 — the suggestion may read the wrong draft.** See the verdict section.
   This is the difference between a working feature and a permanently dead button,
   and no test in the tree can tell which one shipped. Decide the mechanism, then
   pin it with a rendered test whose stub returns a **non-empty** draft and asserts
   the button is enabled and the RPC receives that text.
3. **Missing integration proof (AC2, AC3, AC8).** The three tests named in
   `plans/testing-strategy.md` — chaining (`chain`/`wait`/`blocked`, one pop per
   respawn), completion refusal (`completeCard` not called while the plan is
   non-empty), manual-round refusal shape and `viaPlan` bypass — are the whole
   reason this card was written. Each is a `node --test` in
   `tests/runtime-research-track-sync.test.mjs` / `runtime-research-strategy.test.mjs`.
4. **Missing contract refusals (AC1-contract).** Both refusal messages and the
   `research_strategy === strategies[0]` invariant; the schema is already strict,
   so the tests are three `throws` assertions against `createCard`'s contract.
5. **Missing rendered picker proof (AC1, AC5, AC7).** The promised
   `tests/strategy-picker-multi.test.mjs`: cap enforcement, the numbered chip's
   accessible name, order surviving a filter, the 4th card's stated reason (two
   rows, per the UI review), disabled-on-empty-draft **and** enabled-on-draft,
   replace-not-merge, and the fallback line. The DOM harness already exists
   (`test:rendered-ui` / `test:kanban-layout` share it).
6. **Missing AC4 prompt proof.** `runtime-track-prompts.test.mjs`: the clause plus
   the full ordered strategy list on the last planned round, and their absence on a
   single-strategy card.
7. **AC2's card-body line is unimplemented.** Either expose `researchPlan` and
   render one line (the plan's own SCOPE-2 deliverable, and what makes "order is
   the pick order" visible), or amend the AC and `FEATURES.md` together — do not
   leave the doc describing a line that does not exist.
8. **Minor, one class each:** `plan-strip.tsx:67` `min-h-9` on a new control
   (`AGENTS.md` states `min-h-11`; the strip's sibling honours it); the cap reason
   missing from the checkbox's `aria-label` (`strategy-picker.tsx:84`, which
   *replaces* the visible text); a suggestion in flight silently discarding a pick
   made meanwhile (`use-track-picks.ts:52`); the group titled "Choose a strategy"
   in a dialog that asks for up to three (`create-track-dialog.tsx:64`).

## Documentation honesty

`FEATURES.md` and `docs/decision-routing.md` were updated ("Seven registered
points", no remaining "one strategy per round" — verified). But three sentences in
the new `FEATURES.md` block are ahead of the product: *"the fourth option disabled
with the cap as its stated reason"* (F1 breaks the reason), *"the card is not Done
while the plan owes rounds"* (true, unproven), and *"the button is disabled … until
the draft has text"* (contingent on F3). Docs describing behaviour nothing asserts
are a second source of truth; fix F1 and F3 in the same change that keeps the text.

## What is genuinely verified (do not redo)

- **Explore is untouched** — AC9, asserted by role per track.
- **The pure plan module is red-proofed** — `nextPlanStep`'s `workerLive` branch and
  the cap slice in `planFromOrder` each turn the suite red at a named case
  (`verification/tests.json`), and `lib/research-plan.mjs` is total by reading:
  a corrupt cell reads as an empty plan.
- **All executable gates pass**, including the declaration surface for both new
  `.mjs` modules.
- **The suggestion resolver is total and unit-tested** (9 cases) — AC6's fallback
  half is the one AC piece that is genuinely proven.
- **`isResearchReadyForReview` is unchanged** — `track-sync-core.ts` is not in the
  diff. The guard sits at the completion path only, as the critique resolved.

## Final checklist

- [ ] E2E/browser — not runnable on this host; rendered probe substituted, pixel-level claims unverified
- [x] UI audited — static, requirement + a11y lenses
- [x] Unit gates pass — 1520/1520, plus 4 static gates
- [ ] New behaviour red-proofed — the pure module is; **the two guards that use it are not** (proven by deletion)
- [x] Tests co-located — no production code in test files
- [ ] No regressions — suite green, but F1 is a new visible regression in the picker at the cap
- [ ] Documentation truthful — `FEATURES.md` describes three things that are broken, unproven, or absent
- [x] AGENTS.md — no rule added, nothing owed
- [ ] User's four asks — R1 ✅ multi-select · R2 ◐ "Let Stelow choose" (risk F3) · R3 ⏸ order decided without a model call, documented · R4 ◐ multi-strategy output appends `###` per round; the card cannot show its plan

## Disposition

**`rework-on: execution`.** No diff-gate defect is hidden here — the gates are
honest about what they cover — but shipping this as `done` would ship a feature
whose two load-bearing guards are decorative and whose primary picker surface
degrades at exactly the moment it is used.

Order: F1 → F3 → AC2/AC3/AC8 integration tests → AC1 contract refusals → AC1/AC5/AC7
rendered picker → AC4 prompt → AC2 card-body line (or amend the AC and the doc
together) → the four minor items. Re-run `npm run test:research`,
`test:rendered-ui`, `test:contracts`, `test:decision`, `test:kanban-layout` plus
the full suite, and re-invert both guards to confirm they now fail red.
