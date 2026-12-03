---
stage: audit
card: sw-card_g89gtmwt
spec: plans/spec-product_v3.md (v3.1, AC-1..27 plus DoD)
plan: plans/spec-tech.md (v1, pins C1-C5, S1-S8)
architecture: architecture/selected-architecture.md (H)
interface: interfaces/selected-interface.md (H, receipt dec_dpprl8fv)
branch: feat/settled-decisions-view
base: 4faec0f2
head: 91095706
---

# Audit — Slice A: Settled decisions view

## Acceptance criteria

The slice's request was: *items 1+2 — a deduplicated active-decision view sourced only from
git-committed artifacts, never gitignored `.stelow/`; done when the current decision set is
visible and a superseded decision is provably absent.*

| # | Criterion | Status | Evidence |
|---|---|---|---|
| 1 | Active record only when its predecessor is also committed | met | `tests/settled-decisions-corpus.test.mjs` cases 1-2; M1 turns 1/2/5 red |
| 2 | A superseded record no edge names is absent (status decides) | met | same suite case 2; M2 turns case 3 red |
| 3 | An active record an edge names stays visible with a record-level refusal | met | same suite case 3 |
| 4 | A dangling edge keeps its record and names file + item + door | met | case 4; M3 red |
| 5 | Duplicate ids resolve active > newest date > path, both files named | met | case 8; M7 red |
| 6 | Bad field / id / date / status drops the file with a refusal | met | `settled-decisions.test.mjs` 13/14 |
| 7 | Quoted scalars and multi-line lists parse correctly | met | fixtures `quoted.md`, `multi-line-list.md` |
| 8 | No `docs/settled/` reads as `empty`, never a failure | met | `settled-decisions-read.test.mjs` |
| 9 | Unborn HEAD / not-a-repo / no workspace / timeout are distinct `unreadable` causes | met | same file; M4, M5 red |
| 10 | A refusal renders above the list with kind, files, field, value, door | met | section + panel tests |
| 11 | The subtitle names the commit read and the omission, in every state | met | live, branch and recorded subtitles all assert it; M15 red |
| 12 | A discarded workspace reads its recorded commit and is labelled | met | `settled-decisions-surface.test.mjs`; M19 red |
| 13 | A differing workspace commit labels a branch view naming both | met | section test |
| 14 | Reopening re-reads with no cache | met | section test; M10 red |
| 15 | The closed hint carries the count incl. 0, the refusal count in tone, and no number when unreadable | met | section + a11y tests; M12 red |
| 16 | All four RPC registration anchors | met | panel test (table-driven) |
| 17 | The section joins `SECTION_FILES` and `UNEARNED` and starts closed | met | card-surface-consistency 6/6 |
| 18 | One shared strict runner, five fail-soft callers untouched | met | `git-runner.ts`; audit-trail-e2e green |
| 19 | Repository path is an argument; temp repos per case | met | boundaries + read tests |
| 20 | Newest 25 ordered by date then id, with a remainder line; a truncated read says so | met | cap test; M11 red; M16 red for truncation |
| 21 | Each row carries its own head | met | corpus case 12; M9 red |
| 22 | Over-long title / impossible date refused, never coerced | met | parser cases 6, 11 |
| 23 | `FEATURES.md` carries the six-field template and the when-to-write prose | met | panel test |
| 24 | The X-ray counter reads "Decision receipts" and the subtitle says receipts are not counted | met | panel test; subtitle asserted in all three states |
| 25 | The upstream blueprint proposal is named | met as a proposal, not landed | `blueprint-proposal.md` + commit `d6a988a0` body; publishing to `calionauta/stelow` needs the owner's confirmation (documented debt, expires 2027-01-31) |
| 26 | `min-h-11`, `cursor-pointer`, named type steps | met | panel test; AA token guard M14 |
| 27 | Kill criteria are corpus-side and checkable | met | spec text; corpus counts derive from the read |

Product DoD: with one active record and one retired, the active one shows and the retired one is
absent **on the parsed corpus**; zero records is a different rendering from a failed read; a broken
corpus produces refusal rows with doors; the view reads committed files only and never `.stelow/`.

## Verification

Four verification native runs and one audit run ran the gates; the last verification passed with
refinements and the audit then found two defects the green suite could not see (a truncated listing
reported as the corpus, and a wire schema that stripped the field the span depends on). Both were
fixed in `91095706`, with new red proofs:

| Gate | Result at `91095706` |
|---|---|
| `npm run test:settled` | 12 parser + 13 fold, exit 0 |
| `npm run test:settled-read` | 15 (read + factory), exit 0 |
| `npm run test:settled-boundaries` | 5, exit 0 |
| `npm run test:settled-section` | 31 (section + panel + a11y), exit 0 |
| `npm run typecheck` | exit 0 |
| `npm run quality:shape` | exit 0 (28 changed files, no line over 160, budgets ok, 39 inherited lint findings) |
| `npm run architecture` | exit 0, no violations |
| `node tests/suite-wiring.test.mjs` | 612 files wired |
| `node tests/test-script-floor.test.mjs` | 96 bands |
| red proofs | M1-M20, each applied alone and reverted; `verification/hand-mutations.md` |

Red proofs are the part that matters: the status filter, the pathspec, the cap, the span basis, the
tone, the schema fields, the scalar-list refusal and the fallback label each turn a named test red
when reverted. A guard nobody inverted is a guard nobody tested, and the third and fourth
verification runs found two guards that were green but empty; that is why every fix in this card
carries a mutation.

E2E browser: skipped, conformant — `plans/testing-strategy.md` names a real browser an anti-pattern
for this card and the repo has no dev server. The rendered lane (31 cases, happy-dom) plus axe in
four states is the contracted evidence; contrast is quoted from the repo's own token record, not
measured from a page.

### Advisory reads, recorded honestly

- `bb stelow verify-tasks`: *"No completed tasks to evidence — pending tasks are openly pending"*.
  The tracking file carries no task rows for this card (the host wrote none), so the judge had
  nothing to grade; the evidence is the four bands and the mutation receipts instead.
- `bb stelow gap-triage`: 3 escalated gaps judged — 1 met (the schema strip), 1 unverifiable (the
  truncation cap), 1 **unmet** (the factory test). The unmet verdict is a false negative: it was
  judged with no working-tree diff, and the factory suite it asks for is committed at
  `91095706` (`tests/settled-decisions-surface.test.mjs`, 4 cases, green inside
  `test:settled-read`'s 15). Nothing was changed to make the judge agree; the readout is recorded
  as it came back. Triage is advisory and does not gate `done`.

## Tests

Exact host-run command and result:

```
$ bb stelow verify --tests     # at 91095706, this checkout
<recorded by the host at completion; see the receipt this run writes>
```

Local evidence at the same HEAD: the four `test:settled*` bands (12+13, 15, 5, 31), `npm test`
exit 0 with 1560 passing cases on the last full run, `typecheck` and `quality:shape` exit 0.

## Git evidence

Git root: /home/deploy/repos/bb-plugin-stelow (verified with `git rev-parse --show-toplevel`).
HEAD: 9109570652a58ba55ec4fa420c3f0ecdd6794541 (short `91095706`).
- Branch `feat/settled-decisions-view`, base `4faec0f2`, head `91095706`.
- Commits: `d6a988a0` (the slice), `19e357f5`, `275fa685`, `157d94fa`, `75a56c31`, `dc99f2cb`,
  `91095706` (verification and audit rework), each a `fix:` on the same branch; the release-please
  notes will take `feat:` from the first and the fixes from the rest.
- Not merged and not pushed: the branch is the delivery, the merge is the operator's.

## Execution context

Checkout written to: `/home/deploy/repos/bb-plugin-stelow` (`git rev-parse --show-toplevel`
confirms it; branch `feat/settled-decisions-view`). Nothing was written outside it: the fixture
repositories live in `mkdtemp` directories, the mutation copies in `/tmp`, and the workflow state
in this card's `.stelow` directory, which is gitignored. The plugin cache path changed mid-card
(from `81dbb3ac…` to `7ffbf37b…`) because the plugin rebuilt; the skills are the same, the earlier
path is stale and is not cited as evidence.

Deviations, stated rather than smoothed:

1. **Test authorship.** The behaviour and security suites were authored by fresh-context workers
   (which found two real defects). The unit and integration suites were written by the card owner
   after two delegated workers for them returned no file: recorded in
   `execution/scope-results.json`, with independent coverage of the same corpus rules at the
   surface and boundary layers.
2. **Rework-scope records.** The three audit rework scopes were closed with a `record` whose
   red proof was captured by re-applying each defect to the fixed tree (M16, M17, M19), not by
   watching the defect on a pre-fix tree; the scopes were created after the fix commit. Written
   in each record's limitations.
3. **AC-25 upstream proposal.** Drafted in `blueprint-proposal.md` and named in the commit body;
   landing it in `calionauta/stelow` needs the owner's confirmation, so it is documented debt with
   an expiry rather than a silent omission.
4. **Documented debt outliving this card** (from `critiques/execution-critique.md`): two frozen
   panel criteria describe a row shape H overrides (expires 2027-01-15), several assertions are
   weaker than their titles claim (2027-01-15), and three hand-mutation receipts cite pre-rework
   index values (2026-12-15).

## Not verified

- The live card still renders `empty`: this repository commits no `docs/settled/` records, which is
  the spec's named risk R1 and its kill criterion (the corpus, not the code, decides whether the
  section survives).
- Contrast on the rendered page: the host tokens are not in this repo, so the AA claim rests on the
  repo's own token record (primary 4.33:1, foreground safe) rather than a measurement.
