# Verification report — a burst that cannot spawn says why, and a preset that can never host it is refused

Stage: verification · skill `stelow-workflow-testing-execution` · recipe `verification` ·
intent: bugfix · quality: production · review mode: Auto · review gates: none ·
checkout `fix/title-burst-spawn-why` at **b03acb86**, tree clean before, during and after
(`git status --porcelain` empty; no state.md, gate or completion state touched by this task).

Artifacts of this run:

| File | What it is |
|---|---|
| `verification/report.md` | this report — Phase 3/5 evidence and the stage verdict |
| `verification/tests.json` | the tests task: 16 passed, 2 skipped checks, with evidence per check |
| `verification/ui-review.md` | the sibling Phase 2 audit (rendered component, not a grep) |
| `verification/npm-test.log` | full-suite log (476 KB, `EXIT=0`) |

**Verdict: PASS on the card.** All three acceptance criteria are met and provably
red, the full suite and every quality gate are green on the reviewed commit, and
`FEATURES.md` documents both behaviours in the same commit. Two checks are honestly
skipped (no browser harness for a settings dialog; no test pins the panel's use of the
refusal helper), and the sibling UI audit files four small follow-ups in the two files
this commit already touches — recorded in §5, none of them an acceptance criterion.

---

## 1. Decision tree, as applied

Source: the skill's phase table. `uiScopePresent: true`, so Phase 2 is in scope; Phase 1
is not, because the surface is three `<select>`s in a dialog and there is no multi-step
flow to drive.

| Phase | Verdict | Why |
|---|---|---|
| 1 — E2E browser | **skipped** | No browser/E2E harness exists in this workspace for a live BB settings dialog. The surface is three selects with no flow; the rendered path was exercised in-process by the sibling audit (`tests/helpers/render-component.mjs`), not by a browser. |
| 2 — UI quality | **done by the sibling task** | `verification/ui-review.md`: the component was rendered and driven with the real 198-char refusal; verdict and gaps summarised in §5. Not re-run here. |
| 3 — Unit tests | **done, first-hand** | Re-ran the impact subset and the full suite on b03acb86 myself (§2), and reproduced one red-proof independently (§3). |
| 4 — Parallel code review | **manual only** | The diff touches 11 files, so the protocol asks for subagent reviewers; no subagent runner is available to this workflow worker, so I read the whole diff myself (§4). Recorded as a limitation, not a pass. |
| 5 — Final checklist | **done** | §7. |

## 2. Phase 3 — what I ran on b03acb86 (first-hand, not quoted from the tests task)

| Command | Result |
|---|---|
| `node tests/title-outcome.test.mjs` | 14 tests, 14 pass, 0 fail |
| `npm run test:draft` | 14 / 12 / 20 TAP summaries, all pass, 0 fail — `title-outcome` (14), `title-path` (12), `title-behaviour` (20) |
| `npm run test:presets` | **exit 0** — `server-presets` 15/15, then 12/6/11/7/… all pass, no `not ok` |
| `npm run test:preset-ui` | **exit 0** — five suites, no failure |
| `npm test` | **exit 0** — 169 TAP `# pass` summaries, zero `# fail [1-9]`, zero `not ok` (my own run at 03:0x, independent of the logged one) |
| `npm run typecheck` | `tsc --noEmit` exit 0 |
| `npm run lint` | `lint ok: 39 finding(s), all inherited` — baseline unchanged |
| `npm run quality:shape` | `source shape ok: 11 source file(s) …, no changed line over 160 characters`; only *inherited* budgets (`PresetManagerBandRouting` 68, `PresetManagerDelegatedWork` 84 — both baseline) |

The full-suite claim in `tests.json` ("npm test green in a clean worktree, 169 summaries,
no failing test") is therefore confirmed twice: by its log and by my own run. The log's
`EXIT=0` and the absence of any `# fail [1-9]` / `^not ok` line were checked directly, not
inferred from the exit status alone.

Wiring is verified end-to-end, not presence-only: `record()` in `server/title-burst.ts`
passes the carried `reason` into `titleOutcomeComment`, and
`tests/title-path.test.mjs` asserts on the **comment body** the card receives
(`body.includes("HTTP 400: Provider pi only supports full permission mode.")`), not on the
module's return value in isolation. The refusal shape is asserted as a shape
(`{ ok: false, error }` matching the provider and a working provider, nothing stored,
`getGenerationPreset()` null), not as a source regex.

## 3. Red proofs — observed failing without the fix

The tests task recorded six mutations, each restored, each failing exactly the new cases.
I independently reproduced the first of them rather than trusting the entry, in a throwaway
copy (`/tmp/mut`, no shared checkout touched, removed afterwards):

```
reasonClause() forced to return ""   ->  not ok 11  a refused spawn carries the host's own message verbatim
                                          not ok 12  the reason is collapsed to one line and bounded…
                                          not ok 13  an empty thrown message says so instead of trailing a colon
                                          # pass 11  # fail 3
restored (real tree)                 ->  # pass 14  # fail 0
```

The others as recorded in `tests.json`: `exitClause` always `designatedPresetClause`
(1 failure, test 14), `canHostDisposable` always `true` (3 failures, tests 11/14/15),
`reason: null` restored in the burst catch (2 failures, tests 11/12), the retry's
`reason = second.reason` removed (1 failure, test 12), `assignmentRefusal` made to never
report a failure (deepStrictEqual assertion error in `preset-ui`). Every new assertion set
has been seen red against an inverted implementation, which is the property the protocol
asks of a test: green-suite ≠ tested behaviour.

## 4. Phase 4 — manual review of the diff

Read in full: `lib/preset-provider-modes.mjs`, `lib/title-outcome.mjs`,
`lib/preset-assignment.mjs`, `server/title-burst.ts`, `server/preset-handler-assignments.ts`,
`server/preset-handler-crud.ts`, `components/settings/preset-manager-band-routing.tsx`,
`FEATURES.md`.

- **The guard is driven by the field the host reports.** `readProviderRoster` now passes
  `capabilities` and `available` through whole; `bb-plugin-sdk.d.ts`'s `providerInfoSchema`
  declares exactly `available: boolean` and `capabilities.permissionModes:
  ('accept-edits'|'auto'|'full')[]`. No second vocabulary was introduced for the same roster.
- **Positive knowledge only.** `canHostDisposable` returns `null` when the roster is
  unreadable, the provider absent, or the list empty, and the refusal fires on `=== false`
  alone. A host hiccup cannot block a settings write; the burst then fails later with the
  now-verbatim host message. Same rule `lib/preset-reasoning-level.mjs` already uses.
- **Both write paths, and only the right row.** `assignGenerationPreset` refuses on the
  preset's own `provider_id`; `upsertPreset` refuses only when the row being written *is*
  the current `generation_preset` (`getSingletonPresetId(...) !== id` early-returns), so a
  `pi` worker preset stays legal — which is what the pre-existing `full → accept-edits`
  coercion in `executionArgs` depends on. Review and reliable are deliberately unguarded;
  neither spawns a disposable.
- **The panel reads the resolved shape, and cannot leave the dialog busy.** On refusal it
  calls `onMessage` and returns *without* `onChanged` — so the select reverts to the stored
  value instead of showing the refused one — and `.finally(() => onBusyChange(false))` still
  runs, so the early return does not strand the busy state.
- **The refusal always names a door.** `undesignatableMessage` names the provider, what it
  declared, and available providers that work; `noWorkingProviderMessage` says the burst is
  impossible (a missing tool, not a misconfiguration); `noDesignationClause` /
  `designatedPresetClause` cover the two states a comment can be in. There is no bare
  refusal on any of these paths, which is the card's stated human boundary.
- **The tool allowlist question (item 3) was answered from the SDK, not assumed.**
  `ThreadSpawnArgs = Omit<CreateThreadRequest, …>` and `createThreadRequestSchema` carry no
  `tools`/`allowedTools` field; the only `disallowedTools` in the SDK belongs to the
  thread.start bridge-launch descriptor. So the stronger lever is unavailable and stopping
  at the write-boundary refusal is correct — recorded in the commit message rather than
  worked around.

One piece of friction the manual read produced, non-blocking and pre-existing-state only:
`refuseDeadGenerationDesignation` fires on the designated row regardless of *what* the edit
changes, so on an install that already carried a `pi` generation preset from before this fix,
even a rename of that preset is refused with the provider message. The message names the exit
(choose a provider that offers accept-edits or auto), so it is a refusal with a door, not a
deadlock — worth knowing, not worth a second guard.

## 5. What is not green, stated plainly

**Skipped checks (from `tests.json`, both honest gaps rather than passes):**

1. **No browser E2E.** No harness exists for the live dialog; no burst was spawned live in
   this run. The confirmation that a `pi` generation preset now 400s *at designation time*
   instead of at burst time is covered by unit tests on the handler, not by a live spawn.
2. **Nothing pins that the panel displays the refusal.** `tests/preset-ui.test.mjs` covers
   `assignmentRefusal()` and `runPresetAssignment()` (pure); no test references
   `preset-manager-band-routing.tsx`, so a one-line regression that discards the RPC result
   again goes green. The repo rule is explicit — *a UI rule with no test is not a rule* —
   so this is debt created by this commit, not inherited. Repair belongs to execution, not
   to a verification artifact.

**Follow-ups from the sibling UI audit** (`verification/ui-review.md`, verdict "needs a
small follow-up in the same card"). None is an acceptance criterion; all are local to the
two files this commit touches:

- §3.1 `setBandPreset` refusals are still discarded in `setBand` — the same defect shape
  this ticket fixed, one function away, in the same file.
- §3.2 the refusal renders in the editor slot above both disclosure sections, one scroll
  away from the control that caused it.
- §3.3 the refusal shares `role="status"` + `text-muted-foreground` with `Saved Default.`,
  where five sibling panels use `text-destructive` + `role="alert"` for write errors.
- §3.4 two of the three selects (Reliable, Generation) have no accessible name; the message
  names "generation preset" to a reader who was never told which control that is.

Minor, also from that audit and not re-litigated here: the refusal is never retired on the
assignment path (§4.1), the comment grew to 334–569 chars with a `refused: HTTP 400: …`
double-colon seam (§4.3 — cosmetic), the select still offers presets that will be refused
(§4.4, deliberate scope decision), and the selects are h-9 = 36 px (§4.5, pre-existing).

## 6. Acceptance criteria, one by one

| Criterion | Evidence | Red? |
|---|---|---|
| A burst whose spawn throws records the host's message verbatim on the card | `tests/title-path.test.mjs` asserts `body.includes("HTTP 400: Provider pi only supports full permission mode.")` plus the exit clause; the retry case asserts the retry's message, not the first attempt's; `tests/title-outcome.test.mjs` pins verbatim, the 300-char one-line cap keeping the leading diagnosis, and the empty message | yes — reproduced by me (§3) |
| Assigning a `pi`-only preset as the generation preset is refused, naming at least one provider that works | `tests/server-presets.test.mjs` 11/15: `/Provider "pi"/` + `/acp-opencode/`, nothing stored, `getGenerationPreset()` null; 12 the same write succeeds on `acp-opencode`; 15 the impossible case names no phantom provider | yes — `canHostDisposable → true` fails 11/14/15 |
| `npm test` green | exit 0 on b03acb86, 169 summaries, no failure; log copied to `verification/npm-test.log`; typecheck, lint (all inherited) and shape also green | n/a (gate) |
| Config fragility: "no designation" and "cannot host" both answer with a named, actionable message | `tests/title-outcome.test.mjs` pins `presetSource "board"` → "Designate a different generation preset…" and `"band"` → "No generation preset is designated, so the band preset ran — designate one…" | yes — `exitClause` collapsed fails test 14 |
| Item 4 — a test per behaviour, asserting what the card says and what the RPC refuses, not a source regex | assertions are on comment text, refusal shapes and stored state; no source pin was added | yes (§3) |

## 7. Phase 5 — final checklist

- [x] E2E/browser testing — **not applicable and declared**: no harness for a dialog with no flow; the rendered path is the sibling audit's evidence.
- [x] UI accessible — audited by the sibling task; two unnamed selects and the refusal tone recorded as follow-ups, not silently accepted.
- [x] Unit tests pass — first-hand, on b03acb86, including the full suite.
- [x] New tests red-proofed — six mutations recorded, one reproduced by me here.
- [x] Tests co-located — behaviour in `lib/` + node tests; `server.ts`/`app.tsx` regex pins were not used for the new behaviour.
- [x] Code review — manual, whole diff read; the subagent phase could not run and is declared, not claimed.
- [x] Reviewed against the user's stated intent, not the diff — the card's "not wanted" list is respected: no preset is created automatically, and nothing asks the host to widen `pi`; `pi` was recorded as unusable for the burst, not worked around.
- [x] No regressions — `npm test` and the impact subset green; the guard's negative cases (unreadable roster, non-designated `pi` preset) are pinned so the fix cannot over-refuse.
- [x] Documentation updated in the same commit — `FEATURES.md` carries both the verbatim host message (one line, 300-char cap) and the designation refusal, including "any other preset on pi stays legal".
- [x] AGENTS.md — no architecture change requiring it; the new `lib/` module follows the `inbox-events` precedent already documented.
- [ ] Panel refusal covered by a test — **open**, §5.2; belongs to execution.

## Hand-off

```
stage          : verification
description    : Verification. Run full test suite, code review, UI audit, browser testing.
status         : done
artifacts      : .stelow/2026-12-08/sw-card_lm4w5mi0/runs/exec_o7w8k3qu/verification/report.md
                 .stelow/2026-12-08/sw-card_lm4w5mi0/runs/exec_o7w8k3qu/verification/tests.json
                 .stelow/2026-12-08/sw-card_lm4w5mi0/runs/exec_o7w8k3qu/verification/ui-review.md
                 .stelow/2026-12-08/sw-card_lm4w5mi0/runs/exec_o7w8k3qu/verification/npm-test.log
next-candidate : done — verification is the last stage in this card's recorded order (triage → select → setup → context → shape → critique → gate → execution → verification). `bb stelow next` could not be consulted: it refuses from the checkout ("state.md is missing … a card worker cannot seed"), so the router decides.
gate           : none
rework-on      : execution (optional follow-up: panel refusal test, `setBandPreset` refusal, refusal tone/placement, select names — none blocks the card)
```
