---
stage: context
task: context-analysis
recipe: strategic-context
skill: stelow-product-multi-method-market-analysis
contract: stelow-multi-method-market-analysis-v1
workflow_id: card_b2kw5cjf
generated_at: 2026-12-09T23:29:00Z
workspace: /home/deploy/repos/bb-plugin-stelow
commit: c2387500 (branch fix/title-burst-spawn-why, 3 ahead / 2 behind origin/master)
variant: Variant 1 — General Deep Analysis, adapted in-domain
workspace_note: >
  Re-measured 2026-12-09 in this checkout, which is shared and dirty: 77 modified
  paths (setup's run saw 76, so it is moving), on a branch named for a third
  card's fix. `FEATURES.md` is one of the dirty files (`+42 / −4` from another
  card). Every count below is of the working tree at `c2387500`, not of
  `origin/master`; a branch cut for the fix must start from `origin/master` and
  re-measure before quoting a number.
scope_note: >
  This card has no external market: it is a documentation-economy refactor inside
  one public plugin. Variant 2 (Weekly Intelligence Canvas) is inapplicable — its
  announcements, partnerships, funding and regulatory sections would be invented.
  Variant 1's four methodologies and three horizons are therefore applied to the
  life of one capability, "a document that makes a promise", using the artefacts
  this repository actually keeps: `file:line`, tests, gates, commits. No
  competitor, market size, statistic or user metric is asserted; the checkout
  carries no telemetry to assert one from.
---

# Context analysis — three sinks, one rule that eats itself

Intent `refactor` · Appetite `Lean` · Review `Auto` (no human gates) · productType
`software` · uiScope `true` · Workspace `bb-plugin-stelow` at `c2387500`.

The request, abridged:

> The repo carries three documentation sinks whose volume is out of proportion to the
> job they do. Cut the sinks, not the files. `FEATURES.md` becomes an inventory: one row
> per feature, the behaviour and **the test that guards it**, ~1,000 lines. `AGENTS.md`
> keeps rules only, ≤1,200 words, enforced by a test. `ARCHITECTURE.md` is created, one
> line per consequential decision, "We do X, not Y, because Z", each line naming the
> symbol that makes it expire. Delete four dead RFCs by hand — and **do not** build an
> automatic unlinked-doc rule. One PR, before/after counts, no refusal shape lost.

## 0. The finding that reorganizes the question

The brief is one sentence of arithmetic away from being two incompatible briefs. Its
rule is "delete prose that no test guards", with an exception for passages that state a
refusal. Measured over this tree, the exception is the file:

| property of `FEATURES.md`'s feature bullets | count | share |
|---|---|---|
| feature bullets | 242 | — |
| state a refusal or a limit (`refused`, `never`, `cannot`, `deliberately`, `silent`, `only the`, `must not`…) | **195** | **81%** |
| name a path or symbol (`lib/…`, `components/…`, `server/…`, `scripts/…`, `tests/…`) | 127 | 52% |
| cite a test file | **14** | **6%** |
| words inside refusal-bearing bullets | **52,272** | **94%** of all bullet prose (55,766) |

So "no test guards" covers 94% of the words, and the refusal exception rescues 81% of the
bullets carrying 94% of them. **The exception swallows the rule**, and the surviving
document is not ~1,000 lines; it is today's file minus the 6% that cite a test.

Two further findings change what this card is:

**(b) Most of the machinery the brief asks for already exists.** `AGENTS.md`'s cap is a
stamped ratchet in `scripts/agents-budget.json` (334 lines / 3,190 words) wired into
`test:source-budgets` and the pre-commit hook, with two negative controls
(`tests/agents-budget.test.mjs:53` "a ceiling one unit below the live file fails";
`:65` "the stamped budget equals the live measurement"). The unlinked-doc rule the brief
says **not** to build is already built and green: `tests/docs-index.test.mjs` derives
index names from `docs/README.md`, `README.md` and `FEATURES.md`, honours four declared
globs (`rfc-*.md`, `audits/*.md`, `settled/*.md`, `docs/*.md`), and excludes `runs/` by
design (`:53`). Item 4 therefore needs no other change, and items 2 and 3 are a shrink
plus one script — not a documentation programme.

**(c) The number that looks like the sink is not the sink.** `docs/` top level is
40 markdown files / 69,878 words. The tracked tree is 263 markdown / 540,489 words, and
`docs/runs/` alone is 187 files / 419,720 words — 78% of docs words, generated per card,
excluded from every rule by design. The authored guide surface the brief measured is
**13%** of what a reader would call "docs", and the brief's non-goal ("no docs/
reorganisation") puts the largest sink out of scope. That is a legitimate choice; it is
also the reason a `docs/` reduction claim would be misleading in the PR body.

## Summary

- **The card is not a trim, it is a redefinition.** 94% of `FEATURES.md`'s prose is
  refusal-shaped, 6% of its features cite a test. The honest third column is the
  **owner (path/symbol)**, not the test — and that is the same column `ARCHITECTURE.md`
  needs for its expiry trigger.
- **Two of the four items are already enforced.** `AGENTS.md`'s cap is a ratchet with
  negative controls; the docs index rule exists, has globs, and is green. The work is
  shrink-to-match and one new checker, not new machinery.
- **The four dead RFCs die free.** Zero inbound references across the repo, and the
  `rfc-*.md` glob keeps `docs-index` green with them gone (measured: 0 documents are
  named *only* by `FEATURES.md`, so the trim cannot orphan a docs file either). The
  fifth unreferenced RFC, `rfc-question-contracts.md`, carries a live claim and is a
  separate decision.
- **Publication status decides the PR wording, not the plan.** `FEATURES.md` is not in
  `package.json#files`, is linked from `README.md:60`/`:64` as "internal feature
  inventory", and is read by no runtime code (the four source hits are comments). Public
  repo, unshipped artifact: a documentation change, stated as one.
- **Sequencing is the whole risk control.** The checkout is shared and dirty, and
  `FEATURES.md` is currently another card's edit. Cut from `origin/master` in a fresh
  worktree; land the two small checks and the four deletions before the large edit.
- **Which criterion should yield: the size target, not the refusal coverage.** The brief
  cannot have both by deletion alone (§0, §7.1). A measured ratchet — the repo's own
  idiom — makes "never grows again" true without a number nobody can hit.

## 1. Method and adaptation

Variant 1 asks for PESTLE, Foresight, Delphi and Wardley across three horizons. Applied
in-domain:

- **The market** is the repository's documentation economy: the documents, the readers
  who pay attention to them, and the gates that price their statements.
- **The buyers** are three, with different currencies:
  | buyer | what it reads | what it pays |
  |---|---|---|
  | an agent session | `AGENTS.md`, prepended every turn | tokens, every turn, forever |
  | a human | `README.md` → `FEATURES.md` → one guide | attention, once, at need |
  | CI | `FEATURES.md`, `AGENTS.md`, the docs index | seconds (all doc checks are pure `node:fs`) |
- **The evidence** is `file:line`, gate names, test assertions and measured counts. No
  telemetry exists in this checkout (`rg -l telemetry components/ lib/` finds card-claim
  parsing, not analytics), so no usage claim is made.
- **The three horizons** are the document's life, not a calendar: how the sinks got here
  (recent past), what the card meets today (current), and what a documentation surface
  that asserts itself looks like (future, held loosely).

## 2. PESTLE — the six constraint families that actually bind

**Political — governance is the tightest constraint, and it is one person.**
`AGENTS.md:163` makes an undocumented feature non-existent ("a feature without an entry
does not exist") and `:172` makes an unlinked doc non-existent. The root markdown set is
a closed literal in a test — `tests/docs-index.test.mjs:19`,
`new Set(["README.md","CHANGELOG.md","FEATURES.md","AGENTS.md"])`, commented "the
repository root carries only the contract markdown". Releases are PR-driven
(`AGENTS.md:288`); the marketplace tracks a recorded version range, so no doc edit moves
an entitlement. Consequence: every one of the four items is the owner's decision, and any
new doc rule becomes constitutional the moment it has a test — including a cap that is
wrong.

**Economic — the cost is per-turn attention, and it is largest where it is least read.**
`AGENTS.md` is 3,190 words (≈4k tokens) prepended to every session in this repo; the repo
already stamps it (`scripts/agents-budget.json`). `FEATURES.md` is 56,601 words (≈75k
tokens) — a document larger than one comfortable read, whose average bullet is 230 words
and 94% of whose words are refusals. Every feature change is also a doc change, by rule
(`AGENTS.md:163-166`). `CHANGELOG.md` (4,901 lines / 29,087 words) and `docs/runs/`
(419,720 words) are large and legitimate because a machine writes them and nobody reads
them linearly; the cost there is disk, not attention.

**Social — the doc's own framing contradicts the brief's.** `README.md:64` calls
`FEATURES.md` an "internal feature inventory"; the brief calls it job-grouped prose. An
inventory is a lookup; an argument is a read. Both framings coexist today because
nothing forces the choice, and the tension is visible in the numbers: 242 bullets, 14
test citations, 127 path citations. Practitioners have already voted on five documents —
`docs/rfc-*.md` files with zero inbound references (§7.4). The anxiety the brief names
("it anchors the next agent") is real and measurable in this repo's own idiom: a stated
number that is not re-measured drifts, which is why
`tests/agents-ui-rules-index.test.mjs:128` re-censors `text-[11px]` sites and raw
`<button>` counts on every run.

**Technological — enforcement exists, but only where someone wrote a test.** The gates:
`tests/docs-index.test.mjs` (index reachability, root set, `runs/` exemption),
`tests/agents-budget.test.mjs` + `scripts/check-agents-budget.mjs` (cap as ratchet, two
negative controls, hooked pre-commit and in `test:source-budgets`),
`tests/agents-ui-rules-index.test.mjs` (the UI rule table and its live counts),
`tests/contract-truth-gate.test.mjs` (withdrawn claims must be unstatable), and the four
`FEATURES.md` contract tests (§7.1). CI runs `typecheck`, `quality:shape` and `npm test`
(`.github/workflows/ci.yml:20-24`). The gap is precise: `quality:shape` and
`check-source-budgets.mjs` read source, not markdown, so **a markdown file can cross any
budget with shape green** unless a doc test owns it. A doc rule without a test is a
preference; a doc rule with a test is a gate. That is the whole mechanism available.

**Legal — publication shapes the claim, not the work.** The repository is public
(`github.com/calionauta/bb-plugin-stelow`). `FEATURES.md` is linked from `README.md:60`
("full surface in FEATURES.md") and listed at `:64`, so it is publicly readable; it is
**not** in `package.json#files` (`dist, data, assets, skills, lib, components, hooks,
server/, scripts/postbuild.mjs, server.ts, app.tsx, components.json, tsconfig.json`), so
it is not shipped in the installable artifact, and no runtime code reads it (the four
source hits — `lib/card-claims.mjs:47`, `lib/inbox-order-state.mjs:11`,
`components/dashboard/build-status-pills.tsx:140`,
`components/creation/composer-environment-seed.ts:18` — are comments). The trim is a
user-visible **documentation** change to a public repo, not a product change; the PR body
must say exactly that, with these three facts as evidence.

**Environmental — the workspace is the schedule risk.** 77 modified paths, 3 ahead / 2
behind `origin/master`, on a branch named for a different fix. `FEATURES.md` is dirty
from another card, so the card's largest target is being edited while this analysis runs.
`docs/runs/` grows per card (329 tracked files) and is exempt from the index rule by
design, so no rule will ever shrink it. This is the "shared checkout" hazard
`AGENTS.md`'s Don'ts warn about, measured rather than feared: a branch cut from
`origin/master` in a fresh worktree is the only clean surface, and every number must be
re-measured there.

## 3. Foresight — signals, and what each one implies here

| signal | strength | implication for this card |
|---|---|---|
| Four declared globs (`rfc-*.md`, `audits/*.md`, `settled/*.md`, `docs/*.md`) make dead docs invisible to CI; measured 0 orphans with them, 42 without | strong | Deleting the four RFCs is free and *silent*. No gate will ever tell you a doc is dead — so the brief's non-goal (no automatic rule) is correct, and deletion is a human judgement with a permanent maintenance cost. |
| The `AGENTS.md` budget is a ratchet with a one-unit-below negative control (`tests/agents-budget.test.mjs:53`, `:65`) | strong | Item 2 is not "add a test": it is one edit to `scripts/agents-budget.json` **in the same commit** as the shrink, or the ratchet fails red. The machine forbids a stale stamp, which is exactly the property the brief wanted to buy. |
| The root contract set is a literal `Set` in `tests/docs-index.test.mjs:19` | strong | Creating `ARCHITECTURE.md` fails the suite before the file has content. The creating commit must grow the set and add a link (an unlinked doc does not exist). Order is not cosmetic; it is the gate. |
| 242 feature bullets, 14 test citations — documented behaviour outruns verification ~17:1 | weak (structural, not news) | A promise with nothing behind it is the documentation analogue of a phantom wait: it reads as state and asserts nothing. The path column (127) is the half that is already checkable. |
| `docs/runs/` is 78% of docs words and grows per card, exempt from every rule | weak today, strong in a year | The authored-guide argument is about 13% of the docs surface. Any "docs shrank" claim must say which 13%, or it will be read as a claim about all of it. |
| Every recent gate was added at the *top* of a sink (budget, index, counts, truth) and nothing shrank | weak | The repo's historical move is to fence growth, not to cut sediment. That predicts how a shrink will be received: a ratchet will be maintained, a one-time cut will be forgotten — and then re-grown. |

Reading the signals together: the mechanism this card needs is not new machinery but
**more instances of the same three patterns** — a stamped measurement, a glob that
declares what is tolerated, and a negative control that proves the check can fail. The
invention budget should be near zero.

## 4. Delphi — where this repository's practitioners already agree, and where they do not

The "panel" here is the record this repo keeps about itself: its stated rules, its tests,
and the incidents it wrote down. Consensus is unusually strong because it is executable.

**Agreement (stated, and enforced or repeatedly re-measured):**

- *A refusal is the behaviour a person meets.* `AGENTS.md:118` — "a guard with no door is
  a trap, not a safety"; `lib/completion.mjs` states the same idea for card guards.
- *A test that only passes is not a test.* `tests/contract-truth-gate.test.mjs:4` exists
  to catch a document that "still describes the pre-control product"; it plants retired
  claims and asserts the matcher blocks them.
- *A stated number must be re-measured.* `tests/agents-ui-rules-index.test.mjs` re-censors
  counts on every run because a literal count drifted ("first ~101, then 109").
- *A document must be reachable.* `tests/docs-index.test.mjs`; `AGENTS.md:172` — "an
  unlinked doc does not exist either".
- *A feature must have an entry.* `AGENTS.md:163`; the same rule the brief re-asserts as
  an acceptance criterion.
- *Owned vs vendored is explicit.* `AGENTS.md:86`; `skills/` and `data/stelow` are synced,
  so a doc rule that touched them would be overwritten. Nothing in this card does.

**The disagreement that decides the card.** The brief says delete unguarded prose and
exempt refusals; this repo's own State-honesty section says the refusal statement is what
the person meets when the guard fires. With 81% of bullets carrying a refusal and 6%
citing a test, the two rules cannot both be honoured by deletion. A practitioner panel
reading this repo's record would not resolve it by taste; it would resolve it the way
`contract-truth-gate` does — **by asking where the statement can be checked**. Where a
test pins the prose (five blocks, §7.1), the prose is a machine-checked assertion and must
survive verbatim. Where nothing pins it, the statement is a reminder, and a reminder is
cheaper and truer next to the code that fires it, with the inventory naming that code.

**Where the panel is genuinely split.** Three positions are defensible for the inventory's
third column, and the record does not choose:

| column | fillable today | what it asserts when empty |
|---|---|---|
| the test that guards it | 14/242 (6%) | "unguarded" — false for guards that are a DB CHECK, a type, a refusal in `lib/`, or the host |
| the owner (path/symbol) | 127/242 (52%) | "this behaviour lives here" — checkable, and the same token `ARCHITECTURE.md` needs |
| the reader's job (JTBD) | 0/242 | nothing checkable; a rewrite of the whole document |

An empty test cell *asserts* a defect. An empty owner cell is a gap to fill. That
asymmetry, not style, is why the owner column is the only one that can be adopted without
lying.

## 5. Wardley — where "a document that asserts itself" sits

```
EVOLUTION →
                    Genesis        Custom        Product      Commodity
an agent opens  ─────────────────────────────────────────────────●  AGENTS.md
  AGENTS.md        │                                              (budgeted, hooked,
      │            │                                               stamped = measured)
      ├─ a rule ──────────────────────────────────────────────────●  staged tests
      │            │
      ├─ ARCHITECTURE.md           ●  symbol check
      │      │     │                  (built here, first time;
      │      │     │                   two local precedents)
      │      └─ named symbol ─────────────────────────────────────●  a source file exists
      │            │
      └─ FEATURES.md          ●  56k-word narrative
             │     │              (custom, reads as product)
             │     └─ test refs ──────────────────────────────────●  pinned bands
             │     │
             └─ docs/runs ────────────────────────────────────────●  generated per card
```

**Reading.** The top and bottom of the chain are already commoditised: the budget is a
script with negative controls, the index is a script with globs, the run dumps are
generated. The mid-chain is where this card spends its effort: `FEATURES.md` as narrative
is custom work pretending to be a product (it has the *shape* of a lookup and the *cost*
of an essay), and `ARCHITECTURE.md`'s symbol check does not exist anywhere yet.

**What moves.** A statement that a machine checks moves right (product); a statement only
a human reads stays left (custom) and should therefore be small. The card's three
sub-items are three such moves: `AGENTS.md`'s cap is already right; `FEATURES.md`'s rows
move right only if they name something the repo can resolve; the decision lines in
`ARCHITECTURE.md` move right the moment the named symbol is checked. The refusal prose is
the interesting case: it should **not** move right by being machine-checked verbatim (the
words would ossify); it moves right by moving *to the code that fires it*, where the guard
and the sentence share a home.

**What stays put, deliberately.** `docs/runs/` is commodity output and should not evolve
toward product; the brief's non-goal is right. The risk is the opposite one: treating its
78% share as evidence that docs are fine.

## 6. Three horizons

### 6.1 Recent past (≈ one year, the life of these gates)

The direction of travel is one-way: the repo added checks at the top of each sink and
shrank nothing. `tests/docs-index.test.mjs` (root set, four globs, `runs/` exemption),
`tests/agents-budget.test.mjs` + `scripts/check-agents-budget.mjs` (stamp = measurement,
one-unit control), `scripts/source-debt.json` + `tests/debt-baseline.test.mjs` (the live
census that `docs/remaining-debt-audit.md` — 18,737 words — points at instead of restating),
and the `FEATURES.md` contract tests all date from this period. `CHANGELOG.md` (4,901
lines) is the ledger of it; `docs/runs/` (329 files) is the sediment. Zero of these
mechanisms ever removed a word. That is the past's lesson, and it is why the brief's
strongest idea is the one it treats as secondary: **a cap that is checked**.

### 6.2 Current trends (today → one year)

The card meets a repo where the fences exist and the sediment does not shrink. Three
currents are visible in the measurements:

1. **Documentation is being converted into assertions, one pinned block at a time.**
   Five `FEATURES.md` blocks are read by three test files (§7.1). The conversion works; it
   is slow, and it is the only kind of prose that has ever resisted drift here.
2. **The inventory's centre of gravity is the owner, not the test.** 127 bullets already
   name a path; 14 name a test. Whatever the design stage chooses, the file's own
   practice points at paths.
3. **The generated surface is growing faster than the authored one.** `docs/runs/` is 78%
   of docs words and grows every card, exempt by design. Any future "docs are too big"
   claim will be about the generated 78% unless it says otherwise.

### 6.3 Future predictions (next five years, held loosely)

- **Documents that fail when they lie** (high confidence): the symbol check generalises to
  "every named path exists, every stated count is re-measured". The repo already does this
  twice — this is the third instance, not a new idea.
- **Inventories generated from code surfaces** (medium): with 52% of bullets naming a
  path, a checker can assert "every exported handler has an entry". That converts the
  brief's unmeetable acceptance criterion into a buildable one.
- **A retention decision for `docs/runs/`** (medium, outside this card): 419,720 words of
  per-card evidence, exempt from the index rule. Today's exemption is a decision with an
  expiry; five years of it is a different problem.
- **The agent becomes the primary reader** (high, and double-edged): a smaller
  `AGENTS.md` is cheaper every turn, but a document that states fewer things is also a
  document an agent cannot be held to. The failure mode to watch is a rule deleted for
  size, not for falsity.

**What would falsify this reading:** the symbol check producing mostly rename noise
(waived within a month); a trimmed `FEATURES.md` losing a refusal that no test pins and
the loss surfacing as a support question rather than a red build; or the cap being met by
deleting a rule that a later incident proves was load-bearing.

## 7. The brief's four items, assessed against the tree

| item | what exists already | what is actually missing | cost class | decision it forces |
|---|---|---|---|---|
| 1. `FEATURES.md` → inventory, ~1,000 lines | 242 bullets; 5 pinned blocks (§7.1); 14 test citations; 127 path citations | a shape both honest and small; a column that is not empty for 94% of rows | the whole card | size target or refusal coverage yields — not both (§0) |
| 2. `AGENTS.md` ≤ 1,200 words, tested | cap as ratchet + 2 negative controls, hooked; 17 sections measured | words moved out, and one home that exists | low machine, high judgement | which sections may move; a rule with no home is a deleted rule |
| 3. `ARCHITECTURE.md`, one line per decision | root set literal; two local precedents for a re-measured check | the file, the root-set line, one script + one test | small | the symbol must be resolvable by a cheap rule, or the check cannot be honest |
| 4. four dead RFCs, by hand | 0 inbound refs; `rfc-*.md` glob keeps the index green | nothing | trivial | the fifth unreferenced RFC is a separate decision, not cleanup |

### 7.1 `FEATURES.md` — the trim is bounded below by tests, and the bound is small

Four test files read it as a contract and will fail on a careless cut:
`tests/features-environment-contract.test.mjs` (the `Two known limits` paragraph at
`FEATURES.md:2717` and, within 700 characters, all four of provider/model/reasoning
level/permission mode; `silent`, `protected`, `prefill|seed`, `change it|still change`),
`tests/contract-truth-gate.test.mjs` (the picker sentence at `FEATURES.md:2723` must be
present; three retired claims must be absent), `tests/settled-decisions-panel.test.mjs`
(the literal `**Settled decisions on a build card.**` at `FEATURES.md:316`, its fence and
its field list), `tests/selection-metrics.test.mjs` (must contain
`scripts/selection-metrics.mjs`, must not restate six retired measurements). Those five
blocks are the executable definition of "no refusal shape is lost" — stronger than a
diff read by a human, which is what the brief asks for.

The trim is bounded above by the 94% of words that are refusal prose. Between a small
floor and a large ceiling, the 1,000-line target is not reachable by deletion alone; it
is reachable by moving refusal statements to the code that fires them and leaving a row
that names that code. That is a design decision, and it costs more than deletion.

### 7.2 `AGENTS.md` — the cap exists; the pinning is the constraint

Measured sections, largest first: Code standards 541 (`AGENTS.md:187`), Transitions 420
(`:110`), Don'ts 348 (`:48`), Releases 344 (`:288`), Test value 242 (`:238`), State
honesty 195 (`:266`), Feature inventory 162, Commands 146, Source shape 137, Gates 117,
Edit discipline 107, Owned vs vendored 84, Skills sync 66, Stack 65, Upstream blueprint
63, Commits 48, Frozen 0.3 27. Reaching 1,200 means cutting ~1,990 words (62%).

Only Releases has a verified destination: `docs/release-incidents.md` (337 words, four
narratives — "A day of UI work is one minor release", "The hand-edited release PR body",
"`verify` stuck in `action_required`", "Squash subjects that mistyped releases"). Code
standards cannot collapse to "load the skill": `tests/agents-ui-rules-index.test.mjs`
requires the heading, the `| rule | test |` table, ≥5 rows naming existing tests, the
literal `Known debt`, and two live-measured counts. Transitions, Test value and State
honesty are rules with no docs home; cutting them without one is the "fact destroyed" the
brief itself names.

### 7.3 `ARCHITECTURE.md` — create it, but the root set grows first

`tests/docs-index.test.mjs:19` is a closed literal set; a new root markdown file is red
until it is added. Two precedents exist for the checker: `check-agents-budget.mjs` +
`tests/agents-budget.test.mjs` (a stamped measurement, a test that the stamp equals the
live value, a negative control), and `tests/agents-ui-rules-index.test.mjs` (a prose
sentence re-measured from the checkout on every run). The symbol check should copy the
first, with the second's honesty: a fixture decision naming a symbol that does not exist
must exit non-zero in its own test.

The format's one real constraint: "names the symbol or path it constrains" only works if
the name is resolvable by a cheap rule — a backticked path or identifier. A prose symbol
("the preset dialog") is not a check. That is a writing constraint the design stage must
state, or the check becomes a linter for wishes.

### 7.4 The dead files — four die free, the fifth is a claim

Measured inbound references, excluding the file itself, `docs/runs`, `CHANGELOG.md` and
`node_modules`: `rfc-ask-dispatcher.md` 0 (620 words), `rfc-bb-orchestration-leverage.md`
0 (924), `rfc-model-tier-hint.md` 0 (900), `rfc-review-gates-multiselect.md` 0 (842) —
3,286 words, matching the brief. `rfc-question-contracts.md` (1,922 words) is also
unreferenced, but its status line claims the contract work is "implemented for the
contractable stages (P0–P3); `plan-gate` remains blocked by the upstream conflict in §5".
Deleting that is deleting a live status claim, not cleaning a dead file; it needs its own
decision. The other `rfc-*` files stay: `rfc-file-claims-progress` (1 ref),
`rfc-file-claims-robustness` (1), `rfc-worker-robustness` (5).

## 8. Recommendation

Sequenced; the order is the risk control, not a preference.

1. **Start a fresh worktree from `origin/master`** (`git worktree add ../stelow-doc-sinks
   origin/master -b cut-doc-sinks`) and re-measure there. This checkout is 77 files dirty
   and `FEATURES.md` is another card's edit; a trim built on it would take that card's
   work hostage or lose it.
2. **Land the two small checks first (items 2 and 3), then the four deletions.** They are
   independent of the `FEATURES.md` decision and prove the gates before the large edit
   meets them.
3. **Item 2, honestly sized:** move the Releases narratives to one line plus a link into
   `docs/release-incidents.md`; cut narration, not rules; lower
   `scripts/agents-budget.json` to the measured result **in the same commit** (the
   ratchet fails a stale stamp). If 1,200 cannot be reached without deleting a rule that
   has no home, the cap is what is wrong — not the rule. State the measured budget in the
   PR body.
4. **Item 3, with the root set:** add `"ARCHITECTURE.md"` to `tests/docs-index.test.mjs:19`,
   link it from `README.md` and from `AGENTS.md`, write one line per decision, and add
   `scripts/check-architecture-symbols.mjs` + a test whose fixture names a symbol that
   does not exist and asserts exit 1. Wire it where `check-agents-budget.mjs` is wired
   (`test:source-budgets` and the pre-commit hook). No dependency; `node:fs` only.
5. **Item 1, redefined rather than abandoned:** make the row
   `behaviour | owner (path/symbol) | guard (the test where one exists; otherwise the
   kind of guard — DB CHECK, type, refusal in `lib/`, host)`. The owner column is 52%
   fillable today; the test column would assert "unguarded" about 229 features that are
   not. Keep every pinned block and every refusal whose firing site is not already stated
   elsewhere; move the rest next to the code that fires it and name that code in the row.
6. **Replace the size target with a ratchet.** Stamp the post-trim measurement and add the
   one-unit-below control, copying `tests/agents-budget.test.mjs`. A number nobody can hit
   becomes a number that monitors itself, which is the only doc budget this repo has ever
   kept. If the design stage insists on 1,000 lines, the same ordnance is available:
   enforce it, and accept that refusal rows shrink to their symbols.
7. **Prove "no refusal lost" by running, not reading:** `npm run test:presets`,
   `test:settled-section`, `test:kanban-layout` before and after; then, for every removed
   refusal-shaped sentence, grep the surviving tree for its firing site. A removed
   sentence with no home is a destroyed fact, and it is the one failure the gates cannot
   see.
8. **PR body:** before/after `wc -l`/`wc -w` per file; the publication facts
   (not in `package.json#files`; linked at `README.md:60`/`:64` as "internal feature
   inventory"; no runtime reader; public repo) so the change is described as
   documentation, not product; and the four dead files listed with their zero-reference
   evidence.
9. **Branch and PR, never `master`.** Type `docs:`/`refactor:` under this repo's rule —
   neither bumps a version, which is correct for prose.

## 9. Risks, and what would change this recommendation

- **A refusal survives nowhere.** 94% of the prose is refusal-shaped; deletion is easy and
  lossy. *Disconfirmer:* for every removed refusal sentence, the firing site must exist in
  code or a test. Any sentence with no home means the trim destroyed a fact.
- **The empty test column lies.** It asserts "unguarded" for guards that are a DB CHECK, a
  type, a `lib/` refusal, or the host. *Disconfirmer:* sample ten path-citing bullets and
  find each guard; if more than two have neither test nor visible guard, the column is a
  fiction.
- **1,200 words is unreachable without deleting a rule.** Only Releases (344) has a home.
  *Disconfirmer:* measure after moving Releases alone; if the result is still above ~1,500,
  the remaining cut is rules, and the cap must move instead.
- **The symbol check becomes rename noise.** *Disconfirmer:* run it against five candidate
  decision lines before writing the file; if more than ~20% of named symbols do not
  resolve, the format needs a resolvable-token convention first.
- **The dirty checkout poisons the result.** 77 modified paths, another card in
  `FEATURES.md`. *Disconfirmer:* `git status --porcelain` on the new worktree shows clean
  before the first edit; the PR's diff touches only this card's files.
- **"Docs shrank" is claimed for the wrong 78%.** *Disconfirmer:* the PR states the four
  file counts and nothing about `docs/runs/`; the brief's non-goal holds.

## 10. What this analysis did not do

- **No test or typecheck run.** `npm test` (~3 min) and `typecheck` (~35 s) are CI gates;
  the gates were read, not executed, and no green is claimed.
- **No repository edit.** This artifact is the only file written; `state.md`, gates and
  completion state were untouched.
- **No decision on the `FEATURES.md` shape.** The arithmetic and the options are stated;
  the choice between "smaller with owners" and "longer with refusals" belongs to design.
- **No external research.** No market, competitor or benchmark claim is made, so the
  Evidence Policy is satisfied vacuously rather than silently.
- **No docs reorganisation, filename migration, ADR process or CHANGELOG surgery.** The
  brief's non-goals are respected, including the one that keeps the largest sink
  (`docs/runs/`, 78% of docs words) out of scope.
- **No reconciliation with `origin/master`.** Every number is of this dirty tree at
  `c2387500`; the branch cut for the fix must re-measure before quoting one.

## Evidence index

| claim | evidence |
|---|---|
| `FEATURES.md` is 4,946 lines / 56,601 words, 13 `##`, 242 feature bullets | `wc -l -w FEATURES.md`; `grep -c '^- \*\*'` |
| 195/242 bullets (81%) carry a refusal/limit; 52,272 words (94%) | regex over `^- **` bullet bodies |
| 14/242 (6%) cite a test; 127/242 (52%) cite a path | `rg -o 'tests/…test\.mjs'`, path regex |
| `AGENTS.md` is 334 lines / 3,190 words, stamped exactly | `scripts/agents-budget.json`; `tests/agents-budget.test.mjs:48,53,65` |
| the cap is a ratchet with two negative controls | same, lines 53 and 65 |
| root contract set is four literal names | `tests/docs-index.test.mjs:19` |
| index globs: `rfc-*.md`, `audits/*.md`, `settled/*.md`, `docs/*.md`; `runs/` exempt | `docs/README.md:93`; `tests/docs-index.test.mjs:28,53` |
| 0 docs files are named only by `FEATURES.md` | re-derived `indexedMarkdown()` over the 263 tracked docs |
| five pinned `FEATURES.md` blocks | `FEATURES.md:316, 2717, 2723`; the four contract test files |
| docs top level 40 md / 69,878 words; tree 263 md / 540,489; `runs/` 187 md / 419,720 | `wc`, `git ls-files` |
| `FEATURES.md` not shipped, publicly linked, no runtime reader | `package.json#files`; `README.md:60,64`; four comment-only source hits |
| four dead RFCs: 0 refs, 3,286 words; fifth (`rfc-question-contracts`) 0 refs, live claim | `rg -l` excluding self, `runs/`, CHANGELOG; file §5 |
| `AGENTS.md` section words: 541 / 420 / 348 / 344 / 242 / 195 | measured per `##` section |
| Releases' home exists | `docs/release-incidents.md` (337 words, four headings) |
| CI runs typecheck, quality:shape, npm test | `.github/workflows/ci.yml:20-24` |
| next stage from `context` on this route | `stelow next --json` → `forward: ["planning"]` |
| workspace: 77 dirty, 3 ahead / 2 behind | `git status --porcelain \| wc -l`; `git rev-list --left-right --count` |

## Hand-off (workflow mode)

```
stage          : context
description    : Strategic context. Market analysis, JTBD, domain detection. Gated by `context:5` (quality/review mode): experimental+Auto skips; experimental otherwise reduced ask. See the context stage, section 5.
status         : done
artifacts      : .stelow/2026-12-09/sw-card_b2kw5cjf/runs/exec_2k9vh0a1/strategic/context-analysis.md
next-candidate : planning
gate           : none
rework-on      : setup
```
