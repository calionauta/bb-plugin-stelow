# Setup recon — the spawn refusal that names the wrong cause, and the preset that can never host a burst

Recon receipt: `context/recon-receipt.json` (method `cymbal`, nothing missing; all of
cymbal, ripwire, sem, ast-grep, xerj available). Facts below were read from this tree
or from the live host, never from the ticket's prose alone.

## Workspace — read this before branching

- `git status` clean. `HEAD` = `3ebb11e3` on **`fix/bucket-empty-state`**, which is
  `origin/master` (`91941e86`, release 0.106.1) **+ 3 bucket commits belonging to another
  thread**. `git log origin/master..HEAD` → `3ebb11e3`, `69a224bc`, `2553c67f`.
- None of the files in scope differ between `HEAD` and `origin/master`
  (`git diff HEAD origin/master -- server/title-burst.ts lib/title-outcome.mjs
  server/preset-handler-assignments.ts server/preset-handler-crud.ts server/drafting.ts`
  is empty), so the ticket's line numbers are valid here.
- **Cut a new branch from `origin/master`.** Branching from the current checkout drags
  three unrelated `fix:`/`feat:` bucket commits into this ticket's PR — which is also how a
  `feat:` ships as a patch under a `fix:` subject (`AGENTS.md` · Releases).

## Files in scope, with budgets

| File | Lines | Budget pressure |
|---|---|---|
| `server/title-burst.ts` | 203 | owns `runAttempt`/`record`/`runBurst`; the swallow is here |
| `lib/title-outcome.mjs` | 131 | pure taxonomy + the comment text |
| `lib/title-outcome.d.mts` | 55 | hand-written declarations (`no allowJs`) — a new context field needs this edited too |
| `server/preset-handler-assignments.ts` | 178 | `assignGenerationPreset` → `designate` → `assignSingleton` |
| `server/preset-handler-crud.ts` | 249 | **the precedent** for a provider-capability refusal (`readProviderRoster`, `assertProviderHonoursReasoningLevel`) |
| `server/drafting.ts` | 358 | **hard 400-line budget already in the module docstring — do not grow it** |
| `server/platform-rpc-contract.ts` | — | `assignGenerationPreset` output is `{ ok: boolean, error: string \| null }` |
| `components/settings/preset-manager-band-routing.tsx` | 361 | the only writer of the generation designation |

## The message actually dies here

1. `server/drafting.ts:289-302` `spawnTitle` → `deps.spawnDisposable(…, "card-title")`.
2. `server/runtime/disposable-spawn.ts:22` `assertDisposableSpawn` throws **before** the SDK
   call on `permissionMode === "full"`; otherwise `spawnThread` throws the host's own
   `HTTP 400: Provider pi only supports full permission mode.`
3. `server/title-burst.ts:81-83` — `catch { return { outcome: "spawn_failed", name: null } }`
   throws the message away. Nothing downstream can recover it.
4. `server/title-burst.ts:63` `context` = `{ presetName, presetSource, retried }` — no slot
   for a cause string; `record(...)` at `:186` and `:196` passes only that context.
5. `lib/title-outcome.mjs:114` — the comment reads
   `Title burst did not start on the <preset> preset — the spawn was refused. No retry
   applies to this cause. Rename inline from the card header if you want a name now.`
   → names a **preset** for a **provider** refusal. This is the hour that was lost.

Why the message cannot land in the taxonomy: `classifyTitleOutcome` is a closed
11-value set, and `tests/title-outcome.test.mjs:22` pins `TITLE_OUTCOMES.length === 11`
plus a reachability check over every value (`:58`). The cause string must ride in the
**comment context**, not as a 12th outcome.

No existing test pins the `spawn_failed` sentence — `tests/title-behaviour.test.mjs` and
`tests/title-path.test.mjs` assert comment *counts* and *which* card, never the wording.
So the wording can change; the new test must assert the message the card receives.

## Item 3 — the SDK has no tool allowlist (this is the answer, verified)

`BbPluginApi["sdk"]["threads"]["spawn"]` takes `CreateThreadRequest`
(`node_modules/@get-bb/plugin-sdk/bundled-types/bb-plugin-sdk.d.ts:11717-12048`). The
complete key set is: `environment`, `executionInputSources`, `input`, `lifecycleOwnerThreadId`,
`model`, `origin`, `originKind`, `originPluginId`, `parentThreadId`, `permissionMode`,
`pluginMetadata`, `pluginSubmission`, `projectId`, `providerId`, `reasoningLevel`,
`sectionId`, `sendAt`, `serviceTier`, `sourceSeqEnd`, `sourceThreadId`, `startedOnBehalfOf`,
`title`, `visibility`, `agentContextSeed`.

**No `tools`, no `allowedTools`, no `disallowedTools`, no `providerOptions`.** `disallowedTools`
does exist in the SDK — but in a *provider/environment declaration* object (beside
`contributedEnv`, `dynamicTools`, `providerOptions`), not on a thread spawn, and a plugin
here cannot declare a provider. `pluginMetadata`/`pluginSubmission` are plugin bookkeeping
JsonValues, not argv for the provider CLI.

So `pi --tools read,ls -p "…"` is a real lever the **host's pi provider** owns, and this
plugin cannot reach it. Item 3's disposition is therefore: *not exposed → say so on the
card and leave (2) as the answer*. Widening `pi` is explicitly out of scope.

## Item 2 — the capability the guard needs already exists on the roster

`bb.sdk.providers.list()` → `ProviderInfo[]`, and `ProviderInfo.capabilities.permissionModes`
is typed `("accept-edits" | "auto" | "full")[]` (`providerInfoSchema`, `bb-plugin-sdk.d.ts:4044-4055`;
the client already consumes the same field — `bb provider list --json` prints it).

Live roster, this host, read just now (`bb provider list --json`):

| provider | permissionModes | can host a disposable |
|---|---|---|
| `pi` | `full` | **no** |
| `acp-opencode` | `accept-edits`, `full` | yes |
| `acp-pi-acp` | `accept-edits`, `full` | yes |
| `acp-grok` | `accept-edits`, `full` | yes |
| `acp-antigravity` | `accept-edits`, `full` | yes |
| `codex` | `accept-edits`, `auto`, `full` | yes |
| `claude-code` | `accept-edits`, `auto`, `full` | yes |

`assertDisposableSpawn` (`lib/delegation-map.mjs:76`) forbids `full`, and `executionArgs`
(`server/drafting.ts:102-108`) coerces `full → accept-edits`. So the disposable-safe test is
**`permissionModes` contains `accept-edits` or `auto`** — 6 of 7 providers pass, `pi` is the
only one that cannot. Source of the declaration: `provider-pi/dist/server.js` declares
`permissionModes:["full"]`; `provider-acp`, `provider-codex`, `provider-claude-code` declare
the wider sets — the declaration is honest, and the ticket's root cause holds.

The provider is stored per preset row as `presets.provider_id`; the guard reads it through
`accessors.getPresetById(presetId).provider_id` inside `assignSingleton`
(`server/preset-handler-assignments.ts:138-153`), which is where a refusal already lives
(`deps.errors.presetNotFound`).

## The precedent to copy — do not invent a new shape

Reasoning levels already solved exactly this problem, one capability over:

- `lib/preset-reasoning-level.mjs` — pure: `declaredProviderLevels(roster, providerId)`,
  `ladderIncludes`, `unsupportedLevelMessage(providerId, level, declared)` →
  `Provider "pi" does not support reasoning level "ultra". It supports: none, low, …`.
  Sibling `.d.mts`. Unit tests in `tests/preset-reasoning-level.test.mjs` (379 lines).
- `server/preset-handler-crud.ts:35-45` `readProviderRoster(deps)` — reads
  `deps.bb.sdk.providers.list()` **inside** the try, maps `{id, reasoningLevels}`, and
  returns `null` when the host cannot be asked. `null` degrades every check to
  "unverified": an unreadable roster must never make a settings write impossible.
- `server/preset-handler-crud.ts:154-163` `assertProviderHonoursReasoningLevel` — throws on
  a declared-but-missing capability, silently allows when the roster is unreadable.
- `server/preset-handler-crud.ts:177+` the preset list carries `levelSupported` per row so
  the panel renders "the write boundary would have refused this" as a visible fact.
- Wiring-level test: `tests/preset-reasoning-level-support.test.mjs` drives the real server
  with a fake `bb.sdk.providers.list()`. **Its `ROSTER` stub (`tests/server-presets.test.mjs:16-25`)
  carries only `{id, reasoningLevels}` — no `capabilities`.** Any new guard read must extend
  that stub, or the guard silently degrades to "unverified" in every existing test and the
  refusal is never exercised.

## Traps a plan must answer

1. **Nothing displays `result.error`.** `assignGenerationPreset` returns
   `{ ok: false, error }` on refusal — the RPC **resolves**, it does not reject — and
   `components/settings/preset-manager-band-routing.tsx:248-276` only has
   `.catch(() => onMessage("Failed to set generation preset."))`. It never reads `result.ok`
   or `result.error` (verified: no `.ok`/`.error` read anywhere in
   `components/settings/preset-manager*.tsx`). A named, actionable refusal would be **dropped
   on the floor** by the only writer of the designation. Either the panel reads
   `result.error`, or the ticket's "refused with an error naming a provider that works" is
   true only at the RPC and invisible to the person who caused it.
2. **The FK cascade is host-dependent, and silent either way.** `generation_preset.preset_id`
   is `FOREIGN KEY … ON DELETE CASCADE` (`server/preset-migrations.ts:225-232`), but the repo
   never runs `PRAGMA foreign_keys = ON` (no occurrence anywhere in `server/`/`lib/`), and
   better-sqlite3 defaults it **off**. So on a host with FKs off, deleting the designated
   preset leaves a **dangling** row instead; `getPresetById` then answers null and
   `resolveGenerationPreset` (`server/drafting.ts:120-136`) quietly falls back to the band
   preset with `source: "band"`. `deletePreset` refuses only built-in, board default and
   *card* assignments — `countCardAssignments` reads `card_presets` only, so singleton
   designations are never counted. Any test of this must set the pragma explicitly or it
   tests nothing.
3. **"No designated preset" is currently a working fallback, not an error.** Unset →
   `resolveDraftPreset({boardDefault: null, bandFallback})` → `source: "band"` → the comment
   says `on the <band> preset (generation preset unset)`, and the burst usually **succeeds**.
   The ticket's "same named, actionable message for both states" therefore has to hang off
   the *failure* path (spawn refused / unusable provider), not off the mere absence — a
   fallback that works must not start refusing.
4. **`server/drafting.ts` is at 358/400 lines** with the budget stated in its own docstring.
   The message capture belongs in `title-burst.ts` + `lib/title-outcome.mjs`; anything that
   needs a new line in `drafting.ts` has to earn it by extracting.
5. **Two spawn sites, pinned.** `tests/title-path.test.mjs:171-173` counts literal
   `spawnDisposable(` calls in `drafting.ts` at exactly 2, and `tests/delegation-map.test.mjs`
   pins the delegation registry topology (a spawn site without a `// delegation-site: <site>`
   marker fails). Adding a third spawn path — e.g. "retry the burst on a disposable-safe
   provider" — breaks both on purpose. Not asked for by the ticket.
6. **The draft path already does item 1's job** — `server/drafting.ts:270-274` returns
   `Draft spawn failed: ${message}.${permissionNote(params)}`. That is the register the card
   comment should match; the two must not diverge into two vocabularies.

## Invariants to preserve (stated in the code, must survive)

`server/title-burst.ts:1-17` — a human rename wins and leaves no record; exactly one record
per burst, never one per attempt; the retry fires only on a timeout; a comment and a publish
each keep their own try/catch so neither can be reported as a delivery failure.
`record()` (`:105-138`) re-reads the card and refuses to write to a deleted or archived card —
that guard stays ahead of any new message. `isRetryable` returns true only for `timed_out`,
so a `spawn_failed` with a captured message is still not retried.

Product rules that bind this ticket (`AGENTS.md` · State honesty): every user-facing wait
needs a live question behind it; every background operation leaves an openable record naming
outcome plus evidence; a disabled control is not a protection — **the refusal belongs at the
save boundary (the RPC handler) and must be asserted in a server test**, with a UI-side read
only as presentation. The refusal must name an exit (`AGENTS.md` · "A guard with no door is a
trap"): `pi` alone is not the answer, "one of these six providers" is.

## Test discipline for the change

- Behaviour first: drive `createTitleBurst` with a fake host whose `spawnTitle` throws the
  **real** host message (`HTTP 400: Provider pi only supports full permission mode.`) and
  assert the comment the card receives contains it verbatim
  (`tests/title-path.test.mjs`'s `burstFixture` already has the `spawnThrows` hook, and
  `tests/title-behaviour.test.mjs` has `spawnThrows`/`spawnThrowsAt` through the real
  `createDraftingServer`).
- Drive `createPresetServer` (`tests/server-presets.test.mjs` harness) with a roster whose
  `pi` declares `capabilities.permissionModes: ["full"]` and assert
  `assignGenerationPreset({presetId: <pi preset>})` → `{ ok: false, error: /accept-edits|acp-opencode/ }`,
  plus the positive case (`acp-opencode` preset assigns) and the degraded case (roster throws
  → the write still succeeds).
- **No regex pins over source** for either behaviour (`AGENTS.md` · Test value), and no test
  authored only by the agent that wrote the code.

## Commands

`npm run test:draft` (draft-burst, title-outcome, title-path, server-drafting) ·
`npm run test:presets` · `npm run test:bucket` (card-naming-start) · `npm run test:preset-ui` ·
`npm run typecheck` · `npm run lint` · `npm run quality:shape` · `npm run test:source-budgets` ·
`npm test` (CI gate). Reload after edits: `npm run build:reload`.

## Facts outside this ticket (recorded so the plan does not rediscover them)

- The generation preset write path also accepts a **reasoning level the provider never
  declared**, because `upsertPreset` validates at creation and the roster can change after.
  Not this ticket's behaviour; do not widen into it.
- `FEATURES.md` documents the delegated-work designations; a changed refusal message and a
  changed card comment both touch user-facing behaviour, so the same commit must update the
  prose that quotes them.
