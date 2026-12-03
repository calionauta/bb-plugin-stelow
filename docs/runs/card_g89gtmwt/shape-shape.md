---
name: slice-a-active-decisions-view
product_type: software
intent: feature
quality: production
appetite: Lean
supervisor: high
exploration_count: 3
exploration_hybrid: true
review_mode: Product Spec + Interface + Scopes
appetite_fit: cuts_needed
stage: shape
rework_of: runs/exec_74q5kemf/recon/shape.md
created_at: 2026-10-12
approved: false
decision_reads: >
  context/settled-decisions.md (7 binding findings) · critiques/gap-resolution.md
  (VQ1-VQ4 answered at the critique gate) · runs/exec_9jk0ttlx/critiques/critique-report.md
  (30 findings, verdict incomplete) · context/assumptions-receipt.md (5 human-confirmed
  assumptions, Q2 corrected)
assumptions_resolved:
  - core_flow: "HUMAN-CONFIRMED (context/assumptions-receipt.md Q1) — reader-initiated, closed-by-default section, not an advance-time gate. Applied default upheld. The gate's VQ1 answer adds a second trigger the first shape run did not carry: the agent consumption path, which is now IN."
  - target_user: "HUMAN-CONFIRMED WITH CORRECTION (Q2) — one operator always (no auth, no per-user settings, no tenancy), BUT the project repo may be a team/company repo into which the card is merged. Applied default was 'audience of one'; the correction replaces it with 'writer of one, readers of many'. This is the single assumption that reshapes this document."
  - business_rules: "HUMAN-CONFIRMED (Q3) — author-declared id is the dedup identity. Path-keying provably fails (assignBundleNames never overwrites, lib/run-bundle.mjs:14); content-hash merges only byte-identical text (lib/github-issue-comments.mjs:14). Applied default upheld, and now load-bearing a second time: two humans in a shared repo name things differently, and text similarity is unreliable across authors."
  - risk_domain: "HUMAN-CONFIRMED (Q4) — absence asserted as zero rows on the parsed committed corpus, read from the supersede edge, never from the merged list the UI rendered. Applied default upheld. Gap resolution VQ3 (HEAD only) tightens it further than the first shape run assumed."
  - tech_hints: "HUMAN-CONFIRMED (Q5) with CORRECTION by VQ2 — new lib/ module + node test and one separate RPC stand; but the git reader is a NEW STRICT SIBLING exported alongside runGitIn, not runGitIn itself. The applied default said 'git ls-files rides the existing runGitIn'; that is now banned, on blast-radius grounds measured below."
---

# Shape (rework) — Slice A: Active decisions view

**Stage:** `shape`, second pass. Recipe `shape-recon`, task `shape-evidence`,
`human_boundary: none`.
**Reworks:** `runs/exec_74q5kemf/recon/shape.md` (the first shape run).
**Trigger:** critique verdict **incomplete** — 30 findings, 10 critical, 12 important,
2 minor; 23 of 30 re-measured as cited, **0 falsified**. Route `reject → shape`,
decision recorded in `critiques/gap-resolution.md`.
**Inputs read:** `runs/exec_89wrnsyu/recon/setup.md` · `runs/exec_ni3y84vj/strategic/context.md`
· `context/settled-decisions.md` · `context/assumptions-receipt.md` ·
`runs/exec_9jk0ttlx/critiques/critique-report.md` · `critiques/gap-resolution.md` ·
`plans/spec-product.md` (208 lines, the subject under rework) ·
`.stelow/2026-10-10/sw-card_t804npi7/state.md` (parent triage notes, per the card).
**Workspace:** `/home/deploy/repos/bb-plugin-stelow` @ `master`, `8f514e1e`, clean tree.

This document is **evidence for reshaping**, not the proposal. The coordinator retains the
product decisions. What follows is the re-measured substrate, the reshaped hill chart,
and an honest `appetite_fit`.

---

## 0. Intent classification (done first, per the card)

**Intent is `feature`, unchanged.** Nothing in the critique contradicts it: the critique
found the *spec* incomplete, never the intent. Ten critical gaps are all "the layer
between knowing why and being able to build and falsify" — none is "this should be a bug
fix". Both Done clauses of the original request remain unsatisfiable from the committed
corpus (§2.1), so there is still something to build and nothing to repair.

The parent card (`sw-card_t804npi7`) is at `current_stage: triage`, `status: active`,
`artifacts: []`, `history: []` — it carries no triage notes beyond its name slug
("Painel de decisões ativas e entregas do projeto") and its config. The critique flagged
this provenance gap (VER-01, VER-02) and it stands: **no quotation of the original request
is recoverable from any input artifact**, and this document does not manufacture one. What
it does instead is name the split from the sibling card's existence —
`.stelow/2026-10-10/sw-card_rbkbfyqy` (`slice-b-recent-deliveries-view`, at `setup`) — and
state the presentation-quality half as OUT for that card.

---

## 1. What actually changed since the first shape run

Five things. Three are decisions the gate made; two are facts I re-measured because the
first run flagged them as perishable and they are now the hinge of the whole plan.

| # | Change | Source | Effect on the shape |
|---|---|---|---|
| 1 | **The agent consumption path is IN.** | gap-resolution VQ1 | Two readers, not one. Revisit trigger 2 from `settled-decisions.md` (a second consumer) now arrives *inside* the slice that was supposed to leave it outside — so the record is promoted to a first-class artifact class and the blueprint edit AGENTS.md requires becomes owed, not deferred. |
| 2 | **A new strict sibling reader, not `runGitIn`.** | gap-resolution VQ2 | The first run's `tech_hints` default is now banned (§3.4). The blast radius is measured, not asserted: `runGitIn` feeds five surfaces through `createGitEvidence` deps. |
| 3 | **HEAD only (`git ls-tree -r HEAD`).** | gap-resolution VQ3 | Per-row provenance becomes load-bearing — it is what makes "committed" auditable — and the audit angle is now a *requirement*, not an affordance. |
| 4 | **The corpus must mean literally git-committed.** | VQ3 + Q2's correction | The union would read staged-but-uncommitted records and overstate what "committed" claims, told to exactly the audience this slice names as first-class. |
| 5 | **The vocabulary regex widening is IN; the 17 unowned declarations are OUT.** | gap-resolution VQ4 | Scope item 5 splits into a Low mechanical half and a Medium bounded half. The second half stays out on purpose: a slice absorbs repo-wide cleanup by accident, never on purpose. |

Everything the first run established about the *problem* survives. The plan's central
argument — that both Done clauses pass vacuously on an empty corpus — is re-measured in
§2.1 and reproduces exactly.

---

## 2. Measurement record — re-executed at `8f514e1e`, 2026-10-12

Nothing below is inherited. The first run closed by naming its own facts perishable, and
the critique independently re-ran one of them; this pass re-runs all of them.

### 2.1 The corpus is still empty, and this is still the whole problem

```
$ git ls-files docs/runs/            → 12 files
$ ls -d docs/runs/*/ | wc -l         → 11 card directories
$ parseBundleManifest over all 11    → 11 manifests, 0 rows total
```

I executed the parse directly rather than trusting the number:

```
manifests: 11   total rows: 0
```

Reproduces exactly. And the sharper fact from the first run reproduces too:
`docs/runs/card_1fgz8lge/manifest.md:9` has a real table row whose SHA cell is `—`,
which `parseBundleManifest`'s regex (`lib/run-bundle.mjs:41`, requires a backticked
`` `[0-9a-f]{8}` `` or `` `????????` ``) cannot match. The renderer emits the correct
form (`lib/artifact-manifest.mjs:171`), so that row is a hand-edit. **The corpus is not
merely empty — its single populated row is invisible to the parser.**

### 2.2 The locator must be an allowlist, and the tree proves why

```
$ git ls-files | wc -l               → 1726
$ git ls-files tests/fixtures | wc -l → 20
$ git ls-files docs/runs/ | wc -l    → 12
$ git ls-files | grep -c decision    → 49
```

A shape-based locator ("any tracked file that looks like a decision") reads
`tests/fixtures/decision-harness.mjs` — which is not a decision record, it is a
`better-sqlite3` test harness importing `server/decision-store.ts`. The repo is itself a
live corpus host with 12 tracked files under `docs/runs/`. CRIT-07 is confirmed as a
**collision, not a hypothetical**: a shape locator would import the plugin's own tests as
decisions on day one.

### 2.3 `git ls-files` and `git ls-tree -r HEAD` are identical here — and that is the trap

```
$ diff <(git ls-files | sort) <(git ls-tree -r --name-only HEAD | sort)   → empty
```

VQ3 was answered HEAD-only for reliability, and the critique correctly downgraded this
from defect to latent. The re-measurement says the same: **no present-day misreport.** The
hole is that the two sets *can* diverge (staged-but-uncommitted, or merged-on-master after
a worktree's branch point) and `git ls-files` would silently follow. With per-row provenance
now required, a divergence would be *visible* — which is exactly why VQ3 chose the
narrower set: a row that cannot be uncommitted is a stronger claim than a row that might be.

### 2.4 The buffer ceiling is real, and the fix is scoping, not raising

```
$ git ls-files | wc -c   → 60305 bytes across 1726 paths (~35 bytes/path)
```

`runGitIn` takes `maxBuffer` as a parameter but **hardcodes `timeout: 15_000`**
(`server/runtime/git-evidence.ts:61-71`), and the default `maxBuffer` is 1 MiB. At ~35
bytes/path the practical ceiling is ~29k files; a monorepo checkout crosses it, `execFile`
errors, and the failure fail-softs to `stdout: ""` — which is CRIT-01's false-empty. The
fix is not a bigger buffer: it is `git ls-tree -r HEAD --name-only -- <dir>`, which bounds
the read *because the locator is now a fixed directory*. Two problems, one fix.

### 2.5 `runGitIn`'s fail-soft contract cannot be tightened here

```
server/runtime/git-evidence.ts:61-79   → done({ ok: !error, stdout: stdout || "" })
server/runtime/git-evidence.ts:353-359 → createGitEvidence deps export:
  recoveryGitEvidence, gitTouchedSince, dirtyStatusResultIn, discardEvidence, dropLinkedWorktree
```

Five surfaces ride those deps: card-detail staleness
(`server/runtime/question-staleness.ts:127` and `:142`, reached from
`server/runtime/card-detail.ts:141`), the verify judges, the diff RPC, working-tree
evidence, and discard eligibility. The module docstring at `:10-13` *advertises* fail-soft
("Every read is fail-soft … because these surfaces report and the caller names the fix").
Changing the contract would rewrite behaviour everywhere to serve one feature's correctness
need. VQ2's sibling is the only option with a bounded blast radius. **Confirmed.**

### 2.6 The repo already owns the state enum this slice needs

```
lib/shared-checkout-exposure.mjs:43-46 → EXPOSURE_REASONS = [
  "isolated", "no-checkout", "no-threads", "no-overlap",
  "unavailable", "shared", "unknown-footprint", "unreadable-tree" ]
```

`unreadable-tree` is a first-class member, and the rule at `:51` is the sentence CRIT-01
needs: *a reason that could not be measured never renders as a clean one.* The repo has
already answered the question this slice is asking. Following `EXPOSURE_REASONS` is
convention over configuration, and it is the difference between a spec that describes a
timeout as "no decisions exist" and one that cannot.

### 2.7 A closed section still mounts and still fetches

```
components/disclosure.tsx:109-154  → <details open={isOpen}> … {children}
components/disclosure.tsx:153      → children rendered unconditionally
components/artifacts/artifact-inventory.tsx:249  → useEffect(() => { void check(); }, [check])
components/detail/build-detail-progress.tsx:47-48 → controlled open/onToggle precedent
components/detail/file-occupancy.tsx:63-76      → summary action control precedent
```

CRIT-06 reproduces exactly: `DisclosureSection` has no mount gating on open state, and the
*nearest* precedent (`AuditTrailStatusRow`, rendered inside the Artifacts disclosure) fires
its fetch on mount regardless. **An implementer copying the closest example ships a
subprocess on every card open** — the precise thing the separate-RPC cost rule
(`server/card-detail-rpc-contract.ts:21-34`, "Asked when the reader asks") exists to prevent.
The affirmative trigger must be named in the spec, not left to the implementer's taste.

### 2.8 AC-8's motivating claim is already false — measured

```
server/runtime/card-detail.ts:141 → deps.stalenessForQuestions(...)
server/runtime/question-staleness.ts:127 → deps.recoveryGitEvidence(gitRoot)
server/runtime/question-staleness.ts:142 → deps.gitTouchedSince(...)
```

`cardDetail` already runs git, transitively, on every card open. AC-8 as written ("Given a
reader opens the section… when they do not open it… then no git subprocess runs on the
card-open path") is both **malformed** — Given and When contradict — and **already false**.
The restatement must be *attributable*: this feature adds no subprocess to that path.

### 2.9 Naming: the collision set is 49 paths across at least seven families

```
lib/decision-points.mjs · lib/retry-decision.mjs · server/decision-review-policy.ts
server/decision-store.ts · server/decision-tier.ts · server/decisions/*-judge.ts
server/decision-seed.ts · tests/fixtures/decision-harness.mjs · …
```

The spec claimed "every existing `decision-*` is model routing (6 points)". The 6 points
reproduce (`lib/decision-points.mjs:17-22`); the universal claim does not. **49 tracked
paths, seven families minimum.** H5 must be restated as "must not collide with any existing
`decision-*` or `*-decision*` symbol" — a name validated against the 6-point reading can
still collide with a retry-decision or a tier.

And the status axis has a live owner already:

```
lib/inbox-events.mjs:13  export const RESOLUTION_REASONS = ["answered","superseded","resumed","completed","archived"]
server/inbox-contract.ts:12  const RESOLUTION_REASONS = [...]
server/inbox.ts:56           const RESOLUTION_REASONS = [...]
```

`superseded` is owned — **three times**. The honest resolution is a separate status enum,
which is exactly why the OWNERS array-shape gap is load-bearing rather than cosmetic.

### 2.10 The vocabulary test needs three edits, and 17 declarations are unowned

```
tests/vocabulary-one-owner.test.mjs:53 → /^\s*(?:export\s+)?const\s+([A-Z_]*(?:LABELS|MAP))…=\s*\{/gm
tests/vocabulary-one-owner.test.mjs:78 → inverse: every owner actually declares its map
tests/vocabulary-one-owner.test.mjs:34-40 → the OWNERS map itself
```

Forward regex, inverse regex, OWNERS map — **three edits, not one**, and the forward regex
requires `= {` so a `DECISION_STATUSES` **array** passes silently. The critique's
array-inclusive candidate set matches 21 declarations, **17 outside OWNERS** — a floor, not
a count, because the exact number is suffix-set dependent and that choice is Interface's.
VQ4 keeps the widening IN and the 17 OUT, with a cardinality bound so it cannot drift into
a repo-wide cleanup.

### 2.11 Two inherited citations are wrong, and one of them propagates

```
lib/tracking-paths.mjs:52-54   → export function isSpecTechFile(name) { … }   ← returns a BOOLEAN
server/scopes.ts:143-159       → latestSpecTech(…) | null                      ← THIS one returns null
server/runtime/card-detail-artifacts.ts:50-52 → const seen = new Set<string>()  ← the file is under runtime/
```

The claim *`isSpecTechFile` returns `null` for the unversioned `spec-tech.md`* is false —
it returns a falsy boolean. An implementer reading it literally writes a `=== null` guard
where a falsy guard is needed. The same wrong claim sits at
`context/settled-decisions.md:44-45`, so it **propagates** — the fix belongs at the source,
not only in the spec. (The underlying point survives: `latestSpecTech`'s lexicographic
`files.at(-1)` returns `spec-tech_9.md` for revisions 1–11 — re-verified — so the resolver
must use neither.)

### 2.12 The agent path has no surface today either

Measured for VQ1's new IN scope: there is no agent-facing injection point reading committed
project artifacts, no CLI subcommand over a decision corpus, and **no instrumentation of
any kind** for section opens (`grep` for `opened_at|analytics|telemetry` across
`server/ lib/ components/` returns one unrelated comment in `lib/card-claims.mjs:258`).
Two consequences:

- AC-10's kill criterion ("shipped and never opened for four weeks") has **no instrument**
  and cannot be built without adding one. It must move to the corpus-side negative trigger
  already written at `settled-decisions.md:65-67` — four weeks with zero hand-written
  records — which the corpus provides for free.
- VQ1's agent path is a **new surface**, not a wiring change. That is scope the first shape
  run did not carry, and it is the honest reason `appetite_fit` moves (§5).

---

## 3. Reshaped hill chart

Nine decisions, cheapest first. **H1–H4 change from the first run**; the critique did not
propose changes to H5/H6, which stand.

### H1 — Pin the record grammar before anything consumes it *(was: "make the record committed")*

The first run's H1 was "make the record committed before making it visible", and it remains
true. But the critique found the sharper version: **four acceptance criteria consume a
grammar the spec deliberately left undefined** (`plans/spec-product.md:195-200`). AC-7
refuses when "an id is not parseable or whose status is unknown" — with no pinned grammar
there is no boundary between parseable and not, so any implementer's regex makes AC-7 pass
on their fixture and fail on a reviewer's.

*Now:* pin **three required fields**, the **id character class and normalisation**, and the
**closed status enum** in the spec. Precedent for the shape: `canonicalTaskId`
(`lib/spec-scope-reader.mjs:216-233`) trims two known shapes and returns the raw id for
everything else — that deferral is what the new id rule must replace.
*Default if unchosen:* the grammar is pinned here, because AC-7 is otherwise unfalsifiable.
*Evidence:* §2.9, §2.11.

### H2 — Anchor the locator as a positive allowlist, fixtures outside it *(new, split from old H1/H2)*

The first run's H2 ("what is a decision?") was the core open question and it stays open —
but it is no longer sufficient, because **the locator and the fixture collided** (CRIT-07,
§2.2) and the absence claim was circular: proved against records the same commit authored,
by a parser the same commit wrote.

*Now:* the locator is an exact directory + filename pattern. The fixture corpus sits
**outside** it (`docs/decisions/_fixtures/`), and **every rendered row names its committed
file** (CRIT-08) so a reader can tell a fixture from a record by path, not by a footnote.
AC-1 is then driven by a **node test over a temp repo**, not the shipped tree.
*Default if unchosen:* none available — this is the resolution of a stated collision.

### H3 — Prove absence from the supersede edge, and decide what an edge item *is* *(was H4, hardened)*

Settled decision 4 stands and is the most valuable idea in the plan. The critique found one
real hole: **AC-4 pinned a multi-line YAML list and cited a file whose frontmatter holds two
run _paths_** (`.stelow/2026-10-01/sw-card_48uuhus1/runs/exec_ckn7uyxl/audit/evidence.md:14-17`,
re-verified present), and that file is **gitignored** — so the only real-world precedent has
no committed referent.

*Now:* `supersedes:` items are **declared decision ids**. A path-shaped item is a **parse
refusal naming that file and the unmatched item** — and per AGENTS.md a refusal must name a
valid redirect, which here is exactly one: *edit this file and commit*. The writer being out
of scope means there is no other door.
*Evidence:* §2.11 (the citation drift), and the file above.

### H4 — Give the reader a state enum, so a timeout is never an empty corpus *(new — CRIT-01)*

This is the critique's highest-leverage fix and the repo already owns the answer (§2.6).
`{ok | unreadable | empty | populated}` on the RPC output, modelled on `EXPOSURE_REASONS`,
with the spec sentence **"an unreadable corpus never renders as an empty corpus"**, and the
reader homed in a **new strict sibling** to `runGitIn` (VQ2, §2.5).

*Why this is H4 and not a detail:* CRIT-01 is the failure mode the entire slice exists to
prevent. A view that says "no decisions exist" when git timed out is a **false absence
claim** — the same class as `plannedTaskGhosts` reading the merge instead of the claim
(`lib/spec-scope-reader.mjs:235-241`, "a check that cannot fail is worse than no check,
because it reports safety it does not provide").

### H5 — Name it outside the `decision-*` family, with `OWNERS` extended first *(unchanged, restated)*

Settled decision 6 holds: extend `OWNERS` **before** naming, so naming stays reversible.
Restated per §2.9: the constraint is **49 paths across seven families**, not six routing
points. And per §2.10 it is **three edits** (forward regex, inverse regex, OWNERS map), with
the array shape covered — a `DECISION_STATUSES` array passes the current regex silently.
Per VQ4 the regex widening is IN; the 17 pre-existing unowned declarations are OUT with a
cardinality bound.

### H6 — Fetch on the reader's open, never on mount *(unchanged in intent, new in specificity — CRIT-06)*

The trigger must be **named**, because the nearest precedent does the opposite (§2.7).
Controlled `open`/`onToggle` (`components/detail/build-detail-progress.tsx:47-48`) or a
summary action control (`components/detail/file-occupancy.tsx:63-76`) — and a bare
`useEffect(…, [])` fetch is **forbidden by AC**, because it is what an implementer copying
the closest example will write.

### H7 — Substrate DoD and panel DoD are separate clauses *(new — the important finding)*

Three of four DoD clauses target **the panel**, which is cuttable by AC-10. If AC-10 fires,
a Lean cycle ships zero user-visible surface and three of four checkboxes have no referent.
The DoD must split into **substrate clauses** (in scope regardless) and **panel clauses
explicitly marked vacuous-if-cut**.

### H8 — Give the section a project-scoped subtitle and one home per fact *(new — CRIT-09)*

The corpus is **project-scoped** (git over the project repo); the surface is **per-card**
(`components/detail/build-detail-content.tsx:67-111`). Every card would render the identical
list under a card-scoped title — **one fact with N homes**, which is the failure
`tests/card-information-hierarchy.test.mjs:9` exists to pin ("a card that reads as a stack
of equal-weight boxes"). Needs: a subtitle stating project scope ("what this repository
currently holds"), `FACT_HOMES` registration, and a check against `BuildArtifacts` which
already lists the same committed path.

### H9 — Two readers, so the record is a first-class artifact class *(new — VQ1's cost)*

With the agent path IN, the record has a second consumer inside its own slice. That is
`settled-decisions.md` revisit trigger 2 arriving early, and it has consequences the spec
must carry: the blueprint edit AGENTS.md requires is **owed**, `FEATURES.md` gets an entry
in the same commit, and the **kill criterion on the panel alone is now insufficient** —
the substrate has a second reader the panel criterion is blind to.

---

## 4. Rabbit holes (timeboxed, must not become scope)

- **R1 — Corpus population.** Can the 11 cards' bundles become parseable rows in one bounded
  pass, or does every row point back into `.stelow/`? *Timebox:* one spike. If the answer
  is "pointers only", that is the finding, and it forces H1 to the fixture path.
- **R2 — Definition of decision.** Which single existing receipt shape is promoted, if any?
  *Timebox:* one spike over `data/stelow-stage-catalog.json` + `lib/advance-contracts.mjs`.
  Default if unresolved: fixture path, promotion deferred.
- **R3 — Absence mechanism form.** Frontmatter column in the manifest vs. a decision graph.
  Default: frontmatter column — it survives `export` round-trips and needs no new parser.
- **R4 — Naming + the `OWNERS` array gap.** *Timebox:* mechanical, same commit, no spike.
- **R5 — Subprocess cost.** Own RPC. Default settled by VQ2 and the cost rule.
- **R6 *(new)* — Agent surface form.** *(R6)*: what is the agent read — a CLI subcommand, a
  skill, or scope/tracking injection? *Timebox:* one spike, **this is Interface's call and
  the one place this slice could still grow.** Default if unresolved: a CLI read over the
  same `lib/` resolver, because it adds no new surface area and reuses the resolver the
  panel already calls.

---

## 5. appetite_fit — restated honestly: `cuts_needed`

The previous spec recorded `appetite_fit: fits` on `appetite: Lean`. **That argument is now
false and must be withdrawn rather than quietly retained** — gap-resolution says so in terms:
VQ1 contradicts the Lean claim.

The mechanical indicator, reported and not enforced:

| Check | Result |
|---|---|
| Hill-chart decisions | **9** (was 6) |
| `appetite: Lean` | narrow, complete cycle |
| Distinct surfaces added | **3** — `lib/` resolver, card disclosure, agent path |
| Risks concentrated | H1 (grammar), H2 (locator/fixture circularity), H4 (unreadable-as-empty) |
| Feasibility mispricings the critique found | 4 (OWNERS is 3 edits; 49-path collision set; AC-10 uninstrumented; `FEATURES.md` + blueprint missing) |

Per the skill's estimation-bias rules, **the count is not the argument** and no cut is
proposed for being complex. But two of these are not complexity — they are *scope the
critique and the gate added after the fit was declared*:

1. **The agent path (H9)** was OUT of scope when `appetite_fit: fits` was written and is IN
   now. That is a second surface added to a cycle whose fit claim predates it.
2. **The state enum + strict sibling reader (H4)** is a correctness requirement the first
   spec did not have, and it is the single highest-leverage fix in the whole critique.

**So: `cuts_needed`, with cuts named.** Per the rules, the model presents both scenarios
and the human decides:

- **Scenario A — cut the panel (H6–H8's surface, keep the substrate).** Leaves a resolver,
  a grammar, a locator, a state enum and two machine-readable readers, with no UI. Settled
  decision 7 makes this principled: *"the panel may be cut; the record is the durable
  artifact."* Fits Lean. Costs: the human reader disappears, and the Q2 correction (a team
  reading a shared repo weeks later) loses its most visible surface.
- **Scenario B — cut the agent path (H9) back to OUT, stated explicitly.** Keeps one
  reader, restores the earlier fit argument, and satisfies the spec's own contract that
  deferrals are "stated rather than implied" — one OUT bullet plus its revisit trigger.
  Costs: on day one the substrate has exactly one consumer, which the critique named as the
  gap VQ1 was answering.

I recommend **A**, and I say why without pretending the estimate is precise: the panel is a
*phenotype* of the resolver — it adds no new decision logic, only a disclosure and its
trigger — whereas the agent path is the half that makes the record a durable artifact rather
than a panel's private substrate. Scenario A's own cost is real, and I am estimating
implementation effort, which the bias rules say I systematically overestimate; the
infeasible-sounding option here is B-by-default only because the critique ranked it.

**The final decision is the human's.** `appetite_fit: cuts_needed` is my value; Plan
Critique validates it with a fresh-context feasibility reviewer.

---

## 6. What this evidence does **not** decide

Stated so they are not mistaken for settled by this artifact:

1. **The definition of a decision (old H2, R2).** Still open. Cannot be deferred past the
   grammar pin (new H1) without re-opening AC-7.
2. **The agent surface form (R6).** Interface's call.
3. **The unowned-declaration count.** A floor (17 with the critique's candidate set), not a
   number — the exact figure is suffix-set dependent, which is why VQ4 bounded it and left
   it OUT.
4. **The `decision-*` name itself.** New H5 constrains it; it does not choose it.
5. **Render order, cap and overflow.** Undefined in the spec and not decided here; the
   critique is right that the supersede edge must render per row or two same-title rows are
   indistinguishable — that belongs to Interface.
6. **The disconfirming argument is live.** `bb stelow export` + `grep` serves the same job at
   a fraction of the cost, and AGENTS.md prizes YAGNI. Not retired here.
7. **Whether the sibling half is presentation quality.** The parent card was never triaged, so
   the split is inferred from `sw-card_rbkbfyqy`'s existence, not from a quotation.

---

## 7. Evidence hygiene

- Every code fact carries `path:line`, re-measured at `8f514e1e` on 2026-10-12.
- §2 was **executed**, not inherited. `parseBundleManifest` was run directly (0 rows / 11
  manifests) rather than quoted from the first shape run or the critique.
- **Corrections found in this pass:** the `isSpecTechFile`-returns-`null` claim is false (it
  returns a boolean, `lib/tracking-paths.mjs:52-54`); `card-detail-artifacts.ts` is under
  `server/runtime/`; the `decision-*` set is 49 paths / 7 families, not 6 points. Two of
  these live in `context/settled-decisions.md` and **propagate** — the fix belongs at the
  source, which is a `context`-stage edit and not this task's file to rewrite.
- **Most perishable fact, restated:** §2.1's zero-rows result. It is the claim the whole
  slice rests on and the one most likely to be wrong later. Re-run it before committing to a
  plan.
- **Not surveyed:** community/practitioner sentiment on decisions-panel UX. External evidence
  (Fowler ADR, MADR, log4brains #107, beads) is inherited from the context synthesis and is
  **not** re-cited as independently verified here.
- **Not edited:** `state.md`, gates, and completion state — out of scope for this task by
  instruction. The `plans/spec-product.md` rewrite is the coordinator's, not this artifact's.
- **No fabrication.** Where the question is open (§6), this document says it is open.

---

```
stage          : shape
description    : Shape stage, second pass after critique verdict `incomplete`.
                Rebuilt the hill chart (9 decisions), re-measured every load-bearing
                fact at 8f514e1e, and withdrew the old `appetite_fit: fits` in favour of
                `cuts_needed` with two scenarios named.
status         : done
artifacts      : runs/exec_uoieod6y/recon/shape.md
inputs         : runs/exec_89wrnsyu/recon/setup.md,
                runs/exec_ni3y84vj/strategic/context.md,
                context/settled-decisions.md,
                context/assumptions-receipt.md,
                runs/exec_9jk0ttlx/critiques/critique-report.md,
                critiques/gap-resolution.md,
                plans/spec-product.md,
                .stelow/2026-10-10/sw-card_t804npi7/state.md (parent triage notes)
next-candidate : critique
gate           : none
rework-on      : shape
```