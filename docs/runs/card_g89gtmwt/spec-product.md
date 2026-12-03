---
workflow_id: card_g89gtmwt
name: slice-a-active-decisions-view
intent: feature
product_type: software
quality: production
supervisor: high
exploration_count: 3
exploration_hybrid: true
review_mode: Product Spec + Interface + Scopes
review_mode_source: setup
domains_detected: []
appetite_fit: fits — six hill-chart decisions, one already resolved by a settled decision, two mechanical. Risk is concentrated in H1/H2, not spread thin. No cut proposed on complexity grounds.
appetite_fit_detail: >-
  The single proposed cut (the panel) is not a complexity cut: it is a phenotype of
  the durable primitive and carries a named kill criterion. Per the skill's
  estimation-bias rules this must not be read as a size judgement — no scope is cut
  for being complex.
assumptions_resolved:
  - core_flow: "CONFIRMED by user — reader-initiated, closed-by-default section on the card (card-detail-rpc-contract.ts:21-34, 'Asked when the reader asks'). Not an advance-time gate: that shows nothing to a reader returning to finished work."
  - target_user: "CONFIRMED by user, WITH CORRECTION — a single operator always (no auth, no scoping, no per-project settings), BUT the project repo may be a team/company GitHub repo into which the card is merged, so the committed record is shared and read by people who were not present for the decision. See context/assumptions-receipt.md Q2."
  - business_rules: "CONFIRMED by user — identity is an author-declared id. Path-keyed provably fails (3 filenames -> 3 rows for one decision); content-hash merges only byte-identical text. With a shared-repo audience, text similarity is unreliable across authors; an id is not."
  - risk_domain: "CONFIRMED by user — absence asserted as zero rows on the parsed committed corpus, read from the supersede edge, never from the merged list the UI rendered. latestSpecTech is verified wrong past v9."
  - tech_hints: "CONFIRMED by user — new lib/ module + node test, one separate RPC, one DisclosureSection, no new dependency. git ls-files is a two-word argv on the existing runGitIn."
assumptions_mode: >-
  All five were answered on the card as the shape stage's `assumptions-confirmed`
  human-ask (required in this review mode). The user delegated each to the agent to
  resolve from context, and corrected Q2. Receipt with reasoning and citations:
  context/assumptions-receipt.md.
assumptions_consequence: >-
  Q2's correction adds one constraint not in the original request: the reader is a TEAM
  in a shared repository, so the committed record is a contract between people rather
  than a private note. It adds no scope to this slice — it is the strongest argument yet
  for AC-1 and for the seeded population being IN rather than deferred. Interface and
  Architecture should treat "auditable by someone who was not there" as first-class.
decision_source: context/settled-decisions.md (all seven findings selected by the user)
evidence:
  - runs/exec_89wrnsyu/recon/setup.md
  - runs/exec_ni3y84vj/strategic/context.md
  - runs/exec_74q5kemf/recon/shape.md
  - strategic-insights.md
  - context/settled-decisions.md
---

# Shape — Active decisions view (Slice A)

## Problem

When someone opens a card after a week away, they cannot tell what is currently
settled. The plugin commits an execution-evidence bundle per card
(`docs/runs/<card>/manifest.md`) but commits **no decision record at all**, so there is
no committed answer to "what do we currently believe".

Measured, not assumed, at `8f514e1e`:

- `docs/runs/` holds **11** card directories and **1** non-manifest file.
- `parseBundleManifest` returns **0 rows for all 11** manifests.
- No committed `spec-product.md` / `spec-tech.md` exists; every real spec is under
  gitignored `.stelow/` (`.gitignore:10`).
- No product-decision record exists anywhere. Every existing `decision-*` is model
  routing (`lib/decision-points.mjs`, 6 points) — `docs/decision-routing.md` states
  "no point sits at a stage transition or artifact acceptance", which is exactly
  where these decisions live.

The consequence is sharper than the empty corpus: **both Done clauses of the original
request pass vacuously on an empty panel.** Zero rows means "the current decision set
is visible" and "a superseded decision is provably absent" both succeed with no filter
implemented. That is `plannedTaskGhosts`' failure — "a check that cannot fail is worse
than no check" (`lib/spec-scope-reader.mjs:235`) — reproduced at component level, and
the defect it records (33 done beside 19 phantom pendings under a "12/12 scopes
complete" heading) is what an unfalsifiable panel looks like from outside.

## Solution

Build the **enabling primitive** and its **falsifier**. The panel is one phenotype of
it and is cuttable on a named criterion.

### Scope boundaries

IN scope:

1. **A committed decision record** — explicit author-declared `id`, a status, and a
   `supersedes:` edge. Committed to the project, never under `.stelow/`.
2. **A seeded population** — a committed fixture corpus containing at least one
   **superseded** decision, so the absence claim is falsifiable from the first commit.
   Without this, deliverable 3 below is a check that cannot fail.
3. **The absence test** — assert the superseded `id` yields **zero rows from the
   committed corpus**, read from the supersede edge. Never from the merged list the UI
   chose to render.
4. **A `lib/` resolver + node test** — resolves the active set over committed files via
   the existing `runGitIn`, deduplicated by declared `id`.
5. **`OWNERS` extended first** — extend `tests/vocabulary-one-owner.test.mjs` with the
   decision/resolution status axis **before** the vocabulary is named, so naming stays
   reversible.
6. **The reader** — one closed-by-default `DisclosureSection` over the substrate.

OUT scope, stated rather than implied:

- **The writer at the decision point.** Out of scope by settled decision 1, and its
  location is genuinely unknown. This is why the forward-only fallback (settled
  decision 5) stays available at zero cost.
- Any backfill of historical decisions. The seed corpus is a **fixture**, not history.
- Changing model routing, `skills/`, or `data/stelow`.
- Adopting `bd` or any external tracker.
- Cross-card joins, ADR export, blueprint sync — revisit triggers, not this slice.

### The six decisions (hill chart)

| # | Decision | Status |
|---|---|---|
| H1 | Make the record committed before making it visible | **settled** |
| H2 | What is a decision? Nothing committed is labelled one | **open — the core of this spec** |
| H3 | Identity for dedup | **resolved** — declared `id` (settled 3); precedent `canonicalTaskId` (`lib/spec-scope-reader.mjs:216`) |
| H4 | What proves absence? Not an implicit latest-by-sort | kind **settled** (explicit edge); form **open** |
| H5 | Name it something that is not `decision-*` | blocked on `OWNERS` extension |
| H6 | The reader | settled — closed disclosure, cuttable (settled 7) |

H1 first because no reader design recovers it: with no committed record, H2–H6 are
invisible work. The measurement says H1 is currently unbuilt — the corpus is empty.

## Definition of Done (Product)

- [ ] The current decision set is visible from git-committed artifacts alone.
- [ ] A superseded decision is provably absent — asserted on the corpus, falsifiable.
- [ ] The view never reads `.stelow/` as source of truth; `git ls-files` is the reader.
- [ ] The DoD is falsifiable on commit one, not vacuously true.

## Acceptance Criteria

1. **Given** a committed corpus containing an active decision and a decision superseded
   by it, **when** the active set is resolved, **then** the active decision appears
   exactly once and the superseded one appears in **zero** rows — where "zero rows" is
   asserted against the parsed corpus, never against a rendered list.
2. **Given** two committed records carrying the **same declared `id`** (the writer-side
   duplication shape measured at `lib/run-bundle.mjs:14`, where three executions of one
   stage yield three permanent filenames), **when** the active set is resolved, **then**
   they collapse to one entry.
3. **Given** two committed records with the **same title but different declared `id`**,
   **when** the active set is resolved, **then** they remain **two** entries — a declared
   id is the identity, and identical prose is not a merge signal.
4. **Given** a superseded record whose supersede edge is written as a multi-line YAML
   list (the real, unparsed convention on `runs/exec_ckn7uyxl/audit/evidence.md`), **when**
   the corpus is parsed, **then** it is read correctly — the convention is not
   parse-stable today and the fixture that breaks a naive reader ships on purpose.
5. **Given** a repository where `.stelow/` contains decisions the committed corpus does
   not, **when** the active set is resolved, **then** no `.stelow/` file is read and no
   gitignored decision appears in the result.
6. **Given** an empty committed corpus, **when** the view renders, **then** it shows an
   explicit empty state — never a blank section that reads as "no decisions exist".
7. **Given** a committed record whose `id` is not parseable or whose `status` is unknown,
   **when** the corpus is parsed, **then** the reader **refuses** with a message naming
   the offending file and id, rather than silently dropping it — per AGENTS.md, a
   refusal names a valid redirect.
8. **Given** a reader opens the section on a card, **when** they do not open it,
   **then** no git subprocess runs on the card-open path
   (`server/card-detail-rpc-contract.ts:21-34` — the cost rule that motivates a separate RPC).
9. **Given** `superseded` is already an owned term (`lib/inbox-events.mjs:13`) and
   `decision-*` already means model routing (`lib/decision-points.mjs`), **when** the new
   vocabulary is introduced, **then** the new const is covered by `OWNERS` — including
   the array shape, which the current `*LABELS|*MAP` regex does not catch.
10. **Given** the panel ships and is never opened for four weeks, **when** the criterion
    is evaluated, **then** the panel is deleted and the record kept — the kill criterion
    is stated, not implied.

## Risks and Rabbit Holes

### Risks

- **The panel ships empty and satisfies every clause.** Highest risk, and the reason the
  seed corpus is IN scope rather than deferred. Mitigation: AC-1 asserts against the
  corpus; AC-6 makes emptiness visible.
- **A check that cannot fail.** If no writer ever writes a record, the contract is
  unwritten and therefore unfalsifiable. Mitigation: the four-week negative trigger —
  zero hand-written records means take the forward-only option and let the record go.
- **Two schemes for one concept** (`lib/spec-scope-reader.mjs`, "two schemes for one
  concept is the defect"). `superseded` already has an owner. Mitigation: settle H5 by
  extending `OWNERS` first.
- **Reader inherits a broken version rule.** `latestSpecTech` (`server/scopes.ts:143`)
  returns `spec-tech_9.md` for revisions 1–11 and `isSpecTechFile`
  (`lib/tracking-paths.mjs:53`) returns `null` for the unversioned `spec-tech.md` that
  exists today. The new resolver must not reuse either.
- **The panel may not be needed at all.** Live and unresolved: `stelow export` + `grep`
  serves the same job at a fraction of the cost, and AGENTS.md prizes YAGNI.
- **The record's readers are a team, its writer is one operator.** Per the Q2 correction,
  the card merges into a repository belonging to a team or company, so other humans read
  the committed decision record weeks later without having been present for the decision.
  A panel whose absence claim is verified against what it rendered reports safety to
  exactly the audience least able to check it. This is why AC-1 asserts on the corpus.

### Rabbit holes (timeboxed)

- R1 corpus population · R2 the definition of a decision · R3 the absence mechanism's
  form · R4 naming + the `OWNERS` array gap · R5 subprocess cost (default: own RPC,
  `sharedCheckoutExposure` precedent).

## Deliberately not decided here

The definition of a decision (H2), the concrete form of the absence edge (H4), and
committed-vs-present are left to Interface and Architecture. Per the chosen contract,
these are precisely the decisions a human or a recorded receipt settles — not ones this
spec should invent.

## Evidence hygiene

Every code fact carries `path:line`. All six load-bearing measurements were executed
against this checkout at `8f514e1e` and reproduce. External evidence (Fowler ADR, MADR,
log4brains #107, beads `bd merge`) is inherited from the context synthesis and is not
re-cited as independently verified here. Community sentiment on decisions-panel UX was
not surveyed. **The zero-rows measurement is the most perishable fact this spec rests
on — re-run it before committing to a plan.**

## Alternatives considered

| Alternative | Why it was not chosen |
|---|---|
| Read the committed run bundles | measured empty: 0 of 19 manifests parse |
| Read the gitignored receipts store | not committed, so it dies with the workspace |
| Resolve currentness from `supersedes` edges | the store's guarantees do not travel with a file |

## Dangers and uncertainties

- The corpus may stay empty, which is why the kill criteria are corpus-side.
- Two vocabularies for "current" (status here, edges in the store) are accepted knowingly.
- The read costs one subprocess per path; the cap is named and surfaced.

## Unanswered questions

- Whether the writer belongs in this slice or a later card.
- Whether a batched read is worth a second runner above the cap.

## Out of scope

The writer, the agent-facing transport, caching, `.stelow/` reads, UI editing and backfill.

## Scope Table

| Scope | Outcome | Depends on |
|---|---|---|
| `record-grammar` | one file becomes one record or one refusal | — |
| `corpus-reader` | one strict read returns one of four states | record-grammar |
| `panel` | one closed section plus its registration | corpus-reader |
