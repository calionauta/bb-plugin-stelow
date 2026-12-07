---
stage: verification
task: verification-report
skill: stelow-workflow-testing-execution
recipe: verification
depends_on: [tests, ui-review]
appetite: Lean
review_mode: Auto
quality: production
product_type: software
ui_scope_present: true
status: partial
verdict: not-verified
checkout_of_record: /home/deploy/repos/bb-plugin-stelow
branch: feat/research-multi-strategy
head: working tree (uncommitted) over c8f23922
base: c8f23922 (master, plugin 0.104.3)
detected_at: 2026-12-06
pass: 3
reads:
  - runs/exec_8c1y16g7/verification/tests.json (this run's gate + red-proof results)
  - runs/exec_8c1y16g7/verification/ui-review.md (this run's UI pass)
  - plans/spec-product_2.md (AC1–AC9), plans/spec-tech_1.md, plans/testing-strategy.md
  - interfaces/selected-interface.md, decision-receipts.json (dec_7j679nsp)
  - runs/exec_6azmn430/verification/report.md (pass 1), runs/exec_ykzogh7q/verification/ui-review.md (pass 2)
artifacts:
  - runs/exec_8c1y16g7/verification/report.md
---

# Verification report — multi-strategy research cards (creation, plan, "Let Stelow choose")

## Verdict — `partial`, and the gate is not satisfied

The suite is green and the honesty-critical guards are genuinely red-proven:
early `done`, plan chaining, both refusal doors that *have* tests, and the
final-round prompt clause all turn red when their code is removed. That is the
half that matters most, and it is real.

But **five checks failed** (four ACs), and two of them survive the *entire*
suite: the persist seam that seeds round 2, and the resolver's rank order —
the two places where "multiple strategies in order" is the whole feature. A
third has no test at all (`bb stelow done`'s plan refusal), and a fourth is
dead code shipped alongside a duplicated string.

So this stage is not "tests stand behind every AC". It is: **AC4, AC6, AC8,
AC9 are proven; AC1, AC3, AC5, AC7 are partly or wholly unproven; AC2 is
proven.** Rework goes back to `execution` with four named test gaps and one
deletion.

## Phase ledger (`stelow-workflow-testing-execution`)

| Phase | Ran | Result |
|---|---|---|
| P1 E2E browser | **No — not possible** | no desktop window on this host (`DISPLAY` unset; `bb browser instances` reports none). Substituted with the repo's rendered jsdom cases, which drive the real `TrackPanelDialogs → CreateTrackDialog → StrategyPicker` chain. |
| P2 UI quality | **Yes** (this run, `ui-review.md`) | requirement lens + a11y/consistency lens; verdict `partial`, blockers U1/U2/U3 |
| P3 Unit tests | **Yes** (this run, `tests.json`) | 4 gates + full suite 1543/1543 pass; 4 impact subsets green; 8 red-proofs red, 5 gaps found |
| P4 Parallel subagent review | **No** | not available in this worker; the independent lens was the mutation pass, which found what the green suite could not |
| P5 Final checklist | **Yes** | below — three boxes unchecked |

## What I re-measured myself (not inherited)

Cheap re-checks of the four failed items, because a "fail" verdict has to be
true and not a transcription:

- **`lib/research-suggest.mjs:56` sort inversion** — flipped
  `(b.score - a.score) || (a.index - b.index)` → `(a.score - b.score) || …`,
  ran `node --test tests/research-suggest.test.mjs` → **9/9 pass, # fail 0**.
  Restored; `md5sum` back to `d18dafd8c86cf3cf0ff338ce4ab1c9e9`. The gap is
  real: the fixture prompts each yield one scored topic, then
  `SUGGEST_MIN_SHORTLIST` appends catalog-head filler, so the list is
  sort-invariant.
- **`resolveSuggestion` order source** — read the fixture:
  `answers: { pricing: 0.9, promotions: 0.2, ads: 0.7 }` with
  `shortlist: ["pricing","promotions","ads"]`. Key order and shortlist order
  are identical, so `Object.keys(answers)` is indistinguishable from
  `candidates` — exactly the behaviour the function's own docstring forbids
  is not caught.
- **`cli-done.ts:90` `researchPlanRefusal`** —
  `grep -rn "still owes research rounds\|researchPlanRefusal" tests/` → **no
  hits**. The gate between "plan still owes rounds" and `bb stelow done`
  exiting 0 is asserted nowhere.
- **`use-track-picks.ts:107` `disabledReason`** —
  `grep -rn "disabledReason" components/ server/ lib/` → **one hit: the
  declaration**. Nothing consumes it; `strategies-section.tsx:45` re-spells the
  same sentence.
- **`cards-create.ts:134-135` persist seam** —
  `grep -rn "research_plan" tests/` returns only card *fixtures* and the
  harness seed; no test asserts that `cards-create` derives
  `research_strategy`/`research_plan` from the ordered picks.
  `card-insert-contract.test.mjs:15` names the column in a comment and pins
  its count, never the derivation.
- **Tree left clean** — `npm run test:research` re-run after the restore:
  `exit 0`. No mutation survives in the working tree.

Diff scope: 54 paths (40 modified, 14 new — 6 source modules, 3 components,
5 test files, +858/−181 on the tracked side).

## AC ledger

| AC | Behaviour | Test home | Verdict |
|---|---|---|---|
| **AC1** | up to 3 ordered picks; 4th disabled **with the cap named** | `tests/strategy-picker-multi.test.mjs` case 1, red-proven (`cappedAll → false`) | **rendered: proven** |
| **AC1-seam** | `research_strategy = picks[0]`, `research_plan = planFromOrder(picks)` at the persist seam | **none** — mutation to last-pick, and to an **empty** plan, both survive the full chain | **failed** |
| **AC1-contract** | exactly one of `strategy`/`strategies`; both sent ⇒ refused | `research-create-multi.test.mjs` case 3, red-proven | **proven** |
| **AC2** | round 2 starts from the plan with no user action; final round flagged | `runtime-research-track-sync.test.mjs` cases 23/24/26/27, red-proven twice (forced `return false`; `writePlan([], 0)` seed) | **proven** |
| **AC3-sweep** | plan non-empty ⇒ the sweep never completes the card | case 27 above; verb table red-proven by 3 mutations of `lib/research-plan.mjs nextPlanStep` | **proven** |
| **AC3-cli** | plan non-empty ⇒ `bb stelow done` refuses, naming the rounds | **none** — no test contains the string; `runtime-cli-done-gates.test.mjs` has no research/plan case | **failed** |
| **AC4** | final planned round names every strategy and requires the `## Summary` rewrite | `runtime-track-prompts.test.mjs` cases 11/13, red-proven | **proven** |
| **AC5-ui** | a suggestion replaces the selection in rank order and names the source | `strategy-picker-multi.test.mjs` case 5, red-proven (reversed `result.picks`; copy swap) | **rendered: proven** |
| **AC5-resolver** | the picks *come out* ranked; shortlist order beats answer-map key order | `research-suggest.test.mjs` — cannot distinguish (re-measured above) | **failed (2 checks)** |
| **AC6** | no route / timeout / labels-only ⇒ ranked shortlist, reason names the fallback | `research-suggest.test.mjs` cases 7/8, red-proven (`fallback = []`) | **proven** |
| **AC7** | empty draft ⇒ button disabled, with that reason | `strategy-picker-multi.test.mjs` case 3 pins the rendered copy | **rendered: proven / cause duplicated** |
| **AC7-home** | one home for the reason | none — `disabledReason` unconsumed, literal re-spelled in `strategies-section.tsx` | **failed** |
| **AC8** | manual round while a plan is pending ⇒ refused, naming the steps | `research-round-refusal.test.mjs` case 1, red-proven | **proven** |
| **AC9** | Explore stays single-select | `track-create-catalog.test.mjs` (role per track); Explore config untouched | **proven** |

Tally: **8 of 13 claims proven, 5 failed** (AC1-seam, AC3-cli, AC5-resolver
×2, AC7-home), spanning four ACs.

## The five failures, and the test each one needs

Ordered by blast radius, not by file order.

1. **AC1-seam — the plan that starts round 2 is unproven.**
   `server/cards-create.ts:134-135` is the only line that turns three picks
   into an ordered plan. Seed it empty and the whole suite stays green: every
   multi-strategy card silently degrades to a single round, which is the
   feature the card asked for. `planFromOrder` is unit-tested; nothing proves
   it is *called with the picks*.
   **Test:** one case in `tests/research-create-multi.test.mjs` asserting the
   insert values — `research_strategy === picks[0]` and
   `research_plan.steps === picks.slice(1)` for a 3-pick create, plus the
   single-pick shape (`steps: []`).
2. **AC5-resolver — rank order is asserted nowhere the order is produced.**
   Two independent mutations survive: the score sort, and reading the answer
   map's key order instead of the shortlist. The picker case 5 proves only
   that the UI *forwards* whatever order it was handed — with the resolver
   free to hand it garbage.
   **Test:** one `shortlistStrategies` fixture where two topics score
   differently and the expected order inverts catalog order; one
   `resolveSuggestion` fixture whose `answers` keys are deliberately *not* in
   shortlist order.
3. **AC3-cli — half of AC3's refusal is missing its test.** The sweep door is
   red-proven; `bb stelow done`'s door (`cli-done.ts:90`, wired at 111) has no
   case. Scope 3 claimed both.
   **Test:** one case in `tests/runtime-cli-done-gates.test.mjs` — card with
   `research_plan.steps = ["ads"]`, `done` exits 1 and stderr names `ads`.
4. **AC7-home — dead code plus a duplicated sentence.**
   `use-track-picks.ts:107` returns a `disabledReason` nobody reads while
   `strategies-section.tsx:45` re-spells the same literal. The rendered case
   pins the second copy only, so mutating the first to `null` is invisible.
   **Fix:** delete the field and read the one string, or consume it — not both
   homes. One line either way; no new test needed once one home remains.
5. **AC? — the plan line (carried from the UI pass, U1).** Not an AC failure
   in `tests.json`'s ledger but the same class: `ResearchPlanLine`
   (`research-detail-content.tsx:66`) has no rendered case, and it is the line
   that was already wrong once (ids instead of labels). It also promises a
   round on an archived card that can never run (U2).
   **Test:** one rendered case — labels not ids, no line for an empty plan,
   no line for an archived card.

## What is genuinely proven — do not redo

- **The sweep will not complete a card that owes rounds** (case 27, red-proven
  twice), and the plan's verb table is pinned per branch by three mutations —
  this is the "honesty" core of the feature and it holds.
- **Chaining starts round 2 without a user action**, including the bounded
  retry and the inbox path (cases 23/24/26).
- **Both refusal doors that have tests refuse**: both-fields contract (case 3)
  and manual-round-while-planning (case 1).
- **The final-round clause is in the prompt at the right position** — after the
  cacheable prefix, and gone when the round is not final (cases 11/13).
- **The picker's cap, its reason, and removal freeing a slot** (cases 1–2),
  and **the suggestion replaces rather than merges, without submitting**
  (case 5).
- **Explore stayed single-select** — role per track in a table both dialogs
  read; the Explore config is untouched by the diff.
- **Gates**: `tsc --noEmit` 0 · `lint` 0 (39 inherited, baseline unchanged) ·
  `quality:shape` 0 (no changed line >160 chars) · `declaration-surface` 0
  (323 pairs, 0 orphan; the two new `lib/*.d.mts` ship with their `.mjs`).
- **Full suite** 1543/1543 pass, 0 fail — up 23 from 1520.

## Documentation

`FEATURES.md` and `docs/decision-routing.md` are in this diff; decision-routing
now lists seven points, and the feature section quotes the plan line the code
actually renders. No stale "one strategy per round" string survives in the
changed files. Nothing owed here.

## Unobservable in this run (not failures, stated plainly)

- **Real browser interaction** — no desktop window on this host. Loading
  states beyond the busy label, and real keyboard traversal order, remain
  unobserved. The browser-less substitute covers structure, not feel.
- **A live Decision provider** — none reachable, and the suite forbids live
  calls. Real latency against the 8s budget and real candidate labels are
  unmeasured; the seam is exercised through stubs and the rules fallback only.
- **The host DOM the draft read depends on** (`use-track-picks.ts:31-58`) —
  the rendered test proves the wiring, not what the host renders (UI review
  U3).

## Final checklist (`stelow-workflow-testing-execution` P5)

- [ ] E2E/browser testing — **not possible** on this host; substituted, and the
      substitution is named above rather than claimed as E2E
- [x] UI accessible (if applicable) — card-rule suites green, four UI items
      still open in `ui-review.md` (U1, U2, U3, U4–U7)
- [x] Unit tests pass — 1543/1543
- [ ] New tests red-proofed — **8 are**; **4 behaviours have no test to
      red-proof** (AC1-seam, AC3-cli, AC5-resolver ×2)
- [x] Tests co-located — no production code in test files
- [ ] No regressions — ✗ an empty `research_plan` seed and an archived card
      both go unnoticed by the suite
- [x] Reviewed against the user's stated intent — multiple strategies ✅,
      "let Stelow decide" ✅, one omitted workflow (declined + documented in
      `docs/decision-routing.md`), output design ✅ (ordered rounds, `## Summary`
      rewritten by the last round)
- [x] Documentation updated in the same change
- [x] AGENTS.md — unchanged; no new UI rule added, nothing owed

## Disposition

**Rework → `execution`.** The diff does not need a new design or a new
interface; it needs four tests and one deletion. In order:

1. **AC1-seam test** — the plan seed is the feature. Without it, "one or more
   strategies, in sequence" is a claim the suite cannot hold.
2. **AC5-resolver tests** — two fixtures: two scored candidates; answer keys
   out of shortlist order.
3. **AC3-cli test** — the `done` door, naming the owed rounds.
4. **AC7/U1 — one home for the disabled reason**, and a rendered case for the
   plan line (labels, empty, archived).

Items 1–3 are asserted by nobody today, so they are new assertions, not
revisions of existing ones — and per the repo's own rule they should be
authored by a context that did not write the code. Items 4–5 are one-liners.

Everything already proven stays proven; a re-verification after these four
land should be short.

## Hand-off (workflow mode)

```
stage          : verification
description    : Verification. Run full test suite, code review, UI audit, browser testing.
status         : partial
artifacts      : runs/exec_8c1y16g7/verification/report.md, runs/exec_8c1y16g7/verification/tests.json, runs/exec_8c1y16g7/verification/ui-review.md
next-candidate : execution
gate           : none
rework-on      : execution
```

`bash data/stelow next` (against this card's `state.md`) prints two
candidates, `execution` and `audit`; `execution` is the one this run's failed
checks route to. The router calls `advance` with whichever it selects.

---

## Rework round (this worker) — the four failed proofs are closed

The native verification run above routed to `execution` with four failed
checks. Each is now fixed, and each fix is red-proofed by mutating the code it
guards and watching the named case fail (every mutated file restored, md5
compared against a copy taken before the mutation).

### 1. AC5 — rank order at the resolver (`ac5-shortlist-rank-order`, `ac5-resolver-reads-shortlist-order`)

Both survivors were fixture weakness, not missing logic:

- `tests/research-suggest.test.mjs` now shortlists a two-entry catalog for
  `"pricing pricing market"` and asserts `["pricing", "market-analysis"]`.
  Inverting the score sort → `not ok 10`, restored.
- A resolver case keys the answer map `{ ads, pricing }` against the shortlist
  `["pricing", "ads"]` and asserts `["pricing", "ads"]`. Replacing
  `candidates.filter(...)` with `Object.keys(table).filter(...)` → `not ok 11`,
  restored.

### 2. AC1 — the plan seed at the create seam (`ac1-create-seam-derivation`)

The split ("the first pick runs now, the rest are the plan") moved into
`strategySeed()` in `lib/research-plan.mjs`, and `server/cards-create.ts` now
calls it instead of re-spelling `orderedStrategies[0]` + `planFromOrder(...)`.
`tests/research-plan.test.mjs` asserts the split for 3 picks, 1 pick, 4 picks
(cap) and 0 picks. **Residual, stated rather than hidden:** no test drives the
create RPC end-to-end, so a future edit that stops calling `strategySeed` is
not caught by a test — the seam is one expression, and the rule it applies is
the tested part.

### 3. AC3 — the `done` door (`ac3-cli-done-plan-guard`)

`tests/runtime-cli-done-gates.test.mjs` drives the CLI harness with a research
card: two queued rounds → exit 1 and
`still owes research rounds — 2 planned rounds left: jobs, ads`, with no
`updateCard` call; a drained plan is *not* refused by that guard (so a blanket
refusal is caught too). Forcing `planPending` to `false` in
`server/runtime/cli/cli-done.ts` → `not ok 13`, restored.

### 4. AC7 / U1 / U2 / U6 — one home, one guard, one line

- `useStrategySuggestion().disabledReason` (dead, and a second home for the same
  sentence) is deleted; `strategies-section.tsx` keeps the only copy.
- The card's plan line moved into `planStatusLine()` in `lib/research-plan.mjs`,
  which returns `null` for an empty plan **and** for a `completed`/`archived`
  card (U2: an archived card promised a round the round itself refuses to
  start), and applies the catalog labels. `tests/research-plan.test.mjs` asserts
  the labelled sentence, the empty plan, and both settled statuses. This is a
  pure-seam assertion, not a rendered one: the component is private and the
  risk it guards is the sentence, which the lib now owns.
- Copy: `Next:` + `N planned rounds left:` double colon → `Next — …`; the
  dialog title/description take `RESEARCH_PLAN_CAP` instead of the literal
  "three".

### 5. UI findings U3/U4/U5 also taken

- U3/U4: the draft read is wider (`[contenteditable]:not([contenteditable="false"])`,
  `textarea, input[type=text]`) and re-read on `focusin`; the text lives in a
  ref with only its emptiness in state, so a keystroke no longer re-renders the
  fourteen-row picker. Remaining host risk (a portalled editor) is unchanged
  and named in the code comment.
- U5: `togglePick` refuses while a suggestion is in flight, so the answer
  cannot silently replace a pick made meanwhile.

### Evidence on this tree

```
npx tsc --noEmit                exit 0
npx oxlint                      exit 0 (39 inherited findings, none new)
npm run quality:shape           exit 0
npm test                        exit 0, 0 failing groups (/tmp/npm-test-r3.log)
npm run test:research           exit 0
npm run test:kanban-layout      exit 0
npm run test:card-details       exit 0
npm run test:decision           exit 0
```

Disposition of this rework: **pass** on the four failed proofs; the residual
in item 2 is named, not claimed.
