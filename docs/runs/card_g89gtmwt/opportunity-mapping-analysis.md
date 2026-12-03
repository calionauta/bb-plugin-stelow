# 🗺️ Strategic Analysis and Solution Generation: A provably-deduplicated active-decision view sourced only from git-committed artifacts

> **Card:** Slice A — Active decisions view, Items 1+2.
> **Done when:** the current decision set is visible AND a superseded decision is *provably* absent.
> **Product surface:** internal developer tool (the plugin's own maintainer team). No customers, no revenue, no pricing. The skill's commercial framing is retained only where it transfers; "growth strategy" is read as *durable value for the maintainer team*, and "value areas" as the skill's nine, which do fit a tool.
> **Evidence policy:** every claim below is grounded in the measured repo. No web research — nothing here turns on a market or competitor fact, and introducing one would be noise.

---

## 🚨 The one fact that reframes the whole card

**There is nothing to deduplicate, because there is nothing committed.**

| Probe | Command | Result |
|---|---|---|
| Card dirs | `git ls-files docs/runs/` | 11 dirs, 12 files |
| Non-manifest files | — | **1** (a hand-written audit note) |
| Parseable manifest rows | `parseBundleManifest` over all 11 manifests | **0** |

The committed corpus is empty *and* unparseable. Running the real parser (`lib/run-bundle.mjs:38`) over all 11 committed manifests yields 0 rows for every one. The cause is visible in the file itself: `docs/runs/card_1fgz8lge/manifest.md` writes its SHA column as `—` (an em dash), while the regex at `lib/run-bundle.mjs:41` demands a backticked `` `[0-9a-f]{8}` `` or `????????`. The row is not merely stale — it is unmatchable. So the view has two independent failure modes stacked: **no producer** (nothing writes a parseable manifest) and **no consumer substrate** (even a perfect manifest would still contain zero *decisions*, because a bundle manifest is a list of *file paths*, not of *decision statements*).

This is the strategic centre of the card. The naive read — "dedupe the decisions in `docs/runs/`" — is not an implementation task, it is a task whose input class does not exist yet. **Every opportunity below is really an answer to one question: where does a decision record come from, given the committed corpus is empty?**

That question is where the ranking lives. Ranking by "which dedup strategy is prettiest" would rank all of them equal and pick none.

---

## 🧭 Index of Opportunities and Solutions

### The candidate decision sources (the central strategic question)

- 🥇 ✨ **SOURCE A** — A new committed decision-record file format, written at the moment a decision is made
  - 🥇 ✨ SOLUTION A.1: `docs/decisions/<id>.md` written by the decision maker, committed with the work
  - 🥈 ✨ SOLUTION A.2: Decision records emitted into `docs/runs/<card>/decisions/`, mirroring the existing bundle layout
  - 🥉 ✨ SOLUTION A.3: A machine-checkable frontmatter schema + validator gate that refuses to advance without it
  - ✨ SOLUTION A.4: Single append-only `docs/decisions.md` ledger (one file, chronological, supersession by `supersedes:`)

- 🥈 💡 **SOURCE B** — A derived view over existing committed artifacts (no new write path)
  - 🥇 💡 SOLUTION B.1: Parse committed `docs/rfc-*.md` `Status:` headers as the decision corpus
  - 🥈 💡 SOLUTION B.2: Derive from `FEATURES.md` prose (grouped by job-to-be-done)
  - 🥉 💡 SOLUTION B.3: Derive from the commit trailer convention (`Stelow-Card:` / `Stelow-Gaps:`)
  - 💡 SOLUTION B.4: Derive from `AGENTS.md` rule paragraphs ("Transitions are enforced in one place")

- 🥉 💡 **SOURCE C** — Promote existing runtime receipts into the committed corpus
  - 🥇 💡 SOLUTION C.1: Write gate receipts to a tracked path, not `.stelow/approvals/`
  - 🥈 💡 SOLUTION C.2: Bundle receipts into `docs/runs/<card>/` at export time
  - 🥉 💡 SOLUTION C.3: A `.stelowignore`-style allowlist (`git add -f`) for receipts
  - 💡 SOLUTION C.4: A committed `docs/decisions/` mirror written by a background exporter

- ✨ **SOURCE D** — A one-shot backfill / export of historical decisions
  - 🥇 ✨ SOLUTION D.1: Extract decisions from the 7 committed RFCs, hand-authored once
  - 🥈 ✨ SOLUTION D.2: Extract from git history (`git log`) — *requires new git porcelain in production code*
  - 🥉 ✨ SOLUTION D.3: Backfill from the 11 manifests' "Missing"/"Gaps" sections
  - ✨ SOLUTION D.4: No backfill at all — declare the view forward-only and prove absence prospectively

### The two harder questions

- 🥇 **IDENTITY** — what is a decision's dedup key?
  - 🥇 ID.1: Content hash (same bytes ⇒ same decision)
  - 🥈 ID.2: Normalized title + body digest
  - 🥉 ID.3: Explicit stable `id:` field (author-declared)
  - ✨ ID.4: Path-keyed (today's behaviour) — named and rejected
- 🥇 **PROOF** — what mechanism could *prove* a superseded decision is absent?
  - 🥇 PR.1: The DoD trio — `git ls-files` + parser + a test that fails when the row reappears
  - 🥈 PR.2: Negative assertion over the parsed corpus, not a filter
  - 🥉 PR.3: Tombstones — supersession recorded as a first-class committed record
  - ✨ PR.4: CI gate on the committed corpus

---

## 📌 Cross-cutting hazards (apply to every source)

**H1 — Naming collision with model routing.** Every "decision" thing that exists in this repo is model routing: 6 points in `lib/decision-points.mjs` (triage-intent, artifact-criteria, auto-continue, inbox-severity, retry-transient, preset-tier), plus `lib/decision-api.mjs`, `components/settings/decision-*.tsx`, and `docs/decision-routing.md`. A product feature called "active decisions" landing beside "decision points" will be misread by the maintainer *and* mis-joined by a future grep. This is a naming decision that must be made before any code, not after.

**H2 — The DoD doctrine cuts against a filter.** `lib/spec-scope-reader.mjs:235` states it in a comment written after a shipped defect: *"a check that cannot fail is worse than no check, because it reports safety it does not provide."* The evidence is concrete — 33 done beside 19 phantom pendings under a "12/12 scopes complete" heading. A "superseded decision is absent" claim delivered by *hiding rows in the UI* is exactly that defect wearing a new hat. It must be a check that fails.

**H3 — No git reader exists in production code.** Grep for `git show` / `git ls-files` / `git cat-file` across `lib/`, `server/`, `components/` returns **zero** hits. Any source that reads committed state needs a git-porcelain dependency the codebase has never had — a real, non-obvious cost, and one with security shape (path handling, untrusted repo content).

**H4 — The version rule is already broken.** `latestSpecTech` (`server/scopes.ts:143-159`) does `readdirSync(...).filter(isSpecTechFile).sort()` then `.at(-1)`. Verified failure: for revisions 1–11, the lexicographic sort yields `['spec-tech_1', 'spec-tech_10', 'spec-tech_11', 'spec-tech_2', …, 'spec-tech_9']`, so `.at(-1)` is **`spec-tech_9.md`** — the 10th and 11th revisions are invisible. Two dialects (`spec-tech_{v}.md` and `spec-tech_v{N}.md`) interleave arbitrarily. Whatever source is chosen, it must not inherit "latest = lexicographic max".

**H5 — Duplication is manufactured by the writer.** `assignBundleNames` (`lib/run-bundle.mjs:14`) deliberately gives each re-execution a *distinct* filename and its own docstring says "never a silent overwrite" (`:12`). Nothing ever removes the earlier file. Three executions of one decision ⇒ three permanent rows, none of them stale by any existing rule. This is a correct-by-design behavior that is exactly wrong for this view, which is why the dedup has to live on the read side or the record has to carry supersession explicitly.

**H6 — Existing dedup is path-keyed only.** `card-detail-artifacts.ts:50` (`const seen = new Set<string>()`) and `artifact-manifest.mjs:66` (`.filter((path) => …)`) both key on the *path string*. Three committed copies of one decision at three paths dedupe to three rows. This is the "existing dedup" the card's Item 1 might be assumed to build on, and it does not answer Item 1.

---

## 🥇 ✨ OPPORTUNITY 1: SOURCE A — A new committed decision record written at the moment of decision

- **Future Leverage Potential:** *High.* A committed, machine-parseable decision record is the only candidate that makes both halves of the DoD satisfiable at once. It is the substrate every other source in this analysis would have to be reverse-engineered from if chosen later, and it generalizes: the same schema can back an ADR view, a `FEATURES.md` linter, or a host-plugin blueprint entry (per AGENTS.md, the plugin is the reference implementation for other hosts). It also converts the currently-unparseable `docs/runs/` corpus into a real one.
- **New Use Case Potential:** *High.* Records written once become queryable forever — "which decision killed this approach", "decisions older than N with no implementing scope", "decision → trailing commit" joins. It also becomes the natural place to hang the `supersedes:` field that PR.3 needs, and the natural input to a future blueprint sync.

**Description:** Introduce a committed decision record and make it the *only* thing this view reads. The view stops being a parser over an accident of what happened to be committed and becomes a consumer of a contract.

### 🥇 ✨ SOLUTION 1.1: `docs/decisions/<id>.md`, written by the decider, committed with the work
- **Suggested Time Appetite:** **4 weeks** — *the record format is a day; the enforcement that makes it non-optional is the other three.*
- **Description and Initial Scope:**
  - **IN:** a stable `id`; a decision title; a status (`active` | `superseded`); a `supersedes:` field; the rationale body; the card that produced it. A writer invoked where decisions are actually made. `docs/decisions/` is tracked. A reader that returns only `status: active`.
  - **OUT:** any UI. Any backfill. Any inference from prose. Any change to model routing.
- **How It Works:** One file per decision, filename derived from `id`. The view is `git ls-files docs/decisions` → parse frontmatter → filter `status === "active"`. Absence of a superseded decision is provable by *reading the file's own status*, not by noticing it is missing from a list.
- **Strategy:** **Differentiated** — for this team's own workflow, it is the only version where the reader and the writer agree on what a decision is. A derived view can never be more than an interpretation.
- **Main Value Areas:** *Optimize Functional Outcome* (the DoD, literally), *Reduce Effort and Sacrifice* (one place to look), *Reduce Time to Achievement*.
- **Future Leverage Potential:** *Very high.* The schema becomes the blueprint's portable artifact; another host inherits it for free.
- **New Use Case Potential:** *High.* ADR export, decision-to-commit linking, staleness audits.
- **Assumptions:**
  - The user wants a new committed artifact class, not a cleverer reader over existing prose.
  - It is possible to write at the decision point — this depends on where in the workflow decisions are actually recorded, which is the main unknown.
  - It is easier to read than the current "search the manifests" workflow (which yields 0 rows).

### 🥈 ✨ SOLUTION 1.2: Decision records inside `docs/runs/<card>/decisions/`
- **Suggested Time Appetite:** **2 weeks** — *reuses the existing committed bundle directory and its commit-with-the-work habit.*
- **Description and Initial Scope:**
  - **IN:** records written under `docs/runs/<card>/decisions/<id>.md`; a cross-card aggregator that scans all 11+ card dirs; supersession by explicit field.
  - **OUT:** changing the manifest format; the bundle/SHA machinery; any single-card view.
- **How It Works:** Extends the existing `docs/runs/` convention instead of inventing a new tree. The aggregator must scan *every* card dir to know the global set, which is what makes supersession provable — a decision superseded by a decision in another card is only visible if the read is cross-card.
- **Strategy:** **Sustainable** — grows the convention already in the repo.
- **Main Value Areas:** *Optimize Functional Outcome*, *Reduce Effort and Sacrifice*.
- **Future Leverage Potential:** *Medium-high.* Keeps everything in one place; but couples decision lifetime to card lifetime — an archived card could orphan an active decision. That coupling must be handled explicitly or it becomes a new phantom-wait class.
- **New Use Case Potential:** *Medium.* Per-card decision history is a bonus.
- **Assumptions:**
  - The user is willing to keep the decision corpus inside per-card directories.
  - Card directories are reliably committed (currently 11/11 exist — encouraging).
  - Scoping the read correctly across cards is easier than adding a new top-level tree.

### 🥉 ✨ SOLUTION 1.3: Machine-checkable schema + a gate that refuses to advance without it
- **Suggested Time Appetite:** **6 weeks** — *a gate is only as good as the writer's completeness, and completeness is the hard part.*
- **Description and Initial Scope:**
  - **IN:** a strict schema with required fields; a validator in `lib/` with a node test (per AGENTS.md: state-machine logic lives in `lib/` with a test); enforcement at the advance gate.
  - **OUT:** UI; backfill; prose inference.
- **How It Works:** Turns "a decision record should exist" into a refusal — and per AGENTS.md, **a refusal must name a valid redirect**, or it is a deadlock with a good error message. The gate redirects to "write the decision record", not to a dead end.
- **Strategy:** **Dominant** — becomes the standard by which any future decision record is judged.
- **Main Value Areas:** *Optimize Functional Outcome*, *Increase Perception of Achievement* (the card can honestly claim the decision was recorded).
- **Future Leverage Potential:** *High.* The validator is reusable by the blueprint.
- **New Use Case Potential:** *Medium.*
- **Assumptions:**
  - The user wants a hard gate rather than a best-effort view.
  - A blocking gate at that point in the workflow is acceptable to the maintainer.
  - Required fields are few enough that people actually fill them in (the manifest's `—` proves what over-specified metadata produces).

### ✨ SOLUTION 1.4: One append-only `docs/decisions.md` ledger
- **Suggested Time Appetite:** **2 weeks** — *one file, one parser, trivial to build.*
- **Description and Initial Scope:**
  - **IN:** a single markdown file, one section per decision, newest last, supersession by an explicit marker.
  - **OUT:** per-decision files, concurrent-merge safety, anything scalable.
- **How It Works:** Simplest possible substrate. Chronological order makes "latest" unambiguous — which directly dodges H4, the lexicographic-sort failure.
- **Strategy:** **Discrete** — fine for a handful of decisions, wrong the moment two cards record decisions concurrently (merge conflicts on one file).
- **Main Value Areas:** *Reduce Effort and Sacrifice*.
- **Future Leverage Potential:** *Low.* Single-writer bottleneck; will need splitting later.
- **New Use Case Potential:** *Low-medium.* Reads nicely as a human changelog.
- **Assumptions:**
  - The number of decisions stays small enough that merge conflicts are rare.
  - A single file is easier for the maintainer to read than a directory.
  - No tooling will need to write it concurrently.

### Verdict on SOURCE A
**A.1 ranks first overall.** It is the only option where "provably absent" is a property of the *data* (the record says it is superseded) rather than a property of a *reader* (which rows it chose not to show). That distinction is the card's whole DoD, and it is the direct lesson of H2.

---

## 🥈 💡 OPPORTUNITY 2: SOURCE B — A derived view over what is already committed

- **Future Leverage Potential:** *Low-medium.* Adds no new artifact, so it adds no new substrate — every downstream consumer is downstream of a guess about prose.
- **New Use Case Potential:** *High, but shallow.* Can be re-run over any corpus, which makes it a good diagnostic and a good scaffold for A.
- **Honest framing:** On the measured facts, SOURCE B **cannot satisfy the card's DoD today.** The only committed prose with decision shape is 7 RFC files, all hand-written, with `Status:` headers in 4 distinct prose dialects (`partially implemented (P0 done, P1–P3 pending — see §10)`, `implemented`, `draft`, `Phases 1–2 implemented. Phase 3 is intentionally deferred…`). Nothing in them is machine-readable.

**Description:** Read what is already committed and derive a decision set, without introducing a writer.

### 🥇 💡 SOLUTION 2.1: Parse `docs/rfc-*.md` `Status:` headers
- **Suggested Time Appetite:** **2 weeks** — *a parser and a card; the corpus is 7 files.*
- **Description and Initial Scope:**
  - **IN:** a `Status:`-line parser for the 7 committed RFCs; a mapping from the observed prose dialects to `active`/`superseded`; a committed-id convention (`rfc-question-contracts`).
  - **OUT:** any other document type; auto-detection of supersession beyond the literal `Status:` line.
- **How It Works:** The one genuine supersession signal in the committed corpus is a cross-reference in prose: `docs/rfc-file-claims-robustness.md:3` reads *"Status: implemented. `docs/rfc-file-claims-progress.md` is the execution log."* That is a human-maintained link — a parser can read it, but it fails silently the day someone stops writing it. Note the important distinction: it marks the RFC *implemented*, not *superseded*; there is no committed example of a superseded decision anywhere in the repo.
- **Strategy:** **Discrete** — an honest reading of 7 documents that someone happened to commit.
- **Main Value Areas:** *Reduce Effort and Sacrifice*, *Increase Perception of Achievement*.
- **Future Leverage Potential:** *Low.*
- **New Use Case Potential:** *Medium.* The `Status:` convention is a reusable pattern for RFC triage generally.
- **Assumptions:**
  - The user accepts a view derived from prose with no enforcement.
  - The 7 RFCs are the decision set worth surfacing (they are *design* RFCs, not workflow decisions — a stretch).
  - A silent parse failure is tolerable (**it is not, per H2** — this assumption is the option's main weakness).

### 🥈 💡 SOLUTION 2.2: Derive from `FEATURES.md` prose
- **Suggested Time Appetite:** **4 weeks** — *the file is 3,317 lines and grouped by job-to-be-done.*
- **Description and Initial Scope:**
  - **IN:** section-level parsing of the job-to-be-done groupings; a feature as a "decision" proxy.
  - **OUT:** anything requiring supersession semantics; precise decision statements.
- **How It Works:** `FEATURES.md` is required by AGENTS.md to gain a section whenever a user-facing feature is added, so it is *complete* in a way nothing else is. But it records *what exists*, not *what was decided*, and it is append-and-revise rather than supersede — a removed feature's entry is typically edited or deleted, which destroys the evidence that it was ever decided.
- **Strategy:** **Sustainable** — rides an existing, maintained convention.
- **Main Value Areas:** *Increase Perception of Achievement*, *Reduce Effort and Sacrifice*.
- **Future Leverage Potential:** *Medium.* A feature inventory is a downstream consumer worth having.
- **New Use Case Potential:** *Medium.*
- **Assumptions:**
  - A feature entry is a reasonable stand-in for a decision record.
  - "Was decided and later replaced" and "was never built" are not distinctions the maintainer needs. (**They are — that is exactly the card's DoD.**)

### 🥉 💡 SOLUTION 2.3: Derive from commit trailers (`Stelow-Card:`, `Stelow-Gaps:`)
- **Suggested Time Appetite:** **4 weeks** — *the trailer block exists in the manifests, but reading history needs git porcelain (H3).*
- **Description and Initial Scope:**
  - **IN:** a trailer convention carrying decision ids; a reader over `git log`.
  - **OUT:** anything not expressible as a commit trailer.
- **How It Works:** The trailers are already emitted in `docs/runs/<card>/manifest.md` (`Stelow-Card`, `Stelow-Artifacts`, `Stelow-Gaps`), so the *convention* exists — but it carries counts, not decisions, and it lives inside manifests that parse to 0 rows. Reading history means the first `git log` call in production code.
- **Strategy:** **Differentiated** — commit metadata is genuinely durable and travels with the change.
- **Main Value Areas:** *Optimize Functional Outcome*, *Increase Perception of Achievement*.
- **Future Leverage Potential:** *High* if it becomes the repo-wide convention; the infrastructure is reusable.
- **New Use Case Potential:** *High.*
- **Assumptions:**
  - The team will adopt a new trailer convention.
  - Invoking git from production code is acceptable (**new dependency — H3**).
  - Trailers are read more reliably than files.

### 💡 SOLUTION 2.4: Derive from `AGENTS.md` rule paragraphs
- **Suggested Time Appetite:** **2 weeks** — *one file, high signal.*
- **Description and Initial Scope:** **IN:** parse the load-bearing rule paragraphs (e.g. "Transitions are enforced in one place"); treat a rule as an active decision. **OUT:** the whole document; refactor-detection.
- **How It Works:** AGENTS.md is genuinely the repo's highest-value decision record — its doctrine on terminality, on never touching `skills/`, on release cadence is a set of live decisions. But it is one hand-written document with no `id`, no status, and no supersession marker.
- **Strategy:** **Discrete.**
- **Main Value Areas:** *Reduce Effort and Sacrifice*.
- **Future Leverage Potential:** *Low.*
- **New Use Case Potential:** *Low.*
- **Assumptions:**
  - AGENTS.md paragraphs are the decisions the team actually cares about.
  - One document is a sufficient corpus.

### Verdict on SOURCE B
**Useful as a scaffold and a diagnostic, wrong as the deliverable.** B.1 is the best 2-week artifact in this analysis — and it is best used as a *fixture*: a small committed corpus to develop and test the reader against before SOURCE A has a writer. It cannot satisfy "provably absent", because prose has no field that can *say* so.

---

## 🥉 💡 OPPORTUNITY 3: SOURCE C — Promote existing runtime receipts into the committed corpus

- **Future Leverage Potential:** *Very high.* These are decisions the system has **already made and already recorded**; only the location is wrong. Fixing the location is smaller than inventing a record format and captures more real data.
- **New Use Case Potential:** *Medium-high.* Unifies the receipt with the decision.
- **Honest framing:** SOURCE C is blocked by one line of code and one `.gitignore` line — which makes it both the highest-leverage and the most likely to be underestimated. Gate receipts are written to `.stelow/approvals/${workflow.dirHash}/${spec.receipt}` (`server/runtime/card-gates.ts:62`), and `.stelow/` is gitignored at `.gitignore:10`. Receipts exist on disk for many cards (`ls .stelow/approvals/` returns 5+ dirs) and **none of them are committed**.

**Description:** The system already produces decision evidence. Stop throwing it away at the git boundary.

### 🥇 💡 SOLUTION 3.1: Write gate receipts to a tracked path
- **Suggested Time Appetite:** **2 weeks** — *one path constant, plus whatever the ignore rules require.*
- **Description and Initial Scope:**
  - **IN:** receipts written under a tracked directory (e.g. `docs/runs/<card>/approvals/`); the read side pointed at the new path; existing readers updated.
  - **OUT:** changing what a receipt contains; the gate logic itself.
- **How It Works:** `GATES` in `server/runtime/gate-vocabulary.ts:11-13` already declares `{ artifact, receipt }` pairs — the vocabulary is there, the *destination* is the problem. Moving the path makes real, already-generated decisions visible in git.
- **Strategy:** **Differentiated** — highest data-per-effort in this analysis.
- **Main Value Areas:** *Optimize Functional Outcome*, *Reduce Effort and Sacrifice*.
- **Future Leverage Potential:** *High.* Every future gate approval becomes a committed, readable record.
- **New Use Case Potential:** *Medium-high.* Audit trails, compliance-by-accident, review entry points.
- **Assumptions:**
  - Committed receipts do not leak anything sensitive (**they must be checked — a gate receipt naming an approval is fine; one naming a person approving a rejected plan is a different question**).
  - Writing to a tracked path does not break existing readers keyed to `.stelow/approvals/`.
  - The receipt is a faithful record of a decision (it is a *gate approval* — it records "approved", not necessarily "decided this way", which is a real semantic gap).

### 🥈 💡 SOLUTION 3.2: Bundle receipts into `docs/runs/<card>/` at export time
- **Suggested Time Appetite:** **4 weeks** — *reuses the export path but inherits its broken manifest.*
- **Description and Initial Scope:** **IN:** receipts copied into the bundle dir at export; manifest rows for them. **OUT:** fixing the manifest's `—` SHA.
- **How It Works:** Export already runs and already writes a manifest. But the manifest writes `—` where the parser at `lib/run-bundle.mjs:41` demands hex, so **bundling more content into a manifest that parses to zero rows multiplies nothing.** This solution is blocked behind fixing the manifest format — worth stating plainly, because it is the trap: the export path *feels* like the natural home.
- **Strategy:** **Sustainable.**
- **Main Value Areas:** *Reduce Effort and Sacrifice*.
- **Future Leverage Potential:** *Medium.*
- **New Use Case Potential:** *Medium.*
- **Assumptions:**
  - The manifest is fixed first (**it is not, today**).
  - Copying at export time is equivalent to writing at decision time (it is weaker — a decision recorded and then deleted before export leaves no trace).

### 🥉 💡 SOLUTION 3.3: Force-add receipts past the ignore rule
- **Suggested Time Appetite:** **2 weeks** — *a small, self-contained escape hatch.*
- **Description and Initial Scope:** **IN:** an explicit, documented allowlist of paths added with `git add -f`; a test asserting only those paths bypass `.gitignore`. **OUT:** general ignore-policy changes.
- **How It Works:** The precedent already exists in this repo — `.gitignore:17-19` documents exactly this move for BB workflows ("to share a workflow intentionally: `git add -f .bb/workflows/<name>.js`"). Reusing an established convention is cheap and reviewable.
- **Strategy:** **Discrete.**
- **Main Value Areas:** *Reduce Effort and Sacrifice*.
- **Future Leverage Potential:** *Low* — it is a workaround, not a design.
- **New Use Case Potential:** *Low.*
- **Assumptions:**
  - A force-add path is durable (it is **not**: the file stays untracked until someone remembers, so this fails the proof requirement silently).
  - The maintainer will not forget the force-add. (**They will, under time pressure — this is the option most likely to produce a lie by omission.**)

### 💡 SOLUTION 3.4: A background exporter mirroring receipts into `docs/decisions/`
- **Suggested Time Appetite:** **6 weeks** — *a daemon/cron that keeps a committed mirror in sync.*
- **Description and Initial Scope:** **IN:** an exporter; a committed mirror; a freshness marker. **OUT:** anything beyond receipts.
- **How It Works:** Solves the location problem without touching the runtime write path, at the cost of a moving part and a sync lag.
- **Strategy:** **Sustainable.**
- **Main Value Areas:** *Reduce Effort and Sacrifice*.
- **Future Leverage Potential:** *Medium.*
- **New Use Case Potential:** *Medium.*
- **Assumptions:**
  - A sync job is acceptable operational weight for this team.
  - The mirror's freshness is checkable (**needs its own staleness check — a mirror that silently lags reports stale safety**).

### Verdict on SOURCE C
**C.1 is the highest leverage per unit of effort in this analysis, and it should be done regardless of which SOURCE wins.** It converts decisions the system already makes from invisible to committed. It is not sufficient alone: a gate receipt records *approval*, not *the decision and its supersession*, so it populates the corpus without providing an identity key (see ID.3 below).

---

## ✨ OPPORTUNITY 4: SOURCE D — A one-shot backfill of historical decisions

- **Future Leverage Potential:** *Low-medium.* Backfill is a snapshot; it does not compound.
- **New Use Case Potential:** *Low.* Done once, it has no ongoing behaviour.
- **Honest framing:** The card says "the current decision set is **visible**". A backfill makes historical decisions visible; it does not make *current* ones visible unless a forward path exists too. **Backfill without a writer produces a frozen artifact that will be wrong within one sprint** — and, per H2, a view that confidently shows last quarter's decisions is more dangerous than an empty one, because it looks populated.

**Description:** Recover decisions that already exist in history or prose.

### 🥇 ✨ SOLUTION 4.1: Extract the 7 committed RFCs by hand, once
- **Suggested Time Appetite:** **2 weeks** — *7 documents, one-time.*
- **Description and Initial Scope:** **IN:** hand-authored decision records for the 7 RFCs, in SOURCE A's format; the RFCs referenced as evidence. **OUT:** automation; completeness claims.
- **How It Works:** Cheap, honest, and it produces the fixture corpus the reader needs. But it is 7 *design* RFCs, not workflow decisions — it seeds the mechanism rather than answering the card.
- **Strategy:** **Discrete.**
- **Main Value Areas:** *Increase Perception of Achievement*.
- **Future Leverage Potential:** *Low-medium.* Best used as the test fixture for A.
- **New Use Case Potential:** *Low.*
- **Assumptions:**
  - The 7 RFCs are worth treating as decisions.
  - A hand-authored snapshot is a sufficient starting corpus.

### 🥈 ✨ SOLUTION 4.2: Extract from git history
- **Suggested Time Appetite:** **6 weeks** — *requires git porcelain in production code for the first time (H3).*
- **Description and Initial Scope:** **IN:** a bounded history reader; heuristic extraction of decision statements. **OUT:** anything requiring semantic judgment.
- **How It Works:** `git log` knows what happened; it does not know what was decided. Heuristics over commit messages will produce false positives — and a false positive in a "decisions" view is a fabricated decision.
- **Strategy:** **Disruptive** — a genuinely different source.
- **Main Value Areas:** *Reduce Time to Achievement*.
- **Future Leverage Potential:** *High* if done well; the git reader is reusable.
- **New Use Case Potential:** *High.*
- **Assumptions:**
  - Invoking git from production code is safe and available (**unproven — H3**).
  - Commit messages carry decisions (they do not; AGENTS.md's own commit rules make them terse conventional commits).
  - Heuristic false positives are acceptable (**they are not — a wrong decision is worse than a missing one**).

### 🥉 ✨ SOLUTION 4.3: Backfill from manifests' "Missing"/"Gaps" sections
- **Suggested Time Appetite:** **2 weeks** — *the text is already written.*
- **Description and Initial Scope:** **IN:** parse the `## Gaps` and `## Missing (registered but unreadable at export)` sections. **OUT:** the manifest `## Files` table, which parses to 0 rows.
- **How It Works:** `docs/runs/card_48uuhus1/manifest.md` documents 6 gaps and 5 escalations plus a 16-item "Missing" list in readable prose, entirely outside the machine-readable table. **This is the clearest demonstration in the repo that the committed corpus holds real information that the current parser discards entirely.** It is a strong argument that the first fix belongs in the parser, before any new format is designed.
- **Strategy:** **Discrete.**
- **Main Value Areas:** *Optimize Functional Outcome*.
- **Future Leverage Potential:** *Low.*
- **New Use Case Potential:** *Low.*
- **Assumptions:**
  - Gap/escalation records are decisions (they are *outcomes* — adjacent, not identical).

### ✨ SOLUTION 4.4: No backfill — forward-only, with prospective proof
- **Suggested Time Appetite:** **2 weeks** — *a scope decision, not a build.*
- **Description and Initial Scope:** **IN:** an explicit statement that the view is forward-only; absence proved prospectively. **OUT:** any historical claim.
- **How It Works:** Aligns the card with H2: the deliverable becomes "a decision recorded now is visible, and a decision superseded now is provably absent" — a claim that is *true on day one*, unlike any backfill claim.
- **Strategy:** **Discrete** — and honestly the most aligned with the repo's own doctrine.
- **Main Value Areas:** *Increase Perception of Achievement* (honesty over coverage).
- **Future Leverage Potential:** *Medium* — it keeps the door open for a backfill later without ever having made a false claim.
- **New Use Case Potential:** *Low.*
- **Assumptions:**
  - The team prefers a true small claim to a broad false one (**AGENTS.md's doctrine says yes**).

---

## 🔑 The two harder questions, ranked

### 🥇 IDENTITY — what is a decision's dedup key?

Path-keying is already ruled out by measurement (H6): `card-detail-artifacts.ts:50` and `artifact-manifest.mjs:66` key on path strings, so three copies of one decision at three paths yield three rows.

| Rank | Key | Why | Verdict |
|---|---|---|---|
| 🥇 | **ID.3 Explicit stable `id`** | An author-declared id is the only key that survives re-execution (H5), cross-card supersession, and reformatting. It is also what makes a supersession record *expressible*. | **Winner** |
| 🥈 | ID.2 Normalized title + body digest | Robust without author discipline; cannot express "these two are the same decision" when wording drifts, which is exactly when it matters. | Good fallback for legacy rows |
| 🥉 | ID.1 Content hash | Only merges *byte-identical* copies. Two genuine restatements of one decision never collide. Fails at the easy cases and succeeds only at the trivial ones. | Weak alone |
| ✨ | ID.4 Path-keyed | Today's behaviour. Three copies ⇒ three rows (H6). | **Rejected** |

**The recommendation:** explicit `id` as the primary key, with a normalized-digest fallback for records predating the field. Content hash alone is the tempting wrong answer — it looks rigorous and dedupes only the cases nobody needed help with.

### 🥇 PROOF — what mechanism could *prove* a superseded decision is absent?

This is the hard half of the DoD, and H2 disqualifies most answers by construction: *"a check that cannot fail is worse than no check."*

**Ranked:**

1. 🥇 **PR.1 — the DoD trio: `git ls-files` + parse + a test that fails when the row reappears.** A test asserting *"this superseded decision id appears in zero rows of the parsed committed corpus"* is a check that *can* fail — invert the behaviour and it goes red. It requires `git ls-files` (H3: first use in production code, but it is the standard, well-understood tool, and `bundleCommitted` at `cli-bundle-writer.ts:220` is the nearest precedent for a committed-state predicate — though it is working-tree-only and single-card-scoped, so there is no cross-card committed predicate to reuse). This is the mechanism the card's DoD sentence is actually asking for.
2. 🥈 **PR.2 — a negative assertion over the parsed corpus, not a filter.** Assert on the *corpus* rather than on what the view chose to render. A UI filter that drops a superseded row proves nothing about whether the row exists; only an assertion over the full parsed set proves absence. Cheap, and a strict improvement on any filter-based approach.
3. 🥉 **PR.3 — tombstones.** Supersession as a first-class committed record (`supersedes: DEC-014`). Makes absence a *positive claim in the data* rather than a claim about a query. Highest integrity, and it depends entirely on SOURCE A shipping an `id`.
4. ✨ **PR.4 — a CI gate on the committed corpus.** Runs PR.1 in CI so a regression is caught before merge rather than at review. Cheap *given* PR.1; worthless alone. Note the repo's own lesson from AGENTS.md: a gate nobody waits for is a gate that gets skipped.

**The recommendation:** PR.1 as the spine, with PR.3 as the upgrade that only SOURCE A can supply. PR.2 is the minimum honest substitute if the record format stays path-keyed.

---

## 🎯 The ranked answer to the central question

| Rank | Source | Impact | Effort | What it breaks |
|---|---|---|---|---|
| 🥇 | **A.1 `docs/decisions/<id>.md`** | High — the only option where absence is a property of the data | 4 wks | Nothing; adds a tracked tree. Requires a writer at the decision point (the main unknown) |
| 🥈 | **C.1 tracked gate receipts** | High — *already-generated* decisions become visible | 2 wks | Receipt readers keyed to `.stelow/approvals/` (`card-gates.ts:62`); needs a sensitivity check on receipt content |
| 🥉 | **A.3 schema + advance gate** | High — enforces the contract | 6 wks | Advance flow; **must name a valid redirect** or it is a deadlock (AGENTS.md) |
| 4 | **A.2 records in `docs/runs/<card>/decisions/`** | Medium-high | 2 wks | Couples decision lifetime to card lifetime — an archived card could orphan an active decision |
| 5 | **D.4 forward-only + PR.1** | Medium-high, and *true on day one* | 2 wks | Nothing. Gives up the "visible current set" claim until a writer exists |
| 6 | **B.1 `docs/rfc-*.md` Status parsing** | Low-medium — best as a **fixture**, not a deliverable | 2 wks | Nothing; adds a parser that fails silently (H2) |
| 7 | **A.4 single ledger** | Low-medium | 2 wks | Single-writer merge contention |
| 8 | **B.3 commit trailers** | Medium, high leverage if adopted | 4 wks | Requires team-wide convention change + git porcelain (H3) |
| 9 | **B.2 `FEATURES.md` derivation** | Low-medium | 4 wks | Feature ≠ decision; append-revise destroys supersession evidence |
| 10 | **C.3 force-add** | Low | 2 wks | **Silently untracked if forgotten — the classic lie by omission** |
| 11 | **D.1 hand backfill** | Low (good fixture) | 2 wks | Snapshot only |
| 12 | **C.2 bundle receipts** | **Blocked** | 4 wks | Manifest parses to 0 rows; more rows into an unparseable manifest multiply nothing |
| 13 | **B.4 `AGENTS.md` paragraphs** | Low | 2 wks | One document, no ids, no supersession |
| 14 | **D.2 git-history extraction** | Low, risky | 6 wks | Fabricated decisions from heuristic matching; first git dependency |
| 15 | **B.2/C.4 variants** | Low | — | — |
| 16 | **D.3 manifest gaps** | Low, but diagnostic gold | 2 wks | Nothing — and it shows where the real committed information already is |

---

## ⚠️ Cross-cutting constraints any implementation must respect

1. **Naming (H1).** Resolve the collision with model routing (`lib/decision-points.mjs`, 6 points) **before** code. Pick a term that cannot be confused — this is cheap now and expensive after.
2. **A `FEATURES.md` entry ships in the same commit** (AGENTS.md). The view is user-facing; no entry means the feature does not exist.
3. **State-machine logic belongs in `lib/` with a node test** (AGENTS.md), following `inbox-events` / `ask-cancel` precedent — never inline in `server.ts`.
4. **UI rules are enforced by tests**: `card-surface-consistency`, `card-design-tokens`, `card-information-hierarchy`. A section starts closed unless `live`/`blocking`; every fact has exactly one home.
5. **Never touch `skills/` or `data/stelow`** (sync-owned), and never restart `bb-daemon.service`.
6. **Do not inherit `latestSpecTech`'s lexicographic-max rule** (H4). Use an explicit version field or numeric-aware comparison.
7. **A refusal must name a valid redirect** (AGENTS.md terminality doctrine).

---

## 🔑 Bottom line

**The card's real question is not "how do we deduplicate decisions" — it is "what is a decision record, and who writes it".** The committed corpus contains 0 parseable rows, 1 non-manifest file, and no spec corpus at all; nothing in it is a decision. So the ranking is dominated by the writer, not the reader.

The recommendation: **A.1 (a committed, id-bearing decision record) as the spine, C.1 (tracked receipts) as an immediate independent win that pays for part of it, and PR.1 as the proof mechanism** — with **D.4** as the honest fallback if no writer can be identified at the decision point. **B.1's RFC parsing is worth building first as a fixture**, because the reader needs a committed corpus to be tested against and none exists.

And the guardrail, straight from this repo's own doctrine: a superseded decision that is merely *hidden* has not been proved absent. Build the assertion, or do not claim the DoD.