# Upstream ports found while fixing the Done review's root causes

The Done-column review (`done-cleanout-2026-12.md`) and the action log
(`action_log`, `inbox_events`, `cards` in `~/.bb/plugins/stelow/data.db`) turned
up defects whose real cause is not in this plugin. `data/stelow` and `skills/`
are synced from `calionauta/stelow` and never hand-edited here, so each of those
fixes belongs in the methodology and is recorded below with the file and the
rule it changes. Every other finding in that repair is plugin-side and has a
test beside it in `tests/`.

## 1. The scope-close refusal names no command

- **Evidence** — the most repeated refusal in the log: 17 occurrences over 2
  threads, both arriving through `bb stelow scope done` (`json_extract(detail,
  '$.verb') = "scope"`):
  `'scope-3' refuses close without red-first Record evidence: record,
  red_proof, freeze_sha, baseline (see scope-executor Step 3e-bis;
  red_first=strict)`
- **Where**: `scripts/stelow` (vendored here as `data/stelow`), the red-first close
  guard `_red_missing()` in the `elif op == "done":` branch of the scope
  command (`data/stelow:2358`, the field list at `:2386`, the message at
  `:2404`), and `scope-executor` step 3e-bis that the sentence cites.
- **Rule it changes**: a refusal must name what the reader does next — and the
  guard already knows how, one line above. Its siblings in the same function
  name the step (`'…' holds 3 open task(s) — mark each done or skipped first:
  …`, `:2366`) or the real command when one exists (`start it first
  (\`stelow scope start --scope …\`)`, `:2362`). This one names four JSON keys
  and a step number, which is a pointer to prose: a worker that has never read
  that step cannot tell whether to record evidence, re-freeze, or ask.
- **Note on the exit**: there is no `record` verb to name — `do_scope` admits
  `start|done|seed-tasks` and nothing else (`data/stelow:2178-2180`), and the
  `return ["record", "red_proof", "freeze_sha", "baseline"]` at
  `data/stelow:2386` is a field list, not subcommands. A Record is written in
  the scope's iteration-state markdown and mirrored into `stelow.json`
  `scope.record`
  (`skills/stelow-workflow-scope-executor/references/records-and-tasks.md`,
  step 3e-bis and its "Wire into `stelow.json`" block). So the guard should
  name the step and the file it edits — the shape of `:2366`, not a verb. Do
  **not** invent a `bb stelow record`: pointing at a command that does not
  exist is worse than the sentence it replaces. If upstream wants a verb here,
  adding it is the prerequisite change.

## 2. The audit-trail refusal names the files but no action

- **Evidence** — 4 logged events, `sum(occurrences) = 6`, all on one card
  (`card_qimjr9z4`) and one thread (`thr_6mjtuk5emu`), over four tries across
  2026-10-28 (14:46, 15:25, 16:22, 18:17) while that card sat at `audit`:
  `Could not generate the portable audit trail (refused). unregistered workflow
  documents or artifacts: runs/<id>/audit/evidence.md, …`
- **Where**: `scripts/stelow`, the audit-trail build's `refused` state
  (`data/stelow:3201`, `fail("unregistered workflow documents or artifacts: …")`),
  surfaced here through `lib/audit-trail-contract.mjs`, which passes the
  helper's detail through verbatim.
- **Rule it changes**: an export refusal must name what the reader does next.
  Here the door exists and the message omits it: re-advancing the stage rebuilds
  the `artifacts:` manifest from every file under the state dir
  (`data/stelow:960-994`, inside `do_advance`'s state-merge step), so
  `bb stelow advance <stage>` registers the listed files — and one that should
  not ship is moved out of the state dir instead. The plugin deliberately does not paraphrase the helper's
  detail — it is the helper's own words — so the sentence has to grow in the
  helper, where that rule lives. Same shape as #1's siblings: say what to do
  with the named files, not only that they are unregistered.

## Not upstream

`state.md`/`stelow.json` "Reseed the workflow." named no command either; that
sentence is this plugin's own (`lib/card-seed-guard.mjs#unseededWorkflowRefusal`)
and is fixed here, naming `bb stelow seed --project … --name … --intent …` and
the exit a card worker has instead. It was returned from two places, and the
second is why this claim cannot be made by naming one of them: both
`server/runtime/workflow-state.ts` and the `gap-scopes` command's unreadable-file
`catch` (`server/runtime/cli/cli-gap-scopes.ts`) printed their own copy. Both
now read the shared sentence, so no code path returns the old wording and
neither call site can drift back on its own. The check is scoped, not total:
over `server lib components`, `grep -rn "Reseed the workflow"` returns exactly
one line — the docstring in `lib/card-seed-guard.mjs` that quotes the sentence
it replaced — while outside the shipped surface the tests and
`docs/remaining-debt-audit.md` still quote it, as a stub literal and as history.
Any future reader of this paragraph should re-run that scoped `grep` rather than
trust it.
