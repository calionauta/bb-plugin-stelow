# Evolutionary analysis — Slice A: a deduplicated active-decision view

> **Card:** `card_g89gtmwt` — Items 1+2. Done when the current decision set is visible *and* a superseded decision is provably absent.
> **Lens:** evolutionary principles only — stepping-stones, novelty search, exaptation, enabling vs terminal capabilities, gene flow, premature convergence.
> **Evidence:** repo facts re-measured in this checkout. Prior analysis on disk read and extended, not restated.

---

## 1. Evolutionary diagnosis: this card as scoped is a terminal capability over an empty population

The first move of this lens is to ask what *kind* of thing the card builds, because that
determines every later recommendation.

A **terminal capability** answers exactly one question for exactly one consumer. An
**enabling capability** produces a primitive that a second, unplanned thing can be built
on. The skill is explicit that enabling capabilities are the high-value stepping-stones
(`SKILL.md:206-220`), and explicit that "survival is not always the goal" — some features
should become stepping-stones for something else, or disappear (`SKILL.md:273-290`).

Measured against that test, Slice A as written is **terminal**. "A deduplicated
active-decision view for this repo" has one question, one consumer (the maintainer), one
surface (a panel), and no second thing it makes possible. The prior analysis ranked it
honestly but never named the *kind*, which is why its top recommendation (a committed
decision record, opportunity-mapping §A.1) keeps being justified by data volume rather
than by reuse.

The second half of the diagnosis is worse and is the finding I most want to carry into
`shape`:

**A panel over an empty corpus cannot distinguish "correct" from "empty", and empty
passes.**

The corpus holds 11 committed `docs/runs/<card>/` directories, 1 non-manifest file, and
**0 rows** from `parseBundleManifest` (`lib/run-bundle.mjs:38`) across all 11 — including
`card_1fgz8lge`'s single populated row, whose SHA cell is `—` where the parser at
`lib/run-bundle.mjs:41` demands a backticked `` `[0-9a-f]{8}` ``. So the shipped view's
first real state is *zero rows*. Zero rows satisfies every conceivable "is the current
decision set visible?" check, and satisfies the absence clause too — vacuously, for the
wrong reason.

This repo has already ruled on this exact shape. `lib/spec-scope-reader.mjs:235-262`
(`plannedTaskGhosts`) was written after shipping 33 done beside 19 phantom pendings under
a *"12/12 scopes complete"* heading, and its comment is the law: *"a check that cannot
fail is worse than no check, because it reports safety it does not provide."* The prior
analysis applies this to a filter-based absence proof (H2) and it is right, but it applies
it one level too high. **The panel itself is the check that cannot fail.** Not the filter
inside it — the whole component, in its only reachable state.

Evolutionarily this is the definition of a local optimum trap: the view is *reachable*, it
*renders*, it *looks finished*, and it carries zero bits of the information it was built
to carry. The cheapest fix is not a design change; it is a **population**. A committed
fixture corpus containing at least one superseded decision makes the panel's absence claim
falsifiable on day one, and costs one directory.

### 1a. Where four of the six forces have no referent here

The skill's catalog lists six forces (`references/forces-catalog.md`). Stating plainly
which ones are inert is part of the analysis, not a shortfall in it:

| Force | Refers to here? | Why |
|---|---|---|
| Selection pressure | **weakly** | No revenue, no adoption. The only pressure is maintainer attention — and it is already saturated: `lib/` holds **253** `.mjs` modules. |
| Mutation | **yes** | Agents already write `supersedes:` into 9 gitignored files. That is a real, unparsed mutation signal. |
| Genetic drift | **no** | The measured drift is not gradual, it is a cliff (`spec-tech_10` loses to `spec-tech_9`). Drift analysis has no purchase on a step function. |
| Gene flow | **yes** | ADR / MADR / beads. See §3. |
| Exaptation | **yes, and it is the whole story** | See §2. |
| Local competition | **no** | There is no market. "Serve niches, differentiate from competitors" has no competitor. |

The skill's edge-case guidance — *"no variation exists (single option) → say so:
evolution needs diversity; manufacture a second option first"* — does **not** apply. There
is no strategic fork to diversify; there is one card with two DoD clauses. Manufacturing
competing decision-view designs would be theater performed against an audience of one.

What *does* survive from that guidance is its selection-pressure half, and it points at
something the prior analysis never named: **in a 253-module `lib/`, the cost of a new
module is not the module, it is the surface it joins.** AGENTS.md already names YAGNI and
the shape gates. The evolutionary reading is subtractive: two measured resolver defects —
the lexicographic `.at(-1)` at `server/scopes.ts:143` and the `spec-tech_` prefix gate at
`lib/tracking-paths.mjs:53` — are *already-broken identity logic in the same shape as the
decision identity problem*, and they are the only place this card can reduce rather than
grow the surface.

---

## 2. Stepping-stones analysis: three of the card's three hard parts already exist in the genotype

This is the section that goes furthest past the prior work, and it changes the cost model.

The prior analyses treated three things as *new builds*: a git reader (H3, "a real,
non-obvious cost", "production code has zero `git show`/`git ls-files`/`git cat-file`"), a
content-hash identity (ID.1, ranked "weak alone"), and a supersession vocabulary (treated
purely as a naming hazard, H1). Re-measured, **all three are existing alleles in this
repo's genotype** — built, tested, and documented under other names. The card is closer to
exaptation than to construction.

### Stone 1 — the content-fingerprint identity rule already ships

`lib/github-issue-comments.mjs:9-15`:

> *"the github plugin type carries no comment ids, so identity is a fingerprint over
> author+createdAt+body, and storage dedupes on it (`INSERT OR IGNORE`). Edits and deletes
> upstream are NOT tracked: the mirror is an append-only snapshot, documented as such."*

`commentFingerprint` is `sha256(author \n createdAt \n body)` used as a primary key. That
is *precisely* beads' `bd merge` content-hash identity, already in production, already with
its failure boundary written down by the person who built it.

The prior analysis ranked ID.1 "weak alone" — correct, and irrelevant, because the ranking
was about whether the *rule* is good, not about whether it *costs anything*. It costs
nothing: the primitive exists, its weakness is documented, and its weakness is exactly the
weakness the prior analysis names for ID.1 ("two genuine restatements of one decision never
collide"). So the finding is not "content hash is weak". It is: **beads' identity model is
already in this repo's DNA, under a different name, with its limits already annotated.**
Beads is not a tool to evaluate for adoption. It is prior art this team already partially
expressed.

### Stone 2 — the supersede relation already ships, with a documented purpose

`lib/inbox-events.mjs:13`:

```js
export const RESOLUTION_REASONS = ["answered", "superseded", "resumed", "completed", "archived"];
```

`lib/inbox-event-presentation.mjs:25` renders `question:superseded` as *"Withdrawn by the
worker"*, and `docs/restore-dogfood.md:139` states the concept's reason for existing in
terms that are the card's DoD, one scale down:

> *"`superseded` exists precisely to stop the badge lying about a dead thread."*

That is the card's second DoD clause — *a superseded decision is provably absent* —
already solved, already dogfooded, and expressed as a **resolution recorded in the data
with a reason**, not a row hidden by a filter. The decisions view is not a new idea. It is
the inbox resolution model applied to the committed corpus instead of the card.

This also means H1, as written, identifies the *smaller* collision. `decision-*` collides
with model routing (`lib/decision-points.mjs`, 6 points; `docs/decision-routing.md:14` —
"no point sits at a stage transition or artifact acceptance"). True. But the load-bearing
collision is with `RESOLUTION_REASONS`: **`superseded` already has one owner**, and its
meaning is "a thing stopped counting, and here is the recorded reason." A new
decision-status vocabulary carrying its own `superseded` is the `mergePlannedTasks` defect
AGENTS.md names in one line — *"two schemes for one concept is the defect"* — reproduced at
the vocabulary layer.

### Stone 3 — the git reader already ships, fail-soft, with the discipline

`server/runtime/git-evidence.ts:61-78` defines `runGitIn`: `execFile("git", args, { cwd,
timeout: 15_000, maxBuffer })`, failures reading as empty stdout. It already runs
`branch --show-current` and `rev-parse HEAD` and `status --porcelain=v1
--untracked-files=all` at `server/runtime/git-evidence.ts:203-207`, `log --name-only` at
`:238`, and `diff HEAD` at `:335`. `server/runtime/discard-evidence.ts:113-117` adds
`rev-list --count`, `stash list --format=%gd`, `rev-parse --abbrev-ref @{u}`.
`server/runtime/card-lifecycle.ts:285-317` adds `worktree remove`, `branch -D`, `reset
--hard`, `clean -fd`.

I verified the narrow claim H3 rests on: `grep -rn "ls-files" lib/ server/ components/`
returns **zero hits**. So the *argv* is genuinely unused. But H3's conclusion — *"any
source that reads committed state needs a git-porcelain dependency the codebase has never
had"* — does not follow. The runner, the fail-soft contract, the timeout, the buffer cap,
the cwd discipline and the "non-Git workspace reads as unavailable, not as an error" posture
all exist and are exercised on hot paths. **`git ls-files` is a two-word argv change, not a
new dependency.** An unknown-unknown has been demoted to a diff.

### The enablement scorecard

| Candidate | Enabling or terminal? | What it unlocks second | Verdict |
|---|---|---|---|
| Panel/view (the card's title) | **Terminal** | Nothing; one question, one surface | Keep only as a thin phenotype |
| Decision record with explicit `id` + `status` | **Enabling** | Decision→commit join; staleness audit; ADR export; cross-card supersession; blueprint sync | **The stepping-stone** |
| `git ls-files` committed-read | **Enabling** | Every "committed, not merely present" question the repo has been avoiding (context.md §3 q.5) | Cheap, do it |
| Fixing `latestSpecTech` / `isSpecTechFile` | **Enabling + subtractive** | Every future "which revision is current" answer, in this card and elsewhere | Fix, don't inherit |
| A new dedup rule written from scratch | Terminal | — | Rejected — the alleles exist |

---

## 3. Evolutionary forces analysis: gene flow, and the verdict on beads

### 3a. The market's convergence is real and it is a selection signal

Three independent lineages — Fowler's ADR (*accepted is superseded, never reopened, with a
link*), MADR (`Status: superseded by <slug>`), and beads (a `supersedes` edge + SHA-256
content hash + `bd merge`) — arrived at the same invariant from unrelated ancestries:
**current = everything not superseded, and the link is the fragile part.** The context
analysis already flags log4brains issue #107 as the proof that the link is where it breaks
(`Status: superseded by <slug>` returned 500 when the superseder was not passed; the
rendering never breaks, the *absence-proof* breaks).

Three-lineage agreement on an invariant is the strongest kind of evidence evolutionary
thinking produces, and it is a *constraint* signal, not an architecture signal. Adopt the
invariant. Do not copy any one implementation.

### 3b. `bd` is not worth adopting — and the reason is evolutionary, not commercial

`which bd` on this host: nothing. `bd` is not installed. But the decisive argument is not
installation; it is that **adopting it would be gene flow running backwards.**

`bd` is a second issue tracker with its own state store, its own database, its own CLI
surface. To get two alleles — content-hash identity and a traversable supersede edge —
this repo would import an entire competing ecosystem that already carries both (see §2,
Stones 1 and 2). The repo would gain a dependency and a sync problem to obtain two
primitives it already owns.

There is a second, sharper reason, and it is the blueprint one. AGENTS.md states this
plugin is the **reference implementation** behind upstream
`docs/host-plugin-blueprint.md`: abstracted lifecycle, inbox, ask/answer, sync and UI rules
"for building other hosts". That makes the ecosystem here *outbound*. Other hosts inherit
the **artifact**, not the tool. A portable decision record travels; a `bd` dependency does
not. Any external import chosen here sets a floor on what every future host must also
carry.

**Verdict: adopt beads' *invariant* and its *identity rule*, which this repo already
holds. Reject the tool.**

### 3c. Mutation is already happening, unparsed — and it is the cheapest signal in the repo

`supersedes:` appears on **9** files under one card's `runs/`, written by agents, inside
gitignored `.stelow/`, and unparsed by any production code. One of them uses a multi-line
YAML list, so the convention is not even parse-stable.

Evolutionarily this is the interesting fact and neither prior analysis ranks it. It means
the *mutational pressure* toward supersession already exists — agents produce supersession
records spontaneously. The missing work is not invention (agents already do it) or
enforcement (a gate, opportunity-mapping A.3, is the expensive path); it is **capture at
the git boundary** plus a parse-stable format. That reframes the highest-leverage item:
it is closer to SOURCE C (promote runtime records into the committed corpus) than to
SOURCE A (design a record class), and it is cheaper than both as ranked.

---

## 4. Connection mapping

**Adjacency, both directions.** The decision record is adjacent to four things this repo
already maintains and would otherwise duplicate:

1. **The inbox resolver** (`lib/inbox-events.mjs:13`) — same semantic, different scale.
   Its `dedupe_key` and `COALESCE`-keeps-first-write semantics (`lib/inbox-events.mjs:114-128`)
   are a worked example of idempotent supersession resolution.
2. **The evidence/sha256 layer** (`lib/question-staleness.mjs:16-23`,
   `server/runtime/ask-artifacts.ts:249-252`, `server/runtime/git-evidence.ts:266-275`) —
   already records `artifact_sha256` + `git_root` + `head_sha`. The machinery for
   "committed, at this HEAD, and provably unchanged" exists; the decisions view would be
   its second consumer.
3. **The vocabulary owner map** (`tests/vocabulary-one-owner.test.mjs:33-40`) — the one
   place a shared name is policed, and the place this card's naming decision lands.
4. **The blueprint's portable artifacts** (AGENTS.md) — the outbound ecosystem.

**Problem-space overlap.** The card's second clause — *provably absent* — is not unique to
decisions. It is the same clause the repo already enforces for inbox badges
(`docs/restore-dogfood.md:139`) and for scope ghosts
(`lib/spec-scope-reader.mjs:235`). Solving it once, generally, is the enabling move;
solving it again for decisions is the terminal one.

**A gap in the enforcement, worth closing before anything else.** The one-owner test's
regex is
`/^\s*(?:export\s+)?const\s+([A-Z_]*(?:LABELS|MAP))\s*(?::[^=]+)?=\s*\{/gm`
(`tests/vocabulary-one-owner.test.mjs:50`). It only catches maps whose const name ends in
`LABELS` or `MAP`. `lib/inbox-events.mjs:13`'s `RESOLUTION_REASONS` is an array and is not
covered. A decision-status vocabulary named `DECISION_STATUSES` or `DECISION_STATUS_LABELS`
would be caught; one named anything else would **pass silently** — two owners, exactly the
drift the test's own docstring says it exists to prevent.

This is the same defect wearing a different hat, and it is the cheapest high-value item in
the entire slice: extend `OWNERS` so the decision/resolution status axis is policed
**before** the vocabulary is invented. That is an enabling capability in the strict sense —
it makes the naming decision *reversible* (the wrong name fails loudly, in a second, before
the UI exists) instead of a naming decision made once and defended forever.

---

## 5. Evolutionary opportunities, and the two that do not survive scrutiny

### 5a. Opportunity — a decision set as a *first-class corpus*, not a panel

The strongest evolutionary framing available is to treat the decision set as a **corpus with
a small, stable, committed schema** and let the panel be one *phenotype* of it
(`references/mappings.md`: genotype = adaptable structure, phenotype = visible expression;
strong products have flexible genotypes and multiple possible phenotypes). Under this
framing the panel is explicitly *not* the artifact. The artifact is the record. The panel is
a closed-by-default `DisclosureSection` — which is also what `server/card-detail-rpc-contract.ts:21-34`
already argued for on cost grounds (*"a section that starts closed and that most readers
never open — asked when the reader asks"*), so this framing and the interface ruling agree
rather than compete.

### 5b. Opportunity — a falsifiable reader, seeded with a population

Per §1: commit a fixture decision corpus with one superseded edge, and make the reader's
absence claim a `node` test that fails when the edge's record returns. This is the only
configuration in which the panel's DoD is *true on day one*, and it is the direct analogue
of `plannedTaskGhosts`: read the claimed set from an **independent source** (the supersede
edge), never from the merged list. The prior analysis names this (PR.1/PR.2); the
evolutionary framing adds that it is not optional — it is what makes the component capable
of failing, and an incapable component should not ship.

### 5c. Opportunity — make committed-vs-present cheap for everything

`git ls-files` through the existing `runGitIn` (`server/runtime/git-evidence.ts:61`) converts
"context.md §3 q.5" from an open architecture question into a one-line argv. This is the
highest-leverage item per unit of effort in the whole slice *and* it generalizes: every
future question phrased as "committed, not merely present" stops being a special case.
The prior analysis's H3 makes this sound expensive; it is not.

### 5d. Two evolutionary moves that do NOT survive contact with this context

Stating these is a finding, and forcing them would have produced a worse document.

- **"Preserve diversity / manufacture a second option."** The skill's guidance assumes a
  converged strategy with alternatives to preserve. There is no strategy fork here. Running
  two decision-view designs in parallel would produce two artifacts neither of which will
  be used. The honest evolutionary statement is that **there is no variation to preserve,
  and manufacturing some would be theater.**
- **"Protect an exploration budget" / metrics-blindness.** There is no budget and no
  objective to be blinded by. The real exploration budget here is the maintainer's own
  attention, and it is *already* spent — 253 `lib/` modules is what that spending looks
  like. Protecting capacity means being subtractive (fix `server/scopes.ts:143` and
  `lib/tracking-paths.mjs:53` rather than adding a decision-status module beside them), not
  reserving a lane.

---

## 6. Risks of premature convergence

Convergence risk in this card is not in the UI and not in the source choice. It is in the
**identity rule**, and it is a specific trap:

Choosing `sha256(body)` because beads does it is convergence onto a rule that fails
precisely at the case the card exists for. Two genuine restatements of one decision —
wording drifted, an agent re-ran and rephrased (`assignBundleNames` at `lib/run-bundle.mjs:14`
guarantees a distinct filename per re-execution, and nothing removes the earlier one) — never
collide under a body hash. Content hash solves the trivial case and misses the load-bearing
one. The prior analysis already ranks ID.1 third; the evolutionary framing adds the reason
to *stop arguing about it*: the rule is already present in the genotype at
`lib/github-issue-comments.mjs:14`, documented, and known-weak. **Reuse it as the fallback
path, do not promote it to the primary identity**, and let the primary be an author-declared
id — for the same reason `canonicalTaskId` (`lib/spec-scope-reader.mjs:216`) exists: two
spelling schemes for one concept is the defect.

Two smaller convergence risks:

- **Converging on the panel.** Committing early to "the deliverable is a view" forecloses
  the record becoming a blueprint-portable artifact. Cheap to avoid: build the record, let
  the panel be one reader of it.
- **Converging on `docs/runs/`.** The card's own wording ("sourced only from
  git-committed artifacts (`docs/runs/<card>/` + specs)") prescribes a location that
  currently parses to 0 rows and has no committed specs at all (`.gitignore:10`).
  Converging on a location because it was named in the card text would lock the substrate
  into the one tree that cannot currently hold it.

---

## 7. Strategic recommendation

### The decision, framed as optionality preserved

**Build the identity+status substrate and its falsifier; hold the panel as a thin,
closed-by-default phenotype over it; and declare the writer explicitly out of scope rather
than implying it.**

Concretely, in scope for this slice:

1. A committed decision record with an explicit author-declared `id`, a `status`, and a
   `supersedes:` edge — plus a **committed fixture corpus containing at least one superseded
   decision**, so the absence claim is falsifiable from the first commit.
2. A `lib/` module (with a node test, per AGENTS.md) that resolves the active set over
   `git ls-files` via the existing `runGitIn` — never over `latestSpecTech`, whose
   lexicographic `.at(-1)` (`server/scopes.ts:143`) loses revision 10 to 9 and whose
   `isSpecTechFile` prefix gate (`lib/tracking-paths.mjs:53`) returns `null` for the
   unversioned `spec-tech.md` that exists today.
3. **The absence test**: assert the superseded id parses to zero rows from the committed
   corpus, read from the supersede edge, not from the merged list
   (`lib/spec-scope-reader.mjs:235`).
4. Extend `OWNERS` in `tests/vocabulary-one-owner.test.mjs:33-40` to cover the decision /
   resolution status axis — **before** the vocabulary is named, so the naming stays
   reversible.
5. Name it something that is neither `decision-*` (taken by model routing,
   `lib/decision-points.mjs`) nor a second `superseded` (owned by
   `lib/inbox-events.mjs:13`).

Out of scope, stated not implied: the writer at the decision point (unknown location — this
is the honest `shape` question), any backfill, any change to model routing, and `bd` or any
other tracker dependency.

**What optionality this preserves:** the record can later gain cross-card joins, an ADR
export, a blueprint sync, or interop with `bd` without re-architecture, because the
primitive is a record and not a widget; the writer question stays open, keeping the
forward-only fallback (opportunity-mapping D.4) available at no cost; and rejecting the
panel later costs only the panel.

### Revisit triggers — observable events, not dates

1. **Corpus crossed, bundle path retired.** ≥3 committed decision records with ≥1
   supersession edge exist **and** `parseBundleManifest` over `docs/runs/` still returns 0
   rows → the reader no longer depends on the bundle manifest; close the `docs/runs/` read
   path for good.
2. **A second consumer appears** (a blueprint export, an ADR exporter, a decision→commit
   join) → the panel was phenotype #1, not the product; promote the record to a documented
   artifact class and add the blueprint edit AGENTS.md requires.
3. **The manifest starts parsing** (the `—` SHA bug fixed; the renderer at
   `lib/artifact-manifest.mjs:171` honored by committed files) → re-open "no new artifact
   class"; SOURCE B becomes cheap and the record may not be needed at all.
4. **`bd` (or any content-hash tracker) is actually installed and adopted by this team** →
   the identity question becomes a fact instead of a guess; revisit whether the local id
   scheme should mirror it for interop.
5. **Negative trigger — kill the substrate.** Four weeks pass with zero decision records
   written by hand. Then no writer exists at any decision point, the contract is unwritten,
   and an unwritten contract is a check that cannot fail. Take the forward-only option and
   let the record go.

### Kill criterion for the panel itself

Per `SKILL.md:273-290` ("survival is not always the goal"), name it up front: **if the
panel ships and is never opened, delete it.** A closed-by-default disclosure that nobody
discloses is not a product; it is a maintenance liability in a 253-module `lib/`. The
criterion is cheap to measure and it protects the repo from the most likely outcome of this
card, which is a well-built component that reports nothing.

### What I am deliberately not recommending

I am not recommending that this card adopt `bd` (§3b), that it explore competing designs
(§5d), or that it resolve the writer question — the writer's location is genuinely unknown,
and pretending otherwise is the premature convergence this lens exists to catch. The one
thing I would not ship without is a **population**: a fixture corpus with one superseded
decision, so the component can fail. Everything else in this slice is cheaper than it looks
because the three hard parts are already built; that part is not cheap, and it is the only
one that makes the rest honest.