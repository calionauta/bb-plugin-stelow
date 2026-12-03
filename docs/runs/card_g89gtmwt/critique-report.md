---
source: critiques/critique-report.json
verified_by: critiques/critique-verification.json
subject: plans/spec-product.md
review_mode: Product Spec + Interface + Scopes
consolidated_at_commit: 8f514e1e
gaps:
  - severity: critical
    tag: system
    title: "Unreadable corpus collapses to the same state as an empty one"
    description: "runGitIn resolves every failure — non-git cwd, git error, the hardcoded 15s timeout at server/runtime/git-evidence.ts:70, and maxBuffer overflow — through one done({ ok: !error, stdout: stdout || '' }) at server/runtime/git-evidence.ts:61-79. AC-6 (spec-product.md:147-148) defines exactly two outcomes, populated and 'explicit empty state', so a timeout renders 'no decisions exist'."
    recommendation: "Carry a state enum on the RPC output modelled on EXPOSURE_REASONS (lib/shared-checkout-exposure.mjs:43-46) — at minimum {ok | unreadable | empty | populated} — and add the spec sentence 'an unreadable corpus never renders as an empty corpus'. State the fix's home explicitly: a new strict reader exported alongside runGitIn, NOT a change to runGitIn itself, because the deps at server/runtime/git-evidence.ts:353-359 feed five surfaces (card detail staleness, the verify judges, the diff RPC, working-tree evidence, discard eligibility) that all depend on the fail-soft contract the module docstring at :10-13 advertises."
    resolved: false
  - severity: critical
    tag: data
    title: "The seeded fixture renders as a real decision"
    description: "Deliverable 2 commits a fixture corpus (spec-product.md:83-85) and OUT-scope calls it 'a fixture, not history' (:101), but nothing on the Surface/DoD path says so. On commit one the panel renders invented records at full authority. AC-1 and AC-6 then become mutually exclusive states of the shipped tree, and DoD clause 1 ('the current decision set is visible', :122) is satisfiable by the fixture alone — 'current decision set' is never qualified by whose."
    recommendation: "Put fixture records at a distinct path outside the reader's locator (docs/decisions/_fixtures/) and qualify DoD clause 1 by whose decisions, adding 'at least one non-fixture record authored for this slice is visible with its supersede edge'. Correct the risk register's entry at :168-170: it anticipated 'ships empty', and empty was the safe failure — fixture-shown-as-real is the one that ships."
    resolved: false
  - severity: critical
    tag: data
    title: "A supersedes: edge item is an id or a path — the spec does not say"
    description: "AC-4 pins the multi-line YAML supersede list (spec-product.md:140-143) and cites runs/exec_ckn7uyxl/audit/evidence.md; that file's frontmatter holds two run PATHS (.stelow/2026-10-01/sw-card_48uuhus1/runs/exec_ckn7uyxl/audit/evidence.md:14-17, confirmed to exist). AC-1 asserts 'the superseded id yields zero rows' (:129-132). Read as paths, AC-1 is unevaluable without a join the spec does not contain; read as ids, the cited fixture does not exercise the pinned case. The cited source is gitignored (.gitignore:10), so the one real-world precedent has no committed referent."
    recommendation: "State in the spec: 'supersedes: items are declared decision ids; a path-shaped item is a parse refusal naming that file and the unmatched item'. Replace AC-4's gitignored citation with a committed fixture reproducing the multi-line YAML shape, and note that H4's 'form open' deferral (:113) is not safe here because AC-1 and AC-4 both consume the form."
    resolved: false
  - severity: critical
    tag: data
    title: "AC-7's refusal is unfalsifiable while the grammar is undefined"
    description: "The record grammar is deliberately undefined (spec-product.md:195-200) yet AC-7 requires refusal when 'an id is not parseable or whose status is unknown' (:149-152). With no pinned grammar there is no boundary between parseable and not — any implementer's regex makes AC-7 pass on their fixture and fail on a reviewer's. The same hole sits under AC-2 and AC-3 (id character class, normalisation, case sensitivity; canonicalTaskId at lib/spec-scope-reader.mjs:216-224 trims two known shapes and defers to 'return id' for everything else), and 'title' is never defined as a field."
    recommendation: "Pin three required fields, the id character class and normalisation, and the closed status enum in the spec itself. AC-7 must also name the redirect — 'edit this file and commit' is the only door available, since the writer is out of scope (spec-product.md:98-100)."
    resolved: false
  - severity: critical
    tag: system
    title: "AC-8 is malformed and already false as written"
    description: "AC-8 reads 'Given a reader opens the section … when they do not open it … then no git subprocess runs on the card-open path' (spec-product.md:153-155); the Given and the When contradict each other. It is also already false: cardDetail reaches question-staleness (server/runtime/card-detail.ts:141), which calls recoveryGitEvidence at server/runtime/question-staleness.ts:127 and gitTouchedSince at :142, both of which run git (declared at server/runtime/git-evidence.ts:188 and :227, exported into deps at :353-359). The only test a reviewer could write from AC-8 measures the whole detail read rather than this feature."
    recommendation: "Restate AC-8 in attributable form: 'the decisions RPC adds no git subprocess to the card-open path; cardDetail's handler and its transitive calls are unchanged', enforced as a topology pin on RPC registration (server/runtime/wiring/rpc-surfaces.ts:88-92). The motivating cost rule (server/card-detail-rpc-contract.ts:21-34, 'Asked when the reader asks') is about this feature's contribution, not the path's total."
    resolved: false
  - severity: critical
    tag: state
    title: "A closed section still mounts and still fetches"
    description: "The entire cost argument is 'one closed-by-default DisclosureSection' plus a separate RPC. DisclosureSection renders {children} unconditionally inside <details> with nothing gating mount on open state (components/disclosure.tsx:109-154, children at :153). Both existing on-demand precedents fetch in a bare mount effect — components/artifacts/artifact-inventory.tsx:249 and components/worktree-cleanup-suggestion.tsx:28 — and AuditTrailStatusRow, rendered inside the Artifacts disclosure (components/detail/build-detail-progress.tsx:50), fires on mount regardless. An implementer following the nearest precedent ships the subprocess on every card open."
    recommendation: "Add an AC naming the affirmative trigger — fetch on the reader's open via controlled open/onToggle (components/detail/build-detail-progress.tsx:47-48) or on a summary action control (components/detail/file-occupancy.tsx:63-76) — and forbid a useEffect(..., []) fetch in the new component. AC-8 currently names neither."
    resolved: false
  - severity: critical
    tag: system
    title: "The fixture's committed location is unpinned and the locator would read the repo's own tests"
    description: "DoD clause 3 names git ls-files as the reader (spec-product.md:124). Measured: git ls-files returns 1726 paths, 20 of them under tests/fixtures/. A locator built as 'any tracked file matching a decision shape' reads the plugin's own test fixtures as decisions, in a repo that is itself a live corpus host (12 tracked files under docs/runs/). Two requirements — ship a falsifiable seed, never show a non-decision — collide with no stated resolution, and AC-1 becomes partly circular: the absence claim proven against records the same commit authored, using a parser the same commit wrote."
    recommendation: "Anchor the locator as a positive allowlist (exact directory + filename pattern) in the spec, with the fixture corpus outside it. Drive AC-1 from a node test that writes a temp repo instead of the shipped tree."
    resolved: false
  - severity: critical
    tag: affordance
    title: "No provenance on a rendered row, for an audience the spec names as first-class"
    description: "assumptions_consequence declares 'auditable by someone who was not there' first-class (spec-product.md:29-34) and the Risk section warns that a panel verified against what it rendered 'reports safety to exactly the audience least able to check it' (:183-187) — yet no DoD clause and no AC requires a rendered row to name its committed file or the commit it was read at. Both precedents name their source on the card: components/detail/verify-blockage-notice.tsx:12,39 (shortSha) and components/artifacts/artifact-inventory.tsx:91 (File: <name> in row meta)."
    recommendation: "Add an AC: every rendered row names its committed file (and the reader's HEAD sha, if the cache policy names one). This is the audit route the Risk section depends on, and it costs nothing in the payload."
    resolved: false
  - severity: important
    tag: composition
    title: "The only consumer of the committed corpus is a human disclosure"
    description: "Re-grounded on the spec alone after verification: scope item 6 is the only reader — 'one closed-by-default DisclosureSection' (spec-product.md:94); AC-8 (:153-155) is scoped to the card-open path; the visibility clause is a UI clause; and no AC, DoD clause or scope item mentions an agent consumption path (scope/tracking injection, a skill that reads the corpus before planning, a CLI read). The writer at the decision point is explicitly OUT (:98-100). So on day one the feature ships a committed substrate that nothing in the system writes and whose only named reader is a human panel."
    recommendation: "State the agent path explicitly as a deferred half with a revisit trigger — 'the committed decision set is machine-readable from the plugin; no injection point ships in this slice' — rather than leaving it unstated. Downgraded from critical to important at consolidation: as sourced, this is a scope-coverage question the gate can answer by adding one OUT bullet, not a defect that blocks implementing what the spec says. (See Adjudications below: the original critical rested on quoted request text that verification could not locate in any input artifact.)"
    resolved: false
  - severity: critical
    tag: composition
    title: "Project-scoped repo data on a card-scoped surface"
    description: "The corpus is project-scoped (git ls-files over the project repo) and the audience is a team in a shared repo (spec-product.md:20, :29-34, :183-187). The surface is one DisclosureSection inside BuildCardContent, which is per-card (components/detail/build-detail-content.tsx:67). Every card in the project would render the identical list under a title that reads card-scoped. The enforced rule is 'every fact on the card has exactly one home' (tests/card-information-hierarchy.test.mjs:9; the failure it pins is a card that 'reads as a stack of equal-weight boxes', :20-23) — here it would be one fact with N homes."
    recommendation: "Give the section a subtitle stating project scope ('what this repository currently holds'), and state the FACT_HOMES registration and the check against BuildArtifacts already listing the same committed path. Neither exists in the spec."
    resolved: false
  - severity: important
    tag: state
    title: "Loading, error-with-recovery and retry are undefined"
    description: "AC-6 (spec-product.md:147-148) is the only state the reader defines. Both precedents already carry a per-component loading state and an explicit re-ask: components/artifacts/artifact-inventory.tsx:250 renders 'Checking the audit trail…' and offers 'Re-check' (:263); components/detail/file-occupancy.tsx:65-73 disables and swaps the label. Checklist 2 requires per-component loading and an actionable error recovery path."
    recommendation: "Add an AC matching the artifact-inventory precedent: a per-component loading state, a disabled control while checking, and an explicit re-ask. Note that the section is closed by default, so the loading window is invisible unless the summary hint changes — and the spec has no clause on the hint."
    resolved: false
  - severity: important
    tag: state
    title: "AC-7's refusal has no carrier, no blast radius, and no precedence against AC-1"
    description: "A thrown refusal reaches useRpc as a rejection and both precedents swallow it — components/detail/file-occupancy.tsx:114-118 (catch → reason:'unavailable') and components/detail/verify-blockage-notice.tsx:32 (catch → setReport(null)) — so under the prevailing pattern the refusal renders as nothing, or as AC-6's empty state: the silent drop AC-7 forbids. The working carrier is a state member, as auditTrailStatus uses (server/lifecycle-rpc-contract.ts:317) and components/artifacts/artifact-inventory.tsx:228-236 renders. Separately, AC-1 (corpus-level, all-or-nothing) and AC-7 (refuse rather than drop) collide on a corpus containing one bad file."
    recommendation: "Name the carrier (a typed refusal state carrying file + id), state the precedence between AC-1 and AC-7 explicitly, and note that with a repo-wide corpus one teammate's typo can take the section down on every card."
    resolved: false
  - severity: important
    tag: system
    title: "No cache or re-read policy"
    description: "Cost is bounded at one call per open, but the spec says nothing about repeated opens, remounts, or staleness. Both existing on-demand readers make re-asking an explicit separate act (components/artifacts/artifact-inventory.tsx:257-264 'Re-check'; components/detail/file-occupancy.tsx:63-76), each firing one RPC per press. The precedent the spec names carries an explicit policy — THREAD_LIST_TTL_MS = 30_000 (server/runtime/shared-checkout.ts:49), documented client-side at components/detail/file-occupancy.tsx:104-106."
    recommendation: "State one cache policy — keyed on HEAD sha, uncached once-per-open, or a TTL — and say which. On a shared repo a teammate's superseding commit leaves the reader showing a set that is no longer current, and the absence claim is exactly what that reader cannot check."
    resolved: false
  - severity: important
    tag: system
    title: "'git-committed' and 'git ls-files' are different sets (latent today)"
    description: "DoD clause 1 says 'visible from git-committed artifacts alone' and clause 3 says 'git ls-files is the reader' (spec-product.md:122-124). git ls-files enumerates the index, not HEAD: a staged-but-uncommitted record is read; a record merged on master after a card worktree's branch point is invisible until merge. Verified at consolidation: in this checkout the two sets are identical (diff <(git ls-files) <(git ls-tree -r --name-only HEAD) is empty), so this is a latent contract hole, not a live misreport — downgraded from the upstream framing accordingly."
    recommendation: "Name the property the contract is buying. Committed-only (git ls-tree -r HEAD --name-only) buys exactly-committed at the cost of hiding staged work; the union of HEAD and index buys both, and makes the per-row provenance CRIT-08 asks for load-bearing rather than nice-to-have, because an uncommitted row can then be visibly uncommitted."
    resolved: false
  - severity: important
    tag: feasibility
    title: "Extending OWNERS is not a one-line change, and its cost is unbounded as written"
    description: "Settled decision 6 and scope item 5 treat the extension as mechanical. The diagnosis reproduces — the forward regex at tests/vocabulary-one-owner.test.mjs:53 requires '= {', so an array const passes silently — but three edits are needed (forward regex :53, inverse regex :78, OWNERS map :34-40), not one. Re-measured at consolidation with a freeze-tolerant array-inclusive candidate set (suffixes LABELS|MAP|STATUSES|REASONS over the test's own tracked-file list): 21 declarations match, 17 of them outside OWNERS. The exact count is suffix-set dependent, which is precisely what the finding defers to Interface — so treat it as a floor. The load-bearing half is exact: RESOLUTION_REASONS is declared three times (lib/inbox-events.mjs:13, server/inbox-contract.ts:12, server/inbox.ts:56) and contains 'superseded'."
    recommendation: "Split scope item 5: (a) widen the regex to the array shape plus a narrow OWNERS entry for the new const — Low; (b) decide the fate of the pre-existing unowned declarations, including the triple-declared RESOLUTION_REASONS — Medium, explicitly in or out of this slice, with a cardinality bound so it cannot silently become a repo-wide cleanup."
    resolved: false
  - severity: important
    tag: feasibility
    title: "The decision-* collision set is 49 paths across seven families, not six routing points"
    description: "spec-product.md:58-62 claims 'Every existing decision-* is model routing (lib/decision-points.mjs, 6 points)'. The 6 points reproduce (lib/decision-points.mjs:17-22); the universal claim does not. Measured: git ls-files matches 49 paths containing 'decision', spanning at least seven families — routing (lib/decision-points.mjs), retry (lib/retry-decision.mjs), review policy (server/decision-review-policy.ts), store (server/decision-store.ts), tiering (server/decision-tier.ts), judges (server/decisions/*-judge.ts), seeding (server/decision-seed.ts)."
    recommendation: "Restate H5's constraint as 'must not collide with any existing decision-* or *-decision* symbol'. H5 (:114) and Risk 3 (:174-176) are both sized against the six-point reading, so a name chosen against it can still collide with a retry-decision or a tier."
    resolved: false
  - severity: important
    tag: feasibility
    title: "AC-10's kill criterion has no instrument"
    description: "AC-10 makes deletion contingent on 'the panel ships and is never opened for four weeks' (spec-product.md:160-162; context/settled-decisions.md:36-38). Nothing in the repo records a section open: DisclosureSection tracks open state in component useState and its onToggle only calls an optional prop (components/disclosure.tsx:120-130); no analytics, opened_at or counter exists in server/, lib/ or components/."
    recommendation: "Restate AC-10 on an observable the corpus itself provides — 'four weeks with zero committed records that were not authored for a test' — which matches the negative trigger already written at context/settled-decisions.md:65-67 and needs no UI instrumentation. Note the criterion is also blind to the substrate's other consumers, so it can fire on a record being read successfully."
    resolved: false
  - severity: important
    tag: feasibility
    title: "Mandatory repo entries are absent"
    description: "AGENTS.md requires a FEATURES.md entry in the same commit for any user-facing feature, and a matching upstream blueprint edit for any new portable lib/ module. This slice is both. The spec's four DoD clauses (:122-125) and ten ACs contain no FEATURES.md item, and 'blueprint sync' is listed OUT at :104 — while settled-decision revisit trigger 2 already concedes the edit is owed once the record is promoted to a documented artifact class."
    recommendation: "Add both to the same-commit set in the spec. The omission is invisible until diff-gate."
    resolved: false
  - severity: important
    tag: state
    title: "The null-workspace branch is missing"
    description: "git ls-files requires a cwd, and a card's workspace path is nullable: server/runtime/card-detail.ts:223 returns path: workspace?.path ?? null, mirrored as z.string().nullable() at server/card-detail-rpc-contract.ts:79. The card detail surface explicitly serves exploratory cards (components/detail/build-detail-hero.tsx:183). AC-5 through AC-8 all assume a repository exists, and this is where CRIT-01's collapse does its damage — a null path and an empty corpus are indistinguishable downstream. No precedent is named; the closest returns null entirely when isolated (components/detail/file-occupancy.tsx:50)."
    recommendation: "Add a null-workspacePath AC for exploratory cards that does not violate the closed-by-default rule at tests/card-surface-consistency.test.mjs:120-135."
    resolved: false
  - severity: important
    tag: composition
    title: "The panel surfaces nothing while closed, and the spec names no work pattern"
    description: "tests/card-surface-consistency.test.mjs:130 states the repo's answer for a closed section — 'Put the count in the hint so closing costs the number and not the list' — and both on-demand sections do it (components/detail/catch-up-section.tsx:44). But a count of active decisions is what git ls-files produces, and AC-8 forbids that subprocess on the card-open path. The panel therefore renders as a bare titled box, identical whether the corpus holds 12 decisions or 0 — an absent feature indistinguishable from an empty one, which components/detail/file-occupancy.tsx:28-31 names as the failure ('hiding that reason would read as a scan that found nobody'). Spec-wise there is no hint clause at all: no heading label, no hint copy, no row anatomy, only 'explicit empty state' (:147), and no work pattern, so density, tone and hierarchy cannot be assessed."
    recommendation: "Add one line naming the work pattern and the tension (the stated job is vigilance; the affordable shape is on-demand comprehension, resolved silently by cost), and specify the closed-state hint with a count sourced cheaply enough that AC-8 holds — e.g. recorded in the committed manifest at publish time."
    resolved: false
  - severity: important
    tag: affordance
    title: "A summary action control may breach the touch-target floor"
    description: "If the panel takes a summary action control, the two precedents diverge against the repo's own floor: components/detail/file-occupancy.tsx:65 is a raw <button> with className 'cursor-pointer rounded px-2 py-1 …' and no min-h-*, while components/detail/catch-up-section.tsx:46-54 uses ui/Button at size='sm', which is h-8 (components/ui/button.tsx:27) — 32px, below the min-h-11 floor AGENTS.md states. A raw button without a touch height also increments the census ceiling in tests/debt-ceiling.test.mjs:88-105, so copying the FileOccupancy shape fails CI."
    recommendation: "Say which control the spec wants and against which floor, so the implementer does not copy a shape that fails CI. The spec currently gives no signal that this is a tested choice."
    resolved: false
  - severity: important
    tag: feasibility
    title: "Three of four DoD clauses are written against the cuttable panel"
    description: "The Solution calls the panel 'cuttable on a named criterion' (spec-product.md:74-75), numbers it as IN deliverable 6 (:94), and pre-condemns it via AC-10 (:160-162). But 'the current decision set is visible' (:122), 'a superseded decision is provably absent' (:123), AC-6 and AC-8 are all written against the panel, not the resolver. If AC-10 fires, this Lean cycle ships zero user-visible surface and three of four DoD checkboxes have no referent."
    recommendation: "Split the DoD into substrate clauses (in scope regardless of AC-10) and panel clauses explicitly marked vacuous-if-cut. The appetite_fit argument that the cut is orthogonal to complexity (:12-17) is sound, but it is not reflected in the DoD's subject."
    resolved: false
  - severity: important
    tag: system
    title: "runGitIn's timeout and buffer caps are inherited and uncheckable"
    description: "runGitIn accepts maxBuffer as a parameter but hardcodes timeout: 15_000 (server/runtime/git-evidence.ts:61-71), so a caller cannot shorten or lengthen it. Default maxBuffer is 1 MiB; this repo's full git ls-files output measures ~60,305 bytes across 1726 paths (~35 bytes/path), putting the practical ceiling near 29k files — a monorepo checkout crosses that, and execFile then errors, which fail-softs to stdout:'' and feeds CRIT-01. context/settled-decisions.md:50-51 assumes the contract away ('runner, timeouts, buffer caps and fail-soft contract all ship at git-evidence.ts:61') without asking whether they fit."
    recommendation: "Scope the read to the locator directory ('git ls-files -- <dir>'), which bounds the cap and is safe only because the locator path would then be fixed. State the timeout the read assumes."
    resolved: false
  - severity: important
    tag: data
    title: "'superseded' is named as both a collision and an owner"
    description: "The spec names superseded as both a collision and an existing owner (spec-product.md:156-158; context/settled-decisions.md:33-35), and RESOLUTION_REASONS at lib/inbox-events.mjs:13 does own that literal in the inbox axis — re-declared at server/inbox-contract.ts:12 and server/inbox.ts:56. The spec never says whether the new decision-status axis imports that const (one owner) or reuses the string independently, which is the 'two schemes for one concept' defect the spec itself names at :174-176."
    recommendation: "State the conflict-resolution strategy — the honest answer is likely a separate status enum, which is also why the OWNERS array-shape gap (above) is load-bearing rather than cosmetic."
    resolved: false
  - severity: important
    tag: state
    title: "List order, cap and overflow are undefined"
    description: "The resolver yields a set and the reader renders it (spec-product.md:86-92) but nothing states an order, a cap or a truncation rule. AC-3 guarantees two near-identical rows stay separate and the supersede edge is the only disambiguator — the spec never says it is rendered, so a reader cannot tell which of two same-title rows is current. Overflow is unhandled: git ls-files output is unbounded and the summary hint truncates by design (components/disclosure.tsx:147). This collides with the auditability requirement — the supersede edge being visible per row is what makes absence auditable."
    recommendation: "State render order, a cap with its truncation copy, and that the supersede edge is rendered per row."
    resolved: false
  - severity: important
    tag: system
    title: "No observability and no offline statement"
    description: "server/runtime/git-evidence.ts:1-14 states the module's rule — 'Every read is fail-soft … because these surfaces report and the caller names the fix' — a naming obligation the spec assigns to nobody for the unreadable-corpus case. Checklist 5 asks for error reporting and audit logging; the spec adds no log line, no trail, and no AC for the unreadable branch (AC-7 covers only unparseable input). Separately, cardDetail surfaces an explicit offline hold state (server/card-detail-rpc-contract.ts:98) and the spec never says what an offline host's reader shows. AGENTS.md's openable-record rule applies to destructive/background work, which this is not — so this is a gap, not a breach."
    recommendation: "Add one AC covering the unreadable branch's reporting, and state the offline case."
    resolved: false
  - severity: important
    tag: feasibility
    title: "Two wrong citations in load-bearing arguments"
    description: "(a) spec-product.md:178-180 and AC risk 3 cite lib/tracking-paths.mjs:53 returning null for unversioned spec-tech.md; the function is at :52 and returns a boolean (confirmed — it is isSpecTechFile, whose body is a typeof/startsWith/endsWith test). Only latestSpecTech returns null. The same wrong claim is carried at context/settled-decisions.md:44-45, so it will propagate. (b) context/settled-decisions.md:21 cites card-detail-artifacts.ts:50; there is no server/card-detail-artifacts.ts — the file is server/runtime/card-detail-artifacts.ts:50, where the line is the `seen` Set (.add at :71, threaded into appendUnregisteredArtifacts at :75-80). The claims reproduce; only the paths and the return value are wrong."
    recommendation: "Fix both citations at the source (settled-decisions.md is the one that propagates). An implementer following (a) literally may write a === null guard where a falsy guard is needed."
    resolved: false
  - severity: important
    tag: composition
    title: "Two halves of the parent split are unstated in the OUT list"
    description: "Re-grounded on the spec alone after verification: the spec states its deferrals carefully ('OUT scope, stated rather than implied', spec-product.md:96), yet its OUT list (:97-104) names no presentation-quality requirement and no changelog/release-notes view. The sibling half is real — .stelow/2026-10-10/sw-card_rbkbfyqy exists (slice-b-recent-deliveries-view) — so the split itself is genuine; but this spec never states which halves it inherited and which it hands to the sibling, which makes two absences read as oversights rather than choices."
    recommendation: "Add one OUT bullet naming the changelog/release-notes half as owned by card_rbkbfyqy, and one line naming the presentation-quality requirement as either IN or OUT. What the original request said is not recoverable from the inputs — the parent card (.stelow/2026-10-10/sw-card_t804npi7/state.md) was never triaged (current_stage: triage, status: active, artifacts: [], history: []) — so state the split from the sibling card's existence, not from a quotation."
    resolved: false
  - severity: minor
    tag: affordance
    title: "The inherited summary row has no hover or pressed state"
    description: "DisclosureSection's summary uses SUMMARY_ROW (components/disclosure.tsx:52, :133), which is SUMMARY_BASE plus 'min-h-11 px-3 py-2'; SUMMARY_BASE (:45-49) supplies cursor-pointer and focus-visible:outline-2, so Idle, Focus, the touch-target rule and the cursor rule are satisfied. Hover is absent — the file's only hover: utilities are on SUMMARY_LINK (:60) and the lighter inline summary (:92) — and there is no active/pressed state. This is inherited debt, not something this spec introduces, but the spec adopts that row as the sole discovery path for a feature whose audience was not present for the decision."
    recommendation: "Accept or fix explicitly. AGENTS.md already records that the min-h-11 rule is stated, not tested, with 84 raw buttons as standing evidence."
    resolved: false
  - severity: minor
    tag: state
    title: "AC-6 is unreachable in the shipping repo"
    description: "AC-6 requires an explicit empty state for an empty committed corpus (spec-product.md:147-148), but deliverable 2 seeds a corpus in the same change (:83-85), so in this repository the empty state can never be observed. The AC is testable only against a synthetic corpus the spec never describes."
    recommendation: "Name where AC-6 is exercised — a node test over a temp repo, or a resolver-level unit test over an empty file list. Distinct from the fixture-provenance gap above; the fix is the same pair of decisions (pin the fixture location, name where the negative branch runs)."
    resolved: false
strengths:
  - "The Problem section measures rather than assumes: 11 card directories under docs/runs/, parseBundleManifest returning 0 rows for all 11 (12 tracked files, confirmed at consolidation), and no committed spec anywhere. The zero-rows fact is the sharpest thing in the document because it makes both Done clauses vacuous on an empty panel — the plannedTaskGhosts failure the spec names at lib/spec-scope-reader.mjs:235."
  - "Evidence hygiene is declared, not assumed: the spec names its own most perishable measurement and asks for it to be re-run before committing (spec-product.md:204-209). Verification re-ran it and it reproduced exactly — 11 manifests, 0 parsed rows — so the document's central argument is sound as written. That is the discipline the critique holds it to, and it held."
  - "Three inherited bugs are named as banned rather than reinvented: latestSpecTech's lexicographic max, isSpecTechFile, and path-keyed identity. Each names the precedent it refuses and why."
  - "The kill criterion is written down (AC-10) even though it turns out to be uninstrumented — declaring the panel cuttable before building it is the opposite of the failure mode the spec is about."
  - "The corpus-vs-UI distinction in settled decision 4 (absence proven on the parsed corpus, never on the rendered list) is the single most valuable idea in the plan, and the critique's fixes all preserve it."
verdict: "incomplete"
---

# Critique — Shape spec, Active decisions view (Slice A)

Subject: `plans/spec-product.md` (209 lines) · Card `card_g89gtmwt` · stage `critique`
Upstream: `critiques/critique-report.json` (30 findings) · `critiques/critique-verification.json` (7 findings, verdict `needs-revision`)
Consolidation pass: every citation below was re-measured against this checkout before it was carried forward. Corrections applied are listed under **Adjudications**.

## 1. 🎯 Executive Summary

**Flow coverage:** 5/6 — the main reader flow is designed, but it has no error, refusal or offline branch, and the two states it does define contradict each other (AC-1 vs AC-6, AC-8's Given vs its When).
**State coverage:** 1/7 — exactly one state is specified (AC-6, the explicit empty state), and it is unreachable in the shipped tree. Loading, in-flight, error-with-recovery, refusal, overflow, null-workspace and unreadable are all absent.
**Affordance coverage:** 2/4 — the disclosure and its trigger are named; hover, pressed, the closed-state hint and the touch-target floor are not.
**Data coverage:** 1/4 — the record's fields, id character class, status enum and supersede edge type are all deliberately undefined at spec-product.md:195-200, while four ACs consume them.
**System coverage:** 2/4 — the RPC boundary and the cost rule are stated; the reader's failure modes, cache policy, timeout and observability are not.
**Compositional coverage:** 1/3 — no work pattern is named anywhere, so density, tone and hierarchy cannot be assessed; and project-scoped repo data lands on a per-card surface with no subtitle scope.
**Feasibility coverage:** 4/6 — the appetite_fit argument is sound and the six-decision hill chart is honest about its open items, but two scope items are mispriced (OWNERS extension, decision-* collision set) and two mandatory repo entries are missing.

**Overall verdict: incomplete.** Ten critical gaps, none of which is a taste disagreement. The plan's problem statement is measured and its central argument survives independent verification; what fails is the layer between "we know why" and "an implementer can build and falsify it". The three highest-leverage fixes are the state enum that stops a timeout rendering as "no decisions exist" (CRIT-01), pinning the record grammar so AC-7's refusal is falsifiable (CRIT-04), and naming the fixture's location outside the reader's locator (CRIT-07) — because the last one is what currently makes the absence claim circular.

**Verification outcome:** 23 of 30 upstream findings cite sources that resolve exactly as claimed; 0 were falsified. The 7 verification findings concern the critique's own sourcing, not the spec; 5 were corrected here and 2 are carried as open gate questions (VQ1–VQ4 below).

## 2. 🚨 Critical Gaps (Blocking)

- **[system]** Unreadable corpus collapses to empty `(critical)`
  - **What:** `runGitIn` resolves a non-git cwd, a git error, the hardcoded `timeout: 15_000` (server/runtime/git-evidence.ts:70) and a maxBuffer overflow through one `done({ ok: !error, stdout: stdout || "" })` at :61-79. AC-6 defines exactly two outcomes, so a timeout renders "no decisions exist" — the false absence claim the spec exists to prevent (:29-34, :183-187). The repo already has the right shape: `exposureReport` returns `unreadable-tree` (server/runtime/shared-checkout.ts:176), a first-class member of EXPOSURE_REASONS (lib/shared-checkout-exposure.mjs:43-46), with the sentence "a reason that could not be measured never renders as a clean one" (:51).
  - **Flagged by:** data/system, flows/states and affordances reviewers, independently.
  - **Recommendation:** Carry a state enum `{ok | unreadable | empty | populated}` on the RPC output and add the spec sentence "an unreadable corpus never renders as an empty corpus". **Name the fix's home** — a new strict reader exported alongside `runGitIn`, *not* a change to `runGitIn` itself: the deps at :353-359 feed five surfaces (card detail staleness, the verify judges, the diff RPC, working-tree evidence, discard eligibility) that all depend on the fail-soft contract the module docstring at :10-13 advertises. The spec's own tech_hints (:23) reads as assuming the second option.
  - **Resolved:** No

- **[data]** The seeded fixture renders as a real decision `(critical)`
  - **What:** Deliverable 2 commits a fixture corpus (:83-85) and OUT-scope calls it "a fixture, not history" (:101), but nothing on the Surface/DoD path says so. On commit one the panel renders invented records at full authority. AC-1 and AC-6 become mutually exclusive states of the shipped tree, and DoD clause 1 (:122) plus clause 4 (:126) are satisfiable by the fixture alone.
  - **Flagged by:** data/system and flows/states.
  - **Recommendation:** Fixture records at a distinct path outside the locator (`docs/decisions/_fixtures/`); every rendered row names its committed file; DoD clause 1 qualified by whose decisions. Correct the risk register at :168-170 — it anticipated "ships empty", and empty was the safe failure.
  - **Resolved:** No

- **[data]** A `supersedes:` edge item is an id or a path — unspecified `(critical)`
  - **What:** AC-4 pins the multi-line YAML list (:140-143) and cites a file whose frontmatter holds two run **paths** (.stelow/2026-10-01/sw-card_48uuhus1/runs/exec_ckn7uyxl/audit/evidence.md:14-17, confirmed present). AC-1 asserts "the superseded id yields zero rows" (:129-132). Read as paths, AC-1 needs a join the spec does not contain; read as ids, the cited fixture does not exercise the pinned case. The cited source is gitignored (.gitignore:10), so the only real-world precedent has no committed referent.
  - **Flagged by:** data/system.
  - **Recommendation:** State that `supersedes:` items are declared decision ids and a path-shaped item is a parse refusal naming that file and the unmatched item. Replace the gitignored citation with a committed fixture. H4's "form open" deferral (:113) is not safe here because AC-1 and AC-4 both consume the form.
  - **Resolved:** No

- **[data]** AC-7's refusal is unfalsifiable while the grammar is undefined `(critical)`
  - **What:** The grammar is deliberately undefined (:195-200) yet AC-7 refuses when "an id is not parseable or whose status is unknown" (:149-152). No pinned grammar means no boundary — any implementer's regex makes AC-7 pass on their fixture and fail on a reviewer's. Same hole under AC-2/AC-3 (`canonicalTaskId`, lib/spec-scope-reader.mjs:216-224, trims two known shapes and defers to "return id" for everything else) and under AC-3, where `title` is never a defined field. Per AGENTS.md, a refusal must name a valid redirect; AC-7 names the file and id but never the exit.
  - **Flagged by:** data/system, feasibility.
  - **Recommendation:** Pin three required fields, the id character class and normalisation, and the closed status enum in the spec. AC-7's redirect is "edit this file and commit" — the writer being out of scope (:98-100), that is the only door.
  - **Resolved:** No

- **[system]** AC-8 is malformed and already false as written `(critical)`
  - **What:** "Given a reader opens the section … when they do not open it … then no git subprocess runs on the card-open path" (:153-155) — Given contradicts When. It is also already false: cardDetail reaches question-staleness (server/runtime/card-detail.ts:141) → `recoveryGitEvidence` at server/runtime/question-staleness.ts:127 and `gitTouchedSince` at :142 (declared at server/runtime/git-evidence.ts:188 and :227, exported into deps at :353-359).
  - **Flagged by:** flows/states, system, feasibility.
  - **Recommendation:** Restate in attributable form — "the decisions RPC adds no git subprocess to the card-open path; cardDetail's handler and its transitive calls are unchanged" — as a topology pin on RPC registration (server/runtime/wiring/rpc-surfaces.ts:88-92). The cost rule at server/card-detail-rpc-contract.ts:21-34 is about this feature's contribution, not the path's total.
  - **Resolved:** No

- **[state]** A closed section still mounts and still fetches `(critical)`
  - **What:** `DisclosureSection` renders `{children}` unconditionally inside `<details>`, nothing gating mount on open state (components/disclosure.tsx:109-154, children at :153). Both on-demand precedents fetch in a bare mount effect — components/artifacts/artifact-inventory.tsx:249, components/worktree-cleanup-suggestion.tsx:28 — and `AuditTrailStatusRow` fires on mount regardless (components/detail/build-detail-progress.tsx:50). An implementer following the nearest precedent ships the subprocess on every card open.
  - **Flagged by:** flows/states, affordances.
  - **Recommendation:** Add an AC naming the affirmative trigger — controlled `open`/`onToggle` (components/detail/build-detail-progress.tsx:47-48) or a summary action control (components/detail/file-occupancy.tsx:63-76) — and forbid a bare `useEffect(…, [])` fetch.
  - **Resolved:** No

- **[system]** The fixture's location is unpinned and the locator would read the repo's own tests `(critical)`
  - **What:** `git ls-files` returns 1726 paths, 20 under `tests/fixtures/`. A shape-based locator reads the plugin's own test fixtures as decisions, in a repo that is itself a live corpus host (12 tracked files under `docs/runs/`). Two requirements collide with no stated resolution, and AC-1 becomes circular — the absence claim proven against records the same commit authored, by a parser the same commit wrote.
  - **Flagged by:** system, feasibility.
  - **Recommendation:** Anchor the locator as a positive allowlist (exact directory + filename pattern), fixture corpus outside it; drive AC-1 from a node test over a temp repo.
  - **Resolved:** No

- **[affordance]** No provenance on a rendered row `(critical)`
  - **What:** "Auditable by someone who was not there" is first-class (:29-34) and the Risk section warns a panel verified against what it rendered "reports safety to exactly the audience least able to check it" (:183-187) — yet no AC requires a row to name its committed file or the commit it was read at. Both precedents do: components/detail/verify-blockage-notice.tsx:12,39 (`shortSha`), components/artifacts/artifact-inventory.tsx:91 (`File: <name>` in row meta).
  - **Flagged by:** affordances, composition.
  - **Recommendation:** Add an AC: every rendered row names its committed file, and the HEAD sha it was read at if the cache policy names one.
  - **Resolved:** No

- **[composition]** Project-scoped repo data on a card-scoped surface `(critical)`
  - **What:** The corpus is project-scoped and the surface is one `DisclosureSection` inside `BuildCardContent`, which is per-card (components/detail/build-detail-content.tsx:67). Every card renders the identical list under a card-scoped title. The enforced rule is "every fact on the card has exactly one home" (tests/card-information-hierarchy.test.mjs:9; failure pinned at :20-23) — here it is one fact with N homes.
  - **Flagged by:** composition, affordances.
  - **Recommendation:** Subtitle stating project scope ("what this repository currently holds"); state the `FACT_HOMES` registration and the check against `BuildArtifacts` already listing the same committed path.
  - **Resolved:** No

## 3. 🤔 Important Gaps (Refinement)

- **[composition]** The only consumer is a human disclosure `(important — downgraded from critical, see Adjudications)` — scope item 6 is the only reader (:94), AC-8 is scoped to card-open (:153-155), no AC/DoD/scope line covers an agent consumption path, and the writer is explicitly OUT (:98-100). **Recommendation:** state the agent path as a deferred half with a revisit trigger rather than leaving it unstated. *No agent path* `:94` `:153-155` `:98-100`
- **[state]** Loading, error-with-recovery and retry undefined `:147-148` `:250` `:263` `:65-73` — **Recommendation:** add an AC matching the `artifact-inventory` precedent, plus a hint clause (the closed section hides the loading window).
- **[state]** AC-7's refusal has no carrier or precedence `:148-152` `components/detail/file-occupancy.tsx:114-118` `server/lifecycle-rpc-contract.ts:317` — a thrown refusal is swallowed by both precedents, becoming AC-6's empty state. **Recommendation:** typed refusal state carrying file + id; explicit precedence line between AC-1 and AC-7.
- **[system]** No cache or re-read policy — precedent carries `THREAD_LIST_TTL_MS = 30_000` (server/runtime/shared-checkout.ts:49). **Recommendation:** pick one policy (HEAD-keyed, per-open, TTL) and say which.
- **[system]** "git-committed" ≠ "git ls-files" `:122-124` — **latent**: the two sets are identical in this checkout (`diff` of `git ls-files` against `git ls-tree -r HEAD` is empty). **Recommendation:** name the property being bought; if the union, per-row provenance becomes load-bearing and this connects to the provenance gap above.
- **[feasibility]** OWNERS extension is three edits, not one `tests/vocabulary-one-owner.test.mjs:53` `:78` `:34-40` — 21 declarations match a freeze-tolerant array-inclusive candidate set, 17 outside OWNERS; treat as a floor. `RESOLUTION_REASONS` is declared three times (lib/inbox-events.mjs:13, server/inbox-contract.ts:12, server/inbox.ts:56). **Recommendation:** split into a Low regex widening and a Medium, cardinality-bounded decision on the pre-existing declarations.
- **[feasibility]** `decision-*` is 49 paths across seven families, not six `:58-62` — **Recommendation:** restate H5 as "must not collide with any existing `decision-*` or `*-decision*` symbol".
- **[feasibility]** AC-10's kill criterion has no instrument `:160-162` `components/disclosure.tsx:120-130` — **Recommendation:** restate on the corpus-side negative trigger already written at context/settled-decisions.md:65-67.
- **[feasibility]** FEATURES.md and blueprint entries missing `:104` `:122-125` — **Recommendation:** add both to the same-commit set.
- **[state]** Null-workspace branch missing `server/runtime/card-detail.ts:223` `server/card-detail-rpc-contract.ts:79` `components/detail/build-detail-hero.tsx:183` — **Recommendation:** add the AC for exploratory cards.
- **[composition]** Nothing surfaces while closed; no work pattern named `tests/card-surface-consistency.test.mjs:130` `components/detail/catch-up-section.tsx:44` `components/detail/file-occupancy.tsx:28-31` `:147` — the repo's answer is a count in the hint, which costs what AC-8 forbids. **Recommendation:** name the pattern and the tension; source the count cheaply enough that AC-8 holds.
- **[affordance]** Summary action control vs the touch-target floor `components/detail/file-occupancy.tsx:65` `components/detail/catch-up-section.tsx:46-54` `components/ui/button.tsx:27` `tests/debt-ceiling.test.mjs:88-105` — **Recommendation:** say which control, against which floor.
- **[feasibility]** Three of four DoD clauses target the cuttable panel `:74-75` `:94` `:122-123` `:160-162` — **Recommendation:** split substrate clauses from panel clauses marked vacuous-if-cut.
- **[system]** Inherited timeout/buffer caps `server/runtime/git-evidence.ts:61-71` `context/settled-decisions.md:50-51` — 1 MiB default against ~35 bytes/path ≈ 29k-file ceiling. **Recommendation:** scope the read to the locator directory.
- **[data]** `superseded` is both collision and owner `:156-158` `:174-176` — **Recommendation:** state the strategy; a separate status enum is the honest answer.
- **[state]** Order, cap and overflow undefined `:86-92` `components/disclosure.tsx:147` — **Recommendation:** state order, cap, truncation copy, and that the supersede edge renders per row.
- **[system]** No observability or offline statement `server/runtime/git-evidence.ts:1-14` `server/card-detail-rpc-contract.ts:98` — **Recommendation:** add the unreadable-branch AC and the offline case.
- **[feasibility]** Two wrong citations `lib/tracking-paths.mjs:52` `context/settled-decisions.md:44-45` `server/runtime/card-detail-artifacts.ts:50` — `isSpecTechFile` returns a boolean, not null; the file is under `runtime/`. **Recommendation:** fix at source; a literal reading produces a `=== null` guard where a falsy guard is needed.
- **[composition]** Two halves of the parent split unstated `:96` `:97-104` — the sibling card exists (.stelow/2026-10-10/sw-card_rbkbfyqy) but this spec never says which halves it inherited. **Recommendation:** add one OUT bullet naming the sibling's half and one line naming the presentation-quality requirement as IN or OUT.

## 4. 🔎 Minor Clarifications

- **[affordance]** Inherited summary row has no hover or pressed state — `SUMMARY_ROW` (components/disclosure.tsx:52, :133) satisfies cursor, focus and `min-h-11` via `SUMMARY_BASE` (:45-49); hover lives only on `SUMMARY_LINK` (:60). Inherited debt the spec adopts as the sole discovery path. **Recommendation:** accept or fix explicitly.
- **[state]** AC-6 unreachable in the shipping repo `:147-148` vs `:83-85` — **Recommendation:** name where the negative branch is exercised (temp-repo node test, or resolver-level unit test).

## 5. ✅ Strengths

- **The Problem section measures rather than assumes.** 11 card directories under `docs/runs/`, `parseBundleManifest` returning 0 rows for all 11, no committed spec anywhere — and the sharper consequence: *both* Done clauses pass vacuously on an empty panel. Naming the failure as `plannedTaskGhosts` (lib/spec-scope-reader.mjs:235) rather than inventing a fresh one is exactly right.
- **Evidence hygiene is declared, and it survives independent re-measurement.** The spec names its most perishable fact and asks for it to be re-run (:204-209); verification re-ran it — 11 manifests, 0 parsed rows — and it reproduced exactly. A document that tells you which of its numbers to distrust is rare, and the critique holds it to that standard throughout.
- **Three inherited bugs are banned rather than reinvented.** `latestSpecTech`'s lexicographic max, `isSpecTechFile`, and path-keyed identity are each named with the reason for refusal. This is the cheapest possible form of institutional memory.
- **The kill criterion is written down before the build.** AC-10 declares the panel cuttable in advance — the opposite of the sunk-cost failure the spec is about, even though (as found) nothing can currently evaluate it.
- **Settled decision 4 — absence proven on the parsed corpus, never on the rendered list — is the most valuable idea in the plan.** Every fix recommended here preserves it; none of them weakens it to make a check easier to write.

---

## Adjudications applied at consolidation

The verification pass returned `needs-revision` on the critique's own sourcing. Five corrections were applied; two are carried to the gate as open questions.

| # | Verification finding | Applied correction |
|---|---|---|
| 1 | VER-01 — CRIT-09's motivating quotation appears in no input artifact; the parent triage card was never triaged (`current_stage: triage`, `artifacts: []`, `history: []`) | **Re-grounded and downgraded.** The finding now rests only on the spec's text — scope item 6 the only reader (:94), AC-8 card-open (:153-155), no AC/DoD/scope line for an agent path, writer OUT (:98-100) — and is ranked **important**, not critical. As sourced it is a scope-coverage question the gate can close with one OUT bullet, not a blocker on implementing what the spec says. **VQ1 open.** |
| 2 | VER-02 — MED-06 has the same provenance hole; only the parent card's name slug corroborates it | **Re-grounded on the spec and the sibling card.** The quotation is gone; the finding now cites the OUT list's own stated discipline (:96 "stated rather than implied") and the existence of .stelow/2026-10-10/sw-card_rbkbfyqy. Substance (two unowned halves) survives; the provenance claim does not. |
| 3 | VER-03 — HIGH-04's committed-vs-index contradiction has no present-day effect (index and HEAD are identical here) | **Downgraded in force, kept as a finding.** Both mechanisms are true properties of `git ls-files`, but the defect is latent, so the entry now says so, states the measurement, and names the property the contract must buy. Also connected to the provenance gap: the union option makes per-row provenance load-bearing. **VQ3 open.** |
| 4 | VER-04 — HIGH-05's "14 unowned declarations" is suffix-set dependent | **Restated as a floor with the measurement pinned.** Re-measured here with a freeze-tolerant array-inclusive candidate set: 21 match, 17 unowned. The exact count is what the finding defers to Interface, so the number is now given with the rule that produced it. The load-bearing half — `RESOLUTION_REASONS` triplicated and containing `superseded` — is confirmed exactly. |
| 5 | VER-05 — four citations resolve to the right symbol at the wrong line | **Corrected.** `question-staleness.ts:127` and `:142` (not :96, :120-131); `git-evidence.ts:188` and `:227`, deps at `:353-359` (not :192-207, :235-239); `file-occupancy.tsx:65` for the raw button (the verifier said :69 — re-measured, `<button>` is at :65, className at :67-70). A report charging the spec with citation drift cannot commit it. |
| 6 | VER-06 — CRIT-01's fix has an unscoped blast radius | **Folded into the recommendation.** The state-enum fix must be a new strict reader exported alongside `runGitIn`, not a change to `runGitIn` — the deps at :353-359 feed five surfaces that depend on fail-soft. **VQ2 open.** |
| 7 | VER-07 — the critique did not re-run the spec's perishable measurement | **Recorded as a strength.** Re-run at consolidation: `git ls-files docs/runs/` yields 11 `manifest.md` files across 11 card directories (12 tracked files); `parseBundleManifest` (lib/run-bundle.mjs:38-48) returns 0 entries across all 11. The spec's central Problem measurement is sound as written. |

**Open questions for the gate** (carried from verification, not answered here — each needs a human decision):

- **VQ1** — CRIT-09: re-grounded on the spec and downgraded above. If the gate holds that the agent-consumption half is IN scope for this slice, it needs an AC and a DoD line; if OUT, it needs one OUT bullet. What it must not do is leave it unstated, since the spec's own contract is that deferrals are "stated rather than implied" (:96).
- **VQ2** — strict sibling reader or change to `runGitIn`? Recommendation is the strict sibling, on the blast-radius grounds above; the spec's tech_hints (:23) currently reads as assuming the other.
- **VQ3** — committed-only (`git ls-tree -r HEAD`) or the union of HEAD and index? The answer decides whether per-row provenance (CRIT-08) is blocking rather than nice-to-have.
- **VQ4** — should HIGH-05's pre-existing-declaration cleanup be in or out of this slice, with what cardinality bound? A slice can absorb a repo-wide cleanup by accident.

---

*Consolidated from `critique-report.json` (30 findings) and `critique-verification.json` (7 findings, 4 questions). Every citation in this document was re-measured against this checkout during consolidation. Gaps are unresolved by design — resolution under `Product Spec + Interface + Scopes` pushes the top 3 criticals and top 5 importants as gate questions, which is the gate stage's job, not this one.*