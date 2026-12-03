# Context analysis — Slice A: Active decisions view

**Card:** `card_g89gtmwt` (workflow `sw-card_g89gtmwt`) · **Stage:** `context`
**Subject:** a deduplicated view of the project's *currently standing decisions*, sourced only from git-committed artifacts (`docs/runs/<card>/` + specs) and never from the gitignored `.stelow/` tree
**Variant applied:** Variant 1 — General Deep Analysis (3 horizons × PESTLE / Foresight / Delphi / Wardley)
**Date:** 2026-10-11 · **Workspace:** `/home/deploy/repos/bb-plugin-stelow` @ `master`

> **Why Variant 1 and not Variant 2.** The Weekly Intelligence Canvas is built for a
> moving external market with a 7-day news cycle. This subject has no news cycle: the
> market is *decades* old (ADR tooling since 2011, git-backed agent trackers since 2024),
> and the decisions at stake are about **this repository's own corpus**, which does not
> move on a weekly cadence. A 7-day canvas would produce announcements and a Wardley
> delta for a landscape that is, by any honest measure, stationary. Variant 1's horizon
> structure is what the question needs. The card supplied variant/topic/focus as a
> settled intent (`humanBoundary: none`, quality `production`), so the Variant 1 input
> prompt is filled without an ask round — the ask contract exists to avoid *guessing*
> the question, not to re-ask an answered one.

---

## 1. The job, stated as a job (JTBD)

The card's DoD is two clauses — *"the current decision set is visible"* and *"a
superseded decision is provably absent"* — and they are not the same job. The first
is a **display** job. The second is a **trust** job.

The job is not "show decisions." Nobody wants to browse decisions. The job, stated in
the reader's own words, is:

> **When I open this card after a week away, I need to know what is currently
> settled and what someone quietly changed their mind about — without reading the
> diff, and without being misled by a document that was true six weeks ago.**

Two forces push against each other and both are real. A panel that shows stale
decisions as live is worse than no panel, because it *looks* authoritative — this is
the exact failure the repository already recorded once, one level down, in
`lib/spec-scope-reader.mjs`'s `plannedTaskGhosts`: *"33 done beside 19 phantom
pendings, under a '12/12 scopes complete' heading."* The doc comment there earns its
keep as a design constraint for this card:

> *"The claimed set is read from TRACKING, never from the merged list. Reading it
> from the merge compares each planned row against a list that already contains it,
> so the answer was always 'none' — a check that cannot fail is worse than no check,
> because it reports safety it does not provide."*

So the situational variables are: **reader** (returns after absence; does not want a
replay), **evidence** (committed or not), **authority** (human or worker made the
call), and **time** (is it still standing?). The functional need is *a ranked list of
current decisions with the artifact that carries each one*. The emotional need is
narrower and more important: **do not make me find out from the diff.**

## 2. Domain detection

This is **developer-tooling / decision-record territory**, not project-management
territory, and the distinction decides the vocabulary. Three established domains
compete for the word:

| domain | the artifact | the unit | supersession primitive |
|---|---|---|---|
| **Architecture Decision Records** | markdown next to the code | one decision, immutable | `Status: superseded by <slug>` ([Fowler, ADR](https://martinfowler.com/bliki/ArchitectureDecisionRecord.html)) |
| **Agent-native issue graphs** | git/Dolt-versioned rows | a work item with a lifecycle | a `supersedes` edge + content hash ([beads/bd](https://github.com/steveyegge/beads/blob/main/docs/ARCHITECTURE.md)) |
| **Classical trackers** | a hosted database | a ticket | status field + closed-as-duplicate |

The card sits awkwardly between the first two: its *shape* is ADR-shaped (a decision
is prose, immutable, superseded by a later one) while its *source* is graph-shaped
(the run bundle, produced by an agent run, hashed by SHA-8). And there is a third
collision inside this repository itself that the recon already flagged: `decision-*`
here means **model-backed routing** — `lib/decision-points.mjs`, `lib/decision-api.mjs`,
`docs/decision-routing.md` — six registered points that decide *whether to ask, retry,
resume, promote*. `docs/decision-routing.md` states the boundary outright: *"no point
sits at a stage transition or artifact acceptance."* The decisions this card
visualises live exactly where that policy says the router is not, so reusing the
vocabulary would be a lie about what the thing does.

## 3. Recent Past (through Sept 2026)

**PESTLE.** *Political:* none material — this is a single-maintainer open-source
plugin with no external stakeholder to regulate. *Economic:* the cost pressure is
real and local, and it is a cost of *subprocesses on the card path*;
`server/card-detail-rpc-contract.ts:21-34` records it as shipped reasoning — *"a
card's spawn environment is `project-default` … folding this into `cardDetail` would
put a subprocess on the open-card path for a section that starts closed and that most
readers never open. Asked when the reader asks."* *Social:* the run bundle was built
because workers' findings were dying with their threads; `docs/runs/card_1fgz8lge/manifest.md`
says it outright — *"the card reached `done` with no artifact registered, so this
finding existed only in the worker thread's comments."* *Technological:* `docs/runs/`
itself is ~6 weeks old at this writing (first committed 2026-09-21, last touched
2026-10-04). *Legal:* none. *Environmental:* none.

**Foresight (weak signals).** Three. (i) Eleven bundles, **one** of which carries a
real prose artifact, and a manifest corpus where the `Files` tables are empty — a
system that is registered but under-fed. (ii) `lib/run-bundle.mjs` carries a
`## Missing (registered but unreadable at export)` section, which is an admission
that the committed copy is *lossy by design*. (iii) The supersede convention
(`supersedes:` front-matter) exists on 8 files under one card's runs — invented,
unparsed, and absent from the skills and the vendored helper entirely.

**Delphi (consensus of the recorded authorities).** The repository's own documents
agree, unanimously, on the answer to "what makes a check trustworthy":
`AGENTS.md` — *"a check that cannot fail is worse than none"* (via the
`plannedTaskGhosts` precedent); `AGENTS.md` — *"a feature without an entry does not
exist"*; `AGENTS.md` — *"a section starts closed unless it is `live` or `blocking`"*;
`AGENTS.md` — *"facts come from runtime. Period."* Every one of those says the same
thing about this feature: a decisions panel whose rows it cannot verify is an
authority claim with nothing under it.

**Wardley.** Back then the whole capability was **Genesis/custom** — `docs/runs/`
existed, but nothing consumed it. Value chain: `Artifacts registered` → `Bundle
exported on done` → `Bundle committed` → **⟨nothing⟩** → `Reader`.

## 4. Current Trends (today → 12 months)

**PESTLE.** The *technological* dimension carries the finding, and it was **measured,
not inferred** — re-verified for this analysis:

```console
$ find docs/runs -type f ! -name manifest.md
docs/runs/card_1fgz8lge/audit/interface-contrast-visual-representation.md
$ git check-ignore -v .stelow/2026-10-10/sw-card_g89gtmwt/plans/spec-tech.md
.gitignore:10:.stelow/    .stelow/2026-10-10/sw-card_g89gtmwt/plans/spec-tech.md
```

Eleven committed card directories. One committed non-manifest file, and that one was
hand-authored, not rendered. And every place a *spec* could live is inside the tree
the card explicitly forbids:

```console
$ for d in docs/runs/*/; do node -e 'parseBundleManifest(...)'; done
card_1fgz8lge -> 0
…  (all eleven)
```

**Every committed manifest parses to zero rows.** So the corpus the card names as its
only legal source currently contains, for all eleven cards: eleven empty tables, five
gap lines, and one prose file. *Economic:* the panel's cost is the standing
separate-RPC question (§9 of recon), not its build cost. *Social:* a reader who is
shown an empty decisions panel will not conclude "no decisions were made"; they will
conclude "the tool is broken" — or worse, that no decisions are outstanding.
*Political/Legal/Environmental:* unchanged.

**Foresight (strong signals).** (i) The market has *converged on the answer*: Fowler's
rule is that an accepted decision is **never reopened or changed — it is superseded
by a new one, with a link**, and log4brains' MADR line is `Status: superseded by
<slug>`; both make the *current* set trivially computable as "everything not
superseded." (ii) Agent-native trackers converged on the same primitive with a
different mechanism: beads carries an explicit `supersedes` dependency type, SHA-256
content hashing for dedup, and `bd merge`, which closes the source, migrates its
dependencies and **rewrites text references** to the target
([beads ADVANCED.md](https://github.com/steveyegge/beads)). (iii) The *failure mode is
also converged on and it is documented in the wild: log4brains issue #107 is a
multi-package project where `Status: superseded by <slug>` produced a 500 because
the superseder was not passed — **the absence-proof link is the thing that breaks**,
not the rendering.

**Delphi.** Consensus sharpens to one sentence: every serious decision-record system
in the market separates *the record* (immutable, committed, adjacent to the code) from
*the pointer to it* (a link or an edge that can dangle), and every one of them
treats the pointer as the fragile part. Stelow currently commits the pointer
(a SHA-8 row) and gitignores the record (`.stelow/`).

**Wardley.** The bundle moved from Genesis into **Custom-built** — it is written,
committed, and still unconsumed. The reader slot is empty.

## 5. Future Predictions (next 5 years)

**PESTLE.** *Political:* agent-authored artifacts will increasingly be the majority
of an org's decision record, which makes "who decided and with what authority" a
first-class field rather than a nicety. *Economic:* subprocesses on an open-card path
will not get cheaper; the "asked when the reader asks" rule will harden. *Social:*
trust in agent summaries is the scarce resource — the panel's value is inversely
proportional to how confidently it renders something unverified. *Technological:*
git itself remains the only durable substrate every host already has; no hosted
decision service wins a repo-local audience. *Legal:* nothing foreseeable.
*Environmental:* nothing foreseeable — and worth saying plainly, because pretending
otherwise to fill the PESTLE frame is how these documents rot.

**Foresight.** The weak signal that matters: the *spec* is this repository's real
decision record, and it already has a revision convention (`spec-tech_{v}.md`) plus a
"latest wins" resolver — which is **wrong at version 10**:

```console
['spec-tech_1.md','spec-tech_10.md','spec-tech_11.md','spec-tech_2.md', … 'spec-tech_9.md']
// last: spec-tech_9.md  — the 10th revision is invisible and the 9th wins
```

That is the future arriving early: a "latest decision" resolver that is a string sort.
The market's answer is not a better sort, it is an explicit status field.

**Delphi.** The consensus projection is that the interesting capability is not the
panel — it is a **decision identity** primitive (what makes two records the same
decision), because that is what both halves of the DoD reduce to. Without it,
dedup is a guess and absence is unfalsifiable.

**Wardley.** The value chain moves only if the record itself is promoted. Reader
stays Commodity (a section on a card, `DisclosureSection`, closed by default) unless
the plugin starts *writing* decisions as committed first-class artifacts — which is
the ADR/`bd` doctrine and the one trajectory every external precedent takes.

## 6. Competitive and hidden landscape (JTBD displacement)

Nobody will adopt a "decisions panel." They will adopt whichever thing already
answers "what is currently settled, and what changed its mind."

| entity | job it solves | displaces | main link |
|---|---|---|---|
| **beads (`bd`)** | agent-readable, git-versioned work graph with `supersedes`, content-hash dedup, `bd merge` | this card's entire dedup+absence design, if adopted as the project's tracker | [steveyegge/beads](https://github.com/steveyegge/beads) |
| **log4brains / MADR** | commit ADRs next to code; `Status: superseded by <slug>`; publish a searchable static site | the "which decisions are current" job, for repos that adopted it | [log4brains](https://github.com/thomvaill/log4brains/) |
| **GitHub Issues / Linear / Jira** | status field + "closed as duplicate"; the default place people look | nothing — but it is what readers already have open | — |
| **The `.stelow/` state tree** | *is* the current decision record today, correctly gitignored | itself: right storage, wrong visibility | `.gitignore:10` |
| **bb threads + conversations** | the narrative of why a call was made | the *standing* of the call — nobody reconstructs that from a thread | — |

The paragraph that matters: the competitive threat is not another panel, it is
**beads**. It is git-committed, agent-native, already solves dedup by content hash and
absence by a `supersedes` edge, and it does so in a language agents speak. If a Stelow
spec ever writes its own dedup rule from scratch, that is the moment to notice it is
reimplementing `bd merge` with a lexicographic sort.

## 7. What this analysis forces on the shape stage

Six open questions came in from recon §11. Re-scored against this landscape:

1. **The corpus is empty (measured twice).** Highest priority, unchanged. A reader
   over an empty corpus renders an empty panel for all eleven cards. The market's
   unanimous answer is that the *record* must be committed, not just the pointer.
   This is a **scope** decision, not a reader decision.
2. **What is a decision?** Still unresolved, still cannot be deferred — and the
   external evidence narrows the candidates to those already carrying a status:
   a spec's `approved:` front-matter, a selected-interface/selected-architecture
   receipt, a gate approval. Each has a different owner and lifetime.
3. **Identity for dedup.** The market's answer is content-derived, not
   path-derived: beads hashes canonical content; `canonicalTaskId`
   (`lib/spec-scope-reader.mjs:216`) is the in-repo precedent for reducing two
   spellings to one. **Path identity is the current default here and is wrong for
   this job** — three committed copies of one decision at three paths dedupe to
   three rows.
4. **What proves absence?** Needs to be a *check that can fail*, in the
   `plannedTaskGhosts` spirit: an explicit supersede link (MADR's shape) or edge
   (beads' shape), never an implicit latest-by-sort.
5. **Committed, or just present?** The external evidence answers this: docs-as-code
   means the record lives next to the code and git history *is* the history. A
   working-tree read of `.stelow/` is exactly the thing the card forbids.
6. **Naming.** Unresolved, and it blocks everything else — `decision-*` is taken.
   `tests/vocabulary-one-owner.test.mjs` will settle it mechanically once chosen.

**Disconfirming evidence, stated plainly.** Two arguments cut against this card.
First: the reader may be unnecessary — a `stelow export` + a `grep` may serve the
same job at a fraction of the cost, and this repository's `AGENTS.md` prizes YAGNI.
Second: if the decisions panel ships before the corpus has any decisions in it, the
honest and cheaper move is to ship the *backfill/export* first and the panel second.
Both arguments are live; neither is resolved here, and both belong to `shape`.

---

## Evidence coverage and limitations

- **Internal code facts** carry file and line references from `runs/exec_89wrnsyu/recon/setup.md`.
  The three load-bearing measurements (§2 zero parsed rows, §5 the version-10 sort,
  and the `.stelow/` ignore rule) were **re-executed against this checkout** for this
  document rather than quoted, and reproduce exactly. Treat the zero-rows measurement
  as the most perishable fact here: re-run it before committing to a plan.
- **External evidence** used host-native web search only, per the shared
  `references/cli-tools/web-research.md` layering. `agent-reach` and `last30days`
  were not consulted — this question is not recency-sensitive, and neither was
  needed for any claim made above. Sources: Fowler's ADR page, the log4brains README
  and issue #107, and beads' `ARCHITECTURE.md` / `ADVANCED.md` / README, all fetched
  2026-10-11. **Partial coverage:** community/practitioner sentiment (Reddit, X,
  HN) on "decisions panel" UX was not surveyed — no source found is a claim about
  that absence.
- **No fabrication.** Nothing above is inferred about a system not read. Where the
  market is quiet (PESTLE political/legal/environmental), the document says so.

---

## Hand-off (workflow mode)

```
stage          : context
description    : Strategic context. Market analysis, JTBD, domain detection. Gated by `context:5` (quality/review mode): Product Spec Gate+Auto skips; others use reduced ask. S
status         : done
artifacts      : .stelow/2026-10-10/sw-card_g89gtmwt/runs/exec_ni3y84vj/strategic/context-analysis.md
next-candidate : shape
gate           : none
rework-on      : setup
```