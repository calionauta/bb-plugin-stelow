---
source: stelow-workflow-plan-critique
pass: 3
plan_reviewed: plans/spec-product_v2.md (333 lines, unchanged since 2026-10-12T00:36)
checkout: bb-plugin-stelow @ 8f514e1e
review_mode: Product Spec + Interface + Scopes
human_boundary: none
corroborates: critiques/critique-report.json (pass 3)
verified_by: critiques/critique-verification.json (verdict needs-revision; 6 findings, 3 questions)
consolidated_by: critique-consolidate
finding_count: "22 (3 critical / 9 high / 8 medium / 2 low) — corrected here, see corrections"
gaps:
  - id: CRIT-01
    severity: critical
    tag: state
    title: "Panel DoD clause is vacuous on commit one"
    description: "docs/decisions is absent at HEAD (re-measured: `ls -d docs/decisions` fails, `git ls-tree -r HEAD --name-only -- docs/decisions` returns 0 rows) and the fixtures are committed outside the exact-path locator, so the shipping tree renders state empty on every card while the only user-visible DoD checkbox reads satisfied."
    recommendation: "Qualify the panel clause by corpus state, or commit one real record and accept invented history for one commit (Q1)."
    resolved: false
  - id: CRIT-02
    severity: critical
    tag: data
    title: "State enum {ok|unreadable|empty|populated} is not implementable"
    description: "ok sits in the set with the states it subsumes and is then used as an orthogonal axis in AC-9 (spec:170-177); the repo precedent is a disjoint discriminant plus sibling detail fields (server/lifecycle-rpc-contract.ts:313-319, re-read)."
    recommendation: "Adopt the auditTrailStatus shape verbatim; carry row-scoped refusals on their row or in a sibling array (Q2)."
    resolved: false
  - id: CRIT-03
    severity: critical
    tag: data
    title: "Status members have no defined effect"
    description: "The enum is closed at active|superseded|withdrawn (spec:84-85) but only AC-1 defines a drop, and it is edge-driven; withdrawn has exactly one mention in the whole spec and no AC, render rule or fixture."
    recommendation: "Pin status-driven as the single drop mechanism and state whether edge-vs-status disagreement is a refusal (Q3)."
    resolved: false
  - id: HIGH-01
    severity: high
    tag: data
    title: "Dangling supersedes id is unreachable by any AC"
    description: "A typo in an edge parses clean and leaves the record it meant to retire in the active set; AC-1's temp-repo corpus is well-formed by authorship so the case is never exercised."
    recommendation: "Refuse a supersedes item that resolves to no declared id, naming file and item with the single door (Q3)."
    resolved: false
  - id: HIGH-02
    severity: high
    tag: data
    title: "Dedup has no winner rule"
    description: "AC-2 collapses same-id records but does not say which survives; ls-tree order is lexicographic by path, and same-id records may disagree on status, supersedes and title."
    recommendation: "Pin a deterministic tiebreak plus a required conflict report when two same-id records disagree (Q3)."
    resolved: false
  - id: HIGH-03
    severity: high
    tag: affordance
    title: "Refusals have no carrier and no surface"
    description: "The closest section precedent renders an all-refused corpus as nothing (components/detail/catch-up-section.tsx:55), making it pixel-identical to state empty — the exact false absence claim the slice exists to forbid."
    recommendation: "Make a refusal a row above the list, counted in the hint (Q4)."
    resolved: false
  - id: HIGH-04
    severity: high
    tag: feasibility
    title: "Agent path is IN with no surface form, no carrier and no caller"
    description: "AC-12 and a DoD line (spec:187-189, :254) make it a deliverable while the surface form is listed as deliberately undecided (spec:324, and as rabbit hole R2 at :284); the clause is satisfiable by a JSON blob nothing calls."
    recommendation: "Cut it back OUT and keep machine-readability as a property of the lib/ module, or pin the RPC now (Q5)."
    resolved: false
  - id: HIGH-05
    severity: high
    tag: system
    title: "No cache or re-read policy"
    description: "AC-13 pins determinism, not freshness; the HEAD-only rule creates exactly the post-commit case the spec leaves open, and the panel's precedents cache deliberately (30s) or make re-ask an explicit press."
    recommendation: "Choose one of uncached-per-open, TTL, or keyed on HEAD sha and say it in an AC (Q6)."
    resolved: false
  - id: HIGH-06
    severity: high
    tag: affordance
    title: "New section escapes the card-surface rules"
    description: "SECTION_FILES and the closed-unless-earned loop are hand-maintained arrays (tests/card-surface-consistency.test.mjs:41-51, :115-135), so an unregistered file is skipped by both enforced rules AC-19 and AC-20 lean on."
    recommendation: "Register the file in the same commit and add an AC saying so (Q6)."
    resolved: false
  - id: HIGH-07
    severity: high
    tag: feasibility
    title: "cuts_needed with no ranked cut candidate"
    description: "appetite_fit is cuts_needed (spec:14-22) and the two separable surfaces — panel and agent path — are entangled; a verdict with no cut list defers the decision the flag exists to force."
    recommendation: "Rank the candidates (panel first, agent path second) and let the human cut (Q5)."
    resolved: false
  - id: HIGH-08
    severity: high
    tag: composition
    title: "'decision' already names two live things"
    description: "49 tracked paths: a DB-backed routing subsystem (server/decision-store.ts, three judges in server/decisions/, 5 components/settings/decision-* files, 18 test paths) and, in product copy, a human choice the card needs (FEATURES.md:577, :737, :769). The only enforced vocabulary test matches const LABELS/MAP shapes (tests/vocabulary-one-owner.test.mjs:53), so a word collision is untestable by construction."
    recommendation: "Name the record after what it is, and state in FEATURES.md which sense the section means (Q8)."
    resolved: false
  - id: HIGH-09
    severity: high
    tag: flow
    title: "Which repository's HEAD is read is undefined"
    description: "Two answers already exist for a card's git state (workspace.path at server/runtime/card-audit-trail.ts:42-43; recorded git_root/head_sha at server/runtime/question-staleness.ts:142); a managed worktree is a first-class spawn environment that answers `isolated` without a subprocess (server/card-detail-rpc-contract.ts:33-34, re-read this pass), so on a branch two readers assert two different corpora, each at full authority, with no divergence state."
    recommendation: "Pin the read, surface the resolved sha in the subtitle, and add a branch-view state (Q7)."
    resolved: false
  - id: MED-01
    severity: medium
    tag: system
    title: "Strict sibling reader is the fourth git runner"
    description: "runGitIn is module-private and fail-soft (git-evidence.ts:61-78, five consumers); a byte-equivalent runner with per-call cwd already exists at server/runtime/card-diff.ts:143-156."
    recommendation: "One shared runner with an explicit strictness parameter, exported outside the fail-soft module (Q6)."
    resolved: false
  - id: MED-02
    severity: medium
    tag: system
    title: "Ceiling misattributed to a timeout, and the ceiling itself is ~30k"
    description: "spec:117-119 derives 'a ~29k-file ceiling' from 'the inherited timeout: 15_000', and 15_000 is milliseconds at server/runtime/git-evidence.ts:68; the binding limit is maxBuffer, 1024*1024 by default (:61-64). Re-measured: 1726 paths / 60305 bytes = 34.94 B/path, so 1048576 / 34.94 = 30,011 — and at the spec's own rounded 35 B/path, 29,959, which rounds to ~30k. Two wrong numbers, one right conclusion."
    recommendation: "Rewrite spec:117-119 to name maxBuffer and state ~30k paths; keep the scoped read."
    resolved: false
  - id: MED-03
    severity: medium
    tag: data
    title: "Two parse cases unpinned"
    description: "Quoted scalars under trim-only normalisation split one decision into two (defeats AC-2); multi-line supersedes has no indentation rule though the house parser is indentation-sensitive (lib/gap-registry.mjs:56-90); frontmatterBlock (:36-45) is an unnamed free reuse."
    recommendation: "Pin normalisation and indentation, name frontmatterBlock."
    resolved: false
  - id: MED-04
    severity: medium
    tag: state
    title: "No copy for the most common git error"
    description: "Reproduced in a fresh `git init` repo: `git ls-tree -r HEAD --name-only -- docs/decisions` exits 128 with 'fatal: Not a valid object name HEAD' before the path scope is consulted. AC-9's enumeration omits it and no copy is chosen for unreadable or for AC-10's null workspace path."
    recommendation: "Name the copy cases (Q4)."
    resolved: false
  - id: MED-05
    severity: medium
    tag: system
    title: "RPC wiring needs four registration points and no AC names them"
    description: "The audited precedent auditTrailStatus needs exactly four edits (re-read: server/lifecycle-rpc-contract.ts:313-319, server/runtime/card-audit-trail.ts:34-36, server/runtime/wiring/gate-surfaces.ts:76, server/runtime/wiring/rpc-surfaces.ts:128); missing a surface map leaves the RPC unreachable with no compile error, and tests/runtime-wiring.test.mjs:118-135 asserts dependency layering, not registration completeness, so no test in tests/ enumerates either map."
    recommendation: "Name the four edit sites and make the registration diff the cheapest proof of AC-14."
    resolved: false
  - id: MED-06
    severity: medium
    tag: data
    title: "Fixtures rely on directory depth, not a path prefix"
    description: "docs/decisions/_fixtures/ is excluded by the exact-path rule (spec:114-115); flattening it turns every fixture into a real record. The repo's fixture home is tests/fixtures/ (20 tracked paths, re-measured), which excludes by prefix and by location."
    recommendation: "Move fixtures to tests/fixtures/decisions/ (Q7)."
    resolved: false
  - id: MED-07
    severity: medium
    tag: feasibility
    title: "Kill criteria have no instrument"
    description: "No open event is recorded for the panel, and the grammar has no author/provenance field (spec:70-88), so 'hand-written' is not observable from the corpus and 'never opened' has no counter."
    recommendation: "Name the instrument or replace the criteria with observable proxies (Q8)."
    resolved: false
  - id: MED-08
    severity: medium
    tag: data
    title: "AC-7 cannot fail"
    description: "With an exact-path locator over ls-tree HEAD and .stelow/ gitignored (.gitignore:10), no gitignored file can enter the result — the plan's own 'a check that cannot fail' indictment (borrowed at spec:60), applied to one of its own criteria."
    recommendation: "Replace with an AC that the omission is visible: the panel states the sha it read and that uncommitted records are not shown."
    resolved: false
  - id: LOW-01
    severity: low
    tag: affordance
    title: "Interaction states and work pattern unnamed"
    description: "Row hover/focus/active, keyboard traversal and SUMMARY_ROW's absent hover (components/disclosure.tsx:45-52) are undefined; no work pattern is named, so the compositional checklist cannot be scored and AC-19's hint-vs-subprocess tension has no resolving line."
    recommendation: "Name the pattern and the remaining interaction states at interface stage."
    resolved: false
  - id: LOW-02
    severity: low
    tag: composition
    title: "Two carried citations are imprecise"
    description: "card-detail-artifacts.ts:50 resolves to server/runtime/card-detail-artifacts.ts and the `seen` set there dedups within one manifest, not across executions; the 49-path decision-name measurement that decided the naming question was dropped from v2 while R3 stays open."
    recommendation: "Cite full paths; re-carry the naming measurement or close R3."
    resolved: false
strengths:
  - "The grammar is pinned before anything consumes it (three required fields, closed status enum, id character class) — the right order, and the review-mode default could not have produced it."
  - "The state enum's premise is the repo's own sentence: an unmeasured reason never renders as a clean one (lib/shared-checkout-exposure.mjs:48-55)."
  - "Every load-bearing measurement in the report reproduced at 8f514e1e under independent re-measurement, including the isSpecTechFile correction v1 got wrong."
  - "The absence proof is asserted on the parsed corpus rather than on a rendered list, which is the settled invariant and the reason this slice is not just a list."
  - "The risks register is honest against its own earlier draft: v1's 'ships empty' fear is named as the safe failure and replaced with the real one, invented records at full authority."
corrections:
  - id: CONS-01
    resolves: VER-01
    change: "MED-05 renamed to four registration points in both this report and critiques/critique-report.json; the on-disk id said three while its own evidence enumerated four. Evidence beats identifier — the count is four (all four sites re-read this pass)."
  - id: CONS-02
    resolves: VER-02
    change: "HIGH-09's second citation replaced: lib/execution-route.mjs:110 is the string literal '\"isolated-workspace\",' in SCOPE_BATCH_PILOT_REQUIRES (:108-111), a scope-batch capability precondition, not a statement about spawn environments. Now carries server/card-detail-rpc-contract.ts:33-34, the repo's own words. lib/file-occupancy.mjs:95-97 remains."
  - id: CONS-03
    resolves: VER-03
    change: "HIGH-04's gap-resolution pointer moved from :36-40 (the consequences section) to :12-15 (the argument: 'with the writer out of scope, an IN scope day one would ship a substrate nothing writes and nothing reads')."
  - id: CONS-04
    resolves: VER-04
    change: "MED-02 extended: the spec's arithmetic is wrong as well as its causal claim. ~29k becomes ~30k (30,011 at 34.94 B/path; 29,959 at the spec's rounded 35 B/path)."
  - id: CONS-05
    resolves: VER-05
    change: "Finding ids for MED-05, MED-06 and LOW-02 are the corrected (transported) names. critiques/critique-report.json carries the corrected MED-05 id; MED-06 and LOW-02 keep their older ids in that file, since neither contradicts its own evidence. critique-verification.json is left untouched as the historical record of what was found."
  - id: CONS-06
    resolves: VER-06
    change: "Recorded as a positive, not a correction. This consolidation re-ran the measurements independently (1726 paths / 60305 bytes; 20 tracked fixtures; docs/decisions absent, 0 rows; 49 decision-named paths; the unborn-HEAD exit 128) and all reproduce."
consolidation_notes:
  - "The verification's own header says '21 findings' while its severity breakdown (3/9/8/2) sums to 22, and critique-report.json holds 22. The count of 22 is correct; the header is off by one."
  - "Both artifacts number their questions Q1..Qn. Verification questions are renumbered VQ1..VQ3 here to keep Q1..Q8 the plan questions; the gate must not read two different Q1s."
  - "critique:45 is not run at this task. Under Product Spec + Interface + Scopes the top-3 criticals and top-5 importants are pushed as gate questions, which is the gate stage's job; every gap stays resolved: false by design."
verdict: "incomplete — needs-revision (21 of 22 findings stand unchanged; the report's defect profile is pointers and two numbers, not analysis)"
---

# 🎯 Executive Summary

**Plan reviewed:** `plans/spec-product_v2.md` (333 lines, unchanged since 2026-10-12T00:36; HEAD `8f514e1e`). This is the consolidation of pass 3 after independent verification. Nothing was falsified: every one of the 22 findings rests on a claim that resolved exactly at the cited line, and every measurement the report asserts reproduced here unprompted. Four defects were found in the report and are corrected in this document — one self-contradicting count, one citation that resolves to a different concept, one pointer that lands on the consequences instead of the argument, and one arithmetic slip that leaves the spec with two wrong numbers instead of one. All five corrections are in `corrections:` above and in the affected gap entries.

**Flow coverage:** 3/6 — the reader flow (open → fetch → render) is specified down to the trigger, but the branch/merge flow, the rollback path, and the flow between two human readers of one corpus are undefined.
**State coverage:** 4/7 — empty, loading, unreadable and error-with-recovery are named; populated, partial (one bad record among twenty) and overflow have rules but no copy, and the enum that should carry them is not implementable as written.
**Affordances coverage:** 5/9 — touch floor, loading copy, retry control and hint count are pinned against measured precedents; row hover/focus/active, keyboard traversal and the summary row's missing hover are not.
**Data coverage:** 3/6 — the record grammar is the strongest part of the plan; status semantics, dedup winner, dangling edges, quoted scalars and multi-line indentation are left to whoever writes the parser.
**System coverage:** 2/6 — cost isolation is argued correctly and the runner duplication is real; cache policy, the four RPC registration points, which repository's HEAD is read, and the buffer reasoning are open or wrong.
**Compositional coverage:** 2/4 — no work pattern is named, and the section's noun is already owned by a live subsystem and by the product's own copy.

**Overall verdict:** not gate-ready. Three criticals block implementation, because an implementer cannot derive the reader response, cannot decide what a `status` member does, and cannot make the one user-visible acceptance criterion true on day one. Seven further findings are each one decision wide. The substrate half — one `lib/` resolver, one state enum, one strict reader — is sound, cheap and durable; the panel half carries the vacuity.

# 🚨 Critical Gaps (Blocking)

**CRIT-01 — the panel clause is satisfied by an empty list** *(state)*
Re-measured: `ls -d docs/decisions` fails and `git ls-tree -r HEAD --name-only -- docs/decisions` returns 0 rows. Fixtures sit outside the exact-path locator (spec:114-115), the writer is OUT (spec:316), so the shipping tree renders `empty` on every card while the DoD clause at spec:259 — "the current decision set is visible in a card section, with per-row provenance" — is met by a section with no row to attribute. This is arithmetic, not argument: the one clause a human can check reads satisfied on commit one and proves nothing.
**Recommendation:** qualify the clause by corpus state, or commit one real record and accept invented history for one commit (Q1).

**CRIT-02 — the state enum cannot be implemented** *(data)*
`{ ok | unreadable | empty | populated }` (spec:133) puts `ok` in the set with the three states it subsumes, then uses it as an orthogonal axis in AC-9 (spec:170-177), where precedence is stated as "row-scoped refusal ⊂ `ok`" — a set inside a member. The repo's own shape is a disjoint discriminant plus sibling detail fields (`server/lifecycle-rpc-contract.ts:313-319`, re-read this pass: `state: z.enum(["verified","changed","missing","refused","unsupported","unavailable"])` with `detail`, `head`), rendered by a six-entry per-state copy table.
**Recommendation:** copy that shape verbatim; refusals go on the row or in a sibling array (Q2).

**CRIT-03 — status members are undefined** *(data)*
The enum is closed at `active | superseded | withdrawn` (spec:84-85); only AC-1 defines a drop and it is edge-driven. `withdrawn` appears exactly once in the file, with no AC, render rule or fixture. A record that is `superseded` with no live edge, and one that is `active` but named by an edge, are both undecided — and the guess decides whether a superseded decision is visible, which is the slice's own Done condition.
**Recommendation:** pin status-driven as the single drop mechanism (Q3).

# 🤔 Important Gaps (Refinement)

- **HIGH-01 — dangling supersedes id** (spec:162-167): a typo leaves the retired record visible; AC-1's temp-repo corpus is well-formed by authorship, so the case is never exercised. Refuse it, naming the door.
- **HIGH-02 — dedup winner undefined** (spec:156-157): `ls-tree` order is lexicographic by path, so a same-id collapse is decided by filename, silently — and same-id records may disagree on status and supersedes.
- **HIGH-03 — refusals have no carrier**: `components/detail/catch-up-section.tsx:55` renders an all-refused corpus as nothing, making it pixel-identical to `empty`.
- **HIGH-04 — agent path IN, surface form undecided** (spec:187-189, :254, :324, R2 at :284): a DoD line satisfied by a blob nothing calls. The pointer that argued it IN is `critiques/gap-resolution.md:12-15` ("with the writer out of scope, an IN scope day one would ship a substrate nothing writes and nothing reads"); naming the reader answers that objection, marking its form undecided does not.
- **HIGH-05 — no cache/re-read policy**: determinism is pinned, freshness is not; the HEAD-only rule creates exactly the post-commit case left open.
- **HIGH-06 — the new section escapes the card-surface rules**: `SECTION_FILES` and the UNEARNED loop are hand-maintained (`tests/card-surface-consistency.test.mjs:41-51`, `:115-135`), so an unregistered file skips both enforced rules.
- **HIGH-07 — `cuts_needed` with no ranked cut candidate** (spec:14-22): the panel and the agent path are separable and entangled.
- **HIGH-08 — `decision` already names two live things** *(new)*: measured at 49 tracked paths, the heaviest family a live DB-backed routing subsystem (`server/decision-store.ts`, three judges, 5 settings components, 18 test paths), plus the product sense in FEATURES copy (`FEATURES.md:577`, `:737`, `:769`); the enforced vocabulary test only matches `const X_(LABELS|MAP) = {` (`tests/vocabulary-one-owner.test.mjs:53`).
- **HIGH-09 — which repository's HEAD is read is undefined** *(new)*: `workspace.path` (`server/runtime/card-audit-trail.ts:42-43`) versus the card's recorded `git_root`/`head_sha` (`server/runtime/question-staleness.ts:142`). A managed worktree is a first-class spawn environment that answers `isolated` without a subprocess at all — the repo says so itself at `server/card-detail-rpc-contract.ts:33-34` — so on a branch, two human readers assert two different "current" sets at full authority, and the panel would state a project fact from a branch snapshot.

# 🔎 Minor Clarifications

- **MED-01** the strict sibling is the fourth git runner; a byte-equivalent with per-call cwd exists at `server/runtime/card-diff.ts:143-156`.
- **MED-02** the ceiling is wrong twice over: derived from `timeout: 15_000`, which is milliseconds (`git-evidence.ts:68`), while the binding limit is `maxBuffer` 1 MiB (`:61-64`) — and the arithmetic is ~30k paths (30,011 at 34.94 B/path; 29,959 at the spec's rounded 35 B/path), not ~29k. The conclusion, scope the read rather than raise the buffer, is right.
- **MED-03** quoted scalars split one decision into two under trim-only normalisation; multi-line `supersedes` has no indentation rule; `frontmatterBlock` (`lib/gap-registry.mjs:36-45`) is an unnamed reuse.
- **MED-04** unborn HEAD exits 128 (reproduced in a fresh `git init` repo) and is missing from AC-9's enumeration; no copy for unreadable or null-workspace.
- **MED-05** *(new)* an RPC needs four edits — contract, factory, gate-surface map, RPC-surface map; the wiring test asserts layering only, so no test enumerates either map and a missing registration is invisible.
- **MED-06** *(new)* fixtures are excluded by directory depth; the repo's fixture home is `tests/fixtures/` (20 tracked paths).
- **MED-07** *(new)* both kill criteria lack an instrument; the grammar has no author field, so "hand-written" is unobservable.
- **MED-08** *(new)* AC-7 cannot fail — the locator cannot surface a gitignored path; the reachable risk is the silent omission of uncommitted records.
- **LOW-01** interaction states (row hover/focus/active, keyboard traversal, `SUMMARY_ROW`'s absent hover) and the work pattern are unnamed.
- **LOW-02** *(new)* two carried citations are imprecise: `card-detail-artifacts.ts:50` resolves to `server/runtime/card-detail-artifacts.ts`, and the 49-path naming measurement was dropped from v2 while R3 stays open.

# ✅ Strengths

- The grammar is pinned before anything consumes it — the right order for a contract three surfaces will read.
- The state enum's premise is the repo's own sentence: a reason that could not be measured never renders as a clean one (`lib/shared-checkout-exposure.mjs:48-55`).
- Nearly every cited precedent reproduced on re-measurement, including the `isSpecTechFile` correction v1 got wrong.
- Absence is asserted on the parsed corpus, never on a rendered list — the settled invariant, and the reason this is a substrate rather than a list.
- The risk register is honest against its own earlier draft: v1's "ships empty" fear is named as the safe failure and replaced by the real one.

*Consolidated from `critique-report.json` (22 findings, 8 questions) and `critique-verification.json` (6 findings, 3 questions, verdict `needs-revision`). Six corrections applied, listed in frontmatter; all measurements re-run independently during consolidation. Gaps are unresolved by design — under `Product Spec + Interface + Scopes` the top 3 criticals and top 5 importants are pushed as gate questions at the gate stage.*
