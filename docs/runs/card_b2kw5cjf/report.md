# Verification report — cut the documentation sinks

- **Task**: `verification-report` (`verification` recipe, `stelow-workflow-testing-execution`)
- **Under test**: branch `docs/cut-the-sinks`, commit `9f9bcf86`, parent `e6fcfb6c`, PR **#574** (OPEN, base `master`, MERGEABLE, +549 / −4,780 across 15 files)
- **Verdict**: **FAIL** — gates are green and every acceptance criterion except two holds; two documentation defects must be fixed before merge.
- **Rework target**: `execution` (both defects are two-line edits in `FEATURES.md`; no code, no test changes required).

## Phase applicability (decision tree)

The change is documentation, a read-only checker and two test files. No runtime path, no JSX, no route.

| Phase | Applies | Why |
|---|---|---|
| P1 E2E browser | skipped | no interactive surface changed — `git diff --name-status e6fcfb6c 9f9bcf86` lists only `.md`, `package.json`, one new script, two tests, the pre-commit hook |
| P2 UI quality | skipped | no component or style file in the diff |
| P3 Tests + gates | **run** | full `npm test`, plus the two new guards |
| P4 Parallel review | partly | the docs diff was reviewed here against the brief, criterion by criterion (below); no subagent fanout, this stage has the tests evidence |
| P5 Final checklist | **run** | see the last section |

Gates were executed once, in a detached worktree at `9f9bcf86` (branch `docs/cut-the-sinks`), because the origin checkout was switched to `fix/question-expiry-reask` (`65c4418c`) mid-run and an in-place run would have measured the wrong tree. The verification worktree was removed afterwards; the origin tree was not modified.

## Gates

| Gate | Result | Evidence |
|---|---|---|
| `npm run lint` | **pass** | exit 0, `lint ok: 39 finding(s), all inherited — 39 recorded in scripts/lint-baseline.json` |
| `npm run quality:shape` | **pass** | exit 0, `source shape ok: 4 source file(s) from e6fcfb6c, no changed line over 160 characters`; source budgets, test boot cost (578 leaf commands, 96.4% under the 99.8% ceiling) and the lint baseline all ok |
| `npm run typecheck` | **pass** | `tsc --noEmit` exit 0, no output |
| `npm test` | **pass** | exit 0; zero lines matching `^not ok`; every per-file summary reads `fail 0` |

### New guards — independent re-run, not taken from the parent stage

In a fresh detached worktree at `9f9bcf86`:

```
node scripts/check-architecture-symbols.mjs
  → architecture register ok: 12 decisions, every name resolves   (exit 0)
node scripts/check-agents-budget.mjs
  → AGENTS.md budget ok: 151 lines, 1200 words                    (exit 0)
```

Wiring confirmed by reading `package.json` at that commit, not by trusting the claim:

- `test:source-shape` ends with `node tests/architecture-symbols.test.mjs`
- `test:source-budgets` runs `node tests/agents-budget.test.mjs`
- `test` includes both `test:source-shape` and `test:source-budgets` → both guards run inside the green `npm test`
- `scripts/git-hooks/pre-commit` gained `node scripts/check-architecture-symbols.mjs`

Both guards were red-proved in the parent stage (a paragraph appended to `AGENTS.md` → 154 lines / 1,212 words fails the test and the CLI; a planted `lib/no-such-module.mjs` decision fails the register check; raising the ceiling to 1,300 fails the pin). The checker is read-only: `existsSync` for paths, a word-boundary grep of `lib/`, `server/`, `components/`, `hooks/`, `scripts/` for identifiers.

## Acceptance criteria against the brief

| Brief requirement | Status | Evidence |
|---|---|---|
| 1. `FEATURES.md` becomes an inventory, ~1,000 lines | **pass (with a named overrun)** | 4,915 → **1,119** lines; 56,207 → **29,520** words. Overrun is 119 lines of `## Cross-cutting rules`, named as a known limit in the PR body |
| `FEATURES.md` published anywhere? | **pass** | Confirmed repository-only: absent from `package.json#files`; `server/drafting.ts` drafts from `titleOf(card)`; `README.md:64` calls it "internal feature inventory". No published surface to update, and the PR body says so |
| Each removed block has a test or a line pointing where it went | **FAIL** | see defect 2 — one removed guarantee has neither |
| No refusal shape lost | **pass** | 12 `STELOW_*` codes all resolve; refusal-marker density rose 13.3 → 16.3 per 1,000 words; of 237 old bullets vs 251 new, 15 drops audited, 13 reworded with the refusal intact, 2 tightened clauses have code + test homes (`server/runtime/card-promotion.ts`, `tests/runtime-card-restore.test.mjs:163`) |
| `FEATURES.md` satisfies its own rule (every claimed feature has an entry) | **FAIL (narrow)** | the automation-rules entry survives at line 13 and all GitHub entries survive (lines 12–16); what vanished is one guarantee inside that entry — defect 2. Feature coverage is otherwise intact |
| 2. `AGENTS.md` keeps rules only, cap enforced by a test | **pass** | 334 → **151** lines, 3,190 → **1,200** words; `scripts/agents-budget.json` stamps `{maxLines:151, maxWords:1200}`; incident narratives shrink to a line plus `docs/release-incidents.md` / `docs/release-runbook.md`, both present |
| 3. `ARCHITECTURE.md` created, one page, `We do X, not Y, because Z`, each naming a symbol | **pass** | 25 lines, **12 decisions**, every line ends in a path or identifier, set at `scripts/check-architecture-symbols.mjs`; no dates, no ADR folder, no four-field template |
| Symbol check reports decisions whose symbol is gone | **pass** | red-proved in both directions (dead path and dead identifier) |
| 4. Four dead files deleted by hand, no automatic deletion rule | **pass** | `git diff --name-status e6fcfb6c 9f9bcf86 -- docs` = exactly the four named `rfc-*.md` (3,286 words); `git grep` at that commit finds zero inbound references; the only hit was a self-reference inside `rfc-review-gates-multiselect.md`. No unlinked-doc rule was added — `tests/docs-index.test.mjs` only gained `ARCHITECTURE.md` to its root set |
| 1+2+3 in one PR with before/after `wc -l` / `wc -w` | **pass** | PR #574 body carries the table; the numbers match a fresh `wc -lw` on both commits exactly |
| Branch, then PR — never push to `master` | **pass** | head `docs/cut-the-sinks` on origin; base `master` untouched |
| Gates green | **pass** | table above |

## Defects to fix before merge

### 1. Duplicated section header in `FEATURES.md`

`## 2. Orient myself` and its job line appear twice, verbatim, at lines 57–58 and again at 60–61:

```
57  ## 2. Orient myself
58  *When I open Stelow, I want to see everything and find my card.*
59
60  ## 2. Orient myself
61  *When I open Stelow, I want to see everything and find my card.*
```

The old file had exactly one. `grep -c '^## 2. Orient myself'` at `9f9bcf86` returns **2**. No bullets were duplicated — only these two lines. Fix: delete lines 60–61. The nine job headings stay 1–9 with no gap.

### 2. Removed guarantee has no home

`e6fcfb6c:FEATURES.md:82-83` stated:

> The save button names its project, so labels carried over from another project can never land a rule silently.

At `9f9bcf86`:

- `grep 'save button\|Add rule to\|rule silently' FEATURES.md` → **0 matches**
- `git grep 'Add rule to' 9f9bcf86 -- tests/` → **0 matches**
- no line in the new inventory names where it went

The behaviour is still implemented — `components/github/github-dialog-chrome.tsx:56` renders `Add rule to {ruleProjectName}` and disables the button without a `ruleProjectId` — so this is a *stated* guarantee lost, not a behaviour removed. Under the brief ("a cut passage with no home is a fact destroyed, not dead weight") it is still a fail: it is a refusal-shaped guarantee (a mis-labelled rule cannot land silently) and, unlike the two accepted tightenings, it has neither a test nor a pointer.

Fix, either is acceptable and both are one edit:

- re-add one clause to the surviving **Automation rules** entry (line 13), e.g. "the save button names its target project, so a label set carried over from another project cannot land a rule silently"; **or**
- carry it as a test (`tests/github-rules-project-naming.test.mjs` asserting `Add rule to <project>` and the disabled state without a project) and drop the prose.

## Known limits recorded, not counted as defects

- `FEATURES.md` is **1,119 lines**, not the "about 1,000" target. The 119-line overrun is the `## Cross-cutting rules` section, named in the PR body.
- The PR body's claim that "81% of bullets carried a refusal clause" is not reproducible with the marker set used in verification (measured 181/237 = 76%). The counts that matter — line and word totals, refusal-code survival, the four deletions — are exact. Correct the sentence or drop it; it is not load-bearing.
- The existing `FEATURES.md` test pins (`tests/features-environment-contract.test.mjs`, `tests/contract-truth-gate.test.mjs`, `tests/settled-decisions-panel.test.mjs`, `tests/selection-metrics.test.mjs`) are byte-untouched — `git diff` over all four is empty, and all four bands are green.

## Final checklist (P5)

- [x] Gates green — lint, quality:shape, typecheck, `npm test`
- [x] New tests red-proved — both fail on the behaviour they guard being broken or grown past
- [x] New tests wired into `npm test` and the pre-commit hook (verified in `package.json`, not from the PR body)
- [x] Tests co-located correctly — the new checker is `scripts/check-architecture-symbols.mjs`, read-only; its test is `tests/architecture-symbols.test.mjs`
- [x] Reviewed against the brief's intent, not the diff shape — the three sinks and the four dead files only; no docs reorganisation, no filename migration, no ADR process
- [x] Documentation consistency — `README.md:64-65` link both `FEATURES.md` and `ARCHITECTURE.md`; `tests/docs-index.test.mjs` covers the new root file
- [x] `AGENTS.md` updated — it is the change
- [ ] **No regressions detected** — two documentation defects found (above)
- [ ] **FEATURES.md coherent** — duplicated heading (defect 1)

**Verdict: fail → rework on `execution`.** Two edits in `FEATURES.md` (delete two duplicated lines; restore one clause or carry it as a test). Everything else in the change verifies clean and needs no second pass beyond re-running `npm test` after the edit.
