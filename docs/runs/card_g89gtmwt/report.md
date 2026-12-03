# Verification report — Settled decisions view (Slice A)

Intent: a deduplicated, active-decision view sourced only from git-committed artifacts
(`docs/runs/<card>/` + specs), never the gitignored `.stelow/`; done when the current decision
set is visible and a superseded decision is provably absent.

Quality bar: production · review gates: spec + interface + scope · Branch
`feat/settled-decisions-view` at `d6a988a0`, clean tree · Run `runs/exec_cmgp6kpz` ·
Date 2026-12-01.

## Verdict: BLOCKED — rework in execution

The behaviour this slice promised is built, and every lane that exercises it is green. The diff
gate is still not passable: `npm test` is red, two plan-mandated BLOCKs have no evidence at all,
and the approved interface drops a fact with no receipt saying who dropped it. B1, B2, B4 and B4b
are small edits inside this diff; B3 is evidence work, not code. None is an architecture problem.

| # | Blocking item | Gate | Where |
|---|---|---|---|
| B1 | `npm test` red: 96 test bands vs `TEST_SCRIPT_FLOOR = 92` | CI 1, CI 12 | `lib/test-script-floor.mjs:20`, `package.json` |
| B2 | No axe test mounts the section; scope 9 / gate 10 has no committed evidence | CI 10, scope 9 | `tests/settled-decisions-*.mjs` |
| B3 | No recorded hand-mutation receipt for M1–M10 | CI 9 (`plans/testing-strategy.md:258`) | card artifacts |
| B4 | Approved age signal ("settled over N weeks") absent, and no receipt records the drop | interface gate; `spec-tech.md:48` pin C5 | `lib/settled-decisions-presentation.mjs`, `FEATURES.md` |
| B4b | The recorded-commit fallback caption is identical to a live read | spec AC-12, pin C1 | `lib/settled-decisions-presentation.mjs:54-62` |

## Blocking findings

### B1 — the branch adds four test bands and leaves the floor where it was

`git diff origin/master...HEAD` adds `test:settled`, `test:settled-read`, `test:settled-boundaries`
and `test:settled-section`; the recorded floor stays `92` while `package.json` now declares **96**
`test:*` scripts. `tests/test-script-floor.test.mjs:47` asserts the two are equal, so
`test:source-budgets` fails and `npm test` aborts there:

```
$ npm test
> test:source-budgets …
AssertionError [ERR_ASSERTION]: TEST_SCRIPT_FLOOR equals the live band count:
raising it is part of adding a band
96 !== 92
    at tests/test-script-floor.test.mjs:47:10
EXIT=1
```

Because the aggregate chains bands with `&&` and the four new `test:settled*` bands sit last, this
also means the slice's own lanes never run in CI: the floor failure masks the feature's evidence.

The module's own docstring states the rule: *"The floor only rises. Adding a band: raise
`TEST_SCRIPT_FLOOR` in the same commit."* This is the guard doing its job on the commit that
tripped it, not a flaky test.

**Fix:** `TEST_SCRIPT_FLOOR = 96` in `lib/test-script-floor.mjs:20`, in the same commit that adds
the bands. Re-run `node tests/test-script-floor.test.mjs`, then `npm test`.

### B2 — accessibility is asserted by class strings, not by axe

`plans/testing-strategy.md:110` (scope 9) and `:260` (CI gate 10) make an axe pass a BLOCK: *"axe
reports any WCAG A/AA violation on the section"*. No committed test does it — `grep axe` over
`tests/settled-decisions-*.mjs`, `tests/helpers/settled-section-harness.mjs`,
`tests/card-surface-consistency.test.mjs` and `tests/card-design-tokens.test.mjs` returns nothing,
and the section is mounted only by `settled-decisions-section.test.mjs`,
`settled-decisions-panel.test.mjs` and the harness. The three axe consumers of record
(`rendered-ui-audit`, `run-failure-rendered`, `exploration-archetypes-ui`) never touch this
component. What stands in its place is `settled-decisions-panel.test.mjs:76`, a class-string pin
(`min-h-11 cursor-pointer`, named type steps) — the presence-style assertion the same plan bans as
UI-quality evidence.

The UI review ran an axe pass over five rendered states as a throwaway probe and reports **0
violations**, and separately computes palette contrast (amber-700 on amber-500/10 = 4.75:1). So the
gate fails for want of a committed test, not because a violation is known — which makes it cheap:
the probe already exists, it needs promoting. Note the probe's limit: happy-dom loads no stylesheet,
so axe's `color-contrast` rule never runs; the test must not claim contrast.

One violation axe cannot see and the suite therefore misses: every row's control renders the
accessible name `Source` (25 identical names in a full list,
`components/detail/settled-decisions-section.tsx:79-88`). That is WCAG 2.4.6, and the fix is one
`aria-label` plus an assertion on the rendered name.

**Fix:** commit the axe probe as a test over closed + open in all four states (0 WCAG A/AA
violations, summary accessible name carries the count), and add the per-row `aria-label`.

### B3 — the ten critical invariants were never inverted

`plans/testing-strategy.md:216-232` requires one recorded hand-mutation per critical invariant
(M1–M10), each naming the test that goes red, and `:258` makes a missing receipt a diff-gate BLOCK:
*"a guard nobody inverted is a guard nobody has tested."*

No such receipt exists. `execution/scope-results.json` records two things instead: at index 3, a
claim that 25 assertions each "name the hand-mutation it catches" (naming in a test title is not an
observed failure), and at index 6, a fresh-context worker who red-teamed **five** mutations in
throwaway copies — widen the pathspec, read the worktree, hardcode the repository, module-level
cache, write during read — confined to the boundaries suite. The ten named invariants (status
filter, edge-decided, dangling edge, missing `docs/settled/`, `unreadable`/`empty` collapse,
worktree read, same-id winner, 141-char title, dropped `head`, cached reopen) are not covered.

**Fix:** run M1–M10, invert each, observe the named test red, and paste the failing assertion into
the run receipt. This is the most expensive item on the list and the one the plan treats as
non-negotiable.

### B4 — the interface's age signal is missing with no receipt

`interfaces/selected-interface.md:24` (option H, the selected direction) says the summary carries
"the count, *settled over N weeks*, and the commit the set was read at";
`architecture/direction-d.md:116` even names the function (`settledSpan(dates) -> "N weeks" | null`),
and `plans/spec-tech.md:48` pin C5 assigns it an owner, a derivation and an absence rule. The
shipped code has no such function — `lib/settled-decisions-presentation.mjs` exports only
`shortSha`, `settledCounts`, `settledHint`, `settledSubtitle` — and `FEATURES.md:309-321` does not
mention it. `execution/scope-results.json` S3 does not record dropping it, and no decision receipt
amends the interface.

This is the reason option A was rejected in the same document ("nothing answers *how fresh is this
set* without reading every date"), so its absence is not a cosmetic gap.

**Fix:** implement `settledSpan` in the presentation module (derived from the returned `date`
values; `0 weeks` for one date; omitted at 0 rows), pull it into `settledSubtitle`, extend
`FEATURES.md`, and pin it with a test — or record an explicit interface amendment. Doing neither
leaves an approved interface item silently absent at a gate that reads for exactly this.

### B4b — the recorded-commit fallback reads as a live read

`settledSubtitle` (`lib/settled-decisions-presentation.mjs:54-62`) branches only on
`recordedHead !== head`. When the read falls back to the card's recorded commit (the only fallback
that resolves, per `plans/spec-tech.md:44` pin C1), the two are equal, so the caption is the plain
`Read at <sha> · uncommitted records are not shown` — byte-identical to a live read at that commit.
A reclaimed checkout is therefore presented as the current project state, and spec AC-12's "labelled
accordingly" and pin C1's "copy must not promise more" are both unmet.

**Fix:** a third caption case driven by the fallback itself (not by comparing commits, which cannot
see it), one presentation function, one test.

## What passed — re-verified in this run, not taken from `verification/tests.json`

- `npm run test:settled` — 13/13 (`tests/settled-decisions.test.mjs`, `settled-decisions-corpus.test.mjs`).
- `npm run test:settled-read` — 9/9, real `mkdtemp` repositories.
- `npm run test:settled-boundaries` — 5/5 (`.stelow/` never read, uncommitted file not a record,
  no cache between reads, a read writes nothing).
- `npm run test:settled-section` — 19/19 (closed by default, counts, refusals above the list,
  retired record absent from the parsed DOM, subtitle commit, reopen re-fetches).
- `npm run typecheck` — exit 0.
- `npm run quality:shape` — shape ok (24 changed files, no line over 160), budgets ok, boot cost
  96.4% under the 99.8% ceiling, lint baseline 39/39 inherited.
- `npm run architecture` — no dependency violations (1223 modules, 2676 dependencies); the parser
  and fold stay pure.
- `npm run lint` — 39 findings, all inherited; none in a changed file.
- `node tests/suite-wiring.test.mjs` — 610 test files wired.
- `node --test tests/card-information-hierarchy.test.mjs tests/card-surface-consistency.test.mjs
  tests/card-design-tokens.test.mjs` — 27/27, and the new file is in both `SECTION_FILES` and
  `UNEARNED` (`tests/card-surface-consistency.test.mjs:55,119`).
- `npm test` — **red**, at `test:source-budgets` with `96 !== 92` (B1); every band before it passed
  in the same run. The four settled bands sit after it in the aggregate, so CI never reaches them.
- The six bands `npm test` never reached — `test:last-project`, `test:frozen-acceptance`,
  `test:pins`, `test:upstream-hygiene`, `test:upstream-drift`, `test:scan` — were run individually:
  all exit 0. The floor mismatch is the only suite failure.

## Scope coverage (12 acceptance criteria in `scopes/panel.json`)

(Numbering here is the scope's; "spec AC-12" in B4b is the spec's own list, a different number.)

AC 1–11 pass on rendered or file-level evidence; AC 12 (touch target + named type steps) passes as a
class-string pin, which is defensible for an AC about class strings but is not accessibility
evidence (B2). AC 6 passes for the branch-view case but not for the fallback (B4b). The age signal
is not one of the scope's ACs — it enters through the interface gate, which is why B4 is recorded as
a conformance block rather than an AC miss.

## UI review (from `verification/ui-review.md` — codebase mode, no live browser)

Overall 5/8, accessibility 3/4, design 2/4. Independently re-checked against source:

- **Confirmed P1:** the age signal is absent (B4).
- **Confirmed P2:** the fallback caption is indistinguishable from a live read (B4b).
- **Confirmed P2:** `load()` is `setRead(await rpc.call(...))` with no request sequencing
  (`settled-decisions-section.tsx:117-135`); a slow mount read can overwrite a fresher open read,
  and the unit stub resolves in the same tick, so the suite cannot catch it.
- **Confirmed P2:** 25 controls named `Source` (WCAG 2.4.6, folded into B2).
- **Confirmed P2:** the string hint renders `ml-2 truncate`, the element hint `ml-auto shrink-0`
  (`components/disclosure.tsx:180-190`) — one fact in two shapes, and the refusal state takes the
  non-shrinking one. Pre-existing shared-surface behaviour triggered by the new element hint;
  `[needs browser]` at 320–360px.
- **Confirmed P2:** the disambiguating line lives in `PopulatedBody` only
  (`settled-decisions-section.tsx:182`), so `empty` — the state where "0 settled" sits next to the
  X-ray's "Decision receipts: N" — is exactly where it is missing.
- **Confirmed P3 (evidence quality):** the harness pins a refusal shape production never emits —
  `tests/helpers/settled-section-harness.mjs:104` uses `field: "status", value: "dec_7"` while
  `lib/settled-decisions-corpus.mjs:129` always emits `field: "id"`, `value: <id>`. The rendered
  `field = value` line is verified only against data the fold cannot produce.
- **Refuted P3:** "this section shows the 1 newest". `remaining = ordered.length - page.length`
  (`lib/settled-decisions-corpus.mjs:187`), so `remaining > 0` implies the page is at the cap and
  `rows.length` is 25, never 1. The copy still duplicates its number; the quoted failure cannot
  occur.
- **Not carried:** the "three statements of one omission" nit — evidence was not re-checked, and the
  substance (one rule, stated once) is a copy decision for execution.

## Skipped, with the reason on record

- **E2E browser:** `plans/testing-strategy.md` names "a real browser" as an anti-pattern for this
  card, and the repository has no dev server or browser lane to drive. The disclosure's interactive
  behaviour is covered by 19 rendered happy-dom cases (open/close, refusals, empty, unreadable,
  reopen re-fetch). Skipped by plan, not to dodge a gate.
- **Real contrast measurement:** no stylesheet under happy-dom; the numbers in the UI review are
  computed from the palette and flagged `[needs browser]`.
- **Upstream blueprint commit:** scope 11 asks for the proposal "named as a separate commit" in
  `calionauta/stelow`. No stelow checkout exists on this host, and `blueprint-proposal.md` records
  that with the drafting path; the delivery commit names it. Deviation recorded, not hidden.

## Rework brief (routes to execution)

1. Raise `TEST_SCRIPT_FLOOR` to 96 — same commit as the bands (B1).
2. Promote the axe probe to a committed test over closed + open, four states; add the per-row
   `aria-label` (B2).
3. Run and record M1–M10 with the red assertion each one produces (B3).
4. Implement `settledSpan` per pin C5 **or** record an explicit interface amendment; add the
   fallback caption case; extend `FEATURES.md` in the same commit (B4, B4b).
5. Same follow-up, non-blocking: request sequencing in `load()`, one hint shape, move the
   disambiguation line out of `PopulatedBody`, align the harness refusal fixture with the fold.

Commit discipline for the rework: the branch already carries `feat:`; keep `feat` as the last
commit subject, run `npm test` green before the push, and touch no tracked file outside the four
items above.

## Artifacts

- `verification/tests.json` — structured test results this report re-verified (15 checks: 11 passed,
  1 skipped, 3 failed — the three failures are B1, B2 and B3).
- `verification/ui-review.md` — full UI audit, codebase mode.
- `verification/report.md` — this file.

State, gates and completion flags were not touched by this run.
