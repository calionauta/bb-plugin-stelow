# Plugin docs — index and policy

User documentation is unified on the Stelow site
(`https://calionauta.github.io/stelow/`, source: `stelow` repo `docs/`).
This folder holds **maintainer-only** material plus the operator guides
that are still waiting for their canonical home. Do not add new
user-facing manuals here.

## Migrated to the site (stubs with canonical links)

These guides moved to `stelow/docs/plugin/`; each file below is now a
stub with the canonical URL plus an operator summary. Maintainer-only
sections stay inline where they existed.

- `github-issues.md` → `docs/plugin/github-issues/` (+ `automation-rules/`)
- `native-workflows.md` → `docs/plugin/native-workflows/`
- `decision-routing.md` → `docs/plugin/decision-routing/`
- `team-playbook.md` → `docs/plugin/team-playbook/`
- `interface-contrast.md` → `docs/plugin/scope-contracts/`

## Will move to `stelow/docs/plugin/` (user-canonical, still pending)

None pending — all operator guides migrated (see above).

## Stays here (maintainer-only, never public)

- `dependencies-and-diagrams.md` — what this plugin needs installed (with the
  command that verifies each), the two install symptoms that masquerade as code
  bugs, and how a Mermaid fence or `.mmd` artifact renders on read with the
  bundled `pele` (source is the artifact, a failed render falls back to it).
- `runtime-architecture.md` — server module map and lifecycle boundary.
- `observability.md` — the plugin's own flight recorder: `action_log`, the
  closed kind/cause vocabulary, the dedupe rule, every instrumentation point,
  `bb stelow log`/`--replay`, retention, and the remaining gaps (upstream RPC
  validation field path, `ui.error`, `host.read-miss`). Referenced from
  `FEATURES.md` (Recover).
- `observability-triage.md` — the operator loop: where each signal lives, the
  ten-minute weekly sweep, how to read rates and cause counts, the triage
  decision table, the LLM audit prompt and its independent-verify pass, and
  what the log can never tell you. The saved workflow is
  `.bb/workflows/observability-review.js` (`bb workflows run --file …`).
- `runtime-integration-2026-09.md` — dated extraction record.
- `remaining-debt-audit.md` — phase record of a merged branch's size-debt
  repair; the live census is `scripts/source-debt.json` plus
  `tests/debt-baseline.test.mjs`, never a number restated there.
- `artifact-quality-plan.md`, `rendered-ui-audit.md` — quality audits.
- `staged-execution-continuity.md`, `restore-dogfood.md` — execution notes.
- `legacy-compat.md` — every backward-compatibility branch in the boot path,
  tracked for the v1 cleanup.
- `bucket-cleanout-2026-12.md` — the Bucket column's five stamped UI
  reports, each one reproduced against master before anything was written: one
  verdict per card (`fixed here` / `already fixed` / `still broken, not fixed`
  / `not reproducible`), the code that covers it, and the check behind the
  verdict. Read it before implementing a report from its own text.
- `done-cleanout-2026-12.md` — the Done column's review record: one row per
  card, its verdict (`merged` / `reported` / `superseded` / `unproven`), the
  command that proves it, and what it delivered. Read it before archiving a
  Done card, and before trusting a card's own handoff note.
- `bucket-triage.md` — the Bucket's duplicate / already-implemented check: which
  signals are even present on real cards (measured), where the duplicate gate
  sits and why, what `present` may and may not claim about a bug report, and
  which classifications are refused as `unchecked` rather than guessed. Read it
  before widening the check or adding a model call to it.
- `release-incidents.md` — war stories behind the `AGENTS.md` release rules
  (evidence, never rules).
- `stelow-upstream-ports.md` — findings whose real fix belongs in
  `calionauta/stelow` (a transition rule, a stage policy, a skill step), with
  the file and the rule each one changes; the plugin-side findings of the same
  repair carry a test here instead.
- `acceptance-and-dod.md` — the one page that answers "is a card's Acceptance
  Tests its Definition of Done?": the two facts (frozen technical acceptance vs
  the human Accept receipt), what each Acceptance-tests and review-gate
  combination does at submit (checked / warned / refused / paused) with the
  file and function that decides it, why strict refuses while advisory reports,
  and the three places the code disagreed about the same rule and what was kept.
  Referenced from `FEATURES.md` (done gates).
- `release-runbook.md` — release procedures (cadence, squash typing,
  recovery, verification, frozen 0.3 line); the discipline stays in
  `AGENTS.md`.
- `skills-sync-notes.md` — sync triggers, pin provenance, upstream-first
  repair (failure modes and exact commands).
- `recipe-pilot-matrix.md`, `phase6-independent-review-plan.md`,
  `width1-sequential-pilot.md`, `research-architecture-implementation-plan.md`,
  `migration-appetite-to-run-knobs.md` — plans and pilot records, kept for
  their measurements, not as behaviour.
- `model-tier-economics.md` — measured answer to "should Stelow adopt
  Prewalk?", plus the model-hint routing gap and the path-archaeology tail.
  Referenced from `FEATURES.md` (presets) and `rfc-worker-robustness.md`
  (fragility #6).
- `security-scans.md` — the tri-state scan contract (`clean` / `failed` /
  `did-not-run`), the `scan_runs` ledger, and the done-gate wiring.
  Referenced from `FEATURES.md` (done gates).
- `rfc-*.md` — proposals under discussion, not behavior.
- `audits/*.md` - the dated records as a class; `audits/README.md`
  enumerates them, so a new record needs no second list here.
- `audits/` — dated audit and evaluation records, deleted as a unit when stale.
  Seven 2026-10-23 records:
  - `2026-10-23-scope-1-record.md` — boundary contract between card, host and
    worker.
  - `2026-10-23-scope-2-record.md` — one reader for the current stage, where
    seven regexes stood.
  - `2026-10-23-scope-2-s4-record.md` — the timeline applies the stage policies
    to skipped stages.
  - `2026-10-23-scope-4-rest-record.md` — claims, the merge lock, and the
    reconciler's cost.
  - `2026-10-23-scope-5-record.md` — clause integrity for the user-input
    contract.
  - `2026-10-23-scope-6-record.md` — the prompt cache economy of the research
    and explore spawns, and the per-track completion rule.
  - `2026-10-23-scope-7-record.md` — dead code deleted, stale prose corrected.
- `settled/*.md` — committed settled-decision records, one decision per file,
  read by the card's *Settled decisions* section and never from the gitignored
  `.stelow/` store. Frontmatter grammar in `FEATURES.md` (Settled decisions);
  the folder holds the record itself, so it needs no further index.
- `runs/` — per-card execution evidence, never linked from user docs.

## Rules

- Every `docs/*.md` must be linked from `README.md` or `FEATURES.md`,
  or it does not exist (see `AGENTS.md`, Feature inventory).
- No second overview, no second getting-started, no Shape Up methodology
  copy in this repo — those live in `stelow`.
- `FEATURES.md` stays the internal feature inventory (job-grouped, with
  quoted outputs); the site carries a condensed user view, not a copy.
