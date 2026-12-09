---
product_type: software
intent: bugfix
quality: production
review_mode: Auto
domains_detected: []
shape_evidence: runs/exec_frnx9rgw/recon/shape.md
recon_receipt: context/recon-receipt.json
---

# The burst that cannot spawn says why; the preset that can never host one is refused

## Problem

Two defects share one sentence.

**1. The message dies with the exception.** `server/title-burst.ts:81-82` —
`} catch { return { outcome: "spawn_failed", name: null }; }`. The host's own
words are discarded, and the card is told something else entirely
(`lib/title-outcome.mjs:114`):

> Title burst did not start on the `<preset>` preset — the spawn was refused.

That sentence names a **preset** for a **provider** refusal. On this host the
real cause was `HTTP 400: Provider pi only supports full permission mode.` —
`pi` declares `permissionModes: ["full"]`, `assertDisposableSpawn`
(`lib/delegation-map.mjs:81`) forbids `full`, and `executionArgs`
(`server/drafting.ts:102-108`) coerces `full → accept-edits`. Diagnosing that
cost an hour, and every future reader of that comment pays it again.

**2. The setting that guarantees it can be saved.** `assignGenerationPreset`
(`server/preset-handler-assignments.ts:161`, via `designate`) stores any
existing preset. A generation preset on a provider that declares only `full`
can never spawn a burst — the designation is a trap with no door, written
without a word.

**3. Both roads end in the same bare refusal, or worse, silence.** Two states
produce it and today neither is named:

- *no preset is designated* — a fresh install, an imported DB, or a deleted
  preset (the `generation_preset.preset_id` foreign key is
  `ON DELETE CASCADE`, `server/preset-migrations.ts:225-232`, and the repo never
  enables `PRAGMA foreign_keys`, so a delete either cascades the designation
  away or leaves a dangling row that `resolveGenerationPreset` silently ignores
  in favour of the band preset) — a real burst failed this way in the wild
  (`docs/audits/2026-10-23-card-smoke-record.md:91` quotes the comment);
- *the designated (or band) preset's provider can never host a disposable*.

And the refusal (2) would be invisible even when it works: `assignDelegatedPreset`
(`components/settings/preset-manager-band-routing.tsx:244-276`) never reads
`.ok`/`.error`; no settings panel does. A refusal that resolves is a refusal
nobody sees, and a disabled control is not a protection.

## Solution

### S1 — carry the thrown message into the outcome and the comment

`runAttempt` returns the cause with the attempt
(`{ outcome, name, reason }`, `reason = error instanceof Error ? error.message :
String(error)` — the register `server/runtime/disposable-spawn.ts:26` and
`server/drafting.ts:268` already use). `runBurst` folds the reason of the
attempt that decided the outcome into the comment context, so a timeout followed
by a refused retry records the retry's message, not the first attempt's.

`CommentContext` gains `reason` (and its hand-written sibling
`lib/title-outcome.d.mts:46-50`). The sentence keeps its shape and appends the
cause verbatim:

> Title burst did not start on the `<preset>` preset — the spawn was refused:
> `HTTP 400: Provider pi only supports full permission mode.` No retry applies
> to this cause. Rename inline from the card header if you want a name now.

The taxonomy stays closed at eleven values: the cause is evidence about a
`spawn_failed`, not a twelfth kind of failure, and free text would not
aggregate. `isRetryable` is unchanged — a `spawn_failed` carrying a message is
still never retried.

When the preset that ran was the band fallback, one more sentence names the
exit, in the same words the RPC refusal uses (S3) — "no generation preset is
designated" is a *cause to report*, never a state to refuse: absence is
designed (`emptyLabel="Use band preset"`) and usually works.

### S2 — one shared vocabulary for "this provider cannot host a disposable"

New `lib/preset-provider-modes.mjs` (+ `.d.mts`, the convention every `lib/`
module follows), mirroring `lib/preset-reasoning-level.mjs` one capability over:

- `DISPOSABLE_PERMISSION_MODES = ["accept-edits", "auto"]` — the modes
  `assertDisposableSpawn` accepts, read from the host roster's
  `capabilities.permissionModes`.
- `declaredPermissionModes(roster, providerId)` → `string[] | null`; `null`
  means *the host did not say* (absent provider, no capabilities) and is never
  collapsed into "unsupported".
- `canHostDisposable(roster, providerId)` → `true | false | null`.
- `undesignatableMessage(providerId, workingProviderIds)` — names the provider,
  says what a disposable needs, and names providers that work.
- `noDesignationClause()` — the band-fallback sentence, same vocabulary, same
  named action (designate a generation preset on such a provider).

### S3 — refuse the designation that can never spawn

`server/preset-handler-crud.ts` already reads the roster inside a try and
degrades to `null` (`readProviderRoster`, `:35-46`) so no settings write is
blocked by an unreachable host. It is exported and extended to carry
`capabilities.permissionModes`; `assertProviderHonoursReasoningLevel`
(`:154-163`) is the refusal precedent, including its degrade rule.

`assignGenerationPreset` (and only it — `designate` is shared with review and
reliable, which spawn nothing disposable) refuses when the roster says
positively that the preset's provider cannot host a disposable. Refusal is
`{ ok: false, error }` — the RPC's existing shape, nothing new in the contract.

### S4 — make the refusal visible

`assignDelegatedPreset` reads `result.ok === false` and shows `result.error`
through the existing `onMessage`, without firing `onChanged()`, so the select
keeps showing the stored designation and the reader gets the reason and the
exit.

## Acceptance criteria

1. A burst whose spawn throws records the host's message verbatim on the card
   (the fixture throws the host-shaped 400 string, not a placeholder).
2. When a timeout is followed by a refused retry, the comment carries the
   retry's message.
3. Assigning a generation preset whose provider declares only `full` is refused
   with an error naming at least one provider that works, and nothing is
   written (the previous designation survives).
4. A preset on `acp-opencode` (or any provider declaring `accept-edits`/`auto`)
   assigns normally; a roster read that throws still allows the write.
5. The panel surfaces a refusal instead of silently reverting the select.
6. `npm test` green, plus `typecheck`, `lint`, `quality:shape`.

## Scope Table

| id | scope | files |
|----|-------|-------|
| S1 | reason captured, threaded per attempt, rendered | `server/title-burst.ts`, `lib/title-outcome.mjs`, `lib/title-outcome.d.mts` |
| S2 | pure capability predicate + messages | `lib/preset-provider-modes.mjs`, `lib/preset-provider-modes.d.mts` |
| S3 | roster carries modes; generation write refuses | `server/preset-handler-crud.ts`, `server/preset-handler-assignments.ts` |
| S4 | panel reads `result.error` | `components/settings/preset-manager-band-routing.tsx` |
| S5 | tests + prose | `tests/title-path.test.mjs` / `tests/title-behaviour.test.mjs`, `tests/server-presets.test.mjs`, `tests/preset-ui.test.mjs`, `FEATURES.md` |

## Out of scope

- **A tool allowlist for the burst.** The SDK's `CreateThreadRequest` has 23
  keys and no `tools`/`allowedTools`/`disallowedTools`/`providerOptions`
  (`bb-plugin-sdk.d.ts:11717-11920`); `disallowedTools` exists only in provider
  *declaration* schemas, which a plugin here cannot contribute. `pi --tools
  read,ls -p` is a lever the host's `pi` provider owns. So `pi` stays unusable
  as a generation provider and the card says so; widening `pi` is explicitly not
  asked for. Recorded on the card as the answer to wanted-item 3.
- Creating a working preset automatically; auto-switching the designation to
  another provider.
- The FK pragma, the cascade, and the dangling-row fallback: reported, not
  changed. Tested only where a test can be honest (a test that wants the
  cascade must enable the pragma first, or it proves nothing).
- The reasoning-level gap on the same write path (validated at creation, roster
  can move later).

## Risks

- **D1** the reason must travel with its attempt, or a retry's context reports
  the wrong cause.
- **D3** "refused at the write" is not "the burst cannot fail" — the band
  fallback stays a live hole, which is why S1 must still name it.
- **D5** a fixture throwing a placeholder would let a hardcoded comment pass:
  the test throws the real 400 sentence.
- **D6** the thrown text can come from the plugin's own
  `assertDisposableSpawn`, so the comment says "the spawn was refused:" and
  never puts words in the host's mouth.
- Budgets: `server/drafting.ts` (358/400, stated in its docstring) is not
  touched; `server/title-burst.ts` (203) and `server/preset-handler-assignments.ts`
  (178) each grow a few lines; the new lib module carries the reasoning.

## Alternatives

Superseded revision: see `plans/spec-product_v2.md` §Alternatives for the
alternatives that were weighed (helper home, one guard or two write paths, the
tool allowlist that the SDK does not expose).

## Dangers

Superseded revision: v2 §Dangers carries the six that survived the critique.
v1's risks were under-specified, which is part of why the critique asked for a
revision.

## Unanswered questions

Answered in v2: both designation states name their action, the impossible case
has copy, and the panel reads the resolved refusal.
