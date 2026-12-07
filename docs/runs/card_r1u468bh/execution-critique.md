---
gaps:
  - type: missing-test
    area: creation/seam
    description: "No end-to-end create-RPC test that cards-create derives research_strategy/research_plan from the ordered picks. strategySeed() is unit-tested and cards-create calls it, but a future non-call is unguarded. Documented residual, revisit with the next change that touches cards-create's research branch."
    impact: medium
    effort: moderate
    resolution: documented
    evidence:
      symbols: [strategySeed, resolveTrack]
      files: [server/cards-create.ts, lib/research-plan.mjs, tests/research-plan.test.mjs]
      check: "tests/research-plan.test.mjs asserts 3/1/4/0-pick seeds; no test drives createResearchCard end to end"
  - type: risk
    area: verification
    description: "No runtime UI probe on this host: the host composer's rendered DOM shape (a portalled editor would evade the wrapper query), pixel contrast, and real keyboard traversal remain unverified. Documented residual, revisit when a desktop BB window is available."
    impact: low
    effort: trivial
    resolution: documented
    evidence:
      files: [components/creation/use-track-picks.ts, verification/ui-review.md]
      check: "DISPLAY unset and no connected desktop window on the host"
stage: audit
task: execution-critique
skill: stelow-workflow-execution-critique
mode: workflow
source_of_truth: plans/spec-product_2.md (AC1–AC9) + plans/spec-tech_1.md + verification/tests.json (pass 3 + rework checks)
appetite: Lean
quality: production
status: pass
branch: feat/research-multi-strategy
head: c8f23922 + working tree (41 modified, 14 new)
checkout_of_record: /home/deploy/repos/bb-plugin-stelow
detected_at: 2026-12-06
model_used_for_audit: opencode-go/deepseek-v4.1-flash
reads:
  - plans/spec-product_2.md, plans/spec-tech_1.md, interfaces/selected-interface.md
  - verification/tests.json, verification/report.md, runs/exec_8c1y16g7/verification/ui-review.md
  - audits/execution-critique.md (prior pass), execution/gap-escalation.json
  - git diff (41 modified + 14 new), sem diff
artifacts:
  - audit.md
  - audits/execution-critique.md
---

# Execution Critique Report — pass 2 (after rework)

**Date:** 2026-12-06
**Mode:** workflow
**Source of truth:** `plans/spec-product_2.md` (AC1–AC9), `plans/spec-tech_1.md`, `verification/tests.json`
**Model used for audit:** opencode-go / deepseek-v4.1-flash (different from the implementing worker)

## Summary

| Metric | Value |
|--------|-------|
| Items evaluated | 9 acceptance criteria + 7 scopes |
| Items complete | 9 |
| Items partial | 0 |
| Gaps identified | 2 residuals, both documented |
| Gaps escalated | 0 |

Verdict: **pass**. The two gaps the previous audit escalated (G1 dead
suggestion button, G2 raw strategy ids on the card) are fixed and the fixes are
asserted. The verification pass that followed found five coverage gaps; the
rework closed four in code and tests and recorded the fifth — the create-RPC
seam — as a stated residual. Nothing in this pass warrants another rework loop.

## 1. Scope/Plan Completeness

| Scope | Status | Notes |
|-------|--------|-------|
| scope-1 ordered multi-strategy creation | done | Checkbox cards, numbered rank chips, cap 3 in state AND in the `.superRefine` contract; fourth disabled with the cap as its reason |
| scope-2 research plan + bounded chaining | done | `research_plan` column, migration, chain in `research-track-sync.ts`, 3-attempt bound then a named inbox error |
| scope-3 completion-path plan guard | done | Refusal in `cli-done.ts` and in `researchSettled`; readiness predicate untouched |
| scope-4 cross-strategy `## Summary` | done | Final-round clause appended after the cacheable prefix; earlier rounds provably never see it |
| scope-5 "Let Stelow choose" | done | Reads the dialog's own rendered editor, not the ambient composer; enable path asserted; replace-not-merge and attribution asserted |
| scope-6 fix dead suggestion button (audit gap) | done | `useComposerDraftText()` + wrapper `onInput`/`onFocus`; verified by a rendered case typing into the stub host editor |
| scope-7 plan-line labels (audit gap) | done | `planStatusLine()` takes the catalog label map; the card never prints ids |

## 2. Implementation Quality

| Issue | Severity | File | Status |
|-------|----------|------|--------|
| Ambient-composer read on a dialog-mounted composer | was major | `use-track-picks.ts` | fixed — reads its own DOM subtree |
| Raw ids as user copy in the plan line | was major | `research-detail-content.tsx` | fixed — labels via map, ids only as last resort |
| Dead `disabledReason` field with a duplicated sentence | minor | `use-track-picks.ts`, `strategies-section.tsx` | fixed — one home |
| Suggestion note outlived its picks | nit | `use-track-picks.ts` | fixed — cleared by `manualPickToggle` and `resetOnOpen` |
| A portalled host editor would evade the wrapper query | risk | `use-track-picks.ts` | documented residual (no desktop window to prove it) |

## 3. Invisible 20%

| Dimension | Status | Notes |
|-----------|--------|-------|
| Error handling | ✅ | Every suggestion failure becomes a sentence and a rules answer; chaining is bounded and names the blocked step |
| Observability | ✅ | Suggestion and submitted set both land in the action log; no new silent path |
| Security | ✅ | No new network surface beyond the configured Decision API; the prompt never leaves the server; `.strict()` contract |
| Input validation | ✅ | Exactly one of `strategy`/`strategies`, 1..3; `.strict()` refuses unknown keys; the cap is enforced in the schema, not only in the UI |

## 4. Edge Cases

| Edge case | Status | Notes |
|-----------|--------|-------|
| Fourth pick at the cap | ✅ | Disabled with `cap reached — remove one to swap`; the state hook also refuses |
| Empty draft | ✅ | Button disabled with its reason; typing flips it (asserted) |
| Typing after a suggestion | ✅ | The note clears on the next manual pick |
| Zero confident picks / no route / timeout / labels-only | ✅ | Ranked shortlist with the path named |
| Plan pending vs a manual round | ✅ | Refused, naming the steps |
| Reseed mid-plan | ✅ | Clears the plan by definition |
| Archived/completed card with a plan | ✅ | Plan line renders nothing (asserted) |
| Non-call of `strategySeed` at create | ⚠️ | Residual: no end-to-end create-RPC assertion |

## 5. Doc & Tests

| Item | Status |
|------|--------|
| `FEATURES.md` | ✅ multi-select, chaining, plan line (quoted, true), suggestion, residuals named |
| `docs/decision-routing.md` | ✅ seventh point documented as the first executing point, with its calibration argument |
| Node tests | ✅ shortlist, resolver order, plan split/line, contract, chaining, prompt clause, CLI guard |
| Rendered tests | ✅ cap/reason/remove, typed-draft enable, replace-in-rank-order |
| Red-proofs | ✅ sort inversion, `Object.keys` order, `planPending` mutation all produced a failing case and were restored |
| AGENTS.md UI rules | ✅ `card-design-tokens`, `card-surface-consistency`, `card-information-hierarchy` green |
| Create-RPC seam | ⚠️ documented residual (see gap registry) |

## 6. Record Evidence

The claims above are backed by artifacts in this state dir:
`verification/tests.json` (gate results + rework checks with mutation evidence),
`runs/exec_8c1y16g7/verification/ui-review.md` (requirement + a11y lenses),
and this pass's own re-run of typecheck, lint, shape and the research subset.
The verification `report.md` narrative predates the rework checks; where the two
disagree, `tests.json` is the newer record and this audit re-read the code to
confirm it.

## 7. Gap Registry

| Gap | Type | Description | Impact | Effort | Action | Status |
|-----|------|-------------|--------|--------|--------|--------|
| G1 | defect | Dead suggestion button (ambient composer) | was high | moderate | FIX | **FIXED** |
| G2 | defect | Raw ids in the plan line | was medium | trivial | FIX | **FIXED** |
| G3 | missing test | No create-RPC seam assertion for `strategySeed` | medium | moderate | DOC (revisit with next cards-create research change) | **DOCUMENTED** |
| G4 | doc | Plan line missing from FEATURES.md | low | trivial | DOC | **FIXED** |
| G5 | quality | Stale suggestion note | low | trivial | FIX | **FIXED** |
| G6 | quality | Note not reset on reopen | low | trivial | FIX | **FIXED** |
| G7 | risk | No runtime UI probe (host DOM shape, contrast, keyboard) | low | trivial | DOC (revisit when a desktop window exists) | **DOCUMENTED** |
| G8 | coverage | Resolver rank order, CLI done door, disabled-reason single home, plan-line labels | was high | small | FIX | **FIXED** |

## 8. Lessons Learned

- **What went well:** the second rework did the honest thing at the boundary —
  it changed the affordance to read the editor the dialog actually renders
  instead of fighting the host's missing composer binding. Reading the host's
  component reference before inventing an API would have saved the first loop.
- **What could improve:** the create seam is still the one claim asserted at the
  pure-function layer only. A future change to `cards-create`'s research
  branch should add the end-to-end case in the same commit; that is the trigger
  recorded above, not an indefinite pass.
- **Issues to watch:** any affordance that needs the composer draft must read
  the rendered DOM inside its own subtree; `useComposerView()` never reaches a
  nested `NewThreadComposer`.

## 9. Gap Conversion Summary

| Fixed | Documented | Escalated (new scopes) |
|-------|------------|------------------------|
| 6 | 2 (G3, G7) | 0 |

## Decision

| Situation | Action Taken |
|-----------|-------------|
| All gaps FIXED or DOCUMENTED, none ESCALATED | ✅ Close cycle |

## Acceptance criteria verdict

| AC | Verdict |
|----|---------|
| AC1 multi-select, cap, disabled reason | ✅ passed |
| AC1-contract exactly one of strategy/strategies | ✅ passed |
| AC1-seam plan seeded from picks | ⚠️ passed at the pure layer, create-RPC residual documented |
| AC2 chaining + card body names remaining steps | ✅ passed |
| AC3 plan non-empty ⇒ not completed (sweep) | ✅ passed |
| AC3-cli plan non-empty ⇒ `done` refuses, naming rounds | ✅ passed |
| AC4 last round owns `## Summary` | ✅ passed |
| AC5 suggestion replaces in rank order; resolver order | ✅ passed |
| AC6 fallback shortlist named | ✅ passed |
| AC7 empty draft ⇒ disabled with reason | ✅ passed |
| AC7-home one home for the reason | ✅ passed |
| AC8 manual round refused while plan pending | ✅ passed |
| AC9 Explore stays single-select | ✅ passed |
