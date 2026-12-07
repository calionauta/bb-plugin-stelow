---
source: stelow-workflow-plan-critique
stage: critique
plan: ../../plans/spec-product_1.md
review_mode: Auto
verified: true
gap_verdict: "revision required"
gaps:
  - severity: critical
    tag: system
    title: "The synthesis round contradicts the round-file and history contract"
    description: "The append respawn always reserves a round file and always records a history row; findInvalidRounds invalidates any row whose file is absent/thin/mirrors the index (ready:false), worker-respawn-preparation refuses strategy ids absent from RESEARCH_STRATEGIES, normalizeHistory persists only id/at/file, and the shared round prompt orders a verbatim playbook file and forbids ending a turn on a verify FAIL. A Summary-only synthesis round breaks all four."
    recommendation: "In plans/spec-product_1.md §3.2/§3.4, either (a) name a synthesis strategy id in RESEARCH_STRATEGIES plus skip rules in lib/research-artifacts.mjs findInvalidRounds, a round-numbering rule that does not collide with plan step numbers, history-pill rendering and a cli-review-subject label — or (b) drop the extra round and let the last strategy round append its ### section and rewrite ## Summary in the same turn."
    resolved: false
  - severity: critical
    tag: system
    title: "The before/after Summary diff has no data source and no home in verify"
    description: "verifyResearch reads only current readiness and researchVerifyReport carries no diff; nothing persists the pre-synthesis index, so both the risk-table mitigation ('verify compares section heads before/after') and AC4 ('every other section is byte-identical') have no artifact to compare. AC4 and the risk table are not contradictory; the defect is that head comparison cannot prove the stronger AC."
    recommendation: "In §3.4 and AC4, name the snapshot artifact written at synthesis start (state-dir file, rounds artifact or card column), name the command that reads it, and restate AC4 as one rule the named check can prove (a single '## Summary' hunk, or the full text of every other section)."
    resolved: false
  - severity: high
    tag: state
    title: "Plan-aware readiness would fail the worker's own verify and lock the card"
    description: "researchReadiness has five consumers (research-track-sync.ts:246, cli-done.ts:97, cli-verify.ts:361, cli-review-subject.ts:176 and the two wiring files); a plan-pending false makes round 1's own `bb stelow verify` print FAIL and `bb stelow done` refuse 'index not reviewable', while track-prompts.ts forbids the worker from ending a turn on a FAIL. The plan names no seam and no ordering against the single terminal writer (card-completion.ts:41)."
    recommendation: "§3.5 must say which function carries the guard (researchSettled or completeCard, not isResearchReadyForReview), the exact refusal wording for a plan-pending card ('2 planned rounds remain', never 'index unreadable'), and that chaining is evaluated before completeCard in the same sweep."
    resolved: false
  - severity: high
    tag: flow
    title: "“Let Stelow choose” has no text to read"
    description: "create-track-dialog.tsx keeps prompt in useState and only resets it; it reaches CreateCardComposer as initialPrompt with no value/onChange and no ref, and the composer is host-owned. The live text first exists for the plugin at submissionOf(request), so AC5/AC6 assume an input the plan never has."
    recommendation: "Name the seam in §3.6 — subscribe to the persisted draft under draftKey 'stelow-research-create', lift the composer value, or move the affordance out of the dialog — and define the empty-field state (disabled with a named reason)."
    resolved: false
  - severity: high
    tag: state
    title: "The suggestion defines only its success path"
    description: "§3.6 and AC5/AC6 cover the happy path plus 'falls back'. Undefined: manual picks already chosen (replace/merge/refuse), 3-6 shortlist candidates against a cap of 3, zero candidates above the threshold, one above and one below (meetsDecisionThreshold is per-answer), and what the action log records when the user edits the picks."
    recommendation: "Add a bullet per state to §3.6: replace only with the result line saying so (or merge), rank-truncate at the cap, empty-result copy that names the fallback, per-candidate threshold, and record both the suggested set and the edit delta."
    resolved: false
  - severity: high
    tag: flow
    title: "Two existing writers bypass the plan"
    description: "“Explore another strategy” (research-detail-content.tsx:196 → research-strategy-rounds.ts) numbers its round strategyList(card).length + 1 and respawns immediately; reseed (card-reseed.ts:217) restarts card.research_strategy. Neither appears in the Scope Table, so 'the plan is the single source of truth for what still has to run' is false as written."
    recommendation: "Add one rule per writer to §3.3 and an IN or OUT row: a manual round appends to the plan (or pauses it), and reseed either restarts plan[0] and keeps the remaining plan or clears it with a stated reason."
    resolved: false
  - severity: high
    tag: feasibility
    title: "The new decision point ships in rules mode"
    description: "lib/decision-points.mjs states no point executes until calibrated, and all six registered points carry defaultMode: 'rules'. A new point added without defaultMode: 'api' never reaches the Decision API, which §3.6 and AC5 promise; the settings surface that flips it and the registry consistency test are unmentioned."
    recommendation: "State the shipped defaultMode in §3.6 and docs/decision-routing.md, name the settings control that flips it, and have the result line say which path answered ('Stelow picked' vs 'keyword shortlist')."
    resolved: false
  - severity: medium
    tag: state
    title: "A refused chain retries forever with nothing answerable"
    description: "researchSettled parks a not-ready card as idle and records no defect for a plan-pending card with valid rounds; noteIdlePaused speaks only after IDLE_ATTENTION_MS = 90 s. The reconciler retries every 45 s with no cap, no inbox row naming the blocked step and no resume action, so a stuck chain is invisible."
    recommendation: "Bound the retries and give the blocked step a record: one inbox row naming the step and the refusal after N sweeps, plus the plan-pending state and its resume action in §3.3."
    resolved: false
  - severity: medium
    tag: system
    title: "Decision call shape is unstated and excludes labels providers"
    description: "needsSchemaForPoint returns 'jev' for any noul point and buildClassifierRequest accepts one Choice question per call, so 'one binary question per candidate' excludes labels providers by construction. evaluateDecisionCall takes a questions map, so 3-6 candidates are one request; the 48 s worst case only exists if the plan means one call each. simplejev's measured bias (a generic hint scored 'especifica' at 0.41) also applies here."
    recommendation: "In §3.6, specify one batched call with N yes/no questions (or a single Choice over the shortlist, which also serves labels providers), state the total latency budget, and say how the point's hint is written so it does not score generic strategies as specific."
    resolved: false
  - severity: medium
    tag: data
    title: "Fan-out provenance stays single-strategy"
    description: "research-fanout.ts:93-94 labels every fanned-out build card from card.research_strategy, the primary only, so a three-strategy index attributes every build card to strategy 1. Fan-out appears in neither the IN nor the OUT column."
    recommendation: "Add fan-out to one column and state the attribution rule (per-opportunity source section, or primary with the plan named in the card body)."
    resolved: false
  - severity: medium
    tag: system
    title: "The strict RPC schema change has no migration story"
    description: "createResearchCard input is a .strict() object with strategy: z.string().min(1).max(60); replacing it with strategies: string[] makes the old field a validation error, breaks the dialog call site and the pinned tests, and leaves the meaning of research_strategy (still read by fan-out, reseed and the track projection) undefined."
    recommendation: "State the dual-accept window, the refusal shape for 0 or more than 3 strategies, and what the card's primary research_strategy holds afterwards."
    resolved: false
  - severity: low
    tag: feasibility
    title: "The cap justification overstates composite cost"
    description: "lib/research-strategies.mjs lists 14 strategies: job-to-be-done is the only composite (10 substeps), market-analysis is a variant, twelve are single. Worst case at cap 3 is about 12 files, not the '~30 substep files' the risk table claims."
    recommendation: "Restate the §Dangers readability trigger with the real 12-file worst case, or keep the number and the cap on wall-time grounds."
    resolved: false
  - severity: low
    tag: affordance
    title: "The multi-select state set is unnamed"
    description: "strategy-picker.tsx hardcodes type=radio with one group and one checked value, and the 'already ran' badge keys off it. §3.1 names checkbox cards, order chips and the cap, but not the disabled-at-cap state, focus/hover treatment, the announced order (the number chip is aria-hidden today) or the group semantics when one component serves both modes."
    recommendation: "Name the per-row states (including disabled-with-reason at the cap), the order announcement for assistive tech, and how the component switches between radio and multi mode."
    resolved: false
  - severity: low
    tag: composition
    title: "The extra worker is not argued against Summary-in-the-last-round"
    description: "§2 argues A against B and C only. The variant 'append the ### section and rewrite ## Summary in the same last strategy round' removes a worker turn, a prompt flavor, the round-file validity problem and possibly the diff check, and it is the variant that keeps §2's own stated advantage ('one writer, one worker, one index')."
    recommendation: "Add the one-line comparison to §2, or keep the extra round and state what it buys (fresh context for the rewrite)."
    resolved: false
  - severity: low
    tag: composition
    title: "A deferred behaviour carries no reopen trigger"
    description: "The Scope Table promises every OUT row a trigger, and the native-workflow row honours it. 'Model-decided sequencing (pairwise Choice calls)' — one of the three behaviours the user explicitly asked to evaluate — carries none."
    recommendation: "Give the sequencing row one trigger line (plans of 3 where step n's inputs depend on step n-1, or measured rework after the synthesis round)."
    resolved: false
strengths:
  - "Direction A is argued on value, not only cost: it keeps the single index writer and the written 'one round at a time' rule, and the parallel and workflow directions are compared with their real prices."
  - "The plan names its own highest risk (early Done) and ships the guard in the same change, pinned by a node test that fails without it."
  - "The Scope Table is a real table with one row per deferred idea, and the native-workflow row carries a concrete reopen trigger."
  - "Prose and contract move together: FEATURES.md's 'one strategy per round' sentence, the dialog copy and docs/decision-routing.md are named in the same commit."
  - "The decision-API suggestion is scoped as a suggestion — editable, attributed, recorded separately from the submitted set — instead of an opaque auto-submit."
verdict: "incomplete"
---

# Plan critique — Multi-strategy research cards

## 1. 🎯 Executive Summary

This is the verified consolidation: the 14 gaps raised by the five reviewers were each
checked against the code, and every one was confirmed, with one claim corrected and one
narrowed. Verification added a fifteenth gap (a deferred behaviour with no reopen trigger).
No finding was withdrawn.

**Flow coverage:** 3/6 — the create → chain → review flow reads well, but two live writers
(“Explore another strategy”, reseed) are never reconciled with a pending plan, a refused
chain retries with nothing answerable, and the suggestion button has no text to read.

**State coverage:** 2/7 — early Done is handled; the picker's cap/disabled/order states, the
suggestion's partial and empty results, the plan-pending state and the plan guard's own
terminal behaviour are not.

**Data coverage:** 4/6 — the ordered plan column is the right call and legacy cards degrade
safely, but fan-out provenance stays single-strategy and the strict RPC change has no
migration window.

**System coverage:** 1/6 — the weakest area. The synthesis round collides with the round-file
and history contract on four separate walls, the promised diff check has no artifact to
compare, and the new decision point would ship in rules mode — that is, not using the API
the feature is named for.

**Feasibility:** generally yes. One false premise (a Summary-only round inside the append
respawn), one acceptance criterion nothing can enforce (byte-identical sections), and a cap
justification that overstates the real cost by about 2.5×.

**Overall verdict:** The plan is **incomplete for implementation** — two critical gaps, five
high, four medium, four low. Direction A is the right shape. Its two load-bearing mechanisms
(the synthesis round and plan-aware readiness) are each described one layer above the seam
they must land on, and the cheapest fix for both is the same: **move Summary ownership into
the last strategy round** instead of adding a worker that the round protocol cannot express.
That single change removes the round-file, history, numbering, pill, review-subject and
snapshot-diff problems at once, and it is the one variant §2 never considers.

**Verification method:** every gap was checked against the named file and line; where a
reviewer's claim was wrong, the correction is recorded in the gap rather than dropped
(see `synthesis-diff-unbuildable`: the AC and the risk table are not contradictory — the
mechanism is simply too weak to prove the AC).

## 2. 🚨 Critical Gaps (Blocking)

- **[system] The synthesis round contradicts the round-file and history contract** `(critical)`
  - **What:** `research-strategy-rounds.ts:33-56` always reserves a round file
    (`strategyList(card).length + 1`) and always records a history row, so the row and the
    file are coupled by the handler, not by the caller. `lib/research-artifacts.mjs:84-103`
    marks a row invalid when its file is absent, under `MIN_ROUND_CHARS = 200`, or mirrors
    the index, and `researchReadiness` returns `ready:false` while any row is invalid — a
    recorded synthesis round with no qualifying file parks the card permanently. Skipping
    the row hits two more walls: `worker-respawn-preparation.ts:87-89` refuses a research
    respawn whose strategy is not in `RESEARCH_STRATEGIES`, and `lib/research-rounds.mjs:128-149`
    persists only `id/at/file`, so a `kind: synthesis` marker cannot live in the column.
    `track-prompts.ts` (`researchRoundStep`) additionally orders the playbook's full result
    verbatim into the reserved file and forbids ending a turn on a verify FAIL.
  - **Flagged by:** Flows (chaining), System (contracts), Data (history shape).
  - **Verified:** confirmed on all four walls; the plan names no synthesis id, no round
    representation, no skip rules, no numbering rule, no pill, no review-subject label
    (`cli-review-subject.ts:182-185` reads the last history entry).
  - **Recommendation:** Either represent synthesis end to end (strategy id + skip rules in
    `findInvalidRounds` and `findInvalidSubsteps` + a numbering rule that cannot collide with
    plan step numbers + pill + review subject), or — cheaper and recommended — let the last
    strategy round append its `###` section and rewrite `## Summary` in the same turn.
  - **Resolved:** No.

- **[system] The before/after Summary diff has no data source and no home in verify** `(critical)`
  - **What:** No pre-synthesis index is persisted anywhere (`snapshot` appears nowhere in
    `lib/research*.mjs` or `server/runtime/research*.ts`). `cli-verify.ts:353-372` reads only
    `researchReadiness` and builds `researchVerifyReport`, whose `pass` is
    `indexReviewable && no invalid rounds`. Nothing compares index text before and after, so
    the risk-table mitigation and AC4 have no artifact and no code path.
  - **Flagged by:** System (fallbacks), States (verifiability).
  - **Verified:** substance confirmed; the AC and the risk table are **not** self-contradictory.
    The defect is that head comparison cannot prove "every other section is byte-identical",
    so AC4 has no enforcing check as written.
  - **Recommendation:** Name the snapshot artifact and the command that reads it, then restate
    AC4 as one rule a named check can prove. Under the "last round writes Summary" fix, the
    check becomes a diff against the previous round file, which already exists.
  - **Resolved:** No.

## 3. 🤔 Important Gaps (Refinement)

- **[state] Plan-aware readiness would fail the worker's own verify and lock the card** `(high)`
  - **What:** the readiness predicate has five consumers, not one (`research-track-sync.ts:246`,
    `cli-done.ts:97`, `cli-verify.ts:361`, `cli-review-subject.ts:176`, plus the two wiring
    files). `cli-verify` passes `indexReviewable = ready || invalid.length > 0` but `pass`
    still requires zero invalid rounds, so a plan-pending false makes round 1's own verify
    print FAIL, `cli-done` refuses with "index not reviewable", and the prompt forbids the
    worker from ending a turn on a FAIL — a rewrite livelock. Completion is single-writer and
    terminal (`card-completion.ts:41`); the plan never says where the guard sits or how
    chaining is ordered against it.
  - **Recommendation:** §3.5 must name the seam (`researchSettled` / `completeCard`, not
    `isResearchReadyForReview`), the refusal wording ("2 planned rounds remain"), and the
    sweep ordering. **Resolved:** No.

- **[flow] “Let Stelow choose” has no text to read** `(high)`
  - **What:** `create-track-dialog.tsx` keeps `prompt` in `useState` and only resets it; it is
    handed to `CreateCardComposer` as `initialPrompt` with no `value`/`onChange` and no ref,
    and the composer is host-owned. `submissionOf(request)` is the first time the plugin sees
    the text. Available seams: lift the value, subscribe to the `draftKey`
    `'stelow-research-create'` draft, or move the affordance out of the dialog.
  - **Recommendation:** name the seam and the empty-field state. **Resolved:** No.

- **[state] The suggestion defines only its success path** `(high)`
  - **What:** §3.6 and AC5/AC6 cover success and "falls back" only. Undefined: manual picks
    already chosen, 3-6 shortlist candidates against a cap of 3, zero candidates above
    threshold, one above and one below (`meetsDecisionThreshold` is per-answer), and what is
    recorded when the user edits the picks.
  - **Recommendation:** one bullet per state — replace (saying so) or merge, rank-truncate at
    the cap, empty-result copy, per-candidate threshold, and record suggested set plus edit
    delta. **Resolved:** No.

- **[flow] Two existing writers bypass the plan** `(high)`
  - **What:** “Explore another strategy” (`research-detail-content.tsx:196` →
    `research-strategy-rounds.ts:33-56`) numbers its round `strategyList(card).length + 1` and
    respawns at once, so a manual round can duplicate a planned strategy or interleave with
    one; reseed (`card-reseed.ts:217`) restarts `card.research_strategy` and can re-run
    `plan[0]` as a new history entry, inflating both the history and the numbering. Neither
    appears in the Scope Table.
  - **Recommendation:** one rule per writer, in the table. **Resolved:** No.

- **[feasibility] The new decision point ships in rules mode** `(high)`
  - **What:** `lib/decision-points.mjs:1-16` states no point executes until calibrated, and all
    six registered points carry `defaultMode: 'rules'`. A new point without `defaultMode: 'api'`
    never reaches the API that §3.6 and AC5 promise; the settings surface and the registry
    consistency test (`POINT_QUESTION_KINDS`) are unmentioned.
  - **Recommendation:** state the shipped default mode, the control that flips it, and make the
    result line distinguish API from fallback. **Resolved:** No.

- **[state] A refused chain retries forever with nothing answerable** `(medium)`
  - **What:** `researchSettled` parks a plan-pending card as idle and records no defect when
    rounds are valid; `noteIdlePaused` speaks only after `IDLE_ATTENTION_MS = 90_000`. The
    reconciler retries every 45 s with no cap, no inbox row naming the blocked step, and no
    resume action.
  - **Recommendation:** retry cap + one inbox row naming step and refusal + a resume action.
    **Resolved:** No.

- **[system] Decision call shape is unstated and excludes labels providers** `(medium)`
  - **What:** `needsSchemaForPoint` returns `jev` for any noul point and `buildClassifierRequest`
    accepts one Choice question per call, so one binary question per candidate excludes
    classifier.dev-style providers by construction. `evaluateDecisionCall` takes a questions
    map, so 3-6 candidates can be one request; the 48 s worst case only exists under one call
    each. simplejev's measured bias (a generic hint scored "especifica" at 0.41) applies.
  - **Recommendation:** one batched call, or one Choice over the shortlist (which also serves
    labels providers), plus a latency budget and hint wording. **Resolved:** No.

- **[data] Fan-out provenance stays single-strategy** `(medium)`
  - **What:** `research-fanout.ts:93-94` labels every fanned-out build card from
    `card.research_strategy` — the primary only — so a three-strategy index attributes every
    build to strategy 1, and that attribution is copied into the build cards.
  - **Recommendation:** put fan-out in one column and state the attribution rule. **Resolved:** No.

- **[system] The strict RPC schema change has no migration story** `(medium)`
  - **What:** `lifecycle-rpc-contract.ts:142-166` is a `.strict()` object with
    `strategy: z.string().min(1).max(60)`; replacing it with `strategies: string[]` makes the
    old field a validation error, breaks the dialog call site and the pinned tests, and leaves
    the meaning of `research_strategy` (read by fan-out, reseed and the track projection)
    undefined.
  - **Recommendation:** dual-accept window, refusal shape for 0 or >3, and what the primary
    holds afterwards. **Resolved:** No.

## 4. 🔎 Minor Clarifications

- **[feasibility] The cap justification overstates composite cost** `(low)` — 14 strategies,
  one composite (JTBD, 10 substeps), one variant, twelve single: worst case at cap 3 is about
  12 files, not "~30". Restate the trigger or keep the number on wall-time grounds.
- **[affordance] The multi-select state set is unnamed** `(low)` — `strategy-picker.tsx`
  hardcodes `type="radio"` with one checked value and an "already ran" badge keyed off it.
  Name disabled-at-cap with a reason, focus/hover, the announced order (the number chip is
  `aria-hidden` today) and how the component serves both modes.
- **[composition] The extra worker is not argued against Summary-in-the-last-round** `(low)` —
  the variant removes a worker turn, a prompt flavor, both critical gaps and probably the diff
  check, and it preserves §2's own "one writer, one worker, one index" advantage.
- **[composition] A deferred behaviour carries no reopen trigger** `(low)` *(new in
  verification)* — the Scope Table promises a trigger per OUT row and honours it for native
  workflows; "Model-decided sequencing (pairwise Choice calls)", one of the three behaviours
  the user explicitly asked to evaluate, has none.

## 5. ✅ Strengths

- Direction A is argued on **value**, not only cost: it keeps the single index writer and the
  written "one round at a time" rule, and B and C are priced with their real consequences.
- The plan names its own highest risk (**early Done**) and ships the guard in the same change,
  pinned by a node test that fails without it — the right pattern for a self-inflicted risk.
- The **Scope Table is a real table**, one row per deferred idea, and the native-workflow row
  carries a concrete reopen trigger.
- **Prose and contract move together**: the FEATURES.md sentence, the dialog copy and
  `docs/decision-routing.md` are named in the same commit.
- The decision-API suggestion is scoped as a **suggestion**: editable, attributed, recorded
  apart from the submitted set — never an opaque auto-submit.

---

### Verification record

| Gap | Verify id | Outcome |
|-----|-----------|---------|
| Synthesis round contract | `synthesis-round-contract` | confirmed, all four walls |
| Summary diff data source | `synthesis-diff-unbuildable` | confirmed; one claim corrected |
| Plan-aware readiness | `plan-guard-seam` | confirmed and under-stated (5 consumers) |
| Suggestion input text | `picker-input-source` | confirmed |
| Suggestion semantics | `suggestion-semantics` | confirmed by absence |
| Competing writers | `competing-writers` | confirmed |
| Decision point default mode | `decision-point-default-mode` | confirmed |
| Chain phantom wait | `chain-phantom-wait` | confirmed, narrowed (90 s idle row) |
| Call shape vs providers | `question-shape-vs-providers` | confirmed |
| Fan-out provenance | `fanout-provenance` | confirmed |
| Strict RPC change | `rpc-strict-change` | confirmed |
| Cap evidence | `cap-evidence` | confirmed exactly (12 vs 30) |
| Multi-select states | `multiselect-states` | confirmed |
| Extra worker variant | `extra-worker-vs-last-round` | confirmed |
| OUT row without trigger | `verify-sequencing-out-without-trigger` | new in verification |

Verification verdict: **needs-revision**. No gap was resolved in this report; resolution
belongs to the merge step, and the two critical gaps share one fix.
