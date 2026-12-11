---
stage: verification
task: ui-review
skill: stelow-workflow-testing-execution
recipe: verification
card: card_b2kw5cjf
appetite: Lean
review_mode: Auto
ui_scope_present: true
product_type: software
status: partial
head: 9f9bcf86 (docs: cut the documentation sinks to an inventory, a rule set and a decision register)
base: e6fcfb6c (merge-base vs origin/master)
checkout_of_record: /home/deploy/tmp/uirev (detached worktree at 9f9bcf86, node_modules symlinked to the origin repo)
origin_checkout: /home/deploy/repos/bb-plugin-stelow on fix/question-expiry-reask (65c4418c) — read, never modified
detected_at: 2026-12-10
---

# UI review — documentation-sink trim (FEATURES.md / AGENTS.md / ARCHITECTURE.md)

## Verdict

**`partial`.** Nothing in the *rendered* product is at risk on this branch, and I
can say that as a measurement rather than an impression: the commit changes
**zero bytes of anything that reaches the bundle** (below). The UI lens therefore
lands where the change actually is — on the documentation a person reads *about*
the UI — and there it finds one shipped defect, one provenance loss and one
out-of-lane hole in a new guard.

Green and independent of the `tests` task:

- The ten UI rules and their enforcement table in `AGENTS.md` survived the
  3,190 → 1,200-word trim **10/10**, with the known-debt paragraph (`text-[11px]`,
  92 sites, `min-h-11` stated not tested, 81 raw buttons) intact.
- Refusal density **rose**: 208 refusal statements in 4,915 lines (4.2 per 100)
  became 151 in 1,119 (13.5 per 100). Sampled removals are carried by a test or by
  the surviving prose, not destroyed — worked below.
- The four unreferenced RFCs are gone with **zero dangling references**, and
  `docs/` holds 36 files / 66,592 words.

Open:

- **F1 (fix before merge, cosmetic but shipped)** — `FEATURES.md` states
  `## 2. Orient myself` and its one-line intro **twice**, at lines 57 and 60.
  Nothing in the suite asserts the inventory's structure, which is why it landed.
- **F2 (one line each, worth a decision)** — seven UI test guards lost their name
  from the inventory even though the behaviour they guard survived.
- **F3 (out of lane, needs routing)** — the new `ARCHITECTURE.md` symbol check
  cannot fail on a decision that names nothing. The acceptance criterion says it
  must.

## Phase routing (per the skill's decision tree)

| Phase | Ran | Result |
|---|---|---|
| P1 E2E browser | **Not applicable — proven, not skipped** | The diff contains no `.tsx`, `.ts`, style token, asset or server change; `git diff --stat` over `components lib app.tsx server server.ts assets hooks` is **empty**. There is no new interaction to drive and no changed byte to render, so a browser pass would test the base commit. |
| P2 UI quality audit | **Yes — static, two lenses** | *rule survival* (AGENTS.md UI vocabulary + a11y vocabulary, old vs new) and *claim coverage* (old FEATURES.md feature leads vs new, refusal statements vs surviving tests). Findings F1–F2. |
| P3 Unit tests | **Yes — impact subset, independently** | `npm run test:source-shape` 5/5 pass; `npm run test:settled-section` 34/34 pass (this band carries `settled-decisions-a11y.test.mjs`, the repo's only a11y suite, and it is unaffected). Full suite stays CI / the `tests` task's evidence. |
| P4 Subagent review | **Folded into the red-proof table** | Three hand mutations against the new doc guards, each reverted; the third is F3. A separate subagent adds nothing here — the mutation table *is* the fresh-oracle pass, and the corpus is four documents, not code. |
| P5 Final checklist | **Yes** | below |

Lean appetite, documentation-only diff: a live-site or screenshot pass would be
theatre. Rendered-surface evidence — contrast ratios, keyboard traversal,
screen-reader output — is **not re-verified here** and does not need to be: this
branch cannot change it.

## Why the UI scope is documentation only (measured)

```
git diff --stat 9f9bcf86^ 9f9bcf86 -- components lib app.tsx server server.ts assets hooks
(empty)
```

The 15 changed files are `AGENTS.md`, `ARCHITECTURE.md`, `FEATURES.md`, `README.md`,
four `docs/rfc-*.md` deletions, `package.json`, `scripts/agents-budget.json`,
`scripts/check-architecture-symbols.mjs`, `scripts/git-hooks/pre-commit` and three
test files — **+549 / −4,780**. `FEATURES.md` is also not a published surface:
absent from `package.json#files` (`dist data assets skills lib components …`) and
reached only by `README.md`, so trimming it changes nothing a user receives. The
one published-facing risk the prompt named is therefore closed by inspection.

## Findings

### F1 — `FEATURES.md` states section 2 twice (blocking for merge, trivial fix)

```
57:## 2. Orient myself
58:*When I open Stelow, I want to see everything and find my card.*
60:## 2. Orient myself
61:*When I open Stelow, I want to see everything and find my card.*
```

The second header carries the real 38-line body; the first is an empty duplicate
of the heading and its subtitle — the seam left by reassembling the file. A reader
scrolling the inventory meets the same section name twice with nothing between
them, and an anchor link lands on the empty one. Delete lines 57–59.

Why no gate caught it: `tests/docs-index.test.mjs` asserts reachability and the
root contract-file set (`test("the repository root carries only the contract
markdown")`), and nothing asserts that a heading appears once. This is the
`AGENTS.md` rule — *a design rule with no test is not a rule* — meeting a document
structure that has no test. Not a defect the trim invented: the trim created it.

The `tests` task independently recorded the same defect, so this is corroboration,
not a second opinion.

### F2 — seven UI guards lost their name; the behaviour they guard survived

The file's own model (line 4, and the prompt's target) is *"one entry per feature:
what the person sees, the refusal or limit it names, and its owner"*. The rewrite
kept the behaviour and dropped the owner in places:

| Guard no longer named in `FEATURES.md` | Behaviour it still guards | Still described in the new file? |
|---|---|---|
| `tests/board-column-alignment.test.mjs` | a column refuses an inner scroller; a collapsed column still stretches | **yes** — "the board is the only surface that scrolls … a collapsed column keeps the full-height rail (`md:self-stretch`)" |
| `tests/board-expand-mode.test.mjs` | Expand/Restore, `Esc` excluding select mode and open dialogs | **yes** — same entry |
| `tests/kanban-mobile-layout.test.mjs` | both board grids own the overflow | **yes** — "Desktop and phone behave the same way" |
| `tests/panel-header-responsive.test.mjs` | the explanation never shares a row with a button | **yes** — "The header explains the board at any width" |
| `tests/frozen-acceptance.test.mjs`, `-mode`, `-ui` | the frozen-acceptance gate and its surface | **yes** — Canonical-stages section |

Measured: **33 distinct test files → 20** (43 → 29 occurrences). Thirteen names
dropped, seven of them UI. No behaviour was lost, so this is provenance, not
coverage — but provenance is exactly what the file exists to carry, and the UI
entries are the ones a reader lands on when a chip changes shape. Recommend
re-attaching at least `board-column-alignment` and `panel-header-responsive`,
which are the two the new prose paraphrases most loosely ("no inner scroller",
"never shares a row") — a paraphrase without its guard is the drift the next
agent inherits.

### F3 — the register check cannot fail on a decision that names nothing (out of lane)

`scripts/check-architecture-symbols.mjs` does what it claims for names that
exist, and it catches both dead kinds:

| Mutation | Result |
|---|---|
| append `- We keep \`NoSuchSymbolAnywhere\` for ghosts.` | **exit 1**, names the symbol ✓ |
| append `- We keep \`lib/does-not-exist.mjs\` for ghosts.` | **exit 1**, names the path ✓ |
| append `- We never number the type scale, because numbers invite arithmetic.` (no symbol) | **exit 0**, and the run reports **"13 decisions, every name resolves"** ✗ |

A decision line that names nothing is counted as a decision and passes. The
acceptance criterion is *"the … symbol check is a test, and it fails if … a
decision loses its symbol"* — as written the check only validates names that are
present, so the commonest way to lose one (rewrite the line without it, or paste a
line from a doc that never had one) is silent. One predicate closes it: every
bullet in the decision list must contain at least one backticked name.

Not my lane, and the `tests` task recorded the guard as red-proved (it red-proved
the dead-path and dead-identifier cases, not this one). Filed here because a UI
review that stayed silent about a guard it found hollow would be the failure mode
the skill's Phase 4 exists to prevent. Routing is the report task's call.

## Refusals: what was removed, and who carries it now

The risky cut is prose nobody reads *versus* a fact somebody needs. Sampling the
removals that matter, three ways — each either survives, or a test now carries it:

| Removed block | Carried by |
|---|---|
| `refused` answer verdict: card left `idle`, host reason + exit "*Resume the card; the answers do not need re-entering*" | **survives** — new `FEATURES.md` line 116 states all three verdicts (`sent`/`queued`/`refused`) and the exit verbatim |
| Bucket refusal (a card that has a worker cannot be parked) | **survives** — "refused with a named exit — archive it or move it to a phase" |
| Drop into a phase the card is already inside | **survives** — "refuses, naming the stage it is at and the stage re-entry would impose" |
| Retry not drawn while a run at that stage is active | **survives** — "because `startNativeStageForCard` refuses a card that already owns an active run" |
| v0.61.0 migration-ledger heal: *"any other value at that position is left alone and the boot is still refused"* | **block removed, fact kept by a test** — `tests/migration-ledger-heal.test.mjs`, `"a third value is left alone, and the boot still refuses — the heal is not a blanket pass"`. This is the one genuinely deleted passage I found; the test asserts the refusal half, so nothing is destroyed. |

The API-refusal vocabulary (`refus*`) went 208 → 151 in a file 23% of its former
size; per 100 lines it tripled. Nothing in my sample reads as a refusal that
became a permission.

## Two structural facts the PR body should state

1. **The rewrite covers the nine job sections, not the file.** Those went
   4,085 → 305 lines. From `## Cross-cutting rules` to EOF is **byte-identical**
   (`diff -q`, 787 lines) — 768 of the surviving 1,119 lines (69%) were not
   reviewed by this card at all. The 1,000-line target is met *across* that
   untouched block, so anyone reading the counts as "the file was cut 77%" should
   read the section split too: the part that was cut was cut 87%, and the largest
   remaining block is the one no one looked at.
2. **Nothing asserts the inventory's shape.** Adding a duplicate-heading assertion
   to `tests/docs-index.test.mjs` (headings unique, nine numbered sections in
   order) would have caught F1 and costs a page of code. Optional for this card;
   recorded so the next trim does not repeat it.

## P5 — final checklist

| Item | State |
|---|---|
| E2E / browser testing (if interactive UI) | **N/A** — no byte reaching the bundle changed (diff empty) |
| UI accessible (if applicable) | **unchanged** — no rendered surface touched; `settled-decisions-a11y` 34/34 green in its band |
| Unit tests pass | **yes, on the impact subset I ran**: `test:source-shape` 5/5, `test:settled-section` 34/34, `check-architecture-symbols` exit 0. Full suite = the `tests` task's evidence at the same commit |
| New tests red-proofed | **yes** — three mutations, table above (two catch, one does not: F3) |
| Tests co-located | **yes** — no production code added; the two new tests are `tests/*.test.mjs` |
| Code review | **this document** (P2 lenses + mutation table) |
| Reviewed against stated intent | **yes** — docs-only trim; no design decision in it is a mistake, and the two defects are transcription seams, not policy |
| No regressions detected | **yes for the UI**; F1 is a new defect in the new file, not a regression of behaviour |
| Documentation updated | **N/A for behaviour** — this *is* the documentation change; `README.md` gained the `ARCHITECTURE.md` link |
| `AGENTS.md` updated if architecture changed | **yes** — trimmed to a stamped budget with a test that refuses a raised ceiling |

## Limits of this pass

- I did not re-run `npm test` (≈3 min) because the `tests` task ran it at this
  exact commit in a clean worktree; my runs are the UI bands plus the doc guards,
  and they are green. If the reader wants one command as proof of the whole,
  it is `npm test` at `9f9bcf86`, not anything in this file.
- No rendered, colour-contrast or screen-reader evidence exists in this pass, and
  none is owed: the branch changes no rendered byte.
- My refusal audit is a *sample* chosen for the UI surface (five blocks), not
  exhaustive over 208 removed statements. A full audit would need a per-statement
  match against tests — the semantic matching that exact-text diffing cannot do.
- The worktree `/home/deploy/tmp/uirev` is left in place with a symlinked
  `node_modules` so a rework can re-run the mutations; remove it with
  `git worktree remove /home/deploy/tmp/uirev` when the card settles.

## Hand-off

```
stage          : verification
description    : Verification. Run full test suite, code review, UI audit, browser testing.
status         : partial
artifacts      : runs/exec_084gws9i/verification/ui-review.md
next-candidate : <the stage scripts/stelow next reports — run `scripts/stelow next`>
gate           : none
rework-on      : execution
```
