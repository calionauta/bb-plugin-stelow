---
workflow_id: card_g89gtmwt
name: slice-a-settled-decisions-view
intent: feature
product_type: software
version: 3
revision: 3.1
supersedes: plans/spec-product_v2.md
quality: production
supervisor: high
exploration_count: 3
exploration_hybrid: true
review_mode: Product Spec + Interface + Scopes
review_mode_source: setup
domains_detected: []
appetite: Lean
appetite_fit: fits
appetite_fit_detail: >-
  v2 said cuts_needed. Two things moved: the agent-facing transport is OUT by the card's own
  decision, and the substrate v2 planned to invent already ships in code (decision receipts,
  PR #353), so the resolver half is free. What remains is one parser, one strict read, one
  section — three scopes. The single risk concentration is whether a record ever becomes
  committed at all, which the corpus-state Done clause and the kill criterion make observable
  instead of assumed.
assumptions_resolved:
  - core_flow: >-
      CONFIRMED — reader-initiated, closed-by-default section, own RPC for the subprocess cost
      (card-detail-rpc-contract.ts:21-34). Not an advance-time gate.
  - target_user: >-
      CONFIRMED WITH CORRECTION — one operator always; the repo may be a team repo the card
      merges into, so the record is read by people who were not present for the decision.
  - business_rules: "CONFIRMED — identity is a declared id; status decides which records are in force (card answer 2026-10-28)."
  - risk_domain: "CONFIRMED — absence asserted as zero rows on the parsed corpus, never on the rendered list."
  - tech_hints: "CONFIRMED — one shared strict git runner with an explicit strictness flag; runGitIn's five fail-soft consumers untouched."
critique_resolution:
  at: 2026-10-28T00:20:00+00:00
  source: critiques/critique-report-pass3.md
  verdict: incomplete (22 findings, 3 critical / 9 high / 8 medium / 2 low)
  decisions: critiques/decisions-receipt.md
  answers:
    - "Q1 done criterion — state the truth for both corpus cases"
    - "Q2 reader response — one state plus sibling details"
    - "Q3 in force — status decides; dangling edges and same-id disagreements refused"
    - "Q4 refusals — a visible row above the list, counted in the hint"
    - "Q5 appetite — cut the agent path from this slice"
    - "Q6 — uncached re-read with the commit shown; register in both design-test lists; one shared runner"
    - "Q7 — read the card workspace repo with its commit shown; fixtures at tests/fixtures/decisions/"
    - "Q8 naming — settled decisions under docs/settled/"
    - "Q9 kill criteria — required author field on the record"
critique_pass_4:
  at: 2026-10-28T02:30:00+00:00
  source: runs/exec_gx5pen2c/critiques/critique-report.md
  verdict: needs-revision (13 findings, 1 critical / 5 high / 4 medium / 3 low)
  resolutions: critiques/gap-resolution-pass4.md
  summary: >-
    All thirteen findings applied as spec corrections in this revision: absent directory is empty,
    defect-level table before the response type, record template in FEATURES.md, X-ray meta line
    renamed, recorded-commit fallback after discard, status-first same-id winner, list ordering and
    cap, unreadable copy table with a door, per-test temp repos, pinned hint string, per-row head,
    no silent truncation, and the blueprint proposal named as a separate upstream commit.
decision_source: >-
  context/settled-decisions.md (7 findings) + critiques/gap-resolution.md (VQ1-VQ4) +
  critiques/decisions-receipt.md (9 answers, 2026-10-28)
evidence:
  - runs/exec_fuiqwatj/recon/shape.md
  - runs/exec_74q5kemf/recon/shape.md
  - critiques/critique-report-pass3.md
  - critiques/decisions-receipt.md
  - context/settled-decisions.md
---

# Shape v3 — Settled decisions view (Slice A)

## Problem

Opening a card a week after it ran, nobody can tell what is still settled. The plugin commits
an execution bundle per card and commits **no decision record at all**.

Re-measured at `68849b42` (the plan's checkout was `8f514e1e`, 51 commits earlier):

| claim | measurement |
|---|---|
| committed card bundles | 11 directories, 12 files under `docs/runs/` |
| manifests that parse to rows | **0 of 19** (`parseBundleManifest`, `lib/run-bundle.mjs:41`) |
| committed records with a decision-shaped field | **0 files** (`git grep -lE '^(approved\|status\|supersedes):' HEAD -- docs`) |
| committed specs / plans | **0** — plans live in `.stelow/`, gitignored at `.gitignore:13` |
| `docs/decisions` at HEAD | **0 rows** |

So the two sources v2 named are empty *by construction*: a bundle corpus with nothing parseable
and a spec class with no instances. v2's Done clause could be satisfied by a panel with no row,
which is the `plannedTaskGhosts` failure — a check that cannot fail
(`lib/spec-scope-reader.mjs:235`) — at component level. That is the defect this version closes
by making the Done clause answer per corpus state instead of asserting visibility in the
abstract.

**The second change since v2 is bigger than a measurement: the substrate shipped.**
`78cf1573 feat: decision receipts as permission (#353)` lands a record grammar, an id rule, an
explicit supersede edge, a conflict detector, a store, a writer (`bb stelow decide`) and two
readers. v2 planned to invent all of it. What has never existed is a *list*: the UI reader is a
count sentence (`lib/decision-xray.mjs:21`) and the agent reader is a capped prompt block
(`server/runtime/decision-reads.ts:22`).

**And the gap that remains is the honest one:** `bb stelow export` bundles *registered artifacts
only* (`server/runtime/cli/cli-bundle-writer.ts:93-126`). Receipts are written to a gitignored
store and are never registered, so no receipt can reach a committed artifact today. This slice
ships the reader for committed records and does not ship the path that mints them.

## What already exists, and what this slice does not re-invent

| concern | shipped | where |
|---|---|---|
| record grammar (selection receipt) | id, kind, selectedId, scopeIds, supersedes[], reason, approvedBy | `lib/decision-receipts.mjs:23-61` |
| id rule | `[A-Za-z0-9_.-]{1,80}`, host-minted | `lib/decision-receipts.mjs:16, :72-86` |
| supersession | explicit edge, both directions | `lib/decision-lineage.mjs:17-31` |
| "current" + conflicts | `resolveLive()` → `{live, superseded, conflicts}`, edge-driven | `lib/decision-lineage.mjs:17, :40-51` |
| store + writer | gitignored JSON per card, `bb stelow decide` | `server/runtime/decision-store.ts:58, :102`; `cli-decide.ts:37` |
| readers | count sentence; capped-5 prompt block | `lib/decision-xray.mjs:21`; `decision-reads.ts:22-31` |

Three consequences the spec accepts rather than argues:

1. **The receipts store is not the corpus.** It is gitignored, per-card, and rewritten by id.
   This slice reads committed files only, so it does not read the store at all.
2. **The writer is out of scope, and this time for a measured reason.** v2 excluded it because
   "its location is genuinely unknown"; that premise is falsified — the writer is
   `bb stelow decide`. It stays OUT because adding a committed write is a different slice with a
   different blast radius (see *Deliberately not decided*).
3. **A file, not a second schema.** A committed record is a Markdown file with frontmatter. Its
   fields borrow the shipped names where they mean the same thing (`id`, `supersedes`,
   `approvedBy`) and add exactly one the shipped grammar lacks (`author`) plus the one this
   slice filters on (`status`).

## The record (pinned here, before anything consumes it)

A **settled decision** is one committed Markdown file under `docs/settled/`. Filename is free
form; identity is the declared `id`, never the path.

```markdown
---
id: panel-reads-committed-records
title: The panel reads only committed settled decisions
status: active
author: deploy
date: 2026-10-28
supersedes:
  - panel-reads-any-decision-file
---

One paragraph of rationale in the reader's own words.
```

| field | required | rule |
|---|---|---|
| `id` | yes | `^[A-Za-z0-9_.-]{1,80}$` — the shipped id rule, reused verbatim |
| `title` | yes | single line, 1–140 characters after normalisation |
| `status` | yes | exactly one of `active`, `superseded`, `withdrawn` |
| `author` | yes | non-empty; the instrument that makes "hand-written" observable |
| `date` | yes | `YYYY-MM-DD` |
| `supersedes` | no | zero or more ids; each must resolve to a declared `id` in the corpus |
| anything else | no | tolerated and ignored by the reader; never rejected |

**Normalisation (MED-03):** every scalar is trimmed and one pair of matching single or double
quotes is stripped. A list item is a line whose first non-space character is `-`; items may sit
at column 0 or be indented uniformly, and mixed indentation inside one list is a refusal.
Blank values are absent, not empty strings. `frontmatterBlock` is reused from
`lib/gap-registry.mjs:36-45`, not re-implemented.

**Status decides (card answer 3).** The reader drops every record whose own `status` is not
`active`. `superseded` and `withdrawn` are both dropped, and the `supersedes` list is
*evidence*, not the mechanism — a record marked `superseded` with no edge still disappears, and
a record marked `active` that some edge names stays visible. This is a deliberate divergence
from the shipped `resolveLive()`, which is edge-driven: the store is not committed, so its
guarantees do not travel with the file. The cost is two vocabularies for one concept and it is
accepted knowingly (see *Risks*, R2).

## The read (HEAD only, scoped, and it says which commit)

- One `git ls-tree -r HEAD --name-only -- docs/settled` from the **card's workspace repository**
  (`server/runtime/card-audit-trail.ts:42-43`).
- **An absent `docs/settled/` is `empty`, never a failure.** The pathspec exits 0 with zero rows
  whether the directory is missing or holds no file, and a repository that has never used the
  convention is the normal first-run state, not an error. No second probe is added to tell the two
  apart, because the difference is not observable to a reader and the distinction costs a
  subprocess on the first open of every install (pass-4 CRIT-01).
- `unreadable` is reserved for a tree that could not be read at all: no resolvable repository, an
  unborn `HEAD` (`git ls-tree` exits 128 with `fatal: Not a valid object name HEAD` before the
  path scope is consulted), a failed exec, or a timeout.
- **When the workspace path no longer resolves**, the read falls back to the commit the card
  recorded (`git_root` + `head_sha`, `server/runtime/question-staleness.ts:140-142`) and says so.
  Discard removes the worktree and deletes its branch (`server/runtime/card-lifecycle.ts:284-303`),
  so without the fallback a record committed on a card branch would vanish and the panel would
  answer `unreadable` on exactly the cards this feature exists for (pass-4 HIGH-04).
- Scoped, because the real ceiling is `maxBuffer` 1 MiB, not the timeout: 1855 paths / 64,566
  bytes / 34.81 B per path → ~30,125 paths fit (`server/runtime/git-evidence.ts:64, :70`).
- `HEAD` only, never the worktree: an uncommitted record is not a record (VQ3, unchanged).
- The response carries the resolved commit. When it differs from the commit the card recorded,
  the section labels itself a branch view instead of asserting a project fact from a snapshot.

## Reader response (card answer 2)

One discriminant plus siblings, the `auditTrailStatus` shape
(`server/lifecycle-rpc-contract.ts:315-326`). Defect level decides whether a record survives,
and the levels are pinned before the type because that ordering is what an implementer reads
first (pass-4 HIGH-01):

| defect | level | record | carrier |
|---|---|---|---|
| dangling `supersedes` item | record | **kept** — an evidence-only field cannot retire a decision | refusal naming file + item |
| unknown extra field | record | kept | nothing; tolerated silently |
| missing required field, bad `id`, bad `date`, unknown `status` | file | dropped | refusal naming file, field, value |
| two records with one `id` that disagree | corpus | one kept by precedence | refusal naming **both** files |
| two records with one `id`, byte-equal | corpus | one kept | nothing; silent collapse |

```ts
type SettledDecisionsRead =
  | { state: "unreadable"; cause: UnreadableCause; head: string | null }
  | { state: "empty";      head: string }
  | { state: "refused";    head: string; refusals: Refusal[] }
  | { state: "populated";  head: string; records: Row[]; refusals: Refusal[] };

type Row = { id: string; title: string; author: string; date: string; path: string;
             head: string; supersedes: string[] };

type Refusal = { kind: "record" | "file" | "corpus"; files: string[];
                 field: string | null; value: string | null;
                 reason: string; door: string };

type UnreadableCause = "no-workspace" | "not-a-repo" | "unborn-head"
                     | "exec-failed" | "timeout";
```

**Precedence, stated so the four members are disjoint:** `populated` = at least one usable
record (refusals may coexist above it); `refused` = files were present and none was usable;
`empty` = nothing was present; `unreadable` = the tree could not be read. `refused` is not a
second name for `empty`, and collapsing them is the false absence claim this slice forbids.

**Unreadable copy, one line each, with a door.** `no-workspace`: "This card's checkout is gone
and its recorded commit could not be read." `not-a-repo`: "This checkout is not a git
repository." `unborn-head`: "This repository has no commit yet." `exec-failed` / `timeout`:
"Reading the record set failed." The door for every one of them is closing and reopening the
section, which re-reads with no cache (AC-13) — stated here so a failure is never a string with
no action behind it (pass-4 MED-02).

**Ordering and size.** The corpus is project-wide, so the list is ordered newest `date` first,
then `id`, and capped at 25 rows with an "N more" line naming the remainder — the section is
closed by default, and an uncapped list would make every card's panel a changelog (pass-4
MED-01).

## Solution

A closed **Settled decisions** disclosure on a build card, fed by its own RPC, listing only
records whose own `status` is `active`, read from committed Markdown files under `docs/settled/`
at one git commit. Refusals render above the list; the subtitle names the commit, the omission
(uncommitted records are not shown) and the fact that receipts counted elsewhere are a different
set. The parser, the corpus fold and the git read are three separately testable ranks.

## Alternatives considered

| Alternative | Why it was not chosen |
|---|---|
| Read `docs/runs/<card>/` bundles | measured 0 of 19 manifests parse — a corpus that cannot answer |
| Read the gitignored receipts store | not committed, so a decision would vanish with the workspace |
| Resolve currentness from `supersedes` edges | the store's guarantees do not travel with a committed file; status decides |
| Ship a writer in this slice | different blast radius, and the corpus must prove it is used first |
| Cache the read | reopening is the refresh; a cache is a second answer to "what is current" |

## Dangers and uncertainties

- **The corpus stays empty.** The section may be a view of nothing; the kill criteria exist for
  that and are corpus-side, not code-side.
- **Two vocabularies for "current".** The committed record is status-driven while the receipts
  store is edge-driven. Accepted knowingly, with a revisit trigger.
- **A discarded checkout.** A record committed on a card branch can vanish with the branch; the
  recorded-commit fallback answers "what was committed then" and says so.
- **Cost of the read.** One listing plus one content read per path, capped; unbenchmarked.

## Unanswered questions

- Should the writer ever mint a committed record? Out of this slice; the corpus must be used first.
- If the corpus grows past the read cap, is a batched reader worth a second runner? Left open; the
  cap is named and surfaced rather than silent.
- Does an operator read this on completed cards only? The section mounts on every build card today.

## Out of scope

The writer, any committed mirror of the receipts store, an agent-facing transport, editing or
restoring records from the UI, reading `.stelow/`, caching, per-project settings, backfill and
cross-card aggregation.

## Scope Table

| Scope | Outcome | Depends on |
|---|---|---|
| `record-grammar` | one file parses to one record or one refusal with a door | — |
| `corpus-reader` | one strict, commit-addressed read returns one of four disjoint states | record-grammar |
| `panel` | one closed section, its RPC at four anchors, and the counter rename | corpus-reader |

## Acceptance Criteria

1. **Given** a committed corpus with one `active` record and one record it `supersedes`, **when**
   the reader runs, **then** exactly the active record is returned.
2. **Given** a record whose `status` is `superseded` and that no edge names, **when** the reader
   runs, **then** it is absent — status alone decides, and a test asserts this shape directly.
3. **Given** a record whose `status` is `active` and whose id appears in another record's
   `supersedes`, **when** the reader runs, **then** it is present, and the disagreement is a
   refusal rather than a silent drop.
4. **Given** a `supersedes` item that resolves to no declared id, **when** the reader runs,
   **then** the record is still returned and a refusal names the file and the item, with the door
   "edit this file and commit" — a dangling edge is evidence-level, so it cannot hide a decision.
5. **Given** two records with one `id` whose fields disagree, **when** the reader runs, **then**
   the winner is chosen by precedence — `active` before non-active, then newest `date`, then path
   order as the final tiebreak — the record is listed once, and a corpus refusal names both
   paths. Byte-equal copies collapse silently. A filename can never retire a live decision.
6. **Given** a missing required field, an id outside the character class, a malformed date, or an
   unknown `status` value, **when** the reader runs, **then** that file is dropped with a refusal
   carrying field, value and door, and the rest of the corpus still returns.
7. **Given** quoted scalars and a multi-line `supersedes` list, **when** the reader parses,
   **then** one decision yields one record and the list yields one item per entry.
8. **Given** a repository with no `docs/settled/`, **when** the reader runs, **then** the state is
   `empty` and the copy says no record is committed — an absent directory is the normal state of
   an install that has not used the convention, not a failure.
9. **Given** an unborn `HEAD`, an unresolvable repository, a failed exec or a timeout, **when** the
   reader runs, **then** the state is `unreadable` with the cause's copy line, and it never renders
   as `empty`.
10. **Given** at least one refusal, **when** the panel renders, **then** every refusal is a row
    above the list carrying its kind, file(s), field, value and door, and the section is not
    pixel-identical to the empty state.
11. **Given** the panel is open, **when** it renders, **then** the subtitle states the commit that
    was read and that uncommitted records are not shown — the omission is visible, not implied.
12. **Given** the workspace path no longer resolves, **when** the reader runs, **then** it reads
    the commit the card recorded and labels the section accordingly, rather than answering
    `unreadable` for a workspace that was discarded after the record was made.
13. **Given** the workspace commit differs from the commit the card recorded, **when** the panel
    renders, **then** it labels itself a branch view and names both commits.
14. **Given** the section is reopened, **when** it fetches, **then** it re-reads with no cache, so
    a record committed after the card ran appears without a reload ritual.
15. **Given** the section hint with the section closed, **when** the state is `populated` or
    `empty`, **then** it shows the active count, including `0`; when refusals exist it appends
    their count in the refusal tone; when the state is `unreadable` it shows no number rather than
    a zero that would read as a clean corpus.
16. **Given** the new RPC, **when** it is registered, **then** all four points are edited —
    contract, factory, `wiring/gate-surfaces.ts`, `wiring/rpc-surfaces.ts` — and a test asserts
    the map entries rather than the layering alone.
17. **Given** the new section file, **when** the change lands, **then** it is in `SECTION_FILES`
    and the unearned-section list in `tests/card-surface-consistency.test.mjs`, uses
    `SECTION_SURFACE` and a named disclosure family, and starts closed.
18. **Given** the reader, **when** a test exercises it, **then** it uses one shared strict runner
    with an explicit strictness flag — not a fourth git runner, and not a change to the five
    fail-soft consumers of `runGitIn`.
19. **Given** the reader's cases, **when** they run, **then** the repository path is an argument of
    the pure resolver and each corpus case builds its own temporary repository
    (`mkdtemp` + `git init` + `git commit`, per `tests/audit-trail-e2e.test.mjs:49-53`) — never the
    live checkout, which is shared and dirty. `tests/fixtures/decisions/` holds the parser's table
    only, because the reader is path-scoped to `docs/settled/` and cannot read it.
20. **Given** the column and list order, **when** the corpus exceeds the cap, **then** the newest
    25 are shown, ordered by `date` descending then `id`, with an "N more" line naming the rest.
21. **Given** a row, **when** it is rendered or copied out of the panel, **then** it carries its own
    `head`, so a record quoted into a PR or a comment still names the commit that proved it.
22. **Given** `title` longer than 140 characters or a `date` that is not a real calendar date,
    **when** the reader parses, **then** the file is refused rather than silently truncated or
    coerced — no silent normalisation may change what a record says.
23. **Given** the shipped surface, **when** the commit lands, **then** `FEATURES.md` carries the six
    frontmatter fields as a copy-paste block with one paragraph on when a record is worth writing,
    and describes the section. `docs/` is not the home for it (`docs/README.md:5-7`: user docs live
    upstream), so the block ships in the FEATURES entry.
24. **Given** the existing X-ray meta line that already prints `Decisions: N`
    (`components/detail/scope-xray.tsx:78`, `FEATURES.md:303`), **when** this slice lands, **then**
    that line is renamed to "Decision receipts" in the same commit, so two counters with different
    corpora and different rules cannot be read as one. The new section's subtitle states that
    receipts are not counted there.
25. **Given** the portable pattern this slice introduces, **when** the commit lands, **then** the
    matching blueprint edit is proposed in the upstream stelow checkout (AGENTS.md,
    "Upstream blueprint") — no such file exists in this repo, so AC-23's FEATURES entry is the
    only local documentation and the upstream proposal is a separate commit that must be named.
26. **Given** the panel, **when** it is reviewed, **then** every control is `min-h-11` with
    `cursor-pointer`, and every type size is a named step of `lib/design-tokens.ts`.
27. **Given** the kill criteria, **when** they are evaluated, **then** `author` makes a
    hand-written record observable from the corpus and the panel criterion is a corpus-side
    trigger (records committed, records superseded, age of the newest record) — no open counter
    is added to a read-only disclosure.

## Definition of Done (Product)

- [ ] **With at least one committed record and one it retires:** opening the card's *Settled
      decisions* section shows the active record with its id, author, date and file, and the
      retired one is provably absent — asserted on the parsed corpus, not on the rendered list.
- [ ] **With zero records:** the section states that nothing is recorded, which is a different
      rendering from a failed read. A panel with no row cannot satisfy the clause above.
- [ ] **With a broken corpus:** an unreadable file or a dangling edge produces a refusal row
      above the list naming file, field, value and fix, counted in the hint.
- [ ] The view reads committed files only, states the commit it read, and never reads `.stelow/`.

## Risks

- **R1 — the corpus stays empty and the panel is a tab nobody fills.** The real risk, not the
  empty rendering. Mitigated by honesty, not by code: the Done clause states both corpus cases,
  the empty state says "no record committed", and the kill criterion is a corpus-side trigger.
  If no record lands, the section should be deleted rather than kept as decoration.
- **R2 — two vocabularies for "current".** The committed record is status-driven; the shipped
  store is edge-driven (`resolveLive`). Accepted because the store is not committed, and named
  here so the divergence is a decision rather than a drift. Revisit trigger: if the store ever
  becomes committed, this reader must adopt `resolveLive` instead of keeping a second rule.
- **R3 — branch view mistaken for project truth.** A record committed on a branch would otherwise
  be asserted as the project's decision set. Mitigated by AC-13's label.
- **R7 — the record dies with the workspace.** Discard removes the worktree and deletes its branch
  (`server/runtime/card-lifecycle.ts:284-303`), so a record committed on a card branch is gone and
  the card outlives it. Mitigated by AC-12's fallback to the recorded commit, which is immutable
  and answers "what was committed then"; a record discarded before it ever reached the project
  branch is lost, and that is stated rather than hidden.
- **R8 — two decision counters.** The X-ray already prints `Decisions: N` from the receipt store,
  edge-driven and per-card, while this section prints settled decisions from committed files. Two
  numbers answering different questions on one screen read as a contradiction. Mitigated by AC-24's
  rename to "Decision receipts" and by the subtitle's statement of what is not counted here.
- **R4 — silent omission of uncommitted work.** The exact-path locator cannot surface a
  gitignored or uncommitted file, so a check that "`.stelow/` never leaks" cannot fail. AC-11
  replaces it with a visible statement of what was read and what was omitted (MED-08).
- **R5 — a fourth git runner.** Every previous surface grew its own. AC-16 spends the one shared
  runner now, while it is cheap.
- **R6 — the noun.** `decision` already owns 75 tracked paths, and unlike v2's framing the owner
  is this concept's neighbour (the receipt subsystem). Resolved by naming the record *settled
  decision* at `docs/settled/` and stating in `FEATURES.md` which sense the section means.

#### Rabbit holes (timeboxed, must not become scope)

- **Receipt → committed path.** Whether `decide` or `export` should write a committed record is
  the next slice's question, not this one. Do not open it.
- **The `—` SHA row.** One hand-edited manifest hides the corpus's only row
  (`lib/run-bundle.mjs:41`). Minutes to note, not a backfill project.
- **Backfill.** Measured: nothing to backfill (0 records, 0 specs). Do not prove it twice.

## Kill criteria (stated, and now checkable)

- If no settled decision is committed within two release cycles of this shipping, delete the
  section rather than keep a view of nothing. The instrument is the corpus itself — record
  count and the age of the newest record — which `author` and `date` make readable.
- If every record in the corpus is superseded within one cycle and no new one appears, the
  convention is not being used and the section goes with it.

## IN scope

Three scopes, in the order they can land.

### record-grammar — the file format, its parser and its fixtures

Pin the frontmatter grammar above, implement a pure parser in `lib/` (reusing
`frontmatterBlock`), and commit the fixture corpus under `tests/fixtures/decisions/`: one active
record, the record it supersedes, a withdrawn record, a dangling edge, a same-id pair, a quoted
scalar, a multi-line list, and one file missing `author`. Node tests assert parsed output, not
source shape.

### corpus-reader — the strict read and the refusal rules

One shared git runner with an explicit strictness flag, a scoped `ls-tree -r HEAD -- docs/settled`
against the card's workspace repo, and the merge/refuse rules: status decides, dangling edges are
refused, same-id disagreements resolve to a fixed winner plus a refusal. Returns the discriminant
response above. Node tests cover the empty, refused, populated and unreadable cases.

### panel — the card section, its registration, and the one-line rename

A closed `DisclosureSection` titled *Settled decisions*, fed by its own RPC (four registration
points), showing rows with id, title, author, date, file and commit, refusals above the list, the
commit in the subtitle, and the pinned hint. Same commit: both design-test lists, `FEATURES.md`
with the copy-paste record template, and the X-ray meta line renamed to "Decision receipts" so the
two counters cannot be read as one.

## OUT scope, stated

- **The agent-facing transport.** Cut by card answer 5. The resolver's output is structured and
  reusable by a later card; nothing agent-readable ships here.
- **The writer.** `bb stelow decide` and the export bundle writer are untouched.
- **Any committed mirror of the receipts store.** That is the next slice (see *Rabbit holes*).
- **Reading `docs/runs/<card>/` and specs as decision sources.** Measured empty (0 parseable
  rows, 0 instances), so reading them adds a false-absence surface and no row.
- **Editing, deleting, or restoring a record from the UI.** The files are the interface.
- **Backfill, migration, permissions, per-project settings, cross-card aggregation.**
- **Fixing the writer's silent dangling edge.** Recorded as a known defect (`decision-store.ts:102`,
  `decision-lineage.mjs:19-27`); the reader refuses what the writer tolerates.

## Deliberately not decided

- **Where a record becomes committed.** v3 is forward-only: a person commits a Markdown file.
  The alternative — `export` bundling the store — is named in the recon (W1) and deferred.
- **Row copy and interaction states.** Hover, focus, keyboard traversal and the work pattern are
  the interface stage's, per LOW-01.
- **Whether the section ever gains a create affordance.** Out until the corpus proves it is used.

## ⚡ Critical decisions for gate review

1. **Forward-only corpus (W3).** No writer change ships; a settled decision exists when someone
   commits a file under `docs/settled/`. Follows from card answers 1 and 8: no invented record,
   and the record class is `settled decisions`. The alternative (bundling receipts at export) is
   one write path away and belongs to its own card.
2. **Status decides, and diverges from the shipped edge-driven lineage.** Follows card answer 3.
   Cost named in R2; the revisit trigger is written down.
3. **The panel is the only cut candidate.** If this feels too large at review, cut the panel and
   keep the reader plus its tests — the Done clause then reads "the parser resolves and refuses
   correctly", and the corpus is ready for a panel in a later card.
4. **Six corrections from the second review, applied to this revision.** An absent
   `docs/settled/` is `empty`, not a failure. A dangling edge keeps its record. Refusals carry
   one or many files by defect level. The same-id winner is status first, then date, then path.
   The section falls back to the card's recorded commit when its workspace is discarded. The
   existing `Decisions:` meta line is renamed to "Decision receipts" so the two counters cannot be
   read as one. Each one is a spec-level fix inside the shape this slice already had; none adds a
   surface.

## Evidence hygiene

- Every code fact carries `path:line` at `68849b42`, re-read by the shape recon; three line
  numbers moved since v2 and are cited at their current position.
- Corpus numbers are labelled HEAD vs worktree, because this checkout is dirty and on another
  thread's branch. 19 worktree card directories are not 11 committed ones.
- The most perishable facts are the zero-rows corpus and the zero receipt stores: both change the
  moment a record lands. Re-measure before planning.
- The parent card's triage notes do not exist (`sw-card_t804npi7/state.md` is a bare header); the
  slice text was the only triage input.
