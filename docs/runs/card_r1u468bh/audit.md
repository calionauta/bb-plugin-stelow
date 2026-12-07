---
gaps:
  - type: missing-test
    area: creation/seam
    description: "No end-to-end create-RPC assertion that cards-create derives research_strategy/research_plan from the ordered picks. strategySeed() owns and tests the split; a future non-call is unguarded. Documented residual, revisit with the next change touching cards-create's research branch; owner: next research change."
    impact: medium
    effort: moderate
    resolution: documented
    evidence:
      symbols: [strategySeed, resolveTrack]
      files: [server/cards-create.ts, lib/research-plan.mjs, tests/research-plan.test.mjs]
      tests: [tests/research-plan.test.mjs]
      check: "unit cases cover 3/1/4/0 picks; no test drives createResearchCard end to end"
  - type: risk
    area: verification
    description: "No runtime UI probe on this host: a portalled host editor would evade the wrapper query, and pixel contrast and keyboard traversal are unmeasured. Documented residual, revisit when a desktop BB window is available."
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
head: c8f23922 + working tree (41 modified, 14 new; 924 insertions, 181 deletions)
checkout_of_record: /home/deploy/repos/bb-plugin-stelow
detected_at: 2026-12-06
model_used_for_audit: opencode-go/deepseek-v4.1-flash
reads:
  - plans/spec-product_2.md, plans/spec-tech_1.md, interfaces/selected-interface.md
  - verification/tests.json, verification/report.md, runs/exec_8c1y16g7/verification/ui-review.md
  - audits/execution-critique.md (this pass), execution/gap-escalation.json
  - "git diff (41 modified + 14 new), sem diff"
artifacts:
  - audit.md
  - audits/execution-critique.md
---

# Audit — multi-strategy research cards

Pass 2 of the execution critique (the first pass escalated G1/G2 into rework
scopes 6 and 7; both are done). This pass reads the final tree, re-runs the
host gates on it, and reconciles the verification artifacts.

## Acceptance criteria

| AC | Criterion | Verdict |
|----|-----------|---------|
| AC1 | Up to 3 ordered picks; the fourth disabled with the cap named | ✅ passed — rendered case plus the schema `.superRefine` and state-hook cap |
| AC1-contract | Exactly one of `strategy` / `strategies`, 1..3, order kept | ✅ passed — `research-create-multi.test.mjs` |
| AC1-seam | The plan starts round 2 from the ordered picks | ⚠️ pure layer passed (`strategySeed` 3/1/4/0 cases); end-to-end create-RPC assertion is a documented residual |
| AC2 | Round 2 starts with no user action; the card body names what remains | ✅ passed — `runtime-research-track-sync` cases + `ResearchPlanLine` labels test |
| AC3 | Plan non-empty ⇒ the sweep never completes the card | ✅ passed — sweep guard red-proven |
| AC3-cli | Plan non-empty ⇒ `bb stelow done` refuses, naming the rounds | ✅ passed — `runtime-cli-done-gates` (both the refusal and the drained-plan control) |
| AC4 | The last planned round names every strategy section and owns `## Summary` | ✅ passed — prompt clause after the cacheable prefix; earlier rounds proved to lack it |
| AC5 | A suggestion replaces the selection in rank order and says where it came from | ✅ passed — shortlist rank + resolver shortlist-order tests, rendered replace case |
| AC6 | No route / timeout / labels-only ⇒ ranked shortlist, reason named | ✅ passed — every fallback branch |
| AC7 | Empty draft ⇒ disabled with the reason | ✅ passed — rendered disabled state, and typing into the dialog's own editor enables it |
| AC7-home | One home for the disabled reason | ✅ passed — dead field deleted |
| AC8 | Manual round refused while a plan is pending, steps named | ✅ passed — `research-round-refusal` |
| AC9 | Explore stays single-select | ✅ passed — untouched role table |

Decision the user asked the card to evaluate — sequencing, parallelism, and the
output shape of a multi-strategy research card — is settled and documented in
`plans/spec-product_2.md` §2 and `docs/decision-routing.md`: ordered rounds,
one writer, `## Summary` rewritten by the last round; a generated per-card
native workflow and parallel rounds are deferred with written revisit triggers.

## Verification

This pass re-read the code rather than trusting the older narrative, because
`verification/report.md` was written before the rework checks and now
understates the tree. Where the two disagree, `verification/tests.json` (the
newer record) wins, and I re-ran the gates myself:

- `npm run typecheck` → exit 0.
- `npm run lint` → exit 0 (39 inherited findings, baseline unchanged).
- `npm run quality:shape` → exit 0 (49 source files from `c8f23922`, no changed
  line over 160 characters; budgets ok).
- `npm run test:research` → exit 0.
- `npm test` → exit 0, 0 failing groups.
- `sem diff` used for entity-level change detection; `sem`, `ripwire` and
  `cymbal` were available, `semgrep`/`trivy` were not (named, not hidden).

The two prior escalated gaps are confirmed fixed on this tree: the suggestion
now reads the dialog's own rendered editor (`useComposerDraftText`, wrapper
`onInput`/`onFocus`), and the plan line resolves catalog labels
(`planStatusLine`) and renders nothing for an empty plan or a settled card.

## Tests

Exact host-run command and result (recorded at this Git root and HEAD):

```
$ bb stelow verify --tests
1..13
# tests 13
# pass 13
# fail 0
```

Supporting runs on the same tree: `npm test` exit 0 with no failing group;
`npm run typecheck`, `npm run lint`, `npm run quality:shape` and
`npm run test:research` all exit 0.

Security scan (recorded; production dependency surface):

```
$ bb stelow scan --report .stelow/2026-12-03/sw-card_r1u468bh/verification/security-scan.json --format neutral
PASS  scan clean (0 finding(s) below threshold)
```

The scan uses `npm audit --omit=dev` (no Semgrep/Trivy on this host). A high
advisory remains in the dev-only `ws` transitive under `happy-dom`; it does not
ship in the plugin bundle, and it is recorded here rather than hidden.

Advisory checks: `bb stelow verify-tasks` reports no completed tasks to judge;
`bb stelow gap-triage` reports no escalated gaps to triage (the two previous
escalations were judged genuine when they were open and are now fixed). No
escalated gap was dismissed.

## Gap registry

| Gap | Resolution |
|-----|------------|
| G1 dead suggestion button | **fixed**, asserted by the typed-draft enable case |
| G2 raw ids in the plan line | **fixed**, asserted with the catalog label map |
| G3 create-RPC seam | **documented residual** (pure-layer tests only) |
| G4 plan line in FEATURES.md | **fixed** |
| G5 stale suggestion note | **fixed** |
| G6 note not reset on reopen | **fixed** |
| G7 no runtime UI probe | **documented residual** |
| G8 resolver/CLI/home/plan-line coverage | **fixed** |

No gap is escalated; no rework scope is open.

## Git evidence

- Git root: /home/deploy/repos/bb-plugin-stelow
- HEAD: c8f23922f2a9d098c9cc53ad623a6bba7ca61990
- Branch: `feat/research-multi-strategy`
- HEAD at audit time: `c8f23922` (master base, plugin 0.104.3)
- Working tree: 41 modified + 14 new files (+924/−181 on the tracked side).
- The completion commit follows this audit, together with the run bundle that
  `bb stelow done` refreshes; it is a `feat:` commit for the multi-strategy
  research feature.

## Execution context

- Absolute path written to: `/home/deploy/repos/bb-plugin-stelow`
  (`pwd` and `git rev-parse --show-toplevel` both resolve to it).
- This audit wrote only inside that checkout; card evidence lives under
  `.stelow/2026-12-03/sw-card_r1u468bh/`. Nothing was written outside it.
