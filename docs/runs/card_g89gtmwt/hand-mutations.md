# Recorded hand-mutations — M1–M10

Required by `plans/testing-strategy.md:258` (a guard nobody inverted is a guard nobody has
tested). Each row is a mutation that was **actually applied to the source**, the command that was
run against it, and the test that went red. Every mutation was reverted immediately after the run;
the tree is clean.

Run at commit `d6a988a0` + rework (branch `feat/settled-decisions-view`), 2026-12-01.

| # | Invariant | Mutation applied | Command | Observed failure |
|---|---|---|---|---|
| M1 | Only an active record is in force | dropped `.filter(status === "active")` from the fold | `node tests/settled-decisions-corpus.test.mjs` | `not ok 1 - only an active record is in force…`, `not ok 2`, `not ok 5` (exit 1) |
| M2 | `status` decides, not the edge | made every id named by a `supersedes` edge `superseded` before the fold | `node tests/settled-decisions-corpus.test.mjs` | `not ok 3 - an active record an edge names stays visible…` (exit 1) |
| M3 | A dangling edge keeps the record | dropped records whose `supersedes` does not resolve | `node tests/settled-decisions-corpus.test.mjs` | `not ok 4 - a dangling supersedes item keeps the record…` (exit 1) |
| M4 | A failed listing is not an empty corpus | returned `{state:"empty"}` where the listing failed | `node --experimental-strip-types … --test tests/settled-decisions-read.test.mjs` | `not ok 6 - a killed git read is a timeout, a failed one is exec-failed` (exit 1) |
| M5 | An unborn HEAD is unreadable, not empty | returned `{state:"empty"}` when HEAD does not resolve | same as M4 | `not ok 3 - an unborn HEAD is unreadable with its own cause` (exit 1) |
| M6 | The read is scoped to `docs/settled/` | widened the pathspec from `docs/settled` to `.` | `node --experimental-strip-types … --test tests/settled-decisions-boundaries.test.mjs` | `not ok 1 - a record committed under .stelow/ is never returned` (exit 1) |
| M7 | Same-id precedence is active → date → path | compared path only | `node tests/settled-decisions-corpus.test.mjs` | `not ok 8 - two copies of one id disagreeing resolve by precedence and name both files` (exit 1) |
| M8 | A 141-character title is refused, never truncated | removed the length refusal | `node tests/settled-decisions.test.mjs` | `not ok 6 - a title longer than 140 characters is refused rather than truncated` (exit 1) |
| M9 | Every row carries its own commit | replaced `head: record.head` with `head: ""` | `node tests/settled-decisions-corpus.test.mjs` | `not ok 12 - every row carries the commit it was read at` (exit 1) |
| M10 | Reopening re-reads (no cache) | disabled the open-triggered read | `NODE_ENV=test … --test tests/settled-decisions-section.test.mjs` | `not ok 15 - reopening the section issues a second read and shows a record committed in between` (exit 1) |

## Additional mutations run by the test authors

- Behaviour test author (fresh context, throwaway copy): dropping the open-read effect → reopen
  test; moving refusals below the list → ordering test; muting the refusal count → tone test;
  removing the refusal kind line → kind test; removing the wiring entry → panel anchor test;
  stripping `min-h-11`/token → controls test.
- Security test author (fresh context, throwaway copies): widening the pathspec, reading the
  worktree instead of a commit, hardcoding the repository path, a module-level result cache, and
  writing during a read — each turned a boundary test red.

## Known limit

M10's regression was caught by a rendered test whose assertion is "the call count strictly grows"
rather than an exact number, because a controlled `<details>` can emit a second toggle notification
per click. The mutation above (read disabled entirely) is still caught; a subtler mutation that
replayed a cached response on the *second* open would only be caught if the stub changed its
answer between calls, which this stub does not do.

## Added in the third rework (157d94fa)

The third verification proved that two guards fixed in source were not load-bearing. Both were
re-mutated after the new assertions were written:

| # | Invariant | Mutation applied | Command | Observed failure |
|---|---|---|---|---|
| M11 | The span dates the corpus, not the visible page | made `settledAgeWeeks` read the page's last date instead of `oldestDate` | `NODE_ENV=test … --test tests/settled-decisions-section.test.mjs` | `not ok 8 - above the cap the summary counts the corpus, not the visible page` (exit 1) |
| M12 | The refusal tone marks the suffix only | moved `text-amber-700` onto the summary's outer `aria-live` span | same | `not ok 17 - the refusal tone marks the refusal count, never the healthy one` (exit 1) |

Both mutations were reverted immediately; the tree was clean before and after.

## Added in the fourth rework

| # | Invariant | Mutation applied | Command | Observed failure |
|---|---|---|---|---|
| M13 | A single decision reports no span | dropped the `< 2` guard in `settledAgeWeeks` (back to "1 settled over 0 weeks") | `NODE_ENV=test … --test tests/settled-decisions-section.test.mjs` | `not ok 18 - a single decision has no span to report` (exit 1) |
| M14 | The row control clears AA on a 12px label | set the control's className to `text-primary` instead of `text-foreground` | `NODE_ENV=test … --test tests/settled-decisions-panel.test.mjs` (single file: `not ok 5`) / the three-file band (`not ok 10`) | `the row's source control uses a text colour that clears AA, not the primary token` (exit 1) |
| M15 | A recorded-commit read states its omission | removed " · uncommitted records are not shown" from the recorded subtitle | `NODE_ENV=test … --test tests/settled-decisions-section.test.mjs` | `not ok 19 - a recorded-commit read states the omission it shares with a live read` (exit 1) |

## Refinements after the passing verdict (no test can hold these)

The layout findings from the UI review are geometry, not assertions, and this suite has no
browser: the 240px capped-hint overflow and the summary height are measured in the reviewer's
headless Chromium, not here. The hint now carries `min-w-0 max-w-full` under `wrap` (so it shrinks
instead of overflowing) and the subtitles were shortened; no test can prove a width, so the audit
records them as landed-but-unmeasured rather than tested.

## Added in the audit rework (gaps G1-G4 and the requirement-audit findings)

| # | Invariant | Mutation applied | Command | Observed failure |
|---|---|---|---|---|
| M16 | A truncated read reports a floor, not a total | passed `listedPaths: null` from the read into the fold | `npm run test:settled-read` | `not ok 10 - a corpus larger than the read cap reports truncation instead of a false total` (exit 1) |
| M17 | The wire keeps the fields the hint needs | removed `truncated`/`listedPaths` from the populated schema member | `npm run test:settled-read` | `not ok 11 - the populated member keeps the fields the capped hint needs through the schema` (exit 1) |
| M18 | A list field written as a scalar is refused | disabled the `supersedes` scalar refusal in `applyPair` | `node tests/settled-decisions.test.mjs` | `not ok 13 - a list field written as a scalar is refused, not silently reshaped` (exit 1) |
| M19 | A recorded-commit read is labelled recorded | returned `source: "workspace"` from the fallback branch | `npm run test:settled-read` | `not ok 13 - a card whose checkout is gone reads its recorded commit and says so` (exit 1) |
| M20 | A repeated list key is refused | disabled the duplicate-key refusal | `node tests/settled-decisions.test.mjs` | `not ok 14 - a repeated list key is refused rather than dropping the first set of items` (exit 1) |
