---
stage: verification
task: verification-report
skill: stelow-workflow-testing-execution
appetite: Lean
review_mode: Product Spec + Interface + Scopes
review_gates: [spec, interface, scope]
ui_scope_present: true
product_type: software
status: partial
checkout_of_record: /home/deploy/repos/bb-plugin-stelow
branch: feat/settled-decisions-view
head: 75a56c31
detected_at: 2026-12-01
decision_receipts_read: [dec_dpprl8fv]
verdict_source: >-
  the `tests` dependency (runs/exec_wjwsmnsp/verification/tests.json, 18 checks at 75a56c31),
  the UI lane (runs/exec_wjwsmnsp/verification/ui-review.md at the same commit), and the four
  settled bands re-run by this report at HEAD on a clean tree
---

# Verification report — Slice A: Settled decisions view

Stage: verification · skill `stelow-workflow-testing-execution` · card `sw-card_g89gtmwt`
· spec `plans/spec-product_v3.md` (v3.1, AC-1…27, DoD, Risks R1–R8) · interface
`interfaces/selected-interface.md` (pick **H**, the person's answer of 2026-11-23, receipt
`dec_dpprl8fv`, scope `panel`) · quality: production · intent: feature · review gates: spec,
interface, scope · checkout: `feat/settled-decisions-view` at **75a56c31**, tree clean
(`git status --porcelain` empty before and after this report).

Inputs read: this run's `verification/tests.json` (18 checks, the `tests` dependency),
`verification/ui-review.md` (rendered/a11y re-review at 75a56c31), `verification/hand-mutations.md`
(M1–M15), `plans/testing-strategy.md` (12 blocking gates, mutation table, anti-patterns), the
spec's AC list / DoD / Risks / copy table, `interfaces/selected-interface.md` and
`interfaces/breadboard.json` (H, U3), `FEATURES.md`'s Settled decisions entry, `AGENTS.md`
(test-value, state-honesty and UI-vocabulary rules), and the decision receipt named by the task.

---

## 1. Verdict

**PASS WITH REFINEMENTS — rework on `execution`; no blocking defect, the gate is not blocked.**

The slice's own promise is verified at 75a56c31 and it is guarded, not merely asserted: the active
set is readable from committed records only, a superseded record is provably absent because the
`status === active` filter is load-bearing (M1: corpus `not ok 1/2/5`), same-id duplicates resolve
by precedence and are load-bearing (dedup pass-through: `not ok 8/10`), and nothing outside
`docs/settled/` can appear because the pathspec is load-bearing (M6: boundaries `not ok 1`). The
pipeline is green end to end, including the four settled bands and the aggregate gates.

Every finding of the previous verification (V1–V6) is closed at this commit:

| # | Previous finding | State at 75a56c31 |
|---|---|---|
| V1 | Row `Source` control wore `text-primary` (4.33:1, below AA at 12 px) | **Closed** — `text-foreground`; panel test 5 pins it (M14 red). The live ratio is still not measurable here (host tokens); the fix takes the token the repo records as AA-safe |
| V2 | `basis-full` forced the hint onto its own line at every width | **Closed at desktop** — `basis-full` removed; count right-aligned on the title row again at 900 px. The removal introduced a narrow-width overflow, now R1 |
| V3 | AC-24's receipts sentence was the body's first line, not the subtitle | **Closed for the live read** — the sentence is in the live subtitle. The recorded and branch subtitles still omit it, now R2 |
| V4 | A row was three stacked blocks, not the two-line row H/U3 pin | **Closed** — the control rides the mono line (`flex flex-wrap items-center gap-x-2`); two visual bands at ≥400 px, honest three-line wrap below that |
| V5 | Recorded and branch subtitles dropped AC-11's omission clause | **Closed** — both carry it; section test 19 pins the recorded case, the branch case is pinned beside it (M15 red) |
| V6 | M13 was cited in `tests.json` but absent from the mutation receipt | **Closed** — `hand-mutations.md` records M13–M15 |

What remains is narrow and mechanical:

| # | Finding | Gate | Severity |
|---|---|---|---|
| R1 | The capped-state hint (`shrink-0`, 243 px max-content) paints 9–49 px outside a summary narrower than ~290 px | design; interface U1 | **P2 / refine** |
| R2 | AC-24's "receipts are not counted here" is in the live subtitle only; the recorded and branch subtitles still omit it | spec (AC-24) | **P2 / refine** |
| R3 | `FEATURES.md` enumerates the subtitle's jobs but not the receipts clause added by 75a56c31 | documentation (same-change rule) | **P2 / refine** |
| R4 | The receipts clause lengthened the closed header to 1–4 subtitle lines (66 px at 900, 167 px at 280) | design (copy) | P3 / author decision |
| R5 | `<Button>` props in `DecisionRow` are mis-indented after the edit | style | P4 |

No architecture, security, data-loss or correctness defect was found. R1 and R2 are one class and
one string each; R3 is one phrase. `wrap` has exactly one caller
(`components/detail/settled-decisions-section.tsx:165`), so the R1 remedy has no blast radius
beyond this section.

## 2. What was run, and what it returned

| Lane / gate | Result | Source |
|---|---|---|
| `npm test` (aggregate) | exit 0, **1560** passing cases, zero `^not ok`, zero fail/cancelled/skipped | tests.json |
| `npm run test:settled` | 12/12 parser + 13/13 corpus — **re-run here, green** | tests.json + this report |
| `npm run test:settled-read` | 9/9 against real `mkdtemp` repos — **re-run here, green** | tests.json + this report |
| `npm run test:settled-boundaries` | 5/5 (`.stelow/` absent, uncommitted absent, path is an argument, no cache, read writes nothing) — **re-run here, green** | tests.json + this report |
| `npm run test:settled-section` | 29/29 (19 section + 5 panel + 5 a11y), axe A/AA clean — **re-run here, green** | tests.json + ui-review |
| red-proofs | 5 mutations in a detached worktree, each red alone: status filter → corpus 1/2/5; dedup pass-through → corpus 8/10; pathspec → boundaries 1; `text-primary` → panel 5; recorded omission removed → section 19 | tests.json |
| `npm run typecheck` | exit 0, no diagnostics | tests.json |
| `npm run quality:shape` | exit 0; 27 changed files from 4faec0f2, no line over 160; boot cost 96.4% vs 99.8% ceiling; lint 39 findings, all inherited, 0 on changed files | tests.json |
| `npm run architecture` | exit 0, 0 violations (1223 modules, 2676 deps) | tests.json |
| `npm run test:declaration-surface` | exit 0, no orphan, no baseline widening (41/42 invisible, 35/35 unchecked) | tests.json |
| `npm run test:bands` | exit 0; 20 stages across 6 bands; 611 test files wired | tests.json |
| `npm run security:production` | exit 0, 0 vulnerabilities | tests.json |
| real-repo end-to-end | one temp repo with an active record, its superseded predecessor, a force-committed `.stelow/` record and an uncommitted file → reader returns exactly `["dec-active"]`, 0 refusals, row head = HEAD | tests.json |
| P1 — E2E browser | **skipped, conformant**: `plans/testing-strategy.md` names a real browser an anti-pattern and no dev server exists; substituted by the 29 rendered cases plus measured geometry in the UI lane | tests.json, ui-review |
| P2 — UI quality | 6/8, no blockers; R1/R2 are the two refinements, R4/R5 notes | ui-review |
| P4 — parallel review | not duplicated: fresh-context UI lane; behaviour and security tests were authored by fresh contexts (`hand-mutations.md`, "Additional mutations") | hand-mutations.md |

Evidence limits, stated so they are not inherited as more than they are:

- axe runs in happy-dom, which loads no stylesheet, so `color-contrast` never fires
  (`tests/settled-decisions-a11y.test.mjs:10-11`). The AA guarantee is a code-text token pin, not a
  measured ratio. The token (`text-foreground`) is the one `SUMMARY_LINK` and
  `DETAILS_SUMMARY_CLASS` already use for AA-safe inline controls, and `cn` is twMerge, so it wins
  over `variant="link"`'s `text-primary` (`components/ui/button.tsx:23,51; lib/utils.ts:4-6`).
- R1's geometry is measured in headless Chromium inside the UI lane against the built
  `dist/app.css` with the host's preflight supplied; that is review evidence, not a CI test. The
  utility classes the new markup uses are present in that stylesheet (verified by grep in the lane),
  but the stylesheet predates the commit by 27 minutes.
- No coverage metric and no mutation score are configured; behavioural assertions plus the recorded
  mutations are the signal, by design.

## 3. Acceptance criteria

| AC | Requirement (abridged) | Verdict |
|---|---|---|
| 1 | active record returned, one it supersedes absent | ✅ corpus case 1; M1 red |
| 2 | `superseded` + no edge naming it is still absent | ✅ corpus case 2; M1 red |
| 3 | `active` named by an edge is present; the disagreement is a refusal | ✅ corpus case 3 |
| 4 | dangling edge keeps the record, refusal names file + item + door | ✅ corpus case 4; M3 red |
| 5 | same-id precedence active → date → path, one row, both paths named, byte-equal collapses | ✅ corpus case 8; M7 red; dedup mutation 8/10 |
| 6 | missing field / bad id / bad date / unknown status → file dropped with field, value, door | ✅ parser 12/12; one bad blob is a file-level refusal |
| 7 | quoted scalars, multi-line `supersedes` → one record, one item per entry | ✅ parser |
| 8 | no `docs/settled/` → `empty`, copy says nothing committed | ✅ read case 1; this repo has 0 committed records |
| 9 | unborn HEAD / not-a-repo / failed exec / timeout → `unreadable` with its own cause | ✅ M4/M5 red; four distinct causes |
| 10 | every refusal is a row above the list with kind, file(s), field, value, door | ✅ rendered 29/29 |
| 11 | subtitle states the commit read **and** that uncommitted records are not shown | ✅ live, recorded and branch subtitles all state it now; test 19 + branch case |
| 12 | discarded workspace → recorded commit, labelled accordingly | ✅ "Recorded commit … · this card's checkout is gone …" |
| 13 | differing commit → branch view naming both | ✅ rendered case |
| 14 | reopen re-reads, no cache | ✅ M10 red; boundary case 4 sees an intervening commit |
| 15 | hint shows active count incl. `0`; refusal count in the refusal tone; no number when unreadable | ✅ M11/M12/M13 red |
| 16 | four registration points edited, map entries asserted | ✅ wiring test green |
| 17 | in `SECTION_FILES` + unearned list, `SECTION_SURFACE`, named family, starts closed | ✅ `test:card-details` sweeps green |
| 18 | one shared strict runner; five fail-soft consumers untouched | ✅ `runGitIn` + `{ strict: true }` |
| 19 | repo path is an argument; each case builds its own repo; fixtures hold the parser table only | ✅ `mkdtemp` per case |
| 20 | newest 25 by date desc then id, "N more" naming the rest | ✅ rendered capped case |
| 21 | a row carries its own `head` | ✅ M9 red |
| 22 | 141-char title refused not truncated; `2026-02-30` refused | ✅ M8 red |
| 23 | `FEATURES.md` carries the six-field block, when-to-write, and describes the section | ✅ `FEATURES.md:309-349`; the subtitle enumeration is incomplete (R3) |
| 24 | X-ray renamed "Decision receipts"; **the subtitle** states receipts are not counted | ⚠️ rename ✅ (`scope-xray.tsx:78`); live subtitle ✅; recorded + branch subtitles ✗ — **R2** |
| 25 | upstream blueprint proposal named as a separate commit | ➖ not verifiable from this checkout (lives in the stelow repo) |
| 26 | every control `min-h-11` + `cursor-pointer`; type sizes from the design tokens | ✅ 46 × 44 px target, named `TEXT_BODY`/`TEXT_META`; colour V1 closed |
| 27 | kill criterion is corpus-side; no open counter added | ✅ `author` + `date` make the corpus readable; the section is read-only |

DoD, all four clauses: **populated with the retired record provably absent** ✅ (parsed corpus, not
the rendered list) · **zero records states nothing is recorded, differently from a failed read** ✅
(this repo has 0 committed records, so the live card renders exactly this by design) · **broken
corpus produces a refusal row above the list, counted in the hint** ✅ · **reads committed files
only, states the commit, never reads `.stelow/`** ✅ (M6 red).

## 4. Findings

### R1 — the capped hint overflows a summary narrower than ~290 px (P2, refine)

`SectionSummary` keeps `shrink-0` on the hint (`components/disclosure.tsx:196-201`) and 75a56c31
removed `basis-full` from the `wrap` branch. The hint's max-content width in the capped state is
243 px (`28 settled over 3 weeks · showing 25`); a flex row cannot shrink a `shrink-0` item, so
below ~290 px it paints outside the section — measured in the UI lane at **9 px at 280**, 29 px at
260, 49 px at 240. Every other state at 280 px is clean, and every state at 300–900 px is clean.
This is the one corpus state a project with more than 25 decisions stays in permanently. Remedy
(one class): when `wrap` is set, let the hint shrink and wrap (`min-w-0 max-w-full` instead of
`shrink-0`) or force the own-line basis below a panel-width breakpoint. One caller, no wider
blast radius.

### R2 — AC-24's receipts clause is still missing from two subtitles (P2, refine)

AC-24 says the section's subtitle states that receipts are not counted there, unconditionally.
`settledSubtitle` (`lib/settled-decisions-presentation.mjs`) emits the clause only in the plain
live read (`:103`); the recorded-commit caption (`:94`) and the branch caption (`:98`) stop after
the omission clause. The live test pins the sentence (`tests/settled-decisions-section.test.mjs:297`);
the branch assertion (`:302-306`) and the recorded assertion (`:378-380`) pin only AC-11's omission,
so the deviation is unpinned rather than tested. A discarded workspace (spec risk R7) and a branch
read (spec R3) are exactly the snapshots where the two counters are most likely to be conflated. Remedy: append
`· receipts are not counted here` to both strings, or build all three from one base sentence plus a
state prefix, and pin it in each state.

### R3 — `FEATURES.md` does not enumerate the clause the UI now shows (P2, documentation)

75a56c31 added a user-facing sentence to the subtitle and did not touch `FEATURES.md`. The Settled
decisions entry (`FEATURES.md:309-330`) enumerates what the subtitle says — commit read,
uncommitted records not shown, branch view, recorded commit — but not the receipts clause; the
rename rationale lives in the neighboring Decision receipts bullet (`:307`). There is no false
claim, only an incomplete enumeration, which is why the UI lane graded it P3; this report applies
the repository's stricter rule ("the same commit must update the PROSE that describes behaviour it
changes"; a user-facing change without a doc update is a block), so it is P2 here. One phrase in
the existing sentence restores it.

### R4 — the receipts clause costs the closed header 1–4 lines (P3, author decision)

Measured closed-summary heights for the populated state: 66 px at 900, 83 px at 700, 127 px at
520/400/360, 147 px at 320, 167 px at 280 — the subtitle is ~100 characters. At 520 px the header
is two subtitle lines where H's "count + span + commit" shape fitted on one. Both ACs can be kept
with shorter copy (e.g. `Read at <sha> · committed only · receipts not counted here`), but AC-11's
phrase is currently pinned, so this is a copy decision for the author, not a defect.

### R5 — the `DecisionRow` button props are mis-indented (P4, cosmetic)

In `components/detail/settled-decisions-section.tsx:90-98` the `<Button>` attributes sit at the
same column as the opening tag after the edit. No user impact; lint and shape do not flag
indentation. Fix opportunistically when R1/R2 touch the file.

### Evidence nit, not a finding

`verification/hand-mutations.md` M14 names `--test tests/settled-decisions-panel.test.mjs` but
records failure index `not ok 10`; the panel file alone fails at #5 (the band runs three files).
The mutation is real and the guard is load-bearing; only the recorded command/index disagree.

## 5. State honesty and the product promise

The card's own invariant — *sourced only from git-committed artifacts, never gitignored
`.stelow/`* — is verified twice, by behaviour and by red-proof: M6 widens the pathspec and the
boundary test goes red; the band asserts `.stelow/` and uncommitted files separately; and the
independent end-to-end script returned exactly the one active record from a repo that also held its
superseded predecessor, a force-committed `.stelow/` record and an uncommitted `docs/settled/` file.
Nothing renders that the read did not return: the panel adds no row of its own, and a retired
record cannot reach it. The four states stay disjoint in copy as well as in type (`0 settled`,
`0 settled · 1 refused`, no number at all), so a failed read never reads as a clean corpus.

**Observation, not a defect:** this repository has **0 committed records** (`git ls-tree -r
--name-only HEAD -- docs/settled` → 0), so the live card renders the empty copy by design (AC-8);
every populated assertion runs on fixtures and real `mkdtemp` repositories. The kill criterion's
instrument is therefore readable from day one: `author` and `date` make "records committed, records
superseded, age of the newest record" a corpus-side question, and the spec's R1 answer — delete the
section rather than keep a view of nothing — stays checkable instead of rhetorical.

## 6. Final checklist (Phase 5)

- [x] E2E/browser — skipped under the strategy's own anti-pattern rule; the skip is named, not
      silent, and the rendered lane plus measured geometry is the substitute
- [~] UI accessible — AA token fixed and pinned; R1 (narrow-width overflow) is open, R4/R5 noted
- [x] Unit tests pass — aggregate 1560, four settled bands green (re-run here)
- [x] New tests red-proofed — M1–M15, five this pass, each red alone in a detached worktree
- [x] Tests co-located — behaviour in `lib/` + `tests/`, no production code in test files
- [x] Code review — fresh-context UI lane, gates, fresh-context test authors
- [~] Reviewed against the stated intent — H's two-line row restored (V4 closed); AC-24 remains
      partial in the recorded and branch states (R2)
- [x] No regression in the slice's promise; R1 is a narrow-width layout regression introduced by
      the V2 remedy, not a promise regression
- [~] Documentation — behaviour is documented; the new subtitle clause is not enumerated (R3)
- [x] AGENTS.md — no architecture change; the portable pattern's upstream proposal is AC-25

## Hand-off (workflow mode)

```
stage          : verification
description    : Verification. Run full test suite, code review, UI audit, browser testing.
status         : partial
artifacts      : .stelow/2026-10-10/sw-card_g89gtmwt/runs/exec_wjwsmnsp/verification/report.md
next-candidate : execution (rework; `scripts/stelow next` at this state reports execution, audit)
gate           : none
rework-on      : execution
```
