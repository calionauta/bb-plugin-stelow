---
stage: context
task: context-synthesis
recipe: strategic-context
skill: stelow-workflow-orchestrator
workflow_id: card_b2kw5cjf
generated_at: 2026-12-09T23:52:00Z
workspace: /home/deploy/repos/bb-plugin-stelow
commit: c2387500 (branch fix/title-burst-spawn-why, 80 dirty paths)
input: strategic/context-analysis.md (533 lines, 5,574 words)
intent: refactor · appetite: Lean · quality: production · review: Auto · uiScope: true
---

# Strategic context — cut the sinks, not the files

Synthesis of `context-analysis.md` into what planning actually needs: the decision, the
constraints the evidence imposes, what already exists, and the sequence with its proof
obligations. Nothing here is a new claim; every number is re-measured in this checkout at
`c2387500` and supersedes the brief where they differ.

## 1. The decision this card is making

Not "shrink three files". The card decides **where a rule lives and what makes it expire**:

- A rule that only a human reads rots silently; a rule a test holds rots loudly.
- `AGENTS.md` costs every session (prepended), so its size is a recurring tax.
- `FEATURES.md` costs every maintainer who greps it, and its current shape makes it a
  second source of truth that drifts.
- An unowned decision costs the next agent a wrong turn, which is exactly what this
  repository's own `AGENTS.md` says a document without an expiry trigger becomes.

So the output is three artefacts with three different lifetimes — a *budgeted rule set*
(AGENTS.md), a *derived inventory* (FEATURES.md), a *decision register with symbol
expiry* (ARCHITECTURE.md) — plus the deletion of four files nothing references.

## 2. Constraints the evidence imposes (each measured, each changes the plan)

**C1 — "delete unguarded prose, keep refusals" is arithmetically self-defeating.**
195 of 242 feature bullets (81%) carry a refusal or limit, and those carry 52,272 of
55,766 bullet words (94%). Only 14 bullets (6%) cite a test; 127 (52%) name a path or
symbol. Consequence: the ~1,000-line target is **not reachable by deleting "unguarded"
prose** while the refusal exception stands. The rule must be restated as
`behaviour | owner (symbol/path) | guard-where-one-exists`, and the size limit must become
a measured ratchet rather than a fixed line count. A refusal kept because it is behaviour
is kept *in the inventory row it belongs to*, not in a paragraph beside it.

**C2 — most of the machinery the brief asks for already exists and is green.**
`scripts/agents-budget.json` is a stamped ratchet with two negative controls in
`tests/agents-budget.test.mjs` ("a ceiling one unit below the live file fails", "the stamped
budget equals the live measurement") wired into `test:source-budgets` and the pre-commit
hook; `tests/docs-index.test.mjs` already enforces "every docs file is linked" over four
declared globs, with `docs/runs/` exempt. Consequence: item 2 is *spend the existing
ratchet down and lower its ceiling in the same commit*, and the "unlinked doc" rule the
brief says not to build stays unbuilt — the brief is right, and the measurement says why
(24 of 40 docs flagged, 20 false positives).

**C3 — `ARCHITECTURE.md` fails the suite before it has any content.**
`tests/docs-index.test.mjs:19` holds the root markdown set as a literal four-name `Set`.
Consequence: creating the file, adding it to that set, and linking it from README is one
commit; the symbol check (`scripts/check-architecture-symbols.mjs`, precedent:
`check-agents-budget.mjs`) plus a failing-fixture test is the same commit or the mechanism
is a hope.

**C4 — the largest docs sink is generated and out of scope.**
`docs/runs/` is 187 files / 419,720 words — 78% of the 540,461 words under `docs/`. It
grows per card and is exempt from every rule. Consequence: any "docs shrank" claim names
the 13% (`docs/` top level: 40 files / 69,878 words), never the whole tree.

**C5 — publication is settled, and it decides the commit type.**
`FEATURES.md` is absent from `package.json#files`, is linked from `README.md:60` and
`:64` as "internal feature inventory", and nothing reads it at runtime (the
`draftDoneComment` hits are the RPC, its contract, its wiring and a test — plus
`FEATURES.md` itself, which is the file describing the RPC, not consuming it). Public repo,
unshipped artefact → the trim is a **documentation** change (`docs:`/`chore:`), not a
product change, and the PR body states that with the evidence.

**C6 — `AGENTS.md` has one verified home for its prose.**
`docs/release-incidents.md` (337 words, four narratives) absorbs the incident stories;
Code standards (541 words) is pinned by `tests/agents-ui-rules-index.test.mjs`;
Transitions (420), Test value (242), State honesty (195) are rules with no home and must
stay as rules, one line each. Consequence: ≤1,200 words is reachable, but only by deleting
narrative, not by deleting rules.

**C7 — deleting the four RFCs cannot orphan a docs file.**
All four have 0 inbound references outside `docs/rfc-*.md`, and `rfc-*.md` is a declared
glob in the index test, so the deletions are invisible to it. A fifth candidate
(`docs/rfc-question-contracts.md`, 1,922 words) is equally unreferenced but carries a live
status claim — **not in scope**; leaving it is a decision, recorded here so it is not
rediscovered.

## 3. What already exists — do not rebuild

| Need | Already there | Symbol |
|---|---|---|
| `AGENTS.md` size enforcement | ratchet + negative controls | `scripts/agents-budget.json`, `tests/agents-budget.test.mjs` |
| "no unlinked doc" rule | built, four globs, `runs/` exempt | `tests/docs-index.test.mjs` |
| Root-file policy | literal `Set` of four names | `tests/docs-index.test.mjs:19` |
| Symbol-existence check precedent | budget checker + its fixtures | `scripts/check-agents-budget.mjs` |
| Refusal pins to diff against | pinned script bands | `test:presets`, `test:settled`, `test:settled-section`, `test:kanban-layout`, `test:source-budgets` |

## 4. Sequence handed to planning

1. **Branch from `origin/master` in a fresh worktree** (this checkout is shared, 80 dirty
   paths, on another card's branch). Re-measure `wc -l -w` on the branch before quoting
   anything from this document.
2. **Item 2 — `AGENTS.md`:** move narratives to `docs/release-incidents.md`, one line +
   link each; spend the ratchet down to ≤1,200 words and lower the ceiling in the same
   commit (one commit, because a budget lowered later is a budget spent later).
3. **Item 3 — `ARCHITECTURE.md`:** file + root-set entry + README link +
   `scripts/check-architecture-symbols.mjs` + a test whose fixture proves the checker
   fails on a missing symbol (one commit).
4. **Item 1 — `FEATURES.md`:** reshape to `behaviour | owner (symbol) | guard` and replace
   the fixed line target with a ratchet lowered to the measured result. Every removed
   block gets (a) its test, or (b) one line naming where it went.
5. **Item 4 — delete the four RFCs by hand.** No rule.
6. **Prove, then PR.** One PR: items 1–3 and the deletions, before/after `wc` per file,
   the publication facts (C5), and the refusal proof below.

## 5. Verification plan (this is the acceptance, not a suggestion)

- **No refusal lost:** run the pinned bands (`test:presets`, `test:settled`,
  `test:settled-section`, `test:kanban-layout`) before and after, then grep each removed
  refusal for its firing site. Reading the diff is not proof.
- **Cap is real:** invert the number in `agents-budget.json` and confirm the test fails;
  remove a symbol named by `ARCHITECTURE.md` and confirm the checker reports it.
- **`FEATURES.md` satisfies its own rule:** every user-facing feature it claims has an
  entry; every entry names an owner.
- **Gates:** `npm run lint`, `npm run quality:shape`, `npm run typecheck`, `npm test`, plus
  `git config core.hooksPath scripts/git-hooks` already active in this clone.
- **Branch, then PR.** Never push to `master`.

## 6. Risks, ranked

| risk | why it bites | mitigation |
|---|---|---|
| Refusal prose deleted with no home | the person meets the failure and has nothing to read; the guard still fires | inventory row keeps the refusal; per-refusal grep for the firing site before merge (C1, §5) |
| `ARCHITECTURE.md` becomes an ADR folder in disguise | the brief rejects per-decision files; a register with dates or four-field templates is the same thing renamed | one line, one shape, symbol as the only expiry trigger; the symbol check is what enforces it (C3) |
| Numbers quoted from a moving tree | this checkout is dirty and another card is editing `FEATURES.md` right now | fresh worktree from `origin/master`, re-measure, quote only branch numbers (C4, §4.1) |
| Ratchet lowered, then raised "just this once" | a budget that moves upward is not a budget | ceiling change in the same commit as the shrink; negative control already exists (C2) |

## 7. Decisions left open (with a default)

- **Row schema:** if a feature has no guard, the cell stays empty and `FEATURES.md` asserts
  "unguarded" — which is true for ~229 bullets today. Default: keep the empty cell and add
  the owner column rather than inventing tests for the whole inventory. Writing 229 tests
  is a different card.
- **What counts as one `ARCHITECTURE.md` line:** default is the decision the code cannot
  show and a reader would otherwise re-litigate (transitions one-place rule, archive
  terminality + single restore, refusal-with-an-exit, sync-owns-`skills/`), each naming a
  symbol that dies with it. Not "we use React".
- **`docs/rfc-question-contracts.md`:** default is leave it; if it is deleted, its live
  status claim moves to `ARCHITECTURE.md` first.

## 8. Non-goals (confirmed)

No docs reorganisation, no filename migration, no ADR process, no CHANGELOG surgery
(generated), no prose restyling, no automatic unlinked-doc rule, no fifth-RFC cleanup.

## Sources

- `strategic/context-analysis.md` — full measurement, five methodologies, 15 sections.
- `tests/agents-budget.test.mjs`, `scripts/agents-budget.json`, `tests/docs-index.test.mjs`,
  `tests/agents-ui-rules-index.test.mjs`, `README.md:60,64`, `package.json#files`.
- Branch `fix/title-burst-spawn-why` @ `c2387500`, 80 dirty paths, measured 2026-12-09.
