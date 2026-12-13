# Upstream ports found while fixing the Done review's root causes

The Done-column review (`done-cleanout-2026-12.md`) and the action log
(`action_log`, `inbox_events`, `cards` in `~/.bb/plugins/stelow/data.db`) turned
up defects whose real cause is not in this plugin. `data/stelow` and `skills/`
are synced from `calionauta/stelow` and never hand-edited here, so each of those
fixes belongs in the methodology and is recorded below with the file and the
rule it changes. Every other finding in that repair is plugin-side and has a
test beside it in `tests/`.

## Where these land now

`calionauta/stelow` deleted `scripts/stelow` in stelow#142 ("feat!: remove the
stage machine, keep the skills", 2026-12-11). `data/stelow` is the frozen last
copy of it (`stelow@1c2c0422`), so a state-machine rule is fixed **here** and the
records below stand as the history of what the methodology owed while the sync
was live. A methodology change still belongs upstream — but this plugin's
`skills/` cannot move to that revision either, so the pin stays put until the
host owns the stage machine.

### The pin cannot follow 0.88.13+ yet

`data/stelow-source.json` stays at `0.88.12-alpha` / `1c2c0422`, the last
revision whose skill tree this plugin can run. At `8ed6e2e` (0.88.16-alpha)
upstream removed or rewrote three things this host still reads:

- **`scripts/stelow`** — `SINGLE_FILES` requires it, so the sync throws
  `no scripts/stelow in repo tree` before it can pin anything. That refusal is
  the reason `sync Stelow` is red, and it is deliberate: the same run would then
  prune the next two items.
- **`skills/stelow-workflow-{entry,orchestrator,router,scope-executor}`** —
  `lib/plugin-paths.mjs` resolves the plugin root by
  `skills/stelow-workflow-orchestrator/references/transitions.md`, the one read
  that must never fail; `lib/first-turn-contract.mjs` names `-entry` and
  `-router` as the sanctioned first reads; `tests/fresh-install.test.mjs`
  asserts both survive.
- **106 skill files, −20 196 lines** — the methodology a worker reads would name
  stages the board no longer advances.

The port, in the order that keeps the tree runnable: resolve the root marker from
a path this plugin owns (bundled `data/`), then own the four stage skills here
instead of syncing them, then drop `scripts/stelow` from `SINGLE_FILES` or keep
`data/stelow` as a frozen host file. Only then can the pin move — and until it
does, the sync refuses with that reason attached rather than silently parking a
revision the board cannot run.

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

## 3. Nothing materialises the snapshot the Done gate reads

- **Evidence** — the plugin's frozen-acceptance gate is fully implemented and
  unit-tested (`lib/audit-verification.mjs`, `lib/build-gates.mjs`, the
  `test:frozen-acceptance` band) and on a real card it never fires: `grep -rn
  "frozen-acceptance"` over `skills/`, `data/stelow` and the upstream
  `calionauta/stelow` checkout returns exactly one line, and it is the
  `freeze_sha` comment inside a *scope* contract, not a writer for the file.
- **Where**: the aggregate file is `FROZEN_ACCEPTANCE_FILE =
  "frozen-acceptance.json"` in `lib/audit-verification.mjs`, read by three
  callers (`server/runtime/cli/cli-done-refusals.ts`,
  `server/runtime/cli/cli-verify.ts`, `server/runtime/card-detail-frozen.ts`)
  and written by none. The methodology writes the same four facts **per
  scope**: `skills/stelow-workflow-tech-planning/references/tech-output.md`
  requires one `scopes/{scope-id}.json` per scope carrying
  `acceptance_criteria`, `test_map`, `freeze_sha`, `red_proof` and `baseline`.
  The plugin reads scope state from `stelow.json`
  (`server/scopes.ts#loadCardScopes`), never from those files, so the two
  representations never meet.
- **Rule it changes**: scope close and `done` must read one artefact. Either
  the close guard writes the aggregate snapshot (union of the scope contracts,
  which is exactly what `test_map` already is), or the plugin's gate learns to
  compose the per-scope files — and the first is the methodology's job, because
  only the close guard knows which scopes a card actually froze. Until one of
  them exists, the card-level gate fails open by design and "strict" is
  enforced only at scope close. **Do not** fix this by making the plugin read
  `scopes/*.json` in this repo alone: the file layout is upstream's contract,
  and a host-local reader would be the second definition the port exists to
  prevent.

## 4. `red_first` has no canonical statement upstream

- **Evidence** — the plugin writes `red_first:` into `state.md`
  (`server/runtime/workflow-seeding.ts:156`, `:238`) from the "Acceptance
  tests" setting, and the vendored helper reads the same key
  (`data/stelow:2371-2382`; `stelow_read_red_first` in
  `skills/stelow-workflow-orchestrator/references/cli-tools/read-config.sh:89`).
  Both sides agree on the key today, but neither side documents it as *the*
  contract: the helper states a default per quality, and the seed writes a
  literal, so a third writer (a hand-edited `state.md`, a reseed, a migration)
  has nothing normative to conform to.
- **Where**: `scripts/stelow` (vendored as `data/stelow`) `_red_mode()` /
  `_red_enabled()` around `:2371-2392`, and the `red_first:` key it reads; the
  matching host-side writer is `server/runtime/workflow-seeding.ts`.
- **Rule it changes**: the mode is a **single declared value with a stated
  precedence** — `STELOW_RED_FIRST` override, then the card's `red_first:`,
  then the quality default (`experimental` → `advisory`, else `strict`) — and it
  must be stated once, upstream, as the key's contract. The plugin now encodes
  exactly that precedence in `lib/workflow-config.mjs#resolveRedFirstMode` and
  a test pins it to the helper's behaviour, so the two cannot drift silently;
  but the *statement* belongs where the key is defined, because a host is not
  the only possible reader.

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

# Upstream ports found while fixing the Bucket stage's root causes

The Bucket stage (BCO-6…BCO-12) shipped eight changes through review at a cost
the project's own metrics report, not a figure guessed here:

```sh
$ bb loom metrics board-cleanout
review rounds 5.0 per done ticket (11 done)
first-pass approval 0% (0 of 12 tickets with a verdict)
review findings 138 in 56 rounds (65 blocking, 73 should-fix), changes requested in 38
```

(Both figures move as rounds accumulate; re-run the command rather than trusting
this copy.) The findings that recurred across those rounds — not the one-off
ones — are below, with the rule each one changes. Anything whose real home is this plugin is recorded under
"Not upstream" with the reason, so a reader can see the audit was done rather
than trust a short list.

## 1. An error channel that records the engine's own warnings

- **Evidence** — the operator's `action_log` (`~/.bb/plugins/stelow/data.db`)
  holds exactly **one** `ui.error` row:

  ```sh
  $ sqlite3 ~/.bb/plugins/stelow/data.db \
      "select cause, occurrences, last_at - at from action_log where kind='ui.error'"
  ui.error.window.f890f9ab|163|10591
  ```

  **163 occurrences across 10,591 ms**, and the detail is
  `{"surface":"window","message":"ResizeObserver loop completed with undelivered
  notifications.","stack":null}` — the browser's own layout warning, naming no
  component and no bug. It is **not** the loudest row in the log — `bb stelow log
  --since 7d` lists the `reconcile.tick` and `card.tick` roll-ups above it, and
  those two counts grow every minute, so they are not quoted here. What does not
  move is that it is the only `ui.error` row there is. That is the sharper fact, not the weaker
  one: a single unactionable entry is 100% of the channel's contents, so nothing
  in it was ever worth triaging.
- **Where**: `server/runtime/client-error-report.ts` (the recorder) and
  `lib/client-error-cause.mjs` (the cause), both portable; the rule belongs
  upstream in `docs/host-plugin-blueprint.md` §9 (Anti-patterns).
- **Rule it changes**: a host that funnels every `window.onerror` into its
  triageable error kind makes the loudest row in that channel unactionable. §9 gains an
  anti-pattern — *the engine's own benign warnings are not host faults* — with
  the shape of the fix: match the two `ResizeObserver` warnings **exactly**, and
  record nothing, because a message that merely mentions an observer is still a
  real failure and must still report. This plugin now carries
  `lib/client-error-cause.mjs#isBenignClientError` and the recorder returns
  before it writes a row.
- **Why upstream, not here**: every host plugin that attaches a `window.onerror`
  listener inherits this, and three other plugins in this installation already
  do.

## 2. A cause that masks its own distinguishing part

- **Evidence** — a transcript, run against the commit before the fix and
  against it. `/tmp/fp.mjs` is:

  ```js
  const mod = await import(process.argv[2]);
  for (const m of ["request failed with status 500", "request failed with status 404"])
    console.log(" ", JSON.stringify(m), "->", mod.clientErrorCause("rpc", m));
  ```

  and running it gives:

  ```sh
  $ git show cb033c76:lib/client-error-cause.mjs > /tmp/old.mjs
  $ node /tmp/fp.mjs /tmp/old.mjs            # before
    "request failed with status 500" -> ui.error.rpc.a5c1523c
    "request failed with status 404" -> ui.error.rpc.a5c1523c
  $ node /tmp/fp.mjs "$PWD/lib/client-error-cause.mjs"   # after
    "request failed with status 500" -> ui.error.rpc.cd92f796
    "request failed with status 404" -> ui.error.rpc.502a640d
  ```

  Both messages returned the **same** `ui.error.rpc.a5c1523c` before, and two
  different causes after. The module's own docstring promises the opposite of
  the before-column: "two different failures do not [share a cause]".
- **Where**: `lib/client-error-cause.mjs#normalizeClientError`; the rule belongs
  upstream in `docs/host-plugin-blueprint.md` §8 (Portable modules) beside the
  fingerprint recipe, and §13 (One vocabulary per axis).
- **Rule it changes**: a dedupe mask must preserve the token that *identifies*
  the failure and mask only the tokens that *count* something in it. The digit
  mask was folded over both, so an HTTP status — the one number that tells two
  failures apart — grouped with retry counts and timings. The rule to state
  upstream is the distinction, not this regex: **a 3-digit code beside a status
  word is identity; every other number is a count.** Masking stays aggressive
  everywhere else, which is what keeps the cause from splitting per retry.
- **Why upstream, not here**: the fingerprint recipe is already published as a
  portable module, so a host that copied it copied the flaw.

## 3. One rule, one clause in the worker brief

- **Evidence** — the build completion clause stated the advisory rule twice in
  two consecutive sentences (`verify-tasks` "advisory only, it never blocks
  `done`" and `gap-triage` "(advisory only; the routing below never changes)"),
  and restated a rule another clause in the same prompt already carried (read
  the stderr and keep working — `COMMAND_FAILURE_RULE`). Both were paid by all
  three build paths on every spawn, restart and reseed.
- **Where**: `server/runtime/plugin-protocols.ts#DONE_PROTOCOL_BUILD`; the rule
  belongs upstream in `docs/host-plugin-blueprint.md` §6 (Worker configuration).
- **Rule it changes**: §6 currently says what a worker must be told, not how
  often. It should say that a rule is stated **once per prompt**, in the clause
  that owns it, and that a second sentence carrying it is a defect — because the
  second copy is the one that goes stale when the first is fixed. That is the
  same drift this plugin already paid for when the ask contract lived in five
  builders and two of them lost a guard.
- **Why upstream, not here**: the brief is the methodology's output; a host that
  writes its own clauses inherits the same duplication pressure.

## 4. A spec's task table is a projection: seed and resolve before finishing

- **Evidence** — `card_r1u468bh` read `Tasks 17/17 open` and every scope read
  `tasks 0/N`, while the work it described had shipped. The seventeen rows were
  the technical spec's task table, parsed by whoever read the card; no worker
  had ever seeded or claimed one. Upstream's `scope done` guard was right about
  what it could see (`'…' holds N open task(s) — mark each done or skipped
  first: …`, `scripts/stelow`, the `done` branch of `do_scope`) and silent about
  the rows that were never tracked, so a scope could close over a plan the
  tracker had never seen.
- **Where**: `scripts/stelow` — `do_scope`'s `done` branch, beside the open-task
  guard, and `seed-tasks` as the exit it names. The rule belongs in
  `skills/stelow-workflow-scope-executor/references/records-and-tasks.md`, where
  the task list is defined.
- **Rule it changes**: the spec's task table is a **projection**, not a record
  of work. A scope may only close when every row that projection declares for it
  has been either claimed (seeded, then done or skipped) or removed/adapted in
  the plan with a recorded reason — and the refusal names both exits. Excluding
  unclaimed rows from a progress count is a display decision; it is never a way
  to finish.
- **Why upstream, not here**: this plugin could only refuse the transition it
  hosts (`server/scopes.ts`, ahead of the helper, and the done/advance chain).
  A host that runs the methodology without it, or a worker running
  `stelow scope done` directly, still closes a scope over an unclaimed plan — the
  containment rule belongs where the scope state is written.

## Not upstream

Audited and **not** portable, with the reason for each:

- **The five named patterns this plugin keeps producing.** Each was checked
  against the tree at this commit and each is already fixed and enforced here,
  so there is no upstream rule to change: a `line-clamp-*` class sharing a list
  with `block` (`tests/helpers/line-clamp-scan.mjs`, `card-design-tokens`); a
  refusal naming no exit (`lib/card-acceptance.mjs#acceptanceRefusal`,
  `lib/rework-rounds.mjs#reworkCapRefusal`, `lib/failed-run-gate.mjs` — all name
  a door, each with the sentence saying why); a control that silently does
  nothing (`lib/worker-action-policy.mjs#showPause` now requires
  `isBuildCard(card)`, the exact finding the Pause ticket returned); a
  documented-but-unreferenced safeguard (`TRIAGE_CARD_CAP` is read by
  `runBucketTriage`); and a fact stated twice on one card
  (`lib/card-attention.mjs` / `lib/card-status.mjs` answer the paused-question
  case once). Recording these upstream would be re-publishing rules the
  methodology already states.
- **The prompt byte budgets.** `lib/prompt-clause-budgets.mjs` and
  `tests/prompt-budget.test.mjs` are this plugin's own measurement scaffolding
  for its own clause bag — a ceiling on a byte count is meaningful only against
  the prompt it measures. The *principle* is portable and is recorded above as
  finding 3; the numbers are not.
- **The bucket tile's wait clock.** `lib/detail-presentation.mjs#idleDurationLabel`
  falls back to `updatedAt` for a card with no `lastIdleAt`, while
  `lib/bucket-order.mjs` scores the wait from `createdAt` — the order's own
  docstring records that the two "agree only when the row has not been touched
  since it was captured", so a poll can shorten the number the tile shows. It is
  a real discrepancy and it is **left alone here on purpose**: the tile is
  shared by every board, so changing its clock changes the wait on cards this
  ticket never measured, and `FEATURES.md` states the current rule as a
  documented behaviour. Fixing it needs its own card, not a silent edit inside a
  Bug-fix pass — and a wait that is merely stale is a smaller lie than one this
  ticket cannot verify.
- **Collapsing `NEVER_SEED` into `CLI_EQUIVALENTS`.** Both state the seed ban in
  the same prompt, which reads as the duplicated instruction this ticket went
  looking for, and merging them would have shortened every path. No saving is
  claimed here because none was measured against a merged draft — the arithmetic
  never got as far as a number worth quoting. It was **not** done:
  `tests/card-seed-guard.test.mjs` exists to keep the
  ban inside the clause that workers actually reach, and a saving taken by
  deleting the guarded copy is a rule traded for tokens, which this ticket
  forbids. The overlap is recorded here so the next attempt starts from the
  reason it was refused rather than from the arithmetic.
- **The status-code fix's exact regex.** Finding 2 carries the rule; the pattern
  `[1-5]\d{2}` beside a status word is this plugin's encoding of it and depends
  on English status vocabulary. A host localising its messages needs its own
  cue list, and copying the regex without the rule is how a portable module goes
  wrong.

# A question the card already answered is never asked again

Card `card_r1u468bh` asked for **Rigor** (production versus experimental) and for
**how many design directions to compare** (`2 + hybrid`, `3 + hybrid`,
`1 single`), and both had been chosen when the card was created. The defect was
reported against this plugin (`card_kgbgdckt`), and only part of the fix is
upstream: the generated catalog gained one field, `answered_by_config`, on a
question entry (upstream #138, carried by this plugin's pin `1c2c0422`). What the
host does with that field is the rule below.

## 1. The catalog names the key, the host reads only that key

Which questions a card's configuration answers is data, not host code.
`lib/question-contracts.mjs#requiredForStage({ config })` resolves every catalog
row through `contractEntry`: when the row declares an `answered_by_config` key
and the card's configuration holds a value under that key, the row comes back as
`kind: "skip"` with the reason a reader needs —

```
{ "id": "quality-declaration", "kind": "skip",
  "reason": "Answered by the card's configuration: quality = production." }
```

The configuration keys are the ones `state.md` already writes
(`quality`, `exploration_count`, `exploration_hybrid`, `review_mode`,
`review_gates`, `red_first`), read by
`lib/workflow-config.mjs#declaredWorkflowConfig`. There is no id list and no
second mapping of the field anywhere in the host: declaring the key upstream is
enough to skip a new question here, which is why the same rule covers
`review-mode-declaration` without being written for it.

Only what the card **declared** counts. `declaredWorkflowConfig` reads in strict
mode, so an undeclared knob stays absent instead of falling back to its default
— a default is this host's guess, and a guess that silenced a question would be
the bug this rule exists to fix. The legacy `appetite:` ladder counts as
declared, because its knobs were chosen at creation too. One decision has two
spellings and either answers: a card that declared `review_gates` reports the
matching `review_mode` label, and one that declared `review_mode` reports its
gate set — `parseWorkflowConfig` resolves them as one value, so
`declaredWorkflowConfig` does not invent a second opinion about which was
written.

**The gate-set path has to reach these rows.** Upstream's note on the field says
a host is unaffected until it consumes the field, because the gate-set path
ignores a contract with no `gate`. Consuming it makes that path the one that
matters: every real card advances on a gate set (`reviewGates ?? reviewMode ??
[]`, and `reviewGates` is `[]` for `review_mode: Auto`), so a row that declares
`modes` and no `gate` was dropped there and the skip never happened — the
checklist came back `[]` on exactly the card this section is about. A row with
no `gate` is now not a gate decision at all: it is owed in every mode the
catalog names for it, and `requiredForStage` takes the card's mode label
(`mode`) for that test. Dropping a question loses a gate, so a caller that
passes no label keeps the row.

## 2. A skip neither asks nor gates, and the reason travels

- `lib/advance-contracts.mjs#checkAdvanceContracts` continues over a `skip` row,
  so a configured question cannot block the stage that would have asked it.
- Every row `requiredForStage` returns carries a `receipt` string, `""` when the
  catalog row names no receipt file — which is every question row. That is not
  cosmetic: advance-contracts abandons the whole check on a non-string receipt,
  so an absent field would leave an asked-and-unconfigured question ungated (and
every other contract of that stage unenforced with it) instead of refusing the
  advance.
- `validateAskContracts` refuses an ask that declares a configured contract,
  with the same sentence and the exit it needs ("change that configuration if a
  different answer is wanted"). Declared skips therefore never reach a person.
- `server/runtime/card-seams.ts` (the ask-time checklist) and
  `server/runtime/question-contracts-gate.ts` (the advance guard) are the two
  places `requiredForStage` is called; both pass the card's own configuration,
  so the skip is decided from the card, not from the caller's guess.

## 3. The honest half: an unanswered question is still asked and still gates

Narrowing what is asked is not silencing the gate. Measured through the call-site
shape (`reviewGates ?? reviewMode ?? []` plus the mode label from
`parseWorkflowConfig({ strict: true })`), at the same pin:

- a card that declares everything still owes `assumptions-confirmed` at `shape`
  under the interface gate, and `checkAdvanceContracts` refuses on silence and
  releases only on an answer;
- setup's `review-mode-declaration` is still asked on a card that configured
  only `quality` and `exploration_count`, and the advance is refused with
  ``Refused: answer the required `review-mode-declaration` question for
  `setup` `` until it is answered;
- a card that configured nothing is asked all three setup questions, exactly as
  before.

Both halves are pinned in `tests/question-contracts.test.mjs` — through the same
argument shape the two call sites build, because the legacy ladder string alone
is what let the round-one defects through green — and the ask-door refusal in
`tests/ask-gate.test.mjs`.

## Not upstream

- **The host-side reader.** `declaredWorkflowConfig` and `contractEntry` are this
  plugin's consumers of the field; another host reads its own configuration
  under the same declared keys. Only the field itself is portable.
- **The vendored tree between the two pins.** Bringing the catalog in moved the
  pin to `1c2c0422`, which also carries upstream #136/#137. Those two rewrote
  skills and `scripts/stelow` for unrelated reasons, so they are recorded in
  `data/upstream-forks.json` as deferred (`status: "deferred-sync"`) and wait
  for the next full sweep — the drift gate names them on every run and flags
  each one stale once healed, so the debt cannot be forgotten silently.
