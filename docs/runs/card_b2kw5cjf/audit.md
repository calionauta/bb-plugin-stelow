# Audit — cut the documentation sinks

**Card:** `card_b2kw5cjf` · **Intent:** refactor · **Date:** 2026-12-10
**PR:** #574, `docs/cut-the-sinks` → `master`

## Acceptance criteria

| Criterion | Result | Evidence |
|---|---|---|
| 1. `FEATURES.md` becomes a feature inventory | pass (target missed by a named, accepted overrun) | 4,915 → 1,116 lines; 56,207 → 29,547 words; 251 entries, 232 naming an owner path; the ~1,000 target is missed by 116 lines of cross-cutting rules, kept because the plan says rules stay |
| `FEATURES.md` is not published anywhere | pass | not in `package.json#files`, no markdown in `dist/`, no runtime reader; linked from `README.md` as internal inventory; PR body carries the evidence |
| 2. `AGENTS.md` keeps rules only, capped | pass | 334 → 151 lines, 3,190 → 1,200 words; incident narratives are one line + `docs/release-incidents.md`; `scripts/agents-budget.json` stamps the measured value |
| The cap is a test that fails on growth or a raised ceiling | pass | `tests/agents-budget.test.mjs` asserts both dimensions and pins the word ceiling at ≤1,200 |
| 3. `ARCHITECTURE.md` exists, one line per decision, naming its expiry symbol | pass | 25 lines, 12 decisions, every line `We do X, not Y, because Z.` with a backticked path or identifier; no dates, no ADR folder |
| The symbol check reports a decision whose symbol is gone | pass | `scripts/check-architecture-symbols.mjs`; red-proved with a planted dead path, a planted dead identifier and a planted nameless decision |
| 4. Four dead RFCs deleted by hand, no automatic rule | pass | exactly `rfc-ask-dispatcher`, `rfc-bb-orchestration-leverage`, `rfc-model-tier-hint`, `rfc-review-gates-multiselect`; 0 inbound references each; `tests/docs-index.test.mjs` untouched except the root-set addition |
| 1+2+3 in one PR with before/after counts | pass | PR #574 body carries the `wc -l` / `wc -w` table at both commits |
| No refusal shape is lost | pass | refusal markers 208 → 151 across a 47% word cut; the four pinned test files are byte-untouched; acceptance-mode refusal language survives (strict refuses, advisory warns, off skips, a typo cannot reach off) |
| `FEATURES.md` satisfies its own rule | pass | nine job headings present once each; all features from the old file have an entry; duplicated `## 2. Orient myself` seam removed |
| Gates green | pass | see Tests |
| Branch then PR, never push to `master` | pass | `docs/cut-the-sinks` pushed; PR #574 open, MERGEABLE, all checks SUCCESS |

## Verification

- `bb stelow verify --tests` → `PASS: npm test recorded at 05b7558d59887c92c9d8b7e38b6396bb5c5d3487`.
- `bb stelow scan --report .stelow/2026-12-09/sw-card_b2kw5cjf/verification/security-scan.json` → `PASS scan clean (0 finding(s) below threshold)`; the report is a neutral `npm audit --omit=dev` receipt: 0 vulnerabilities at this HEAD.
- `bb stelow verify-tasks` → `No completed tasks to evidence — pending tasks are openly pending, nothing to judge.` (advisory; the card's spec-tech task table is prose, so no tracked tasks exist).
- `bb stelow gap-triage` → `No escalated gaps to triage — nothing the registry routed to a rework scope.` (advisory; the execution critique records four low-impact gaps, one fixed and three documented, none escalated).
- Execution critique report: `runs/exec_fyl0n6hc/audit/report.md` (frontmatter gap registry + 11 criteria).

## Tests

Exactly as run on the host, from the final checkout at `05b7558d`:

| Command | Result |
|---|---|
| `npm run lint` | exit 0 — `lint ok: 39 finding(s), all inherited — 39 recorded in scripts/lint-baseline.json` |
| `npm run quality:shape` | exit 0 — source shape, source budgets, test boot cost (578 leaf commands, 96.4%) and lint baseline all ok |
| `npm run typecheck` | exit 0 — `tsc --noEmit`, no output |
| `npm test` | exit 0 — zero `^not ok` lines, every per-file summary `fail 0`; also recorded by `bb stelow verify --tests` |

Guard checks executed directly:

- `node scripts/check-agents-budget.mjs` → `AGENTS.md budget ok: 151 lines, 1200 words` (exit 0).
- `node scripts/check-architecture-symbols.mjs` → `architecture register ok: 12 decisions, every name resolves` (exit 0).

## Git evidence

- Verified Git root: `/home/deploy/repos/bb-plugin-stelow` (`git rev-parse --show-toplevel`).
- Git root: /home/deploy/repos/bb-plugin-stelow
- HEAD: 05b7558d59887c92c9d8b7e38b6396bb5c5d3487
- Branch: `docs/cut-the-sinks`, based on `master` at `e6fcfb6c`.
- Commits: `9f9bcf86` (the cut) and `05b7558d` (verification fixes + nameless-decision guard).
- Diff: 15 files, +571 / −4,781 (`git diff --stat e6fcfb6c..HEAD`).
- Remote: `origin/docs/cut-the-sinks` at `05b7558d`; `master` not pushed to.
- Run bundle `docs/runs/card_b2kw5cjf/` is refreshed by `bb stelow done` and committed with the paste-ready trailer below the commit subject.

## Execution context

The work was written to `/home/deploy/repos/bb-plugin-stelow` — `pwd` and
`git rev-parse --show-toplevel` both report that path, which is this card's own
workspace. No file was written outside that checkout. The only paths written are
the tracked documentation, the checker/test files in the diff, and this card's
ignored `.stelow/2026-12-09/sw-card_b2kw5cjf/` state directory.

## Decision

All acceptance criteria hold, the four gates and both host-recorded audit checks
pass at `05b7558d`, and no gap was escalated. The card is complete.
