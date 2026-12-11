# Stack research — `stack-research.md`

**Task:** `planning-stack` (recipe `planning-research`, skill `stelow-workflow-tech-planning`,
`tech:5 — Discover Stack`).
**Card:** cut the sinks, not the files. Intent `refactor`, quality `production`, product_type `software`.
**Measured:** 2026-12-09 in `/home/deploy/repos/bb-plugin-stelow`.
**Baseline for every number below:** `origin/master @ e6fcfb6c` — the ref `plans/spec-tech.md` names.
Where the checkout's own branch differs, both numbers are given. Working tree clean at measurement.

---

## 1. Verdict — the stack is detected, not chosen

`tech:5` asks whether this is a new project. It is not: `package.json` exists, so
`stack_source: existing:node` and **no stack question is asked**. This is a refactor of a
shipping Node/React plugin; the stack is fixed by the code that already runs.

```yaml
tech_stack:
  primary: "node 22 + typescript 5.7 (ESM, .mjs + .ts/.tsx)"
  ui: "react 19.2 + tailwind 4 + radix slot"
  server: "hono 4 + better-sqlite3 12"
  validation: "zod 4"
  host: "bb >=0.43 / bbPluginSdk >=0.4.6"
  gates: "node:test (no framework) + oxlint + custom node:fs scripts"
  deployment: "bb plugin build -> dist/ -> bb plugin reload"
  stack_source: "existing:node"
```

| Fact | Measured value | Reproduce |
|---|---|---|
| package manager / lock | npm, `package-lock.json` | `ls package-lock.json` |
| node line | `22` | `cat .node-version` |
| module system | `"type": "module"` | `node -p 'require("./package.json").type'` |
| typechecker | `tsc --noEmit`, ~35s | `npm run typecheck` |
| test runner | `node:test` / `node --test`, no jest/vitest | `node -p 'Object.keys(require("./package.json").devDependencies)'` |
| lint | `oxlint` + a recorded baseline | `scripts/lint-baseline.json` |
| shape gate | custom `.mjs`, line cap **160**, per-file/function budgets | `scripts/check-source-shape.mjs` |
| test files | **648** `.test.mjs` at baseline | `git ls-tree -r --name-only origin/master -- tests \| grep -c '\.test\.mjs$'` |
| npm test bands | **98** `test:*` scripts at baseline (`99` on the checkout's branch) | see §3.5 |
| markdown tooling | **none** — no markdownlint, no link checker, no doc site | `node -p 'require("./package.json").devDependencies'` |

**Consequence for this card:** every guard the plan needs is a `node:fs` script or a
`node:test` file. There is no markdown pipeline to lean on, and none may be added for a
documentation trim — so each rule becomes a small script plus a fixture, following
`scripts/check-agents-budget.mjs`.

---

## 2. The three sinks, re-measured (baseline / this checkout)

| Sink | `origin/master @ e6fcfb6c` | this checkout (`fix/question-expiry-reask`) | Job it claims |
|---|---|---|---|
| `FEATURES.md` | **4,915 lines / 56,207 words / 239 feature bullets** | 4,941 / 56,504 / 243 | "every user-facing feature, grouped by job" |
| `AGENTS.md` | **334 lines / 3,190 words** | 334 / 3,190 (identical) | instructions for an agent working here |
| `docs/` | **279 `.md`**, of which **40** top-level | identical — `git diff origin/master..HEAD -- docs/` is empty | deep operator guides |
| `ARCHITECTURE.md` | **absent** | absent | — |

Reproduce:

```bash
git show origin/master:FEATURES.md | wc -l -w
git show origin/master:FEATURES.md | grep -cE "^[-*] \*\*"        # 239 bullets
git show origin/master:AGENTS.md   | wc -l -w
git ls-tree -r --name-only origin/master -- docs | grep -c '\.md$' # 279
wc -w docs/*.md | tail -1                                          # 69,878 top-level
find docs/runs -name "*.md" -exec wc -w {} + | tail -1             # 447,743 — execution evidence
```

Two corrections to the brief's framing, both measured:

- **`docs/` "69,878 words" is the 40 top-level files only.** The tree holds **517,621** words
  once `docs/runs/` (203 files, 447,743 words) is counted. `runs/` is per-card execution
  evidence and is deliberately unindexed (`tests/docs-index.test.mjs` → `UNINDEXED_DIRS`), so
  the card's `docs/` scope is the 40 files. Do not describe the sink as 518k words.
- **`FEATURES.md` has no feature inventory at all.** All 12 `|` lines in the file are two
  reference tables inside prose (a stage-rename table, 4 rows, and a label-source table,
  3 rows) plus their headers. The file is 14 `##` headings of running prose, not a table
  with 243 rows missing columns. "One row per feature" is a rewrite, not a reformat.

The brief's `FEATURES.md` line target (~1,000) and its own exception ("keep every refusal")
are arithmetically incompatible — 83% of bullets carry a refusal clause, 95% of the words sit
inside them. `plans/spec-tech.md` already resolved this to *report the size* instead of
modelling it; this document does not reopen that, but no scope may treat 1,000 lines as a
pass condition.

---

## 3. What the stack already provides (the reuse map)

Each row is a requirement of the card and the existing seam that satisfies it. **Nothing here
needs a new dependency**; the only genuinely new files are `ARCHITECTURE.md`, its checker, its
test, and the FEATURES inventory itself.

### 3.1 The AGENTS.md ratchet already exists — spend it down, do not build it

| Piece | Path | State |
|---|---|---|
| stamp | `scripts/agents-budget.json` | `{"AGENTS.md": {"maxLines": 334, "maxWords": 3190}}` — equals the live measurement exactly |
| checker | `scripts/check-agents-budget.mjs` (62 lines) | exported `measureAgentsFile` + `checkAgentsBudget`, plus a CLI that exits 1 naming every violated dimension |
| test | `tests/agents-budget.test.mjs` (107 lines) | fails on over-budget, passes at-budget, and **fails when the stamp disagrees with the live file** |
| wiring | pre-commit hook + `npm run test:source-budgets` | `node scripts/check-agents-budget.mjs` runs before every commit |

The pin the card asks for (`maxWords <= 1200`) is not a new mechanism: lowering
`scripts/agents-budget.json` to the measured result **is** the pin, and the existing test
`"the stamped budget equals the live measurement"` is what makes a stale stamp red. Adding a
second cap on top would be the duplicate the repo's own "one fact, one home" rule forbids.
What the scope must add is one assertion that refuses a *raised* ceiling — see §5.3.

### 3.2 `docs-index` already is the "unlinked doc" rule, and it is correct

`tests/docs-index.test.mjs` (90 lines) enforces both halves:

- every `docs/**/*.md` must be **named or matched by a declared glob** in `docs/README.md`,
  `README.md` or `FEATURES.md` (the orphans assertion);
- the repo root carries only a **literal four-name `Set`**: `README.md`, `CHANGELOG.md`,
  `FEATURES.md`, `AGENTS.md`;
- `docs/runs/` is the single declared exception, with its reason in the source.

`docs/README.md:93` declares `- \`rfc-*.md\` — proposals under discussion`, so all four dead
RFCs are *indexed by glob* and deleting them breaks nothing. Verified: the file currently
passes (`node --test tests/docs-index.test.mjs` → `ok 1, ok 2`).

**Two consequences, both already in `plans/spec-tech.md` and now confirmed:**
the brief's "do not build an automatic unlinked-doc rule" is right *and* unnecessary — the rule
exists and uses the glob that makes it 0-false-positive; and creating `ARCHITECTURE.md` at the
root **requires editing that literal `Set`** in the same commit or the tree goes red.

### 3.3 The planted-claim pattern the ARCHITECTURE checker must copy

`tests/contract-truth-gate.test.mjs` (94 lines) is the model for "a check that has been shown
to fail": it asserts the live document is clean **and then runs the same matcher against a
planted string**, so a matcher that never fires is caught.

`tests/agents-budget.test.mjs` is the model for the CLI half: it copies the script and a fixture
manifest into `mkdtempSync(...)`, spawns `process.execPath`, and asserts `status === 0` on pass
and `=== 1` with the named violation on failure. `scripts/check-agents-budget.mjs` is 62 lines
of `node:fs` with no imports beyond `fs`, `path`, `url` — the size class the new checker should
stay inside (shape gate: 160-char lines, per-file budget in `scripts/source-debt.json`).

### 3.4 The `FEATURES.md` pin surface — the "no refusal shape is lost" proof, enumerated

Thirteen files under `tests/` mention `FEATURES.md`; **five read its bytes** — four as prose
pins, one (`docs-index`) as an index source. This is the complete list of what a rewrite may
not break (`grep -rn '"FEATURES.md"' tests/`). Verified by grep, not by reading the diff — this table is the diff-proof
the acceptance criterion asks for.

| Test | Reads it how | Literal that must survive |
|---|---|---|
| `tests/features-environment-contract.test.mjs` | whole file, whitespace-collapsed `prose` | `doesNotMatch /cannot re-seed over the person's choice/`; `match /the \*only\* thing frozen/i`; the phrase **`Two known limits`** followed within 700 chars by `provider`, `model`, `reasoning level`, `permission mode`; `/\*\*silent\*\*\|\bsilent\b/i`; `/protected/i`; `/prefill\|seed/i`; `/change it\|still change/i` |
| `tests/contract-truth-gate.test.mjs` | whole file, collapsed + lowercased | 3 pre-control claims must be **absent**; `/the picker freezing is the \*only\* thing frozen/` must be **present**; matcher itself re-run on a planted claim |
| `tests/settled-decisions-panel.test.mjs` | raw, slice from `**Settled decisions on a build card.**` +4000 | that bold heading; a ```` ```markdown ```` block with `id:`, `title:`, `status:`, `author:`, `date:`, `supersedes:`; `/re-litigat/i`; `/Do not write one for/i` |
| `tests/selection-metrics.test.mjs` | whole file into a bundle fixture | `includes("scripts/selection-metrics.mjs")` — the entry must keep naming the measuring script |
| `tests/board-expand-mode.test.mjs` | not read; the assertion message cites it | lives in a message only — nothing to keep |
| `tests/title-behaviour.test.mjs` | not read; comment cites it | nothing to keep |
| `tests/inbox-order-state.test.mjs` | not read; comment cites it | nothing to keep |
| `tests/docs-index.test.mjs` | `FEATURES.md` as an **index source** | it must keep linking the docs it links today, by name or glob |
| `tests/capability-affordances.test.mjs` | not read; comment only | nothing to keep |

Run the four real pins as the proof, unmodified:

```bash
npm run test:presets        # features-environment-contract + contract-truth-gate
npm run test:settled-section # settled-decisions-panel
npm run test:source-shape   # docs-index, conflict-markers
```

### 3.5 Suite wiring: a new test that is not in a band never runs

`tests/suite-wiring.test.mjs` fails if any `tests/*.test.mjs` is not named in some
`package.json` script. `tests/test-script-floor.test.mjs` + `lib/test-script-floor.mjs` fail if
a **band disappears** — and the floor only rises:

```
TEST_SCRIPT_FLOOR = 98   at origin/master (98 test:* bands)
TEST_SCRIPT_FLOOR = 99   on this checkout  (99 test:* bands; commit 5cab061e raised it)
```

So a new band (`test:architecture-symbols`) **must raise the floor in the same commit**, or
`test:source-budgets` goes red. Cheaper alternative, and the one this plan should take unless
the checker needs its own band: append the new test to an existing band
(`test:source-shape` already owns `docs-index`), which satisfies `suite-wiring` and leaves the
floor alone. State the choice explicitly in the scope; do not discover it at commit time.

### 3.6 Is `FEATURES.md` published anywhere?

**No — it is a repo document, and the brief's "verify this first" question has a measured
answer.** Evidence:

| Claimed surface | Verdict | Evidence |
|---|---|---|
| marketplace listing | **no** | the listing text is `package.json#bb.name`/`#bb.description`; `FEATURES.md` is not in `package.json#files` (`dist, data, assets, skills, lib, components, hooks, server/, …` — no `.md` at all) |
| shipped bundle | **no** | `scripts/postbuild.mjs` copies `dist`, `data`, `assets`, `skills`; no markdown is copied, and `find dist -name "*.md"` is empty |
| docs site | **none exists** | no site generator, no markdown tooling in devDependencies |
| release notes | **no** | `release-please` drafts from conventional commits on `master`; nothing reads `FEATURES.md` |
| `draftDoneComment` | **no** | `server/drafting.ts:338` prompts from the card's **title** ("Draft a concise, factual GitHub completion note for the card \"${titleOf(card)}\""), never from `FEATURES.md` |
| README | **yes, as internal** | `README.md:60` links it for "full surface"; `README.md:64` calls it "internal feature inventory (job-grouped)" |

**Consequence:** the trim is not a published-surface change, so nothing outside the repo has to
be updated in the same commit — say exactly this in the PR body, with the `package.json#files`
line and the `drafting.ts:338` quote as the evidence. The rewrite must keep
`README.md:64`'s description true: it stays an inventory, grouped by job.

### 3.7 `AGENTS.md`'s UI table is pinned by live counts — the trim cannot touch it

`tests/agents-ui-rules-index.test.mjs` (132 lines) enforces: the `### UI vocabulary` heading
exists; `DESIGN.md` does **not** exist; ≥5 `| rule | test |` rows each naming a real
`tests/*.test.mjs`; every `card-*{design,surface,hierarchy}*` test appears in the table; the
literal `Known debt`; and **two counts re-measured from source**:

- `text-[11px]` in `components/` + `lib/` → **92** (verified `grep -ro | wc -l`)
- raw `<button` in `components/**/*.tsx` → **81** (verified)

A trim that touches that section must keep both numbers identical or recompute them; a
paragraph moved out of the section shifts the 700-char windows in §3.4 and the table scan in
this file. Leave `### UI vocabulary` byte-identical.

### 3.8 What a symbol-expiry check has to resolve

There is no existing "resolve a backticked path or identifier" helper to import.
`tests/agents-ui-rules-index.test.mjs` does name→file membership for test names;
`tests/contract-integrity.test.mjs` does `existsSync` for contract `ref`s; neither generalises.

Smallest complete mechanism, in the shape the stack already uses:

- a decision line is `We do X, not Y, because Z.` with **at least one backticked token**;
- a token containing `/` or ending in `.mjs|.ts|.tsx|.md|.json` → `existsSync(join(root, token))`;
- any other token → literal grep for the identifier across `lib/ server/ components/ scripts/`;
- exit 1 naming each decision whose token resolved to nothing; `\n`-free output, ≤160-char lines.

Known limit to state in the file, not hide: a symbol that survives only in a comment still
greps green. That is acceptable for an *expiry trigger* (it means a human still sees the name)
but it must be written down, or the next reader assumes more than the check does.

---

## 4. Traps found by measurement

1. **`test_bands.mjs` is not a test-band smoke test.** It validates `STAGE_BANDS` /
   `STAGE_TO_BAND` in `lib/workflow-vocabulary.mjs` — workflow stages, not npm scripts. The
   band floor is `lib/test-script-floor.mjs`. Do not cite or extend `test_bands.mjs` for
   package.json work.
2. **`quality:shape` does not read markdown.** `check-source-shape.mjs` gates
   `.js/.mjs/.ts/.tsx` only, with a 160-char line cap. So `ARCHITECTURE.md` and `FEATURES.md`
   are unconstrained by shape, and the *only* size enforcement for a document is an explicit
   script (the `agents-budget` precedent). A budget with no script is a wish.
3. **The root markdown set is a literal.** `docs-index`'s `rootMarkdown` is a four-name `Set`;
   a new root file is red until the set is edited — same commit, not a follow-up.
4. **`FEATURES.md` is a docs index source.** `docs-index` reads `docs/README.md`, `README.md`
   *and* `FEATURES.md` for `\`…\.md\`` links. Deleting a link while rewriting can orphan a doc
   file, so the docs-index test is a **real** guard on the rewrite, not a bystander.
5. **`.stelow/` writes are card evidence, not a sink.** The card directory already holds 3
   generated research files (~1,000 lines) under `.stelow/`; they are workflow artifacts and
   are in nobody's scope. Same for `docs/runs/`.
6. **The checkout is shared.** `git status` was clean at measurement and the branch is 13 ahead
   of `origin/master`; the plan's branch (`docs/cut-the-sinks`) must be cut from
   `origin/master @ e6fcfb6c` and re-checked before every commit, per `AGENTS.md`.

---

## 5. What this research changes in the scopes

Nothing structural — `plans/spec-tech.md`'s four scopes stand. Three corrections and two
confirmations to carry into `scope-1`/`scope-2`:

1. *(correction)* **Do not add a second word cap.** Lower `scripts/agents-budget.json#maxWords`
   to the measured value and add one assertion that a ceiling **above** 1,200 is refused. Two
   mechanisms for one number is the duplication this card exists to remove.
2. *(correction)* **`test:architecture-symbols` is a trap unless the floor moves.** Either
   append to `test:source-shape` (floor untouched) or raise `TEST_SCRIPT_FLOOR` in
   `lib/test-script-floor.mjs` in the same commit. Pick one and say which in the scope.
3. *(correction)* **`scope-3` is a rewrite, not a reformat.** There are 0 inventory rows today;
   the 12 `|` lines are two prose tables. Budget the work as authoring 243 entries, and keep
   §3.4's literals verbatim as the acceptance proof.
4. *(confirmation)* **`scope-2`'s checker has a template and no dependency.** Copy
   `scripts/check-agents-budget.mjs` (exported pure functions + CLI + `realpathSync` main
   guard), prove it with the `contract-truth-gate` planted-claim pattern and the
   `agents-budget` temp-root spawn.
5. *(confirmation)* **The PR body's publication claim is answerable with evidence.**
   `package.json#files` excludes markdown, `postbuild.mjs` copies no markdown,
   `server/drafting.ts:338` prompts from the card title. Quote those three.

Verify commands, in the order that fails fastest:

```bash
node --test tests/docs-index.test.mjs          # root set + docs linkage
node scripts/check-agents-budget.mjs           # stamp vs live
npm run test:source-budgets                    # ratchet + lineage + band floor
npm run test:presets                           # the two FEATURES.md claim pins
npm run test:settled-section                   # the FEATURES.md template pin
node scripts/check-architecture-symbols.mjs    # the new read-only check
npm run test:source-shape                      # shape + docs-index + conflict markers
npm run lint && npm run quality:shape && npm run typecheck && npm test
```
