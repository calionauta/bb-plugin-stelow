# Done column cleanout — where each card's work lives (2026-12)

Fifteen Build cards sat at stage `audit` with their work landed but unreviewed as
a set. This is the proof record the column is cleared against: one row per card,
the verdict, the command that shows it, and what the card delivered.

Nothing was archived, no board state was touched, no code changed. Every claim
below was reproduced from this checkout, not carried over from a card's own
handoff note.

**Read the verdicts as four different things:**

- `merged` — the change is on `origin/master` and a commit or pull request shows it.
- `reported` — the deliverable is a committed investigation artifact, not code.
- `superseded` — landed, then replaced by later work. The row names the replacement.
- `unproven` — not found on master. The row names what was searched.

Three verdict cells carry a qualifier, because for those rows the honest answer is
not one word. `card_g4fchxvq` is `superseded` (partly `merged`) — the sheet the
card was named for is gone, the bulk operations from the same PR survive.
`card_hce4tykn` is `merged` (attributed by file set, not by a card id) — the
commit is on master and its files are the ones the card describes, but nothing
in the repository prints the card id next to it. `card_cbnihg4c` is `merged`
(attributed by bundle-to-diff file match) — its audit names the two files #249
adds, which is a committed tie, but not a card id either. `card_kwbdqy8f` is a
fourth case again: `unproven` on the plain word, because its analysis is real but
the artifact holding it never reached a commit — a different failure from a
change that did not land.

## The 15 cards

| Card | Title | Verdict | Evidence | What it delivered |
|---|---|---|---|---|
| `card_e3u00eb4` | A card created in Research/Explore/Build leaves a title-generation record | `merged` | #251 merge `ecbc7414` — `git merge-base --is-ancestor ecbc7414 origin/master && echo on-master` | `lib/title-outcome.mjs`: every title burst records an outcome, so a Failed generation no longer vanishes without evidence. |
| `card_cbnihg4c` | No modal for agent presets when editing a preset | `merged` (attributed by bundle-to-diff file match) | Bundle names `lib/preset-environment-seed.mjs` and `tests/preset-environment-seed.test.mjs` (`git show origin/master:docs/runs/card_cbnihg4c/audit.md \| grep -c preset-environment-seed` → 2); `git log --oneline -1 -S captureEnvironmentSeed origin/master -- components/creation/composer-environment-seed.ts` → `fedce5b1` (#249), which adds both (63 lines and its test) plus the `preset-environment-kind` and `preset-manager` form files. No card id ties them: `gh pr view 249 --json body \| grep -o 'card_[a-z0-9]*'` → empty, and `fedce5b1` has no `Stelow-Card:` trailer | The preset's worktree setting is authorable and becomes the composer's default. #263 (`3704cb5e`) then settled an unrecognised stored kind on the card-override path. |
| `card_g4fchxvq` | Bucket must let a parked card's description be edited | `superseded` (partly `merged`) | Bulk bar still live: `git cat-file -e origin/master:components/board/build-bulk-bar.tsx && echo bulk-bar-present`. Sheet gone: `git log --oneline -1 --diff-filter=D origin/master -- components/board/edit-parked-sheet.tsx` → `1682e28c` | #326 (`edc12ab8`) added `EditParkedSheet` plus bulk Start/Archive/Delete. #344 deleted the sheet (296 lines) and moved parked editing into the card itself; the bulk bar survives. |
| `card_kwbdqy8f` | Answered card questions should not be unstyled | `unproven` | `git log --all --oneline -- 'docs/runs/card_kwbdqy8f/*'` → one commit (`4e8435d5`), adding only `manifest.md`; `git show origin/master:docs/runs/card_kwbdqy8f/manifest.md` → empty Files table, `Stelow-Artifacts: 0` | Investigation only, deliberately no code, and **its report is not on master**. The audit names three defects that are still live (verified independently — see "What the review found"), but it sits at `.stelow/2026-10-02/sw-card_kwbdqy8f/audit.md`, which `.gitignore:13` excludes, so it travels with no clone. |
| `card_oqm8gyae` | Creating a New issue on the board must preserve the project | `merged` | #237 merge `bd553bba` — `git show bd553bba --name-only --format='' \| grep use-project-seed` | `components/creation/use-project-seed.ts`: New issue reopens on the last project; #237 states the modal content is scrollable and constrained to the viewport width, so a long form stays reachable on a phone, pinned by `tests/last-project.test.mjs`'s `overflow-x-hidden` assertion. |
| `card_48uuhus1` | Refactor of the card created in BB/Stelow | `merged` | #270 merge `e98932b0` — `git merge-base --is-ancestor e98932b0 origin/master && echo on-master` | The card detail reads as one surface: #270 merged three stage-information components (`stage-timeline`, `execution-runs-section`, `workflow-map`) into one `StageSection`, adding `stage-section.tsx`, `scope-relations.tsx`, the `progress/` pair and the `lib/scope-*` modules, deleting `workflow-map.tsx`; it edited — not created — `build-detail-{body,content,progress}`. |
| `card_a9q5zhzd` | Adding a card in Bucket must use the same naming function | `merged` | #322 merge `6195416b` — `git merge-base --is-ancestor 6195416b origin/master && echo on-master` | Bucket naming reuses `resolveGenerationPreset` on Start, and the parked prompt became editable. #326 followed up on top of it. |
| `card_qz4xb8xi` | A compact failure badge on board cards whose last run Failed | `merged` | #481 merge `ce96f2ec` — `git merge-base --is-ancestor ce96f2ec origin/master && echo on-master` | The board shows a failed run and a tap opens the reason (`build-status-pills.tsx`, `card-actions-menu.tsx`). |
| `card_hce4tykn` | Build board multi-select: the control takes the card's width | `merged` (attributed by file set, not by a card id) | `git log --oneline --diff-filter=A origin/master -- components/board/selection-mark.ts` → `f7155b10` (#451). #451 added `selection-mark.ts`, `card-select-row.tsx`, `scripts/selection-metrics.mjs` and their two tests (`git diff --diff-filter=A --name-only f7155b10^1 f7155b10`); it also edited `bulk-bar-placement.mjs` and `use-selection-mode.ts`, which #346 (`597528ff`) and #392 (`29543397`) added — the select-control move the card's title describes. No card id links them: `gh pr view 451 --json body \| grep -c card_` → 0, `git log -1 --format='%B' f7155b10 \| grep -c card_` → 0, and `git grep -c hce4tykn` is 0 in every source file #451 touched. The one tree-wide hit inside that file set is `FEATURES.md`:1, added by `ad4abc2c` (#469) as an amber-card mention — #469's subject, after #451 | The select control moved to a decorative mark on a line above the title: 120 tab stops → 60, and no `<input>` in the tile. |
| `card_qimjr9z4` | On mobile the inbox rows break | `merged` | #471 merge `56648bdc`; its body states the attribution: `gh pr view 471 --json body -q .body \| grep -n card_qimjr9z4` → line 9, "Closes the work card_qimjr9z4 was doing" | The inbox row keeps a non-zero measure for its text: controls became one cluster after it instead of squeeze-`flex-1`. |
| `card_wxpaf8ll` | Smoke probe: only the audits bullet in docs/README | `merged` | #476 merge `6c40f193` — `git show 6c40f193 --stat --format='' -- docs/README.md` | `docs/README.md` named one of the seven `docs/audits/` records by name and the rest only as a class; `6c40f193` replaced that with one named entry per record. |
| `card_1fgz8lge` | Investigate whether the skill/substage interface shows ASCII or visuals | `reported` | `git log --oneline --diff-filter=A origin/master -- docs/runs/card_1fgz8lge/audit/interface-contrast-visual-representation.md` → `bd553bba` | Report, committed in the run bundle. Answer: `interface-contrast` shows none; `interface-alternatives` is the substage that renders ASCII wireframes. |
| `card_hh2nwqs4` | When mapping scopes in tech planning, where can a decision be routed | `reported` | `git log --oneline --diff-filter=A origin/master -- docs/runs/card_hh2nwqs4/report.md` → `e851e8b4` | Report, committed in the run bundle: the decision-routing map for scope mapping and tech planning. |
| `card_rbkbfyqy` | Slice B: recent deliveries view, split from the Painel | `merged` | #538 merge `07d8ed76` — `git log --oneline --diff-filter=A origin/master -- components/board/release-chip.tsx`; its body names the card: `gh pr view 538 --json body \| grep -o 'card_[a-z0-9]*'` → `card_rbkbfyqy` | A Build-board chip naming each project's recent release, opening a drawer read from `CHANGELOG` / release notes. Landed on top of the October branch `e802753c`, which conflicted in six paths at the record's base. |
| `card_g89gtmwt` | Slice A: active decisions view, split from the Painel | `merged` | #539 merge `a3e7c581` — `git log --oneline --diff-filter=A origin/master -- components/detail/settled-decisions-section.tsx`; its message names the source: `git log -1 --format='%B' a3e7c581 \| grep 'slice A'` → `feat/settled-decisions-view (8 commits, built in card_g89gtmwt slice A)` | The settled-decisions view on the card, with a committed corpus. Landed from `71a0a461`, which conflicted in two files against its merge target `07d8ed76` — `git merge-tree --write-tree 07d8ed76 71a0a461` → `package.json`, `lib/test-script-floor.mjs` — and #539 resolved both. |

Verify a commit is really on master, not just in the repo:

```sh
git merge-base --is-ancestor <sha> origin/master && echo on-master
```

## What the review found

Four things a reviewer of this set should look at before clearing the column, plus
two gaps in the record-keeping itself. Every row is verified against
`origin/master` as of `a3e7c581`, which master's tip still is — this branch was
merged up to it, so `git rev-parse origin/master` prints that sha.

**Two rows were `unproven` when this record was started and landed on master
before it was finished.** `card_rbkbfyqy` and `card_g89gtmwt` were both `done` on
the board with their work only on a branch, and slices A and B became #539
(`a3e7c581`) and #538 (`07d8ed76`), merged at 18:40:42Z and 18:02:58Z — after
this record's base `ac20ad43`, before its final commit. Both rows are `merged`
above and re-verified against current `origin/master`; the conflict and
behind-count figures in earlier drafts of this record describe the branches as
they stood before those two merges. This is the record of a moving target, so a
reader clearing the column should re-run each printed command rather than trust
its printed output.

**`card_kwbdqy8f`'s three defects are still live on master, and the analysis that
found them is not in git.** The card is `unproven` rather than fixed on purpose —
its audit is the deliverable, and it never reached a commit — but the reason it
still matters is that the two surfaces it names still render a question under a
label that says the person answered it. `factLine` in
`components/detail/catch-up-section.tsx` emits `you answered: <question text>`,
and `lib/card-catch-up.mjs` builds that fact from the inbox row's `summary` for
any resolved `question` kind.

> **Repaired after this record was written** ("fix: repair the root causes the
> Done review exposed"): the render half above is gone. `factLine` was removed
> from the component and the rule now lives in `catchUpFactLine` in
> `lib/card-catch-up.mjs`; the kind follows the row's `resolved_reason` instead
> of labelling every closed question `you answered`, and the fact's text is the
> recorded question rather than the inbox `summary`, which carries the same
> waiting notice for every question row. The third defect below — no queryable
> home for the answer payload, no `question_answers` table, `answeredQuestions`
> absent from `server/card-detail-rpc-contract.ts` — is **not** repaired and
> stays a to-do. Commands this record prints still run; the function two of them
> name does not exist any more.

The root cause is the third defect and it is also
unrepaired: the answer payload has no queryable home — a boolean in
`expired_questions` plus prose in `comments` — so `answeredQuestions` is absent
from `server/card-detail-rpc-contract.ts` and no `question_answers` table
exists. A report that answers "how is this done today" correctly will still read
as stale the moment someone tries to use it as a to-do list: it was audited
against master at `56648bdc`, and of the three only the render half has been
repaired since (the note above). The
findings below are reproducible from master directly; what is missing from git is
the write-up that frames them, not the ability to check them.

**`card_g4fchxvq` is half superseded, and the half that is gone is the half the
card was named for.** Its title and its first acceptance criterion are about a
parked card's description being editable in Bucket. The sheet that did that was
deleted by #344; the editing moved into the card. The bulk operations from the
same PR did survive. The row says `superseded` because a reader looking for
"the park-edit sheet" would otherwise conclude the work vanished — it did not,
but it moved, and the surviving half is the half the card's title does not
mention.

**The brief that commissioned this record mapped three pull requests to the
wrong cards, and the mapping is corrected above rather than reproduced.** It
gave `card_cbnihg4c` #269 (a `stelow` sync about audit criteria — unrelated),
`card_g4fchxvq` #322 (that is `card_a9q5zhzd`) and `card_kwbdqy8f` #326 (that is
`card_g4fchxvq`). Each correction came from grepping the card id into
`origin/master` and from reading the PR body, not from trusting either list.

One duplicate pair worth naming, since it is the kind of thing that doubles a
diff on rebase: `card_g4fchxvq` (#326) and `card_a9q5zhzd` (#322) both touched
parked-card editing — they share `server/card-rpc-contract.ts`,
`server/runtime/card-mutations.ts` and `tests/bucket-topology.test.mjs`
(`comm -12 <(git diff --name-only edc12ab8^1 edc12ab8 | sort) <(git diff --name-only 6195416b^1 6195416b | sort)`) — and #326 was rebased on top of #322 — its body says so
("Follows up #322"). They are not duplicates, but a future reader tracing
`components/detail/prompt-edit-control.tsx` will find it claimed by #322, #381
and #462 — not #326.

Run bundles: `card_qimjr9z4` is `merged` with its code on master and no
`docs/runs/<card>/` bundle at all — `git ls-tree -r --name-only origin/master |
grep -c card_qimjr9z4` returns 0 — so its only attribution is the sentence in
#471's body. That is a gap in the export step, not in the work, and it is the
same gap that lost `card_kwbdqy8f`'s audit. `card_hce4tykn` has no bundle
either, and unlike `card_qimjr9z4` there is no sentence in #451 to fall back on:
its row is attributed from the file set alone.
