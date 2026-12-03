---
source: critiques/critique-report.json
verified_by: critiques/critique-verification.json
subject: plans/spec-product_v3.md
review_mode: Product Spec + Interface + Scopes
quality: production
consolidated_at_commit: 68849b42
severity_mapping: "critical→critical; high→important; medium→important; low→minor (the verification rank is kept in parentheses on each entry)"
gaps:
  - id: CRIT-01
    severity: critical
    tag: state
    title: "A missing directory is the normal first run, and AC-8 calls it unreadable"
    description: "AC-8 lists a missing directory among the unreadable causes while AC-9 makes zero records the empty state; the pinned locator (git ls-tree -r HEAD --name-only -- docs/settled) exits 0 with no rows for both, so the two ACs describe one observable and the empty state is unreachable on first run."
    recommendation: "One line, not a fork: an absent docs/settled IS the empty state. Delete the missing-directory clause from AC-8, keep unreadable for unborn HEAD and git failure only, and state in AC-9 that zero candidates is empty whether the directory exists or not."
    resolved: false
  - id: VER-01
    severity: critical
    tag: state
    title: "refused is a fourth state the binding decision does not authorise"
    description: "The card's binding answer to Q2 (decisions-receipt.md:13) pinned unreadable | empty | populated with sibling detail/head/records/refusals and declared it not re-openable; v3 ships four states (spec:182-185) and the critique's HIGH-01 recommended precedence inside the fourth instead of asking whether it may exist."
    recommendation: "Either delete refused and represent files-present-none-usable as populated with zero records plus refusals (exactly what Q4 describes), or record a new decision that authorises four states before the gate. Do not leave the spec arguing past its own receipt."
    resolved: false
  - id: HIGH-01
    severity: important
    tag: data
    title: "The refusal shape cannot express the cases its own ACs require"
    description: "Refusal.file is one string (spec:189) while AC-5 requires a refusal that names both paths (spec:207-209), and AC-4 never says whether a record with a dangling supersedes is still returned while AC-6 drops a whole file for one bad field (spec:205-212). Two of the three original holes survive; the third was false on the page it cited."
    recommendation: "Pin a defect table before the type: record-level defects (dangling edge, unknown extra field) keep the record and add a warning row; file-level defects (missing required field, bad id, bad date, unknown status) drop the file and add a refusal; same-id disagreement carries files: string[] as one fact. Say explicitly whether a dangling edge removes the row."
    resolved: false
  - id: HIGH-02
    severity: important
    tag: flow
    title: "Nothing mints a record and nothing teaches the format"
    description: "The plan is forward-only by decision (spec:328, :339-340) with six required fields including author (spec:138-147), yet the IN scopes ship a parser, a reader and a panel and no template, example record or authoring copy — while AC-18 only says FEATURES.md describes the section. The kill criterion then measures emptiness the plan itself guarantees."
    recommendation: "Name the artifact that carries the grammar: a copy-paste frontmatter block plus one paragraph on when a record is worth writing, embedded verbatim in the FEATURES.md entry or shipped as a linked upstream page (a second commit, said so). docs/README.md:5-7 forbids a new manual in this repo, so a docs/settled/README.md is not the home."
    resolved: false
  - id: HIGH-03
    severity: important
    tag: composition
    title: "Two decision counters on one card, with opposite rules"
    description: "components/detail/scope-xray.tsx:78 already renders Decisions: {view.decisions} from the gitignored receipt store (lib/decision-xray.mjs:36, edge-driven), recorded as shipped in FEATURES.md:303; v3 adds Settled decisions, status-driven over committed files only. A card can print two counts answering different questions from different corpora with no way to tell them apart."
    recommendation: "Rename the existing meta line to Decision receipts (one string plus its FEATURES.md:303 entry) so the two cannot be read as one, and state in the new subtitle that receipts are not counted here. If the rename is refused as scope creep, v3 must say the contradiction is expected and why."
    resolved: false
  - id: HIGH-04
    severity: important
    tag: system
    title: "Record durability dies with the card checkout the feature exists for"
    description: "The reader targets the card workspace repository (spec:164-172). The routine post-merge cleanup (server/worktree-cleanup.ts:98-142, gated by cleanupIntegrationGate at lib/discard-policy.mjs:179-189) removes the worktree and deletes its branch via server/runtime/git-evidence.ts:82-107 — on exactly the completed cards the Problem section describes, and not only on discard (which refuses completed cards, lib/discard-policy.mjs:26-64)."
    recommendation: "State the post-cleanup behaviour as an AC: when the workspace path no longer resolves, read the project checkout (common dir / main worktree) at its current HEAD, naming it in the subtitle. Do not fall back to the recorded git_root + head_sha — that git_root is the deleted worktree and that sha predates the record."
    resolved: false
  - id: HIGH-05
    severity: important
    tag: data
    title: "A filename can retire a live decision"
    description: "AC-3 makes status authoritative (spec:200-204) and AC-5 breaks a same-id tie by last path in ls-tree order (spec:207-209). For two records sharing an id and disagreeing on status, the sort order decides which one wins — and if the superseded one sorts last, a live decision disappears with only a refusal as a trace."
    recommendation: "Make the sort key semantic before positional: an active record beats a non-active one, then date descending, then path as the deterministic final tiebreak; add a fixture with one id on both sides of the status boundary. If the arbitrary winner is deliberate, AC-5 must say a collision can retire a decision and why that risk is accepted."
    resolved: false
  - id: MED-01
    severity: important
    tag: composition
    title: "An unbounded project-wide list with no order and no overflow rule"
    description: "The corpus is project-wide (docs/settled/ in the card's repository), nothing ties a record to a card or scope, Row[] carries no ordering rule (spec:187-188), and no AC names a sort, a cap or an overflow render. Every card's panel becomes a changelog whose length is set by repository history."
    recommendation: "Pin ordering (newest date first, then id) and the overflow rule (a cap with an N more line, or an explicit statement that the list is uncapped because the section starts closed). Say whether a record is ever expected to name a card or scope — the section's title promises a scope either way."
    resolved: false
  - id: MED-02
    severity: important
    tag: affordance
    title: "unreadable has no door and no copy table"
    description: "Every refusal names a fix, but unreadable carries only detail (spec:182) and AC-8 asks for copy naming the cause without enumerating causes (spec:215-217). Only one of the three causes has copy to copy: card-audit-trail.ts:43 returns workspaceUnavailable; the module never runs git, so a git failure and an unborn HEAD need new sentences."
    recommendation: "Enumerate the causes with one copy line each (no workspace / not a git repository / unborn HEAD / exec failure / timeout) and either give the section a re-read control or state that closing and reopening is the door. Narrow the precedent claim: one cause has copy to copy, two need it written."
    resolved: false
  - id: MED-03
    severity: important
    tag: system
    title: "The git boundary has no named test seam, and the fixture corpus cannot be one"
    description: "AC-17 puts fixtures at tests/fixtures/decisions/, which the path-scoped reader cannot read, so every committed-corpus case in AC-1 to AC-7 needs a repository the test builds — yet nothing says the repository path is injected. This checkout is shared and dirty on another thread's branch, so a test that resolves it is flaky by construction."
    recommendation: "Say in the corpus-reader scope that the repository path is an argument of the resolver (no cwd, no card dependency) and that the cases run against a per-test temporary repo, following tests/audit-trail-e2e.test.mjs:47-53. That is also what makes AC-8's unborn-HEAD case reproducible."
    resolved: false
  - id: MED-04
    severity: important
    tag: affordance
    title: "The section hint's semantics are unpinned on the only affordance a closed section has"
    description: "AC-10 requires refusals to be counted in the hint (spec:220-222) and the section starts closed, but nothing states the string for zero records, zero refusals, unreadable, or whether records are counted at all. The repo's own rule is quoted in tests/card-surface-consistency.test.mjs:125-136: put the count in the hint so closing costs the number and not the list."
    recommendation: "Pin the string in AC-10: active count always including 0, refusal count appended when non-zero in the refusal tone, and the unreadable case showing no number rather than 0."
    resolved: false
  - id: VER-02
    severity: important
    tag: system
    title: "The branch-view label fires on commit drift, not on a branch, and has no input on some cards"
    description: "AC-12 compares the workspace HEAD with the head recorded at ask time (question-staleness.ts:140-142), written per artifact-bearing ask at ask-artifacts.ts:245-258 from git-evidence.ts:190-214; the comparison is checkoutMoved in lib/question-store.mjs:177-192. It detects commits since the ask, not a branch, and cards that never asked an artifact-bearing question have no question_evidence row at all."
    recommendation: "Compare against the default branch and name the branch that was read, or drop the branch-view claim and always print branch plus commit. Define the no-recorded-commit case explicitly (it is the majority of cards) rather than leaving AC-12 undefined for them."
    resolved: false
  - id: VER-04
    severity: important
    tag: feasibility
    title: "0 of 19 is a mixed-basis number in the table that justifies the OUT scope"
    description: "spec:70-71 says 0 of 19 while spec:76-81 labels HEAD against worktree. Re-measured at 68849b42: HEAD holds 12 files, 11 manifests, all 0 rows; the dirty worktree holds 19 manifests, two of which parse (58 and 9 rows, 67 total). The committed conclusion survives as 0 of 11; the row as printed is false on both bases."
    recommendation: "Restate the row as 0 of 11 at HEAD, label the 19-manifest worktree figure with its 67 parsed rows, and change the OUT-scope line (spec:330-331) to measured empty at HEAD. The plan's own Evidence hygiene rule (spec:361-362) requires the label."
    resolved: false
  - id: VER-05
    severity: important
    tag: data
    title: "Which files under docs/settled are candidates is undefined"
    description: "spec:121-122 says one committed Markdown file with a free-form filename, but the locator at spec:164 is a bare ls-tree with no extension or frontmatter filter and AC-6 turns a missing required field into a file-level refusal. A README documenting the grammar — the artifact HIGH-02 correctly asks for — would render as a refusal row on every card forever."
    recommendation: "Pin the candidate rule (a glob, or files whose frontmatter yields an id) and say whether a documented non-record file is allowed and skipped. This also decides CRIT-01: without a skip rule, zero records and zero refusals is reachable only when the directory is absent."
    resolved: false
  - id: LOW-01
    severity: minor
    tag: data
    title: "Row provenance stops at the subtitle"
    description: "Row carries id, title, author, date, path and supersedes but no commit (spec:187-188); the commit lives on the response and is rendered once in the subtitle. A row copied into a PR or a comment loses the only thing that makes it auditable, and the plan's own evidence-hygiene rule is that a claim carries its commit."
    recommendation: "Include head (or a short sha) per row in the response even if the UI renders it only in the subtitle; the agent-readable consumer a later card adds will need it."
    resolved: false
  - id: LOW-02
    severity: minor
    tag: data
    title: "Two silent truncations in title and date normalisation"
    description: "A folded title written as title: > yields continuation lines with no key; frontmatterBlock (lib/gap-registry.mjs:36-45) returns the block raw and the plan tolerates and ignores unknown lines (spec:146), so a wrapped title is accepted as its first line with the rest discarded. A future date passes the format rule and would silently sort first."
    recommendation: "Refuse a title whose value is followed by continuation lines, and state the date rule: tolerated, sorted by value, or refused when later than the record's commit."
    resolved: false
  - id: LOW-03
    severity: minor
    tag: feasibility
    title: "AC-18 names a blueprint file that does not exist in this repository"
    description: "AC-18 requires docs/host-plugin-blueprint.md to be proposed in the same change; that path is absent here and AGENTS.md places the blueprint in the upstream stelow checkout as a separate commit. Phrased as it is, an implementer either skips it (nothing fails) or adds it in the wrong repository."
    recommendation: "Reword as a separate upstream commit in the stelow checkout, named in the PR description, so the obligation has a place to be checked."
    resolved: false
strengths:
  - "The empty-corpus claim is asserted on the parsed corpus, never on the rendered list — the one idea every fix here preserves."
  - "Status-decides is written as a deliberate divergence from the shipped edge-driven lineage, with the cost and the revisit trigger named in R2."
  - "The grammar is pinned before anything consumes it, reusing the shipped id rule and frontmatterBlock rather than inventing a second schema."
  - "The read's blast radius is measured, not asserted: the real ceiling is maxBuffer at roughly 30k paths, and the runner is one shared strict helper."
  - "The kill criterion is a corpus-side trigger rather than an open counter, which is the honest way to make a forward-only corpus falsifiable."
verdict: "needs-revision"
---

# Critique — Shape v3, Settled decisions view (Slice A)

Reviewed: `plans/spec-product_v3.md` (366 lines) at `68849b42`, working tree on
`fix/inbox-row-mobile-reflow` (dirty, shared with another thread). Consolidated from
`critiques/critique-report.json` (13 findings, 1 critical / 5 high / 4 medium / 3 low) and
`critiques/critique-verification.json` (9 findings, 6 questions). Every citation below was
re-measured in this checkout during consolidation; nothing is carried on trust from either input.
This report asks no question of a person — the consolidate task has no human boundary — so the
five open decisions are listed at the end for the gate, not answered here.

## 1. 🎯 Executive Summary

**Flow coverage: 4/6** — open → RPC → parse → render is pinned, as are the refusal and empty
flows; undefined are a record removed after it was shown, the corpus changing while the section
is open, and how re-read-on-open interacts with the branch label.
**State coverage: 3/7** — `unreadable | empty | populated` are enumerated, but `refused` is a
fourth state the binding decision did not authorise (VER-01), loading is not a state at all
(nothing says what renders between open and RPC resolve), and partial (records plus refusals) is
only implied by the ACs.
**Affordance + design quality: 5/8** — closed-by-default, the contrast with the empty state and
the refusal-row shape are pinned; the hint's string is not (MED-04), `unreadable` has no door
(MED-02), and row provenance stops at the subtitle (LOW-01).
**Data coverage: 4/6** — grammar, id class, normalisation and the status enum are pinned; the
candidate file set is not (VER-05), title/date edge cases are silent (LOW-02), and same-id
precedence lets a filename retire a live decision (HIGH-05).
**System coverage: 4/6** — one strict runner, the maxBuffer ceiling, unborn HEAD and the four
registration points are pinned; the branch comparison has no input on cards that never asked an
artifact-bearing question (VER-02), and the post-cleanup repository is unspecified (HIGH-04).
**Compositional quality: 3/5** — the section follows the house disclosure pattern; it is a
project-wide list on a card surface with no ordering or overflow rule (MED-01), and the card
already prints a second decision count with opposite semantics (HIGH-03).
**Feasibility: 4/5** — the appetite holds and the substrate reuse is real, but nothing ships the
authoring path that makes the corpus non-empty, which the plan's own kill criterion measures
(HIGH-02).

**Overall verdict: needs-revision.** Two state-contract defects block the spec as written: the
first-run state is painted as an error (CRIT-01), and the reader ships a fourth state its own
binding answer forbids (VER-01). Both are one-line fixes. The second tier is harder and more
consequential: the refusal model cannot express two of the facts its ACs demand, the branch label
does not do what R3 claims, a filename can retire a live decision, and a record committed on a
card branch is destroyed by the routine post-merge cleanup that the Problem section is built on.
The plan's diagnosis is sound and its central rule — absence asserted on the parsed corpus — is
worth defending; what fails is the layer between the decision receipt and an implementation that
cannot contradict it.

## 2. 🚨 Critical Gaps (Blocking)

- **[state]** A missing directory is the normal first run, and AC-8 calls it `unreadable` `(critical)`
  - **What:** AC-8 (`spec:215-217`) lists a missing directory among the `unreadable` causes; AC-9
    (`spec:218-219`) makes zero records and zero refusals the `empty` state. Re-measured here:
    `ls -d docs/settled` fails, `git ls-tree -r HEAD --name-only -- docs/settled` exits 0 with
    zero rows, and `git cat-file -e HEAD:docs/settled` exits 128. The pinned locator (`spec:164`)
    cannot distinguish absence from an empty directory, so both ACs describe one observable. On a
    repository that has never used the feature — every install, on day one — the panel's default
    render is an error string, and AC-9's empty state has no input.
  - **Flagged by:** States checklist (empty vs error boundary) + verification re-run of the three
    probes (the original critique left a fork here; VER-07 shows the fork is self-defeating).
  - **Recommendation:** Delete the missing-directory clause from AC-8 and say plainly that an
    absent `docs/settled/` **is** the empty state. Keep `unreadable` for an unborn HEAD and a git
    failure. Do not add a second probe: git cannot commit an empty directory, so under the
    candidate rule every committed candidate is either a record or a refusal, and a distinct
    absent-directory state would make AC-9 dead code and turn first run into a permanent error —
    the opposite of what AC-9 was written for.
  - **Resolved:** No.

- **[state]** `refused` is a fourth state the binding decision does not authorise `(critical; high in verification)`
  - **What:** The card's binding answer to Q2 (`critiques/decisions-receipt.md:13`) pinned
    `unreadable | empty | populated` with sibling `detail`/`head`/`records`/`refusals`, and the
    receipt states the nine answers are not re-openable by the implementation. v3 carries that
    answer in its frontmatter (`spec:40`) and then ships four states (`spec:182-185`). The
    critique's HIGH-01 accepted the type as given and recommended precedence **inside** it —
    `populated = at least one usable record; refused = files present and none usable` — which
    writes the drift into the contract instead of asking whether it may exist. The receipt's Q4
    (`decisions-receipt.md:15`) already covers the only case `refused` would serve: a refusal is a
    row visible even when every record is refused, which is `populated` with zero rows plus
    refusals.
  - **Flagged by:** Data/States checklist (response contract) + verification VER-01. This is the
    class of finding the critique exists to catch — a decision drift inside a plan that cites the
    decision — and it was missed on the way in, so it is corrected here rather than defended.
  - **Recommendation:** Choose one, on the page: either **delete `refused`** and represent
    files-present-none-usable as `populated` with `records: []` plus refusals, or record a **new
    decision** that authorises a fourth state and re-issues the Q2 answer. A fourth state invented
    by the spec is not a gap to be resolved by reviewers; it is a contract change, and
    `spec:192-194` (which argues for it) cannot substitute for a decision.
  - **Resolved:** No.

## 3. 🤔 Important Gaps (Refinement)

- **[data]** The refusal shape cannot express the cases its own ACs require `(important)`
  - **What:** `Refusal` carries one `file: string` (`spec:189`) while AC-5 requires a refusal that
    "names both paths" (`spec:207-209`) — a single string can join two paths, but it cannot
    represent them as two facts, so a consumer cannot tell which path won. AC-4 (`spec:205-206`)
    requires a dangling `supersedes` to be refused and never says whether the record is still
    returned, while AC-6 (`spec:210-212`) drops a whole file for a bad field. That matters because
    v3 makes `supersedes` evidence, not mechanism (`spec:154-160`): under AC-4-plus-AC-6 an
    evidence-only typo can delete a live decision from the panel — the false-absence class this
    slice exists to forbid, reintroduced through the refusal rule.
  - **What changed since the critique:** the third hole it claimed — that nothing states what
    `refused` means — is false. `spec:192-194` states it exactly. Dropped (VER-06).
  - **Flagged by:** Data checklist (validation, defaults, conflict representation).
  - **Recommendation:** Pin the defect table before the type: record-level (dangling edge, unknown
    extra field) keeps the record and adds a warning row; file-level (missing required field, bad
    id, bad date, unknown status) drops the file and adds a refusal; same-id disagreement names
    every path in `files: string[]` as one fact. Say explicitly whether a dangling edge removes
    the row — the answer is load-bearing for every false-absence claim in the plan.
  - **Resolved:** No.

- **[flow]** Nothing mints a record and nothing teaches the format `(important)`
  - **What:** The plan is forward-only by decision: the writer is OUT (`spec:328`), "a person
    commits a Markdown file" (`spec:339-340`), and the grammar has six required fields including
    `author` (`spec:138-147`). The IN scopes ship a parser, a reader and a panel (`spec:302-322`)
    with no template, no example record and no authoring copy; AC-18 (`spec:240-241`) says only
    that `FEATURES.md` describes the section. The kill criterion (`spec:292-296`) then fires on
    emptiness the plan itself guarantees — the same defect shape as the "check that cannot fail"
    the plan indicts at `spec:76-81`. `docs/README.md:5-7` says this folder is maintainer-only and
    "Do not add new user-facing manuals here", so a `docs/settled/README.md` is not the home
    either.
  - **Flagged by:** Flows checklist (the one path that creates the only input).
  - **Recommendation:** Name the artifact that carries the grammar — the exact frontmatter as a
    copy-paste block plus one paragraph on when a record is worth writing — and say where it
    lives: embedded verbatim in the `FEATURES.md` entry (acceptable), or an upstream Stelow site
    page that ships as its own commit (say so, because it is a second commit). Without it the
    section ships with a documented display and an undocumented input.
  - **Resolved:** No.

- **[composition]** Two decision counters on one card, with opposite rules `(important)`
  - **What:** `components/detail/scope-xray.tsx:78` renders `Decisions: {view.decisions}`, fed by
    `formatDecisionNote` (`lib/decision-xray.mjs:36`) over the edge-driven `resolveLive`
    (`lib/decision-lineage.mjs:17-31`), and `FEATURES.md:303` records that sentence as shipped
    behaviour. v3 adds a second line, *Settled decisions*, status-driven over committed files
    only (`spec:319-322`). One card can therefore print `Decisions: 3 decisions · 1 stale` and
    `Settled decisions: 0` at the same time, and neither is wrong — which is worse than one being
    wrong, because nothing tells the reader the two counts answer different questions from
    different corpora. R2 (`spec:266-269`) accepts the divergence at the data layer and R6
    (`spec:278-280`) resolves the noun in code paths; neither touches the strings a person reads,
    and the existing meta line is not in the IN scopes.
  - **Flagged by:** Compositional quality checklist (facts and their names) + affordances.
  - **Recommendation:** Rename the existing line to **Decision receipts** — one string plus its
    `FEATURES.md:303` entry — and state in the new section's subtitle that receipts are not
    counted here. If the rename is refused as scope creep, v3 must say the two counters will
    contradict each other, in which case R6 is not resolved but deferred.
  - **Resolved:** No.

- **[system]** Record durability dies with the card checkout the feature exists for `(important)`
  - **What:** The reader targets the card's workspace repository (`spec:164-172`). That workspace
    is not durable: the routine post-merge cleanup path (`server/worktree-cleanup.ts:98-142`,
    gated by `cleanupIntegrationGate` at `lib/discard-policy.mjs:179-189`) stops the worker and
    calls `dropWorktree`, which runs `git worktree remove --force` and then `git branch -D`
    (`server/runtime/git-evidence.ts:82-107`). It applies to exactly the completed cards the
    Problem section describes; `discardEligibility` refuses completed and blocked cards and
    pushed branches (`lib/discard-policy.mjs:26-64`), so discard is the wrong trigger to name.
    A record committed on a card branch is destroyed by the routine path, and the card's panel
    then answers `unreadable` on the cards the feature was built for. R3 (`spec:270-272`) covers
    labelling records that still exist; nothing covers the record that no longer exists anywhere.
  - **What changed since the critique:** its direction (durability) holds, but its diagnosis
    (discard) and its prescribed fallback were wrong. The recorded `git_root` is the same
    worktree removal deletes (`server/runtime/git-evidence.ts:190-211`, persisted at
    `server/runtime/ask-artifacts.ts:248-258`) and its `head_sha` is the HEAD at ask time, which
    under a forward-only corpus predates the record a person commits later — a snapshot fallback
    would answer "nothing was committed then", not "what is settled now" (VER-03).
  - **Flagged by:** System checklist (lifecycle, persistence) + feasibility.
  - **Recommendation:** State the post-cleanup behaviour as an AC: when the workspace path no
    longer resolves, read the **project checkout** (the common dir / main worktree named by
    `git rev-parse --git-common-dir`) at its current HEAD and say so in the subtitle. If the loss
    is accepted instead, the copy must name the removed workspace and the deleted branch as its
    own cause — distinct from a git failure.
  - **Resolved:** No.

- **[data]** A filename can retire a live decision `(important)`
  - **What:** AC-3 makes status authoritative (`spec:200-204`) and R2 names that as the slice's
    deliberate divergence. AC-5 then settles a same-id collision with "the winner is the last path
    in `ls-tree` order" (`spec:207-209`). The two rules are not ordered: two records may share an
    id and disagree on `status`, so the file that sorts last wins — and if it is the `superseded`
    one, a live decision disappears while the only trace is a refusal row. In the byte-equal case
    the collapse is silent by design, and path is the only difference that exists. `ls-tree` order
    is deterministic, so the plan is implementable; the precedence is what is wrong.
  - **Flagged by:** Data checklist (conflict resolution) + states.
  - **Recommendation:** Make the sort key semantic before positional — `active` beats
    non-active, then `date` descending, then path as the deterministic final tiebreak — and add a
    fixture with the same id on both sides of the status boundary. If the arbitrary winner is
    deliberate, AC-5 must say a collision can retire a decision and why that is accepted.
  - **Resolved:** No.

- **[composition]** An unbounded project-wide list with no order and no overflow rule `(important)`
  - **What:** The corpus is project-wide — `docs/settled/` is the card's repository, not the card —
    and nothing in the grammar ties a record to a card, scope or stage (`spec:124-152`). `Row[]`
    carries no ordering rule (`spec:187-188`), and no AC names a sort, a cap or an overflow render
    (`spec:196-247`). On a repository that has used the convention for a while, every card's panel
    shows every settled decision in the project: the section becomes a changelog whose length is
    set by history, not by the card. The plan bounds the read's cost (`spec:164-167`) and says
    nothing about the render's, so the only bound it lacks is the one a person looks at.
  - **Flagged by:** Compositional quality checklist (purpose–layout match) + data.
  - **Recommendation:** Pin ordering (newest `date` first, then id) and the overflow rule (a cap
    with an "N more" line, or an explicit statement that the list is uncapped because the section
    starts closed). State whether a record is ever expected to name a card or scope; if not, say
    the panel is deliberately a project view, because that changes what the title promises.
  - **Resolved:** No.

- **[affordance]** `unreadable` has no door and no copy table `(important)`
  - **What:** Every refusal carries `door` (`spec:189`), and the plan is emphatic that a refusal
    names the fix. `unreadable` carries only `detail` (`spec:182`), and AC-8 asks for "copy naming
    the cause" without enumerating causes (`spec:215-217`). AC-13 pins re-read on open
    (`spec:227-228`) and nothing gives the section a retry, so a transient exec failure leaves a
    closed section holding a string with no action behind it — a refusal without an exit. The
    precedent is narrower than the critique claimed: `server/runtime/card-audit-trail.ts:43`
    returns `workspaceUnavailable` and `:46-47` returns `OWNERSHIP_UNVERIFIED`, but the module
    never runs git, so only one of the three causes has copy to copy; a git failure and an unborn
    HEAD need new sentences (VER-08).
  - **Flagged by:** Affordances checklist (error-with-recovery) + states.
  - **Recommendation:** Enumerate the causes with one copy line each (no workspace / not a git
    repository / unborn HEAD / exec failure / timeout) and either give the section a re-read
    control or state explicitly that closing and reopening the disclosure is the door. Keep the
    per-state copy-table pattern; drop the claim that all three causes already have copy.
  - **Resolved:** No.

- **[system]** The git boundary has no named test seam, and the fixture corpus cannot be one `(important)`
  - **What:** AC-17 puts the fixture corpus at `tests/fixtures/decisions/` (`spec:238-239`), which
    the reader excludes by design — it is path-scoped to `docs/settled` (`spec:164-167`). So every
    committed-corpus case in AC-1 to AC-7 needs a repository the test builds, yet nothing says the
    repository path is injected. Two failures follow: a test that resolves the live checkout is
    flaky, because this checkout is shared and dirty on another thread's branch, and a test that
    reads it passes for the wrong reason when someone else commits a fixture-shaped file.
  - **Flagged by:** Feasibility checklist (testability) + system.
  - **Recommendation:** Say in the corpus-reader scope that the repository path is an argument of
    the resolver (no dependency on cwd or the card) and that the reader's cases run against a
    per-test temporary repository with an explicit commit, following
    `tests/audit-trail-e2e.test.mjs:47-53` and `tests/audit-trail-identity.test.mjs:46-52`. That
    is also what makes AC-8's unborn-HEAD case reproducible rather than theoretical.
  - **Resolved:** No.

- **[affordance]** The section hint's semantics are unpinned on the only affordance a closed section has `(important)`
  - **What:** AC-10 (`spec:220-222`) requires refusals to be "counted in the section hint", and the
    section starts closed (`spec:232-234`), so the hint is the only signal a reader gets without
    expanding — and nothing states what it shows when there are zero records, zero refusals, or an
    unreadable corpus, or whether it counts records at all. The repo's rule is explicit and quoted
    in its own test: "Put the count in the hint so closing costs the number and not the list"
    (`tests/card-surface-consistency.test.mjs:131-132`). As written, "counted in the hint" is
    satisfiable by a hint that shows nothing at zero and by one that shows refusals only, which
    read very differently on an empty corpus and a broken one.
  - **Flagged by:** Affordances checklist (interaction states) + design quality.
  - **Recommendation:** Pin the string in AC-10: active count always, including `0`; refusal count
    appended when non-zero, in the refusal tone; unreadable shows no number rather than `0`. One
    sentence closes it.
  - **Resolved:** No.

- **[system]** The branch-view label fires on commit drift, not on a branch, and has no input on some cards `(important)`
  - **What:** `spec:169-171` and AC-12 (`spec:225-226`) compare the workspace HEAD with "the commit
    the card recorded", citing `server/runtime/question-staleness.ts:140-142`. That table's
    `head_sha` is written per artifact option when an ask is created
    (`server/runtime/ask-artifacts.ts:245-258`, INSERT at `:252`) from `recoveryGitEvidence`'s
    `rev-parse HEAD` of the workspace (`server/runtime/git-evidence.ts:190-214`); the comparison
    itself is `checkoutMoved = observed.headSha !== snapshot.headSha`
    (`lib/question-store.mjs:177-192`). It therefore detects "commits landed since the ask", not
    "this checkout is a branch": a clean branch whose HEAD equals the recorded sha renders as
    project truth even after master moved, and committing a record flips the label only because it
    moved HEAD. Cards with no artifact-bearing ask have no `question_evidence` rows at all — the
    only INSERT in the codebase is `ask-artifacts.ts:252` — so AC-12's condition is undefined for
    them. AC-11's subtitle does show a sha, but a bare sha with no branch or ref does not tell the
    reader the source is a branch. R3 (`spec:270-272`) calls this label the mitigation, so R3 is
    currently unmitigated.
  - **Flagged by:** System checklist (contracts, provenance) + verification VER-02.
  - **Recommendation:** Compare against the default branch and name the branch that was read
    (`git rev-parse --abbrev-ref HEAD` plus `merge-base --is-ancestor HEAD origin/<default>`), or
    drop the branch-view claim and always print **branch plus commit** — which AC-11 can absorb
    with no extra state. Define the no-recorded-commit case explicitly, since it is the majority
    of cards. Rewrite R3 to cite whichever mechanism ships.
  - **Resolved:** No.

- **[feasibility]** "0 of 19" is a mixed-basis number in the table that justifies the OUT scope `(important)`
  - **What:** `spec:70-71` states "committed card bundles | 11 directories, 12 files under
    `docs/runs/`" and, one row later, "manifests that parse to rows | **0 of 19**". Re-measured at
    `68849b42`: HEAD holds 12 files and 11 manifests, all parsing to 0 rows through
    `parseBundleManifest` (`lib/run-bundle.mjs:38-50`); the dirty worktree holds 19 manifests, of
    which `docs/runs/card_cbnihg4c/manifest.md` parses 58 rows and
    `docs/runs/card_hh2nwqs4/manifest.md` parses 9 (67 total, both untracked). "0 of 19" is false
    on both bases: the HEAD denominator is 11, and the 19-file corpus yields 67 rows. The committed
    conclusion survives as "0 of 11", so the OUT scope (`spec:330-331`) stands — but the plan's own
    rule (`spec:361-362`) is violated by the row, and this is the table whose numbers justify
    cutting `docs/runs/` as a source. The critique re-ran the other measurements and skipped this
    one.
  - **Flagged by:** Feasibility checklist (evidence integrity) + verification VER-04.
  - **Recommendation:** Restate the row as **0 of 11 at HEAD**, add the worktree figure as its own
    labelled row (19 manifests, 67 parsed rows, 2 files, both untracked), and change the OUT-scope
    line to "measured empty at HEAD". A plan that charges the codebase with a check that cannot
    fail cannot print a number that cannot be reproduced.
  - **Resolved:** No.

- **[data]** Which files under `docs/settled` are candidates is undefined `(important)`
  - **What:** `spec:121-122` says one committed Markdown file under `docs/settled/` with a
    free-form filename; the locator at `spec:164` is a bare
    `git ls-tree -r HEAD --name-only -- docs/settled` with no extension or frontmatter filter, and
    AC-6 (`spec:210-212`) turns a missing required field into a file-level refusal. A
    `docs/settled/README.md` documenting the grammar — the artifact HIGH-02 correctly says is
    missing — would parse as a record with no id, title, status, author or date and render as a
    refusal row above the list on every card, forever. This also decides CRIT-01: without a skip
    rule, "zero records and zero refusals" is reachable only when the directory is absent, which
    is the state AC-8 wants to call unreadable.
  - **Flagged by:** Data checklist (input set, validation) + verification VER-05.
  - **Recommendation:** Pin the candidate rule — a glob (`docs/settled/*.md`) **and** an explicit
    skip for a documented non-record file, or "only files whose frontmatter yields an `id`" — and
    say whether a documentation file is allowed there. If the grammar doc lands at
    `docs/settled/README.md`, the skip rule is not optional; if it lands in `FEATURES.md`, say so
    and the question narrows to the glob alone.
  - **Resolved:** No.

## 4. 🔎 Minor Clarifications

- **[data]** Row provenance stops at the subtitle `(minor)`
  - **What:** `Row` carries id, title, author, date, path and `supersedes` but no commit
    (`spec:187-188`); AC-11 puts the commit in the subtitle, so the commit is a property of the
    response, not of the row. A row copied into a PR or a comment loses the only thing that makes
    it auditable, and in a partial re-read a single subtitle commit is asserted for rows read at
    different commits. The plan's own evidence-hygiene rule is that a claim carries its commit.
  - **Flagged by:** Data checklist (provenance).
  - **Recommendation:** Include `head` (or a short sha) per row in the response even if the UI
    renders it only in the subtitle; the cost is one field.
  - **Resolved:** No.

- **[data]** Two silent truncations in title and date normalisation `(minor)`
  - **What:** The normalisation paragraph (`spec:148-152`) strips one pair of quotes and trims
    scalars; the grammar requires a single-line title of 1–140 characters (`spec:141`) and a
    `YYYY-MM-DD` date (`spec:144`). A folded title written as `title: >` produces continuation
    lines that carry no key; `frontmatterBlock` returns the block raw
    (`lib/gap-registry.mjs:36-45`) and the plan tolerates and ignores anything else (`spec:146`),
    so a wrapped title is silently accepted as its first line with the rest discarded. A future
    date passes the format rule and (if MED-01's ordering is adopted) silently sorts first.
  - **Flagged by:** Data checklist (validation, null handling).
  - **Recommendation:** Refuse a title whose value is followed by continuation lines, and state
    the date rule: tolerated, sorted by value, or refused when later than the record's commit.
  - **Resolved:** No.

- **[feasibility]** AC-18 names a blueprint file that does not exist in this repository `(minor)`
  - **What:** AC-18 (`spec:240-241`) requires `docs/host-plugin-blueprint.md` upstream to be
    proposed in the same change. Verified: `ls docs/host-plugin-blueprint.md` fails here, and
    `AGENTS.md` places the blueprint in the upstream stelow checkout as a separate commit. The
    substance is right and the mechanics are not: an implementer either skips it (nothing fails
    when the file is absent) or tries to add it in this repository.
  - **Flagged by:** Feasibility checklist (deliverable mechanics).
  - **Recommendation:** Reword as "a separate upstream commit in the stelow checkout, named in the
    PR description", so the obligation has a place to be checked rather than a file that is not
    there.
  - **Resolved:** No.

## 5. ✅ Strengths

- **Absence is asserted on the parsed corpus, never on the rendered list.** Every recommendation
  here preserves it; none weakens a check to make it easier to write. That single rule is what
  separates this plan from the `plannedTaskGhosts` failure it diagnoses (`lib/spec-scope-reader.mjs:235`).
- **The status rule is a stated divergence, not a drift.** R2 names the second vocabulary, the
  reason (the store is not committed) and the revisit trigger (if it ever is, adopt `resolveLive`).
  A plan that writes down the cost of its own choice is rare and worth keeping.
- **The grammar is pinned before anything consumes it** (`spec:119-152`), reusing the shipped id
  rule and `frontmatterBlock` instead of inventing a second schema — and it names what it borrows.
- **The read's blast radius is measured, not asserted.** The real ceiling is `maxBuffer` at roughly
  30k paths (`spec:164-167`), the run is `HEAD`-only for a stated reason, and the strictness lives
  in one shared runner with an explicit flag (AC-16) rather than a fourth copy.
- **The kill criterion is a corpus-side trigger**, not an open counter (`spec:246-247`), which is
  the honest way to make a forward-only corpus falsifiable — provided HIGH-02's authoring path
  ships so that the trigger can ever fire on a real record.

## Adjudications applied at consolidation

Every verification finding was applied rather than appended. The table records what changed, so a
reader of the earlier pass can see the delta instead of re-deriving it.

| # | Verification finding | Correction applied | Landed in |
|---|---|---|---|
| 1 | **VER-01** — `refused` is a fourth state the binding Q2 answer forbids, and the critique argued inside it | **Promoted to critical and re-aimed.** The finding is now about the missing authorisation, not about precedence inside the type; the recommendation is delete-`refused`-or-record-a-decision, and HIGH-01's precedence sentence is removed. | §2, VER-01 |
| 2 | **VER-02** — AC-12's label detects commit drift, not a branch, and is undefined on cards without an artifact-bearing ask | **Added as its own important gap** with the write path (`ask-artifacts.ts:252`, `git-evidence.ts:190-214`) and the comparison (`question-store.mjs:177-192`) cited; R3's mitigation is called unmitigated. | §3, VER-02 |
| 3 | **VER-03** — HIGH-04's trigger (discard) and fallback (recorded `git_root` + `head_sha`) were both wrong | **Re-aimed.** Trigger is now the routine post-merge cleanup (`worktree-cleanup.ts:98-142` → `git-evidence.ts:82-107`); the fallback is the project checkout at its current HEAD, with the snapshot fallback explicitly rejected and why. | §3, HIGH-04 |
| 4 | **VER-04** — "0 of 19" is a mixed-basis number the critique never re-ran | **Added as its own important gap** with both bases measured (0 of 11 at HEAD; 67 rows across the dirty 19), because the critique's silence on it is the finding. | §3, VER-04 |
| 5 | **VER-05** — the candidate file rule is undefined, so a README becomes a refusal forever | **Added as its own important gap**, cross-linked to CRIT-01 (it decides whether the empty state is reachable). | §3, VER-05 |
| 6 | **VER-06** — HIGH-01's third hole is contradicted by `spec:192-194` | **Dropped.** HIGH-01 now carries two live holes (single `file` field; AC-4 vs AC-6), and "cannot carry" is restated as "cannot represent two paths as two facts". | §3, HIGH-01 |
| 7 | **VER-07** — CRIT-01's second option makes AC-9 unreachable | **Fork collapsed to one recommendation.** The second-probe option is named only as the thing not to do, with the reason (git cannot commit an empty directory; the candidate rule leaves no other input). | §2, CRIT-01 |
| 8 | **VER-08** — MED-02's three-way precedent is only one-third real | **Narrowed in the entry**: one cause has copy to copy (`card-audit-trail.ts:43`), two need new sentences. The recommendation (copy table plus a door) stands. | §3, MED-02 |
| 9 | **VER-09** — every other citation reproduces and the verdict stands | **Recorded as confirmation, not as a finding.** Re-derived here as well: the three CRIT-01 probes, `scope-xray.tsx:78` / `FEATURES.md:303`, `card-lifecycle.ts:145-170, :280-303`, `git-evidence.ts:82-107, :190-214`, the four-state type, `spec:192-194`, `tests/card-surface-consistency.test.mjs:125-136`, `card-audit-trail.ts:43`, both audit-trail test seams, `frontmatterBlock`, and the absent blueprint file. | — |

**Severity mapping, stated so counts can be checked:** the source used four ranks; the format this
report must follow uses three. `critical` stays `critical`; `high` and `medium` both land in
Important, with the original rank kept in parentheses; `low` lands in Minor. Net: **2 critical, 12
important, 3 minor** from 13 critique findings plus 9 verification findings, with one verification
finding (VER-09) converted into a confirmation line and one critique hole (VER-06) deleted. Every
critique finding survives in some form; none is dropped.

**What did not change:** the critique's `needs-revision` verdict. Nine of its thirteen findings are
reproduced unchanged; four were corrected in place (CRIT-01's fork collapsed to one recommendation,
HIGH-01 reduced to its two live holes, HIGH-04 re-aimed at post-merge cleanup, MED-02's precedent
narrowed). Separately, verification's VER-01 was elevated from high to critical because it is a
decision-contract violation rather than a gap — the only severity change in either direction, and
it is marked as such on the entry so the gate can judge the elevation.

## Open questions for the gate

Not answered here: this consolidation has no human boundary, and under
`Product Spec + Interface + Scopes` the gate stage pushes these as questions. Each is phrased so
that either answer is implementable, and each names what changes if it is answered the other way.

- **VQ1 — the fourth state.** Delete `refused` (files present, none usable = `populated` with zero
  records plus refusals, exactly as Q4 describes), or record a new decision that authorises four
  states. Answering "delete" removes VER-01 and settles HIGH-01's precedence question by removing the
  state that needed precedence; answering "record" means the Q2 receipt is superseded on the page.
- **VQ2 — the branch claim.** Compare against the default branch and name the branch read, or drop
  the branch-view claim and always print branch plus commit. Either way, say what happens when no
  recorded commit exists — that case is most cards.
- **VQ3 — durability after cleanup.** Read the project checkout at its current HEAD when the
  workspace is gone (recommended, and it makes the AC testable against
  `worktree-cleanup.ts:98-142`), or accept the loss with copy that names the removed workspace and
  deleted branch as its own cause. The recorded-snapshot fallback should not be chosen: it answers
  the wrong question.
- **VQ4 — the Problem table.** Restate as "0 of 11 at HEAD" with the 19-manifest worktree figure
  labelled (67 rows, two files, both untracked), and change the OUT line to "measured empty at
  HEAD"? The plan's own evidence-hygiene rule requires the label; the OUT conclusion survives
  either way.
- **VQ5 — the candidate set.** Every path, `docs/settled/*.md`, or only files whose frontmatter
  yields an `id`? And is a documented non-record file allowed in the directory? This is the one
  question whose answer also decides whether AC-9's empty state is reachable at all.

---

*Consolidated from `critique-report.json` (13 findings) and `critique-verification.json` (9
findings, 6 questions). Every citation was re-measured at `68849b42` during consolidation; the
checkout is dirty and on another thread's branch, so HEAD and worktree figures are labelled
separately. Gaps are unresolved by design: resolution under `Product Spec + Interface + Scopes`
belongs to the gate stage, which pushes the top three criticals and top five importants.*
