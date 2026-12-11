# Repository recon — `setup` stage

**Card intent:** `refactor` — the repo carries three documentation sinks out of proportion to their job
(`FEATURES.md`, `AGENTS.md`, `docs/`), plus four dead RFC files. Cut the sinks, enforce the cuts with tests,
and create a one-page `ARCHITECTURE.md` whose decisions expire when the symbol they name disappears.
**Stage:** `setup` (task `repository-recon`, recipe `setup-recon`, appetite Lean, `uiScopePresent: true`)
**Workspace:** `/home/deploy/repos/bb-plugin-stelow` — branch `fix/title-burst-spawn-why`, HEAD `c2387500`,
**76 dirty files**, **2 behind `origin/master`, 3 ahead**. Failure policy of this task is `fail`; nothing was
built, no `state.md`, gate or completion state was touched.

Every number below was re-measured on 2026-12-09, in this checkout. Where the brief's figure and the
measurement disagree, the measurement is stated and the disagreement named.

---

## 0. The findings that reshape the card

Three, in order of how much they change the plan.

### 0.1 The FEATURES.md target and its own safety rule are arithmetically incompatible

Measured over the 244 feature bullets that carry 56,007 of the file's 56,601 words (avg **230 words each**):

| property | count | share |
|---|---|---|
| bullets that **cite a test** | 15 of 244 | **6%** |
| bullets that cite a **file/symbol path** | 132 of 244 | 54% |
| bullets carrying a **refusal/limit clause** (`refused`, `never`, `deliberately`, `not silently`, `unknown`, `failed`, `only the`…) | 203 of 244 | **83%** |
| words inside those refusal-bearing bullets | 53,025 | **95% of all prose** |

The brief's rule is "delete prose that no test guards — **except** passages that state a refusal shape."
Run the arithmetic: "no test guards" covers 94% of the paragraphs, and the refusal exception rescues 83% of
them, which is 95% of the words. **The exception swallows the rule**, and the surviving document is not
~1,000 lines — it is the file it is now, minus the 6% that cite a test.

The second half is a truth problem, not a size one. "One table row per feature: the behaviour, **and the test
that guards it**" has an empty third cell for 229 of 244 features — and an empty test column *asserts*
"unguarded" about features whose guard is a DB CHECK, a type, a refusal in `lib/`, or the host itself. That
is the exact failure this repo's own State-honesty section names. The column that is actually populated today
is the **path/symbol** (132/244), which is also the column `ARCHITECTURE.md` in item 3 is built on.

Consequence for the shape stage: pick which of the two acceptance criteria yields — a smaller cut with
`owner + guard-where-it-exists`, or a real inventory whose refusal clauses stay and whose size target moves.
This recon does not decide it.

### 0.2 Item 2's "enforce the cap with a test" already exists — twice over

`tests/agents-budget.test.mjs`, `scripts/check-agents-budget.mjs`, `scripts/agents-budget.json`
(stamped **334 lines / 3,190 words**), wired into `npm run test:source-budgets` **and** the pre-commit hook
(`scripts/git-hooks/pre-commit:35`). It is a ratchet, not a floor, and it carries negative controls:

- `"the stamped budget equals the live measurement"` — a shrink without a ceiling update **fails**;
- `"a ceiling one unit below the live file fails"` — so the file can't pass on a stale stamp.

So item 2 is *lower the ceiling to 1,200 words and shrink to match in one commit*. Nothing to build. The
work is the shrink, and §2 shows it is fenced by tests that pin sentences inside the sections to be cut.

### 0.3 Item 4's warning is moot: the unlinked-doc rule exists and is already correct

`tests/docs-index.test.mjs` (in `test:source-shape`) enforces "every markdown under `docs/` is reachable from
an index, by name **or a declared glob**". Measured on this checkout over the 75 non-run docs:

- ignoring the declared globs, it would flag **42 of 75** — the blunt instrument the brief fears;
- with the four globs `docs/README.md` already declares (`rfc-*.md`, `audits/*.md`, `settled/*.md`,
  `docs/*.md`), it flags **0**.

The rule is not to be built, defended against, or avoided. It exists, it is cheap, and it is green. Deleting
the four RFCs needs **no other change**: `rfc-*.md` is a stated convention (`docs/README.md:93`,
*"proposals under discussion, not behavior"*), so the glob keeps matching with those four gone.

---

## 1. Re-measured baselines

| sink | brief said | measured here | verdict |
|---|---|---|---|
| `FEATURES.md` | 4,946 lines, 14 headings, **12 table rows** | **4,946 lines / 56,601 words**; 13 `##` sections; **244 feature bullets**; **2 small tables, 10 data rows total** | lines exact; the "12 table rows" are two 5-row tables inside the vocabulary-rename section — **there is no inventory table to trim, it has to be authored** |
| `AGENTS.md` | 3,190 words / 334 lines | **3,190 words / 334 lines** | exact (it *is* the stamped budget) |
| `docs/` | 40 files, 69,878 words | top level: **40 md / 69,878 words**; whole tree: **263 md, 405 tracked files, 540,461 words** | exact for top level — but see §4: the largest sink is `docs/runs/` |
| `ARCHITECTURE.md` | does not exist | **does not exist**, and is referenced by nothing (the three `ARCHITECTURE.md` hits in `docs/runs/card_g89gtmwt/` are about the *beads* project) | exact |
| test references in `FEATURES.md` | 41 | **46 occurrences across 37 distinct test files**, but only **15 bullets** cite one | grew; the per-feature coverage is the number that matters |

Section word counts in `AGENTS.md` (the trim's real budget): Code standards **541**, Transitions **420**,
Don'ts **348**, Releases **344**, Test value **242**, State honesty **195**, Feature inventory **162**,
Commands 146, Source shape 137, Gates 117, Edit discipline 107, Owned vs vendored 84, Skills sync 66, Stack 65,
Upstream blueprint 63, Frozen 0.3 27. Target ≤1,200 means **cutting ~1,990 words (62%)**.

`FEATURES.md` section sizes: Capture 465, Orient 729, Decide 560, Follow 358, Recover 565, Configure 208,
Command/embed 774, Research 196, Explore 270, Cross-cutting rules 769, plus small vocabulary and limitation
sections.

---

## 2. `FEATURES.md` — the trim's floor is made of tests, not judgement

Twelve test files mention `FEATURES.md`; four **read it as a contract** and will fail on a careless cut. This
is the inverse of the brief's rule and it is the list the trim must respect verbatim:

**`tests/features-environment-contract.test.mjs`** (band `test:presets`). On whitespace-collapsed prose:
- `doesNotMatch` `/cannot re-seed over the person's choice/` — the withdrawn blanket guarantee must stay gone;
- `match` `/the \*only\* thing frozen/i`;
- `indexOf("Two known limits")` (present, `FEATURES.md:2717`) and, **within the following 700 chars**, all four
  of `provider`, `model`, `reasoning level`, `permission mode`;
- `match` `/silent/i`, `/protected/i`, `/prefill|seed/i`, `/change it|still change/i`.

**`tests/contract-truth-gate.test.mjs`** (band `test:presets`). Three pre-control claims must be absent, and
`/the picker freezing is the \*only\* thing frozen/` must be present — the exact sentence at `FEATURES.md:2723`,
one line after the `Two known limits` paragraph. Both tests together mean that paragraph and that sentence are
a single indivisible block.

**`tests/settled-decisions-panel.test.mjs`** (band `test:settled-section`). After the literal
`**Settled decisions on a build card.**`, within 4,000 chars: a ```` ```markdown ```` fence in the first 600
chars carrying `id:`, `title:`, `status:`, `author:`, `date:`, `supersedes:`; plus `/re-litigat/i` and
`/Do not write one for/i`.

**`tests/selection-metrics.test.mjs`** (band `test:kanban-layout`). The prose must contain
`scripts/selection-metrics.mjs` and must not restate six retired measurements
(`176–256|15–18%|216px|40\/216|18.5%|34px`).

**De-risking fact.** `tests/docs-index.test.mjs` also derives index names from `FEATURES.md`. Measured across
all 75 non-run docs: **zero are named only by `FEATURES.md`** — every doc it cites is also named by `README.md`,
`docs/README.md`, or a declared glob. So the trim cannot orphan a docs file, and `docs-index` cannot be what
breaks.

**What that leaves.** The trim is bounded below by five pinned blocks (≈3 paragraphs), and bounded above by
the 83% of prose that states a refusal. Between those two bounds the brief's 1,000-line target is not
reachable without either moving refusal clauses to the code/skill that fires them, or accepting that the
"inventory" is still a long document. `AGENTS.md:159` ("Feature inventory") states the update rule; it does not
state a size rule, so a size test would be new.

---

## 3. `AGENTS.md` — the cap exists; the pinned sentences fence the cut

The budget script and test are described in §0.2. What the brief does not account for is
**`tests/agents-ui-rules-index.test.mjs`**, which reads `AGENTS.md` and requires, inside `### UI vocabulary`:

- the heading itself (`"the rules belong in AGENTS.md, which is the instruction file sessions load"`);
- `!existsSync(DESIGN.md)` — a second design document is forbidden (one was written and deleted);
- **≥5** `| rule | test |` rows, each naming a `.test.mjs` that exists in `tests/`;
- every test named `card-*` and matching `/design|surface|hierarchy/` present in the table;
- the literal `Known debt`;
- the **live-measured counts**: `/text-\[11px\]` still\s+appears in (\d+) places/` compared against a fresh
  census of `components/` + `lib/`, and `and (\d+) raw `<button>` elements` likewise.

So the 541-word Code standards section cannot collapse to "load the skill" — its table and two measured counts
must survive, and the counts must stay true. That is one section the 62% cut cannot touch.

**Where the cut can come from, with homes that exist:** only Releases (344 words) has a verified destination —
`docs/release-incidents.md` exists with four narratives (`## A day of UI work is one minor release`,
`## The hand-edited release PR body (v0.57.0)`, ``## `verify` stuck in `action_required` ``, `## Squash subjects
that mistyped releases`). Transitions (420), Test value (242) and State honesty (195) are **rules with no docs
home**; cutting them without a home is the "fact destroyed" the brief itself names, and inventing three homes
is outside this card's stated scope. Design stage decides: shrink to a link where a home exists, keep the rest,
and set the ceiling to what the result measures.

---

## 4. `docs/` — the brief measured the guides; the sink is the run dumps

Top level is exactly 40 files / 69,878 words. The directory is **405 tracked files**:

| area | tracked files | md files | words |
|---|---|---|---|
| `docs/runs/` | **329** | 187 | **419,720** |
| `docs/audits/` | 34 | 34 | 50,634 |
| `docs/settled/` | 2 | 2 | 229 |
| top-level guides | 40 | 40 | 69,878 |

`docs/runs/` is 81% of tracked docs and 78% of all docs words, and it is **excluded by design** from the index
rule (`UNINDEXED_DIRS = ["runs/"]`, with its reason written in the test). So no doc rule will ever shrink it;
it is per-card execution evidence. The brief's non-goal "no `docs/` reorganisation" keeps it — recorded here so
the next reader does not re-measure and wonder why the biggest sink is untouchable.

Two incidental facts worth carrying forward: `docs/remaining-debt-audit.md` alone is **18,737 words** (27% of
top-level docs words), and its own index entry says the live census is `scripts/source-debt.json` +
`tests/debt-baseline.test.mjs`, "never a number restated there" — a 18.7k-word phase record behind a pointer to
a machine census. `docs/audits/` (34 files) is reachable only through the `audits/*.md` glob, which is honest
but means none of them is linked individually.

---

## 5. The dead files: four confirmed, and a fifth the brief did not list

Inbound references measured across the repo, excluding `node_modules`, `.git`, `docs/runs` and the file itself:

| file | words | inbound refs |
|---|---|---|
| `docs/rfc-ask-dispatcher.md` | 620 | **0** |
| `docs/rfc-bb-orchestration-leverage.md` | 924 | **0** |
| `docs/rfc-model-tier-hint.md` | 900 | **0** |
| `docs/rfc-review-gates-multiselect.md` | 842 | **0** |
| **total** | **3,286** | — (matches the brief exactly) |
| `docs/rfc-question-contracts.md` | **1,922** | **0** ← not in the brief |

`rfc-question-contracts.md` is genuinely unreferenced (its only hits are CHANGELOG commit subjects and
`lib/question-contracts.mjs`, a different thing), **but** its status line is a live claim worth reading before
deletion: *"Status: implemented for the contractable stages (P0–P3); `plan-gate` remains blocked by the upstream
conflict in §5."* Deletion is a decision for the design stage, not a fold-in with the other four.

The other four `rfc-*` files stay: `rfc-file-claims-progress` (1 ref), `rfc-file-claims-robustness` (1),
`rfc-worker-robustness` (5). Deletion of the four is safe against `docs-index` (§0.3).

---

## 6. `ARCHITECTURE.md` — creating it at the root fails a test before it has content

`tests/docs-index.test.mjs` closes with:

```js
const rootMarkdown = new Set(["README.md", "CHANGELOG.md", "FEATURES.md", "AGENTS.md"]);
// "the repository root carries only the contract markdown"
```

So item 3's first line of work is that set gaining `"ARCHITECTURE.md"` in the same commit, or a freshly created
file is red. Nothing else references `ARCHITECTURE.md`, and `docs/README.md` is the declared index — this
repo's own rule is *"an unlinked doc does not exist"*, so the creating commit carries a link (README, and the
`AGENTS.md` pointer that gives agents a reason to open it).

**The symbol check has two local precedents; invent nothing.** The shape already exists twice:

- `scripts/check-agents-budget.mjs` + `tests/agents-budget.test.mjs`: a script that measures a doc against a
  stamped ceiling, a test that asserts the stamp equals the measurement, and negative controls that prove the
  check can fail. Cost class: pure `node:fs`, in the pre-commit hook.
- `tests/agents-ui-rules-index.test.mjs`: a doc whose **stated count is re-measured from the checkout** on every
  run (`text-[11px]` sites, raw `<button>` count) — a sentence that cannot go stale unnoticed. That is the
  exact mechanism "a decision whose symbol no longer exists is flagged" needs, one level up.
- `scripts/check-source-budgets.mjs` + `scripts/budget-lineage.mjs` + `scripts/source-debt.json`: the waiver
  pattern, if the symbol check ever needs an allowlist.

So item 3 is one read-only script (parse each line's named symbol, test existence across `lib/`, `components/`,
`server/`, `tests/`, `scripts/`) plus one test, wired where `check-agents-budget.mjs` is wired. No dependency.

---

## 7. Invariants this card must preserve

- **A refusal shape is product behaviour.** The brief says it; the repo enforces the same idea for guards
  ("a guard with no door is a trap", `AGENTS.md`; `lib/completion.mjs:10-12`). Whatever the trim does, the
  *statement* of a refusal must survive somewhere a reader meets it.
- **A stated number must be measured, not remembered.** `agents-ui-rules-index.test.mjs` exists because a
  literal count ("first ~101, then 109") drifted. Any new doc rule that states a count inherits that pattern.
- **A test that only passes is not a test.** `contract-truth-gate.test.mjs` plants each withdrawn claim and
  asserts the matcher blocks — the precedent for the new `ARCHITECTURE.md` check, which must fail on a deleted
  symbol in its own test, not merely pass on the current tree.
- **The root carries four contract files.** Extending that set is a decision, made once, in `docs-index.test.mjs`.
- **`skills/` and `data/stelow` are synced, never hand-edited** (`AGENTS.md` "Owned vs vendored"). None of this
  card's files are in that set. `FEATURES.md`, `AGENTS.md`, `docs/`, `scripts/`, `tests/` are all owned.
- **`npm run quality:shape` covers source, not prose.** Neither `check-source-shape.mjs` nor
  `check-source-budgets.mjs` reads markdown; only `agents-budget` and `docs-index` guard prose. That is why
  doc rules need their own tests — a markdown file can cross any budget and shape stays green.
- **Never push to `master`; branch, then PR** (`AGENTS.md` Releases). This recon's finding is that a *PR* is
  also the only place the trim's user-visibility claim can be stated (§8).

---

## 8. Test seams — how each acceptance criterion can fail honestly

| acceptance criterion | honest seam | note |
|---|---|---|
| `AGENTS.md` ≤ 1,200 words, enforced | `scripts/agents-budget.json` ceiling lowered to the measured value; `tests/agents-budget.test.mjs` already asserts stamp == measurement and has a one-unit-below control | already built (§0.2); the gate is `test:source-budgets` + pre-commit |
| `ARCHITECTURE.md` decision loses its symbol → flagged | new `scripts/check-architecture-symbols.mjs` + a test that deletes a symbol in a fixture and asserts exit 1 | copy `check-agents-budget.mjs`'s structure and its negative-control test; `docs-index` root set must gain the filename |
| no refusal shape lost | the five pinned blocks in §2 **are** the executable diff: run `test:presets`, `test:settled-section`, `test:kanban-layout` before and after the trim | stronger than reading a diff; a cut that removes a pinned claim is red, not reviewed |
| `FEATURES.md` still satisfies its own rule (every feature has an entry) | new test or script that cross-checks the entry set against the code surfaces it names (the 132 bullets that already cite a path make this checkable) | the brief's "by the test that guards it" is unfillable for 229/244 (§0.1); the path is what exists |
| the four dead files are gone | `test:source-shape` (`docs-index`) stays green because `rfc-*.md` is a declared glob | measured: 0 orphans with globs, 42 without |

**Whether `FEATURES.md` is published** (the brief's first question, and a user-visible-change question):
- it is **not** in `package.json#files` (`dist, data, assets, skills, lib, components, hooks, server/, …`) — it is
  not shipped in the plugin package;
- it **is** linked from `README.md:60` and listed at `README.md:64` as *"internal feature inventory"* — so it is
  visible on the repo host and in the marketplace listing if that renders the README;
- no code reads it at runtime (`draftDoneComment` and the publication path do not reference it; the only
  non-test consumers are humans and the **tests** in §2).
Recorded verdict for the PR body: internal, not shipped, but publicly readable through the README — describe
the trim as a documentation change, not a product change, and cite the four files above as the evidence.

---

## 9. Workspace collision — live, not hypothetical

- 76 dirty files from another card (`card_*` bucket bulk/gallery/facet work), on a branch named for a third
  card's fix.
- **`FEATURES.md` is one of them** (`+42 / −4`): three new feature bullets for the Bucket bulk bar, facet strip
  and review rung are sitting uncommitted. The recon's largest target is being edited by another agent while
  this card runs.
- `origin/master` is **2 commits ahead, 3 behind**. A branch cut from `origin/master` avoids the other card's
  files; it does not avoid this checkout's dirt.

Recommendation for the design stage, not an action: cut the branch from `origin/master` in a fresh worktree,
and treat this checkout's `FEATURES.md` as read-only evidence.

---

## 10. Commands the stages will need

```bash
npm run lint                # oxlint + baseline (pre-commit)
npm run quality:shape       # source shape/budgets/boot cost + lint baseline
npm run typecheck           # ~35 s
npm test                    # CI gate, ~3 min

npm run test:source-shape   # docs-index + conflict markers + debt baseline  ← doc index rule
npm run test:source-budgets # agents-budget + budget lineage + test-script floor ← AGENTS.md cap
npm run test:presets        # contract-truth-gate + features-environment-contract ← FEATURES.md pins
npm run test:settled-section# settled-decisions-panel ← FEATURES.md template pin
npm run test:kanban-layout  # selection-metrics ← FEATURES.md measurement pin
npm run test:about          # capability-affordances ← host tool consumers / docs tier
```

Measurement one-liners used above (re-runnable, no dependencies):

```bash
wc -l -w FEATURES.md AGENTS.md docs/*.md
find docs -name '*.md' | wc -l   # 263; git ls-files docs | wc -l → 405
node scripts/check-agents-budget.mjs
```

---

## 11. Questions for the shape stage (asked, not answered)

1. **Which acceptance criterion yields — size or refusal coverage?** 83% of `FEATURES.md` prose states a
   refusal or a limit and only 6% of features cite a test; the 1,000-line target and "no refusal shape is
   lost" cannot both hold by deletion alone (§0.1). Either the boundary moves (refusals live in the code/skill
   that fires them, `FEATURES.md` names the owner), or the target moves.
2. **What is the inventory's third column, if not "the test that guards it"?** Measured: 54% of features name a
   path, 6% name a test. The honest column is the path/symbol — which is also the expiry trigger
   `ARCHITECTURE.md` needs — and it makes the "every feature has an entry" rule checkable against the repo.
3. **Which `AGENTS.md` sections can move at all?** Only Releases (344 words) has a verified docs home. Code
   standards (541) is test-pinned by `agents-ui-rules-index`; Transitions (420), Test value (242) and State
   honesty (195) have no home. Cutting them is either a new docs file (scope) or a fact destroyed.
4. **Is `rfc-question-contracts.md` dead or live?** Zero inbound refs, but its §5 claims `plan-gate` is still
   blocked upstream. Delete the four confirmed files now, and treat this one separately?
5. **Does the `ARCHITECTURE.md` symbol check belong in `test:source-shape`, the pre-commit hook, or its own
   band?** Three precedents exist; the hook is the only place a doc rule cannot be skipped by a CI-only run.
