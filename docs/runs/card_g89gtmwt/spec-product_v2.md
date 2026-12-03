---
workflow_id: card_g89gtmwt
name: slice-a-active-decisions-view
intent: feature
product_type: software
version: 2
supersedes: plans/spec-product.md
quality: production
supervisor: high
exploration_count: 3
exploration_hybrid: true
review_mode: Product Spec + Interface + Scopes
review_mode_source: setup
domains_detected: []
appetite_fit: cuts_needed
appetite_fit_detail: >-
  WITHDRAWN AND RESTATED. v1 claimed `fits` on a Lean budget; the critique showed that claim
  was false and this run withdraws it rather than quietly retaining it. Two drivers, neither of
  which is complexity preference: (a) the agent consumption path moved from OUT to IN by gate
  decision VQ1; (b) the critique found correctness requirements the first spec lacked — a state
  enum, a pinned grammar, per-row provenance. 9 hill decisions, 3 surfaces, 4 feasibility
  mispricings. Per the skill's estimation-bias rules this is flagged as an ESTIMATE THAT MAY BE
  INFLATED, and the cut decision is the human's, taken at the scope stage.
assumptions_resolved:
  - core_flow: "CONFIRMED — reader-initiated, closed-by-default section (card-detail-rpc-contract.ts:21-34). Not an advance-time gate."
  - target_user: "CONFIRMED WITH CORRECTION — one operator always; the project repo may be a team/company repo into which the card merges, so the committed record is read by people who were not present for the decision."
  - business_rules: "CONFIRMED — identity is an author-declared id. Path-keyed provably fails (3 filenames -> 3 rows); content-hash merges only byte-identical text."
  - risk_domain: "CONFIRMED — absence asserted as zero rows on the parsed corpus, read from the supersede edge, never from the rendered list."
  - tech_hints: "CONFIRMED THEN SUPERSEDED BY VQ2 — a new strict sibling reader exported alongside runGitIn. runGitIn itself is NOT modified: its deps (git-evidence.ts:353-359) feed five surfaces that depend on fail-soft."
critique_resolution:
  at: 2026-10-12T09:20:00+00:00
  source: runs/exec_9jk0ttlx/critiques/critique-report.md
  verdict: incomplete (30 findings, 10 critical / 12 important / 2 minor; 0 falsified)
  decisions: critiques/gap-resolution.md
  VQ1_agent_path: IN — add an AC and a DoD line
  VQ2_strict_reader: new strict sibling reader alongside runGitIn
  VQ3_committed: HEAD only (git ls-tree -r HEAD)
  VQ4_vocabulary_cleanup: OUT — regex shape widening only, cardinality-bounded
decision_source: context/settled-decisions.md (7 findings) + critiques/gap-resolution.md
evidence:
  - runs/exec_89wrnsyu/recon/setup.md
  - runs/exec_ni3y84vj/strategic/context.md
  - runs/exec_74q5kemf/recon/shape.md
  - runs/exec_9jk0ttlx/critiques/critique-report.md
  - runs/exec_uoieod6y/recon/shape.md
  - strategic-insights.md
  - context/settled-decisions.md
---

# Shape v2 — Active decisions view (Slice A)

## Problem

Unchanged from v1 and re-verified: opening a card after a week away, nobody can tell what is
currently settled. The plugin commits an execution-evidence bundle per card but commits **no
decision record**. Measured at `8f514e1e`: 11 card directories under `docs/runs/`,
`parseBundleManifest` returns **0 rows for all 11**, no committed spec anywhere.

The sharper consequence survives critique: **both Done clauses pass vacuously on an empty
panel.** That is the `plannedTaskGhosts` class of failure (`lib/spec-scope-reader.mjs:235`) —
"a check that cannot fail reports safety it does not provide" — at component level.

v1's diagnosis held. What failed was the layer between "we know why" and "someone can build it
and falsify it". This version fixes that layer.

## The record grammar (H1 — pinned here, before anything consumes it)

A committed decision record is a Markdown file with **YAML frontmatter**. Three required
fields, one optional.

```yaml
---
id: decision-evidence-proven-on-corpus   # REQUIRED
status: active                           # REQUIRED, closed enum
title: Absence is proven on the corpus   # REQUIRED
supersedes: []                           # OPTIONAL, list of declared ids
---
```

**`id`** — REQUIRED. Character class `[a-z0-9]+(-[a-z0-9]+)*`, lowercase, hyphen-separated,
1–64 chars. Normalisation: trim surrounding whitespace only. **Case-sensitive.** An `id` is
the sole identity: two records sharing an `id` are the same decision; two records sharing a
`title` are not. Precedent: `canonicalTaskId` (`lib/spec-scope-reader.mjs:216`).

**`status`** — REQUIRED. Closed enum: `active | superseded | withdrawn`. No other value
parses. **`superseded` is not reused** — that token is owned by inbox-row resolution
(`lib/inbox-events.mjs:13`) with a different subject (an event, not a decision). Naming a
separate enum is the honest answer to the one-owner violation the critique found
(`RESOLUTION_REASONS` declared three times). See H5.

**`title`** — REQUIRED, non-empty after trim, free text. **Display only.** Never an identity
key (AC-3).

**`supersedes`** — OPTIONAL. Items are **declared decision `id`s**, never paths and never
filenames. A path-shaped item (`./`, `/`, or ending in `.md`) is a **parse refusal** naming
that file and the offending item. This is a deliberate narrowing: the only real-world
precedent for the multi-line form (`runs/exec_ckn7uyxl/audit/evidence.md`) holds run
**paths** and is gitignored (`.gitignore:10`), so it has no committed referent and cannot be
the contract.

The body is free prose and is **never parsed**. Nothing outside frontmatter is load-bearing.

## The locator (H2 — positive allowlist)

A shape-matching locator over `git ls-files` would read the repo's own test fixtures as
decisions: `git ls-files` yields **1726 paths, 20 under `tests/fixtures/`**. So the locator is
a **positive allowlist**, not a shape match:

- **Tracked**: exactly `docs/decisions/<name>.md`, one directory, no globbing.
- **Committed**: `git ls-tree -r HEAD`, scoped to that path — **HEAD only** (VQ3). Not the
  index. A staged-but-uncommitted record is invisible, and a teammate's superseding commit
  that landed after this card's branch point is invisible until merge. That is the honest
  reading of "git-committed" for a shared-repo audience, and it is why per-row provenance is
  load-bearing (AC-11).
- **Fixtures live outside the locator**: `docs/decisions/_fixtures/`. The leading underscore
  and the underscore directory are excluded by the exact-path rule, not by a special case.

Scoping the read to one directory also fixes the buffer ceiling: the full `git ls-files`
output measures **60305 bytes / 1726 paths** (~35 B/path) against the inherited
`timeout: 15_000` — a ~29k-file ceiling. The read is scoped, not the buffer raised.

## Readers and state (H4 — the highest-leverage fix)

**Two machine-readable readers**, both over the same `lib/` resolver:

1. **The panel** — a closed-by-default `DisclosureSection` on the card (human reader).
2. **The agent path** — machine-readable, read by the next card's agent (VQ1, IN).

**The strict reader is a new sibling**, exported alongside `runGitIn`. `runGitIn` is NOT
modified: its deps (`server/runtime/git-evidence.ts:353-359`) feed five surfaces — card
staleness, the verify judges, the diff RPC, working-tree evidence, discard eligibility — all
of which depend on its fail-soft contract.

**State enum on every reader response** — `{ ok | unreadable | empty | populated }`:

- `unreadable` — the corpus could not be measured (non-git cwd, git error, timeout, buffer
  overflow, null workspace path).
- `empty` — measured successfully, zero records.
- `populated` — measured successfully, ≥1 record.

**An unreadable corpus never renders as an empty corpus.** `runGitIn` collapses all four
failure modes into `{ok:false, stdout:''}` through one `done(...)` at
`git-evidence.ts:61-79`, and its own docstring calls that a confident lie. The repo already
owns the right shape: `EXPOSURE_REASONS` carries `unreadable-tree`
(`lib/shared-checkout-exposure.mjs:43-46`) with the sentence "a reason that could not be
measured never renders as a clean one" (`:51`). The panel's empty state and its unreadable
state are visually distinct.

## Acceptance Criteria

**Substrate (holds whether or not the panel survives)**

1. **Given** a committed corpus with an active record and a record it supersedes, **when**
   the active set resolves, **then** the active record appears once and the superseded `id`
   appears in **zero rows of the parsed corpus** — asserted against the corpus, never
   against a rendered list.
2. **Given** two committed records sharing one declared `id`, **when** resolved, **then**
   they collapse to one entry.
3. **Given** two committed records sharing a `title` but different `id`s, **when** resolved,
   **then** they remain **two** entries.
4. **Given** a `supersedes:` list written in multi-line YAML form, **when** parsed, **then**
   every item is read. A fixture ships in committed form exercising this.
5. **Given** a `supersedes:` item that is path-shaped, **when** parsed, **then** it is a
   refusal naming the file and the item — **and names its only door: "edit this file and
   commit"** (AGENTS.md: a refusal must name a valid redirect).
6. **Given** a record missing a required field, an `id` outside the character class, or a
   `status` outside the enum, **when** parsed, **then** it is a refusal naming file, field
   and offending value, with the same single door.
7. **Given** `.stelow/` contains decisions the committed corpus does not, **when** resolved,
   **then** no gitignored file is read and none appears in the result.
8. **Given** an empty committed corpus, **when** resolved, **then** the state is `empty` —
   and this branch is exercised by a node test over a **temp repo**, not by the shipping
   repository, which is seeded (v1's AC-1 and AC-6 were mutually exclusive states of one tree;
   that contradiction is resolved).
9. **Given** a git error, a timeout, a buffer overflow, or a null workspace path, **when**
   resolved, **then** the state is `unreadable` — never `empty`. One bad record among twenty
   is a **row-scoped** refusal that leaves the other nineteen readable; a whole-corpus
   failure is `unreadable`. Precedence is explicit: row-scoped refusal ⊂ `ok`.
10. **Given** a card with no workspace (exploratory cards return `path: null`,
    `server/runtime/card-detail.ts:223`), **when** the section renders, **then** it states the
    corpus could not be read — it does not claim there are none.
11. **Given** any record that resolves, **when** rendered, **then** its row names its
    committed file and the HEAD sha it was read at. Provenance is load-bearing because
    "committed" now means HEAD specifically.

**Agent path (VQ1 — IN)**

12. **Given** a committed corpus, **when** the agent path reads it, **then** it returns the
    same resolved active set as the panel — one resolver, two surfaces — in a form an agent
    can consume without parsing the UI.
13. **Given** the same corpus read twice without an intervening commit, **when** compared,
    **then** both reads agree. The absence claim does not vary with cache state.

**Panel**

14. **Given** the section is closed, **when** a reader has not opened it, **then** no git
    subprocess runs — stated **attributably**: the decisions RPC adds no git subprocess to
    the card-open path; `cardDetail`'s handler and its transitive calls are unchanged. (v1's
    version was malformed — Given contradicted When — and already false, because
    `cardDetail` already reaches `recoveryGitEvidence` and `gitTouchedSince` via
    `question-staleness.ts:127,:142`. The cost rule is about this feature's contribution, not
    the path's total.)
15. **Given** the section is opened, **when** the reader opens it, **then** the fetch fires
    on that open — controlled `open`/`onToggle` or a summary action control — and **never** in
    a bare `useEffect(…, [])`. `DisclosureSection` renders `{children}` unconditionally
    (`components/disclosure.tsx:153`), and the nearest precedent fetches on mount
    (`artifact-inventory.tsx:249`); copying it ships the subprocess on every card open.
16. **Given** the section is loading, **when** in flight, **then** it shows a loading state
    (precedent: "Checking the audit trail…", `artifact-inventory.tsx:250`).
17. **Given** a load error, **when** the reader can retry, **then** an actionable recovery
    control is offered (precedent: "Re-check", `artifact-inventory.tsx:263`), and the state
    names `unreadable` rather than implying absence.
18. **Given** a summary action control is used, **when** built, **then** it meets the
    `min-h-11` touch floor. Both precedents diverge against it: `file-occupancy.tsx:65` is a
    raw `<button>` with no `min-h-*` (and increments the debt ceiling,
    `tests/debt-ceiling.test.mjs:88-105`), `catch-up-section.tsx:46` uses `ui/Button` at
    `h-8`. Copying either fails CI.
19. **Given** the closed section, **when** rendered, **then** its hint carries the active
    count (repo's own answer, `tests/card-surface-consistency.test.mjs:130` — "put the count in
    the hint so closing costs the number and not the list"), and that count is sourced
    without a card-open subprocess. **Known tension**: AC-14 and this clause pull opposite
    ways; resolving it is Interface's work, not silently dropped.
20. **Given** the section renders project-scoped data, **when** a reader sees it, **then** the
    subtitle states project scope ("what this repository currently holds"). The corpus is
    project-scoped; the surface is per-card. Without the subtitle, every card shows an
    identical list under a card-scoped title — one fact with N homes, which
    `tests/card-information-hierarchy.test.mjs:9` forbids. `FACT_HOMES` registration is
    required, plus a check against `BuildArtifacts` already listing the same committed path.
21. **Given** more records than the display cap, **when** the list truncates, **then** order,
    cap, and truncation copy are stated, and the supersede edge renders per row.

**Vocabulary (VQ4)**

22. **Given** a new status enum, **when** `tests/vocabulary-one-owner.test.mjs` runs, **then**
    the array const shape is caught. The forward regex requires `= {` (`:53`), so array consts
    pass silently today. **Three edits are required** — forward (`:53`), inverse (`:78`), and
    the `OWNERS` map (`:34-41`) — not one. The 17 pre-existing unowned declarations
    (`RESOLUTION_REASONS` declared three times: `lib/inbox-events.mjs:13`,
    `server/inbox-contract.ts:12`, `server/inbox.ts:56`) are **OUT** and recorded, not fixed
    here.

**Same-commit repo entries (AGENTS.md)**

23. **Given** this ships a user-facing feature and a new portable `lib/` module, **when** it
    merges, **then** `FEATURES.md` carries an entry and the upstream blueprint carries the
    matching edit. Both were missing in v1 and would have surfaced only at diff-gate.

## Definition of Done (Product)

**Substrate clauses** — these hold whether or not the panel survives (settled decision 7):

- [ ] The current decision set is resolvable from git-committed artifacts alone, HEAD only.
- [ ] A superseded decision is provably absent — asserted on the parsed corpus, falsifiable.
- [ ] The reader never reads `.stelow/`; an unreadable corpus never renders as empty.
- [ ] An agent can consume the same resolved set the panel shows.
- [ ] The DoD is falsifiable on commit one, not vacuously true.

**Panel clauses** — **vacuous if the panel is cut**:

- [ ] The current decision set is visible in a card section, with per-row provenance.

## Risks and Rabbit Holes

- **A timeout rendering as "no decisions exist."** Mitigated by the state enum (AC-9); the
  enum is the single highest-leverage fix in this version.
- **A check that cannot fail.** If no writer ever writes a record, the contract is
  unwritten. Mitigation: the four-week negative trigger (below), not more assertions.
- **The fixture renders as real decisions.** v1's risk register anticipated "ships empty" —
  **wrong**. Empty was the safe failure. The real one is invented records at full authority.
  Mitigated by `_fixtures/` outside the locator, AC-8's temp-repo branch, and per-row
  provenance.
- **The absence proof is circular** if fixtures sit inside the locator: absence proven
  against records the same commit authored, by a parser the same commit wrote. H2 resolves
  it; AC-1 must be driven from a temp repo.
- **The panel may not be needed at all.** Live and unresolved: `stelow export` + `grep`
  serves the same job at a fraction of the cost, and AGENTS.md prizes YAGNI. With the agent
  path now IN, a second consumer exists — which weakens this argument but does not retire it.
- **The record's readers are a team, its writer is one operator** (Q2). A panel verified
  against what it rendered reports safety to exactly the audience least able to check it.
- **Two schemes for one concept.** `superseded` is both the collision and an existing owner.
  Resolved by a separate status enum (H5), not by reuse.

### Rabbit Holes (timeboxed)

R1 definition of a decision · R2 agent surface form · R3 `decision-*` name ·
R4 render order/cap/overflow · R5 the 17 unowned declarations (OUT) · R6 whether the
sibling half is presentation quality — inferred from `sw-card_rbkbfyqy`'s existence, **not**
from a quotation, because the parent card was never triaged.

## Kill criteria (stated, not implied)

- **Panel**: if it ships and is never opened, delete it. Restated on the corpus-side trigger
  in `context/settled-decisions.md`, because `DisclosureSection` records no open event —
  `AC-10`'s instrument does not exist and a criterion nothing can evaluate is not one.
- **Substrate**: four weeks with zero hand-written records → no writer exists → take the
  forward-only option and let the record go.

## Scope boundaries

### IN scope

1. The pinned record grammar above (three required fields, closed status enum, id
   character class and normalisation).
2. A positive-allowlist locator over `docs/decisions/<name>.md`, HEAD only.
3. A `lib/` resolver with a node test, over a **new strict sibling reader** — `runGitIn`
   unchanged.
4. A committed fixture corpus at `docs/decisions/_fixtures/`, **outside** the locator,
   including one superseded decision and one multi-line `supersedes:` list.
5. The state enum `{ok | unreadable | empty | populated}` with row-scoped refusal precedence.
6. Per-row provenance (committed file + HEAD sha read at).
7. Two readers over one resolver: the panel section **and** the agent path (VQ1).
8. `OWNERS` widening — const shape only, three edits, cardinality-bounded (VQ4).
9. `FEATURES.md` entry and the upstream blueprint edit, in the same commit.

### OUT of scope, stated

- The writer at the decision point (location unknown) — revisit trigger.
- The 17 pre-existing unowned declarations (VQ4).
- Adopting `bd` or any external tracker.
- The sibling half of the parent split (presentation quality) — inferred, not confirmed.
- Anything under `skills/` or `data/stelow`.

## Deliberately not decided

Definition of a decision · agent surface form · the `decision-*` name · render order, cap
and overflow · whether the sibling half is presentation quality.

## Evidence hygiene

Every code fact carries `path:line`. All measurements were executed against this checkout at
`8f514e1e` and reproduce. **Correction carried from the rework**: `isSpecTechFile`
(`lib/tracking-paths.mjs:52`) returns a **boolean**, not `null` — only `latestSpecTech` does.
v1 and `context/settled-decisions.md` both misstated this and both are corrected; a literal
reading of the old text writes a `=== null` guard where a falsy guard is needed. The most
perishable fact remains the zero-rows corpus measurement.

## Solution

The slice ships a reader for committed settled-decision records and one closed card section that
renders them. This revision is superseded; the shipped solution is `plans/spec-product_v3.md`
(pure parser, pure corpus fold, thin strict git read, own RPC fragment, one disclosure section).

## Alternatives considered

| Alternative | Why it was not chosen |
|---|---|
| Read the committed run bundles | measured empty (0 of 19 manifests parse) |
| Read the gitignored receipts store | not committed, so it dies with the workspace |
| Resolve currentness from edges | the store's guarantees do not travel with a file |

## Dangers and uncertainties

- The corpus may stay empty; the kill criteria are corpus-side.
- Two vocabularies for "current" (status here, edges in the store) are accepted knowingly.
- The read costs one subprocess per path, capped and named.

## Unanswered questions

- Whether a committed writer belongs here or in a later card.
- Whether a batched read is worth a second runner above the cap.

## Out of scope

The writer, the agent-facing transport, caching, `.stelow/` reads, UI editing and backfill.

## Scope Table

| Scope | Outcome | Depends on |
|---|---|---|
| `record-grammar` | one file becomes one record or one refusal | — |
| `corpus-reader` | one strict read returns one of four states | record-grammar |
| `panel` | one closed section plus its registration | corpus-reader |
