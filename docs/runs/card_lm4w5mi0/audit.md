# Audit — a naming burst that cannot spawn says why

**Card:** `sw-card_lm4w5mi0` · **Intent:** `bugfix` · **Review gates:** none (Auto)
**Date:** 2026-12-09 · **Checkout:** `/home/deploy/repos/bb-plugin-stelow` on `fix/title-burst-spawn-why`

## Acceptance criteria

The request asked for four outcomes: carry the thrown spawn message into the outcome and the card
comment; refuse a generation-preset designation whose provider can only run in `full`; use the
SDK's tool allowlist instead if it exists, or record that it does not; and test each behaviour.
It also required that "no designated preset" and "a designation that can never host" be answered
with the same named, actionable message rather than a bare refusal.

| # | Criterion | Verdict | Evidence |
|---|-----------|---------|----------|
| 1 | A refused spawn records the host's message verbatim on the card | met | `tests/title-path.test.mjs` — the real `HTTP 400: Provider pi only supports full permission mode.` reaches the comment; `tests/title-outcome.test.mjs` pins the exact sentence, the one-line collapse and the 300-char cap |
| 2 | A `pi`-only preset is refused as the generation preset, naming a provider that works | met | `tests/server-presets.test.mjs` — refusal for `pi`, success for `acp-opencode`, unreadable roster allowed, designated-preset edit closed, impossible case names no unavailable provider |
| 3 | The refusal is visible to the person who wrote the setting | met | `tests/preset-ui.test.mjs` renders `PresetManagerDelegatedWork` and drives the generation select with a resolved refusal; the message is shown and no refresh runs |
| 4 | A read-only tool allowlist is used if the SDK exposes one, otherwise the absence is recorded | met as recorded limitation | `CreateThreadRequest` in `node_modules/@get-bb/plugin-sdk/bundled-types/bb-plugin-sdk.d.ts` has no tool allowlist; `disallowedTools` appears only in the ACP bridge protocol, not in the public spawn request |
| 5 | Both designation states answer with the same vocabulary of action | met | `noDesignationClause` / `designatedPresetClause` in `lib/preset-provider-modes.mjs`; both are asserted by `tests/title-outcome.test.mjs` |
| 6 | `npm test` green | met | host-recorded `npm test`, exit 0 (see Tests) |

The configuration note is answered too: `generation_preset.preset_id` is `ON DELETE CASCADE`
(`server/preset-migrations.ts:225`), so deleting the preset removes the designation. The failure
path names that state ("No generation preset is designated, so the band preset ran — designate
one ...") in the same words as the refusal path, so an imported database or a fresh install is not
left with a cause and no door.

## Verification

Every load-bearing claim below was re-read at the audited commit, not inherited from the
verification report.

| Claim | Where |
|---|---|
| The thrown value is carried, not dropped | `server/title-burst.ts` `runAttempt` returns `reason`; `runBurst` keeps the reason of the attempt that decided the outcome |
| The comment normalises and bounds the reason | `lib/title-outcome.mjs` `reasonClause`, `REASON_MAX = 300` |
| Disposable support is decided in one shared module | `lib/preset-provider-modes.mjs`; server and panel import it |
| The designation RPC refuses on positive knowledge only | `server/preset-handler-assignments.ts` `refuseUndesignatableGeneration`; `null` from the roster allows the write |
| The preset edit path is closed for the one row that matters | `server/preset-handler-crud.ts` `refuseDeadGenerationDesignation` |
| The panel reads the resolved refusal | `components/settings/preset-manager-band-routing.tsx` via `assignmentRefusal` |
| Provider roster shape is real | `ProviderInfo` in the SDK: `available` plus `capabilities.permissionModes` |
| No tool allowlist on spawn | `CreateThreadRequest` keys: environment, executionInputSources, input, model, permissionMode, providerId, reasoningLevel, serviceTier, title, visibility, … — no tool list |
| The security scan is clean | `bb stelow scan --report` → `PASS scan clean (0 finding(s) below threshold)` |

The audit found no defect in the delivered behaviour. Three verification follow-ups were fixed in
`2443b6b5`: the sibling `setBandPreset` refusal is now read, all delegated and phase selects carry
accessible names, and a rendered test pins the panel path. Five remaining findings are documented
debt in `audits/execution-critique.md` with owners and expiry dates; none is an acceptance
criterion and none reopens the design.

## Tests

Host-run command and result, recorded at this Git root and HEAD:

- Command: `npm test`
- Result: exit 0 (PASS), recorded by the host in `verification_runs` as `verify_yt3274zr`
- Suite: full repository test suite, including the four touched suites (`title-outcome`,
  `title-path`, `server-presets`, `preset-ui`)
- Targeted re-runs during the audit: `npm run typecheck` clean, `npm run lint` ok (39 inherited
  findings, all recorded in the lint baseline), `npm run quality:shape` ok (12 changed owned files,
  no line over 160 chars, both ratcheted budgets respected)

`bb stelow verify-tasks` reported "No completed tasks to evidence — pending tasks are openly
pending, nothing to judge."

## Git evidence

- Branch: `fix/title-burst-spawn-why`
- Base: `91941e86` (`chore(master): release 0.106.1 (#569)`)
- Work commits: `b03acb86` (the behaviour) and `2443b6b5` (the three verification follow-ups)
- Git root: /home/deploy/repos/bb-plugin-stelow
- HEAD: 2443b6b5ea1b145d72280d9408841bd54b02df74
- Working tree: clean at the audited HEAD; nothing outside this checkout was written

## Execution context

The audit and the implementation were written to the checkout
`/home/deploy/repos/bb-plugin-stelow` (confirmed with `pwd` and `git rev-parse --show-toplevel`,
both `/home/deploy/repos/bb-plugin-stelow`). Every file touched by the work commits
(`server/`, `lib/`, `components/`, `tests/`, `FEATURES.md`, `scripts/source-debt.json`) lives under
that root. I did not write outside this checkout.
