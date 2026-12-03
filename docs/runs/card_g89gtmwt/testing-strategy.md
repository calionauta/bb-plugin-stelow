---
version: 1
product_type: software
generated_by: stelow-workflow-testing-ai-code
generated_at: 2026-12-01
workflow_id: card_g89gtmwt
task: planning-testing
recipe: planning-research
quality: production
appetite: Lean
product_context: hybrid
ui_scope_present: true
shape_version: spec-product_v3 (rev 3.1)
scope_map_version: card-g89gtmwt-scope-map-v1
architecture: architecture/selected-architecture.md (H)
interface: interfaces/selected-interface.md (H)
decision_reads:
  - dec_dpprl8fv (selection: H — ledger rows, one age phrase, per-row source)
workspace: /home/deploy/repos/bb-plugin-stelow
checkout: master at 4faec0f2 (= v0.104.2)
---

# Testing strategy — settled decisions view (slice A)

## Inputs and assumptions

- **Quality `production`** from `plans/spec-product_v3.md` frontmatter. Production sets breadth:
  critical paths get negative cases plus a recorded hand-mutation, standard paths get core paths and
  the obvious edges. Appetite `Lean` narrows how many surfaces exist, never which gates run.
- **Product context `hybrid`.** New code: `lib/settled-decisions.mjs`,
  `lib/settled-decisions-corpus.mjs`, `server/runtime/settled-decisions-read.ts`,
  `server/runtime/card-recorded-commit.ts`, `server/settled-decisions-contract.ts`, one section
  component. Existing code that must not break: `runGitIn` (`server/runtime/git-evidence.ts:62`) and
  its five fail-soft consumers, `frontmatterBlock` (`lib/gap-registry.mjs:36`), `SECTION_FILES` /
  `UNEARNED` in `tests/card-surface-consistency.test.mjs:45,113`, the X-ray `Decisions: N` line
  (`components/detail/scope-xray.tsx:78`), and `FEATURES.md`. Those carry regression obligations, not
  new tests.
- **No `spec-tech.md`**, so risk levels are derived from the approved spec, the scope map's three
  scopes and the selected architecture. They are marked derived; no critical path is invented.
- **UI is in scope**, so accessibility runs. The harness exists: `happy-dom@20`,
  `@testing-library/react@16.3`, `axe-core@4.11`, with working precedents
  (`tests/flow-drawer.test.mjs`, `tests/rendered-ui-audit.test.mjs`).
- **The card request and the approved spec disagree about the source, and the spec wins on measured
  grounds.** The card text says "docs/runs/<card>/ + specs"; v3 measured `docs/runs/` at 0 parseable
  of 19 manifests and 0 committed specs (plans are gitignored at `.gitignore:13`), so those sources
  are *empty by construction* and reading them would add a false-absence surface and no row. The
  corpus is `docs/settled/` (AC-8), the same-id collapse is the "deduplicated" half of the request
  (AC-5), and "provably absent" is asserted on the parsed corpus, not on the rendered list (AC-2).
  The one invariant from the parent request that survives verbatim is tested as its own case: a
  record in the gitignored `.stelow/` can never appear, because the read is commit-addressed.
- **Test authorship is a plan constraint, not a review surprise.** A fresh-context author or
  red-teamer writes the parser's refusal table, the reader's four-state cases and the contract
  refusals. The implementing agent turns frozen text green and is never the only author of its own
  guard (TDFlow 2026: 94.3% vs 68%; ProgramBench 2026: a mandated in-loop TDD cycle cost −3.6pp).

## Tech Stack

| Concern | Tool | Detection |
|---|---|---|
| Language | Node 22, TypeScript 5.7 strict (`tsc --noEmit`), `.mjs` for pure modules | `package.json`, `tsconfig.json` |
| Unit | `node:test` + `node:assert/strict` | `scripts.test` |
| TS unit | `node --experimental-strip-types --import ./tests/register-ts-source.mjs --test` | `scripts.test:decision` |
| Rendered UI | `register-tsx.mjs` + `dom-setup.mjs` (happy-dom + testing-library) | `scripts.test:kanban-layout` |
| Accessibility | `axe-core`, WCAG A/AA tags only | `tests/rendered-ui-audit.test.mjs` |
| Lint | `oxlint` | `scripts.lint` (pre-commit hook) |
| Shape / budgets | 400 file lines, 50 function lines, 160 chars | `scripts/quality:shape` |
| Suite boot cost | measured today **552 leaves, 533 start node (96.6%), ~17.1 s**, ceiling **99.8%** | `scripts/check-test-boot-cost.mjs` |
| Architecture | `dependency-cruiser` — no `lib/` → `server/` edge | `scripts.architecture` |
| Security | `npm audit --omit=dev --audit-level=high` | `scripts.security:production` |
| Coverage | **none configured — do not add one** | `package.json` (no c8/nyc/vitest) |
| Suite wiring | fails any `tests/*.test.mjs` unreachable from a script | `tests/suite-wiring.test.mjs` |
| Declaration surface | fails an exported name with no `.d.mts` binding | `tests/declaration-surface.test.mjs` |

Two measured constraints shape the plan:

1. **Boot cost is a real budget.** New files join existing `node --test` invocations — pure lane,
   reader lane, rendered lane — and the ceiling is not raised to accommodate a new command.
2. **The token and surface tests sweep `components/` without a file list.** The new section is
   policed the moment it lands, and `SECTION_FILES` / `UNEARNED` stay separate assertions: a check
   must reach the file on its own merits, never because a list was widened to include it.

## Coverage and Risk Targets

| Path Type | Examples in this card | Required Evidence |
|---|---|---|
| **Critical** | `lib/settled-decisions.mjs` (id/status/author/date/title validation, normalisation); `lib/settled-decisions-corpus.mjs` (status filter, dangling edge, same-id precedence, ordering, cap, four-state precedence) | One node case per refusal and per status; negative cases for every absence state; a **recorded hand-mutation** per critical invariant (M1–M9 below), each naming the test that goes red; `npm run typecheck` |
| **Standard** | `server/runtime/settled-decisions-read.ts`, `card-recorded-commit.ts`, the contract module, the wiring points, `settled-decisions-section.tsx`, `FEATURES.md` | Real temp repositories for the four states; contract refusal shapes; rendered tests for populated/refused/empty/unreadable; axe clean; four registration points asserted by map entry |
| **Experimental** | **none, and that is the honest answer.** The one unsettled reading is the read cap (100 files) versus a byte ceiling — a scope-map open decision, not a behaviour | The test asserts that a cap exists and is *named*, never a magic number copied into an assertion; the number is read from the module's own export |

Critical is not a label for "new code". It is this card's only risk domain, named in the spec: **a
confident wrong claim about what is still settled.** Three failure shapes concentrate it — a
retired decision rendered as live, a live decision hidden as absent, and an unreadable tree rendered
as an empty one. Each one is a false statement about the project, and each has a named test below.

## Test Scopes

All paths are relative to the workspace. `test-unit`/`test-contract` are node processes;
`test-behavior` is rendered; `test-regression` keeps an existing suite green rather than adding a file.

| # | Scope | Type | Evidence owed |
|---|---|---|---|
| 1 | Parser (`lib/settled-decisions.mjs`) | `test-unit` | `tests/settled-decisions.test.mjs` — one case per field rule, per normalisation rule, per refusal |
| 2 | Fixture corpus (`tests/fixtures/decisions/`) | `test-unit` | The spec's eight cases parse to the rows the grammar promises, driven from the same file as #1 |
| 3 | Declaration parity | `test-contract` (existing) | `lib/settled-decisions.d.mts` and `lib/settled-decisions-corpus.d.mts` bound; `declaration-surface` green, no baseline widening |
| 4 | Corpus fold (`lib/settled-decisions-corpus.mjs`) | `test-unit` | `tests/settled-decisions-corpus.test.mjs` — status, dangling edge, same-id precedence, byte-equal collapse, ordering, cap, four-state precedence, no subprocess |
| 5 | Strict read (`server/runtime/settled-decisions-read.ts`) | `test-integration` | `tests/settled-decisions-read.test.mjs` — real `mkdtemp` + `git init` + `git commit` repos for empty/refused/populated/unreadable, the `.stelow/` leak case, the discarded-workspace fallback, per-path failure |
| 6 | `runGitIn` strict flag, five consumers untouched | `test-regression` | `test:audit-trail-e2e`, `test:paths`, `test:worktree-reclaim` green; no diff in the five call sites; `git-evidence` type widened additively |
| 7 | Contract + four registration points | `test-contract` | `tests/settled-decisions-contract.test.mjs`: no `undefined` key, four states distinct on the wire, reachable from the composed `rpcContract`, map entries asserted the way `tests/answer-door-contract.test.mjs` pins its doors |
| 8 | Section, rendered | `test-behavior` | `tests/settled-decisions-section.test.mjs` — closed by default, hint counts, refusals above the list, subtitle commit, per-row source, reopen re-fetch, remainder line |
| 9 | Accessibility | `test-a11y` (rendered) | axe A/AA over the closed and open section: 0 violations; the disclosure summary has an accessible name carrying the count |
| 10 | Design-surface conformance | `test-regression` | `card-surface-consistency`, `card-design-tokens`, `card-information-hierarchy` green; file in `SECTION_FILES` **and** in `UNEARNED` |
| 11 | Feature inventory and counter disambiguation | `test-regression` + recorded proof | `FEATURES.md` carries the six-field copy-paste block and the section paragraph; the X-ray line reads *Decision receipts*; the upstream blueprint proposal named as a separate commit |
| 12 | Suite wiring, boot cost, full suite | `test-regression` | New files reachable from a `package.json` script; boot ratio under the untouched 99.8% ceiling; `npm test` green before push |

### Scope 1 + 2 — the parser, case by case

Each case names the wrong behaviour it catches; a case that cannot name one is deleted.

1. **A record with all six fields parses to one row** — id, title, author, date, status, path.
   Catches a parser that yields a row per list item.
2. **`status` is exactly one of three** — `active`, `superseded`, `withdrawn`; `Active`, `live` and
   an empty value are file-level refusals. Catches case-insensitive tolerance that would make R2's
   two vocabularies silently agree.
3. **`id` uses the shipped rule verbatim** (`^[A-Za-z0-9_.-]{1,80}$`) — one id with a colon and one
   with 81 characters are refused, and the rule is imported, not re-typed. Catches a second copy of
   the regex drifting from `lib/decision-receipts.mjs:16`.
4. **`date` is a real calendar date** — `2026-02-30` and `2026-13-01` are refused, not coerced.
   Catches `new Date()` normalisation, which silently moves a record to March.
5. **`title` over 140 characters is refused, never truncated** — and exactly 140 is accepted.
   Catches the common `slice(0, 140)`, which changes what a decision says while looking fine.
6. **`author` is required and non-empty** — a file missing it is refused with field, value and door.
   Catches the one field the shipped receipt grammar lacks, quietly becoming optional.
7. **Normalisation is stated once** — surrounding whitespace trimmed, one pair of matching quotes
   stripped, a blank value treated as absent. Catches `""` becoming a present-but-empty id.
8. **A multi-line `supersedes` list yields one item per entry**, at column 0 or uniform indentation;
   **mixed indentation inside one list is a refusal**. Catches a list that silently keeps the
   indentation as part of the id.
9. **Unknown extra fields are tolerated and ignored** — a record with `reviewed_by` still parses.
   Catches strict schema rejection turning a richer file into a hidden decision.
10. **One file yields exactly one verdict** — the parser returns `{record}` or `{refusal}`, never
    both. Catches corpus rules leaking into the parse and producing two answers for one file.

### Scope 4 — the fold, case by case

The fold is pure: parsed rows in, one four-state response out, no subprocess. Its tests are the
card's central assertions.

1. **Status decides** — a `superseded` record that no edge names is absent; an `active` record that
   another record's `supersedes` names is present. Catches reuse of the shipped edge-driven
   `resolveLive()`, which would answer the opposite for both (AC-2, AC-3).
2. **A dangling edge keeps the record** and adds a refusal naming file and item. Catches an
   evidence-level defect retiring a real decision (AC-4).
3. **Byte-equal duplicates collapse silently; disagreeing duplicates resolve by precedence**
   — `active` first, then newest `date`, then path — with one row and a corpus refusal naming both
   files. Catches a filename winning a tie, which would let a path retire a decision (AC-5).
4. **The four states are disjoint** — `populated` requires at least one usable row, `refused`
   requires files present and none usable, `empty` requires nothing present, `unreadable` requires
   a tree that could not be read. Catches `refused` collapsing into `empty`, the false absence the
   slice forbids.
5. **Ordering is total** — `date` descending, then `id`; sorting the same input twice is deeply
   equal, and two records sharing a date never swap between renders. Catches an unstable sort that
   makes the panel flicker (AC-20).
6. **The cap is the newest 25 with a named remainder** — 30 rows yields 25 rows and `remaining: 5`;
   the remainder is a field, never a parsed sentence. Catches silent truncation.
7. **Every refusal carries `kind`, `files`, `field`, `value`, `reason`, `door`** — a refusal without
   a door is rejected. Catches the deadlock-with-a-good-error-message shape the repo bans (AC-10).

### Scope 5 — the git read, case by case

Real repositories under `mkdtempSync` (the `tests/audit-trail-e2e.test.mjs:49-53` idiom), because a
mocked `execFile` proves only that the mock was called.

1. **No `docs/settled/` is `empty`, never a failure** — a repo that never used the convention.
   Catches a probe that treats a missing pathspec as unreadable (AC-8).
2. **`unreadable` is four distinct causes** — no repo, unborn `HEAD` (exit 128), injected exec
   failure, injected timeout. The exec and timeout seams are injected because a real 15-second stall
   is neither deterministic nor cheap. Catches `runGitIn`'s fail-soft mapping being reused (AC-9).
3. **A record committed and then deleted from the worktree is still listed** — the read is
   commit-addressed. Catches a worktree read that makes a committed record vanish on `git rm`.
4. **An uncommitted file under `docs/settled/` is not listed**, and the subtitle says so. This is
   AC-11's behavioural half: the omission is visible, not implied.
5. **A record under `.stelow/` can never appear** — the file exists in the worktree and the section
   does not show it. This is the parent card's own invariant, kept as a test rather than a claim.
6. **A discarded workspace falls back to the recorded commit** — commit, record the head, remove the
   worktree, read again: rows appear and `recordedHead` is named; a card with no `verification_runs`
   row answers `no-workspace` rather than pretending (AC-12).
7. **Branch view is labelled** — when the workspace head differs from the recorded head, both are
   named (AC-13). Catches a snapshot asserted as a project fact.
8. **A per-path `git show` failure is a file-level refusal**, and the rest of the corpus returns.
   Catches one bad blob blanking the panel.
9. **A corpus above the read cap surfaces a named count, never a silent truncation** — asserted
   against the module's exported cap, not a literal copied from the spec.

### Scope 8 + 9 — the section, rendered

1. **Closed by default.** Opening is the reader's act; the closed summary already carries the count
   because AC-15 requires a number while closed (the interface receipt's reconciliation).
2. **`populated` shows the active count including `0`; `refused` appends the refusal count in the
   refusal tone; `unreadable` shows no number.** Three renderings, three assertions. Catches a zero
   that reads as a clean corpus.
3. **Refusals render above the list**, each with kind, file(s), field, value and door, and the
   section is not the empty state's tree. Catches a refusal painted into a footnote (AC-10).
4. **The subtitle names the commit read and states that uncommitted records are not shown** — the
   omission is visible (AC-11).
5. **A row is two lines**: the title, then author, date and commit; the commit is never behind a
   click. Opening the row `source` reveals the declared id and the relative path, and nothing
   deeper.
6. **Reopening re-fetches** — assert the fetch was invoked twice across close/open, not a class or a
   spinner. Catches a cache that makes a newly committed record invisible until reload (AC-14).
7. **The remainder line names the rest** when the corpus exceeds 25.
8. **axe: 0 WCAG A/AA violations** on the closed and open section; the summary's accessible name
   carries the count.

## Mutation fit and the recorded hand-mutation gate

Scores are not a target and full-suite mutation is not a gate. The mandatory cheap version is one
recorded hand-mutation per critical invariant: invert the behaviour, run the named test, observe
red, record the failure in the run receipt. A guard that stays green under its own mutation is
rejected, not filed.

| # | Mutation (what to break) | Test that must go red |
|---|---|---|
| M1 | Drop the `status !== active` filter | Fold case 1 (`superseded` absent) |
| M2 | Let a `supersedes` edge decide instead of `status` | Fold case 1, second half (`active` but named stays) |
| M3 | Drop the record when an edge dangles | Fold case 2 |
| M4 | Map a missing `docs/settled/` to `unreadable` | Read case 1 |
| M5 | Collapse `unreadable` into `empty` | Read case 2 |
| M6 | Read the worktree instead of `HEAD` | Read case 4 (uncommitted absent) and case 5 (`.stelow/` absent) |
| M7 | Choose the same-id winner by path before status | Fold case 3 |
| M8 | Truncate a 141-character title instead of refusing | Parser case 5 |
| M9 | Drop `head` from a row | Read case 6 / rendered case 5 |
| M10 | Serve the first response from cache on reopen | Rendered case 6 (two fetches) |

Mutation fit is **high** for scopes 1, 4 and 5, **low** for 3, 7 and 12 (declaration and wiring: a
mutant that renames a key is caught or it is not), and **not applicable** for the copy obligations
in scope 11, where the defect is a sentence rather than a branch and the check is review.

## CI/CD Gates

Blocking, all expressed as conditions on real commands. Nothing here is advisory.

1. **BLOCK** — `npm test` exits non-zero, or a new `tests/*.test.mjs` is unreachable from a
   `package.json` script (`tests/suite-wiring.test.mjs`).
2. **BLOCK** — `node scripts/check-test-boot-cost.mjs` fails, **or its 99.8% ceiling was raised**. New
   tests fold into one existing `node --test` invocation per lane.
3. **BLOCK** — `npm run typecheck` exits non-zero.
4. **BLOCK** — `npm run quality:shape` or `npm run quality:report` exits non-zero: a new line over
   160 characters, a file over 400 lines, a function over 50, or a new budget violation not carried
   by the baseline.
5. **BLOCK** — `npm run lint` reports a finding in a changed file (pre-commit hook; a finding on new
   code is a failed commit, not a later cleanup).
6. **BLOCK** — `npm run architecture` reports a new `lib/` → `server/` edge. The parser and the fold
   must stay pure and testable without a subprocess.
7. **BLOCK** — any of the four states renders as another (`unreadable` as `empty`, `refused` as
   `empty`), or two states share one string. Named test: rendered cases 2 and 3; mutation M5.
8. **BLOCK** — a record under `.stelow/`, or an uncommitted file under `docs/settled/`, appears in
   the panel. Named test: read cases 4 and 5.
9. **BLOCK** — a recorded hand-mutation (M1–M10) leaves its named test green. A missing receipt
   blocks the diff gate: a guard nobody inverted is a guard nobody has tested.
10. **BLOCK** — axe reports any WCAG A/AA violation on the section.
11. **BLOCK** — `npm run security:production` reports a finding, **or** a record path or id is
    interpolated into a shell string. The read passes argv to `execFile` with `shell: false`; a
    filename literal `a;touch pwned` is read without creating `pwned`.
12. **BLOCK** — a test asserts a measured corpus number (0 parseable of 19, 11 bundles, 25 rows)
    instead of the rule. Fixture size is chosen, never quoted from the spec.
13. **WARN** — flaky rate above 5%. Wall-clock, network or shared-temp dependence counts as flaky by
    construction and is a defect, not a retry candidate.

## Anti-Patterns

- ❌ **A coverage number, or adding a coverage tool to reach one.** None is configured.
- ❌ **Mocking git in the reader test.** Real temp repositories; the only injected seams are the
  deadline, the exec failure and the buffer bound, which real disk cannot produce deterministically.
- ❌ **Presence tests** — "the file exists", "the class is present", "the bundle contains the
  string". The `dist/` grep is release evidence in the commit trail, never a test.
- ❌ **Pinning the X-ray copy.** Renaming `Decisions:` to *Decision receipts* is a sentence, not a
  behaviour: it is a `FEATURES.md` + review obligation, because a copy pin passes on broken logic
  and breaks on a reword.
- ❌ **> 3 mocks per test, or a mock for a plain object.** A row is `{id, title, author, date, path,
  head, supersedes}` — construct it.
- ❌ **Unreasoned oracles** — an assertion that cannot name the wrong behaviour it catches.
- ❌ **Assertion roulette** — one behaviour per case; a failure must name its cause without
  bisecting.
- ❌ **Circular validation** — the same context writing the parser, its fixtures and its verdict on
  whether the fixtures are right.
- ❌ **A snapshot of the whole list.** It locks the corpus's current emptiness into a fixture and
  goes green on a broken sort.
- ❌ **Widening `SECTION_FILES` or `UNEARNED` to reach a check** — the surface must pass on its own
  merits, and the two lists are separate assertions.
- ❌ **Quoting a measured corpus fact as a requirement.** Zero records today is a state, not a rule;
  the fixture corpus is what the tests read.
- ❌ **Suite growth without pruning.** Where a case duplicates `tests/decision-lineage.test.mjs`,
  call the pinned function instead of writing a second one.
- ❌ **A real browser.** The rendered lane is happy-dom; a step needing chromium is a bad step.

## What this strategy does not cover

- **No coverage metric and no mutation score**; the signals are behavioural assertions plus ten
  recorded mutations.
- **No real corpus.** Zero records are committed in this repo, so `populated` is exercised against
  fixtures and temp repositories, and the spec's measured numbers are used to choose fixtures, never
  asserted.
- **`min-h-11` / `cursor-pointer` remain stated, not tested.** A class pin is exactly the presence
  test this document bans; the rule stays a review obligation, recorded honestly rather than
  dressed as a gate.
- **The `FEATURES.md` template and the upstream blueprint proposal** are review obligations with a
  named artifact, not machine checks.

## Hand-off (workflow mode)

```
stage          : planning
task           : planning-testing
status         : done
artifacts      : runs/exec_d59fulyw/plans/testing-strategy.md
next-candidate : planning-alignment
gate           : none (this task has humanBoundary: none)
rework-on      : architecture
```

Nothing outside this artifact was written. `state.md`, gates and completion state were not touched.
