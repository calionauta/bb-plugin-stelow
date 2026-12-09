---
product_type: software
intent: bugfix
quality: production
review_mode: Auto
domains_detected: []
revision: 2
shape_evidence: runs/exec_frnx9rgw/recon/shape.md
recon_receipt: context/recon-receipt.json
critique: critiques/critique-report_v1.md (verdict needs-revision)
---

# The burst that cannot spawn says why; the preset that can never host one is refused

## Problem

Three defects share one sentence.

**1. The message dies with the exception.** `server/title-burst.ts:81-82` —
`} catch { return { outcome: "spawn_failed", name: null }; }`. The host's own
words are discarded, and the card is told something else
(`lib/title-outcome.mjs:114`):

> Title burst did not start on the `<preset>` preset — the spawn was refused.

That names a **preset** for a **provider** refusal. The real cause was
`HTTP 400: Provider pi only supports full permission mode.` — `pi` declares
`permissionModes: ["full"]`, `assertDisposableSpawn` (`lib/delegation-map.mjs:81`)
forbids `full`, and `executionArgs` (`server/drafting.ts:102-108`) coerces
`full → accept-edits`.

**2. There are two write paths to the same dead designation, not one.**

- `assignGenerationPreset` (`server/preset-handler-assignments.ts:161`, via
  `designate`) stores any existing preset, silently.
- `upsertPreset` (`server/preset-handler-crud.ts:215`) rewrites the provider of
  an existing row, guarded only by `assertProviderHonoursReasoningLevel`
  (`:154-163`) — reasoning levels, not permission modes. The editor sends the
  row's `id`, and Edit is offered for every preset, so editing the **currently
  designated** generation preset to `providerId: "pi"` leaves `generation_preset`
  untouched and reproduces exactly the state this card exists to prevent.

**3. Both roads end in a bare refusal, or in silence.** Two states produce it
and today neither is named:

- *no preset is designated* — a fresh install, an imported DB, or a deleted
  preset (`generation_preset.preset_id` is `FOREIGN KEY … ON DELETE CASCADE`,
  `server/preset-migrations.ts:225-232`, and the repo never enables
  `PRAGMA foreign_keys`, so a delete either cascades the designation away or
  leaves a dangling row `resolveGenerationPreset` skips for the band preset).
  A real burst failed this way in the wild:
  `docs/audits/2026-10-23-card-smoke-record.md:91` quotes the comment.
- *the preset that resolved can never host a disposable* — directly designated
  (`presetSource: "board"`), pre-existing, or band fallback.

And the refusal would be invisible even when it works:
`assignDelegatedPreset` (`components/settings/preset-manager-band-routing.tsx:244-276`)
never reads `.ok`/`.error`, and no settings panel does. A refusal that resolves
is a refusal nobody sees.

## Solution

### S1 — carry the thrown message into the outcome and the comment

`runAttempt` returns the cause with the attempt
(`{ outcome, name, reason }`; `reason` is normalised: single line, trimmed,
capped at **300 chars** keeping the leading diagnosis, and when the thrown value
yields an empty message the text reads `the host gave no message`). `runBurst`
folds the reason of the attempt that decided the outcome into the comment
context — so a timeout followed by a refused retry records the retry's message,
not the first attempt's.

`CommentContext` gains `reason` (and its hand-written sibling
`lib/title-outcome.d.mts:46-50`). The sentence keeps its shape and appends the
cause verbatim:

> Title burst did not start on the `<preset>` preset — the spawn was refused:
> `HTTP 400: Provider pi only supports full permission mode.` No retry applies
> to this cause. Rename inline from the card header if you want a name now.

The taxonomy stays closed at eleven values; the cause is evidence about a
`spawn_failed`, not a twelfth kind, and free text would not aggregate.
`isRetryable` is unchanged.

**The named exit is on every `spawn_failed`, not only on the band fallback** —
otherwise a legacy or freshly-upserted designation on `pi` would report the
cause with no door. Two variants, one shared vocabulary, and the referent is
always explicit:

- designation ran (`presetSource: "board"`):
  `Designate a different generation preset in Settings → Presets — its provider must offer accept-edits or auto, and this one does not.`
- band fallback ran (`"band"` / `null`):
  `No generation preset is designated, so the band preset ran. Designate one in Settings → Presets whose provider offers accept-edits or auto.`

### S2 — one shared vocabulary for "this provider cannot host a disposable"

New `lib/preset-provider-modes.mjs` (+ `.d.mts`, the convention every `lib/`
module follows), mirroring `lib/preset-reasoning-level.mjs` one capability over.
This is the shape's §6-F swap — **+2 files against the "new files 0" in
shape §10**, taken because the module owns a different question than
`lib/delegation-map.mjs` (which asks *which site may spawn*, not *which provider
can host one*) and because the sibling's structure is the one a reader already
knows:

- `DISPOSABLE_PERMISSION_MODES = ["accept-edits", "auto"]` — the modes
  `assertDisposableSpawn` accepts, from the roster's `capabilities.permissionModes`.
- `declaredPermissionModes(roster, providerId)` → `string[] | null`. `null`
  means *the host did not say*: absent provider, no `capabilities`, **or an
  empty array** — matching `declaredProviderLevels`, which collapses "declares
  nothing" to `null` (`lib/preset-reasoning-level.mjs:74-88`). Never collapsed
  into "unsupported".
- `canHostDisposable(roster, providerId)` → `true | false | null`.
- `undesignatableMessage(providerId, workingProviderIds)` — names the provider,
  says what a disposable needs, and names providers that work. Candidates are
  **filtered to `available: true`** (`providerInfoSchema.available`,
  `bb-plugin-sdk.d.ts:4046`) so the refusal never recommends an uninstalled
  provider.
- `noWorkingProviderMessage()` — the case where **no available provider declares
  a disposable-safe mode** (a fresh install with only `pi`): the burst is
  impossible rather than misconfigured, and the copy says so and names the
  action (install or enable a provider that offers `accept-edits`/`auto`):
  `No installed provider offers accept-edits or auto, so no card-title burst can start until one does. Install or enable one in Settings → Providers.`
- `noDesignationClause()` — the band-fallback sentence above, same vocabulary.

### S3 — refuse both writes that can produce the dead designation

`readProviderRoster` (`server/preset-handler-crud.ts:28-46`) already reads the
roster inside the try and degrades to `null` so no settings write is blocked by
an unreachable host. It is exported and extended to carry
`capabilities.permissionModes` and `available`;
`assertProviderHonoursReasoningLevel` (`:154-163`) is the refusal precedent,
including its degrade rule.

- `assignGenerationPreset` (and only it — `designate` is shared with review and
  reliable, which spawn nothing disposable) refuses when the roster says
  positively that the preset's provider cannot host a disposable.
- `upsertPreset` refuses **only when the row it rewrites is the currently
  designated generation preset** and the new provider cannot host a disposable
  (`accessors.n("generation_preset") === id`). A `pi` preset that is not the
  designation stays legal — a `pi` *worker* preset is legitimate, and shape
  alternative D rejected refusing those at creation.

Refusals reuse the RPC's existing `{ ok: false, error }` shape for the
assignment and the existing `throw new Error(...)` for the upsert; nothing new
in the contract.

### S4 — make the refusal visible, and testable

The decision is extracted into `lib/preset-assignment.mjs`, which
`tests/preset-ui.test.mjs` already imports (`:1-6`), as
`assignmentRefusal(result)` → `{ failed: boolean, message: string | null }`:
a resolved `{ ok: false, error }` yields `failed` with the error text, `ok`
yields no failure. `assignDelegatedPreset` then shows the message through
`onMessage` and does **not** fire `onChanged()`, so the select keeps showing the
stored designation. `lib/preset-assignment.d.mts` gains the declaration.

### S5 — the deliverables the critique found unowned

- **Wanted item 3.** The SDK has no tool allowlist
  (`createThreadRequestSchema`'s 23 keys, `bb-plugin-sdk.d.ts:11717-11920`; no
  `tools`/`allowedTools`/`disallowedTools`/`providerOptions`; `disallowedTools`
  exists only in provider *declaration* schemas, which a plugin cannot
  contribute). Producer: a **`Wanted item 3 — the answer`** section in
  `audit.md`, which the host registers as the card's audit artifact and publishes
  in the run bundle at `done`. Not parked in "out of scope" prose.
- **Blueprint.** A separate commit in the `/home/deploy/repos/stelow` checkout
  proposing the `lib/`-module and lifecycle-message rules this changes
  (AGENTS.md · Upstream blueprint). It is a deliverable of this card, tracked in
  the scope table, not a footnote.

## Acceptance criteria

1. A burst whose spawn throws records the host's message verbatim on the card —
   single line, capped at 300, and with a non-empty fallback when the thrown
   value carries no message. The fixture throws the host-shaped 400 string, not
   a placeholder.
2. A timeout followed by a refused retry records the **retry's** message.
3. Every `spawn_failed` comment names the configuration action: the "designate a
   different preset" sentence when the designation ran, the "none is designated"
   sentence when the band preset ran.
4. Assigning a generation preset whose provider declares only `full` is refused
   with an error naming at least one **available** provider that works, and
   nothing is written (the previous designation survives). With no available
   working provider, the refusal names the install/enable action instead.
5. Editing the currently designated generation preset to `full`-only is refused;
   editing any other preset to `full`-only still succeeds.
6. A preset on `acp-opencode` (or any provider declaring `accept-edits`/`auto`)
   assigns normally; a roster read that throws still allows both writes.
7. The panel surfaces a refusal instead of silently reverting the select.
8. `npm test` green, plus `typecheck`, `lint`, `quality:shape`.

## Scope Table

| id | scope | files | blockedBy |
|----|-------|-------|-----------|
| S1 | reason captured, normalised, threaded per attempt, rendered | `server/title-burst.ts`, `lib/title-outcome.mjs`, `lib/title-outcome.d.mts` | — |
| S2 | pure capability predicate + messages (incl. empty/available cases) | `lib/preset-provider-modes.mjs`, `lib/preset-provider-modes.d.mts` | — |
| S3 | roster carries modes+availability; generation assign **and** designated-preset upsert refuse | `server/preset-handler-crud.ts`, `server/preset-handler-assignments.ts` | S2 |
| S4 | refusal decision in `lib/`, panel shows it and skips `onChanged` | `lib/preset-assignment.mjs`, `lib/preset-assignment.d.mts`, `components/settings/preset-manager-band-routing.tsx` | — |
| S5 | tests: renderer + card message + RPC/upsert refusals + panel decision | `tests/title-outcome.test.mjs`, `tests/title-path.test.mjs` (or `title-behaviour`), `tests/server-presets.test.mjs`, `tests/preset-ui.test.mjs` | S1,S2,S3,S4 |
| S6 | prose: `FEATURES.md` guidance for the generation designation and the burst comment | `FEATURES.md` | S1,S3 |
| S7 | upstream blueprint proposal (separate commit, `/home/deploy/repos/stelow`) | that checkout | S1,S2,S3 |

## Out of scope

- **Widening `pi` / adding a tool allowlist.** The SDK's spawn request has no
  such key (verified in S5); `pi --tools read,ls -p` is a lever the host's `pi`
  provider owns. The answer is recorded on the card, not worked around.
- Creating a working preset automatically; auto-switching the designation to
  another provider.
- The FK pragma, the cascade, the dangling-row fallback: reported, not changed.
  A test that wants the cascade must enable the pragma first, or it proves
  nothing — so no such test is claimed.
- The reasoning-level gap on the same write path (validated at creation, roster
  can move later).
- `docs/audits/2026-10-23-card-smoke-record.md` keeps its dated quote: it is a
  historical record of what the code produced that day, not living documentation.
  `FEATURES.md` is the prose that must follow the new wording.

## Risks

- **D1** the reason must travel with its attempt, or a retry reports the wrong
  cause (acceptance 2 exists for exactly this).
- **D3** "refused at the write" is not "the burst cannot fail" — the band
  fallback stays a live hole, which is why S1 names it.
- **D5** a fixture throwing a placeholder would let a hardcoded comment pass.
- **D6** the thrown text can come from the plugin's own `assertDisposableSpawn`,
  so the comment says "the spawn was refused:" and never puts words in the
  host's mouth.
- Budgets: `server/drafting.ts` (358/400, stated in its docstring) untouched;
  `server/title-burst.ts` (203), `server/preset-handler-crud.ts` (249) and
  `server/preset-handler-assignments.ts` (178) each grow a few lines, with the
  reasoning in `lib/`.

## Alternatives

- **Where the pure helper lives.** `lib/delegation-map.mjs` (shape §2.9's
  recommendation, 0 new files) vs a new `lib/preset-provider-modes.mjs`
  (shape §6-F). Chosen: the new module, because `delegation-map` asks *which
  site may spawn* and this asks *which provider can host one* — different
  questions on the same subject, and the sibling it mirrors
  (`preset-reasoning-level.mjs`) is the structure a reader already knows.
  Cost: two declaration files.
- **Guard the assignment only, or both write paths.** Chosen: both, because
  editing the designated preset reaches the identical dead state.
- **A read-only tool allowlist for the burst** (which would make `pi` usable).
  Rejected by measurement, not preference: the SDK's spawn request carries no
  tool key.
- **Turn `spawn_failed` into two taxonomy values** (`spawn_refused_provider`).
  Rejected: the cause is evidence about a `spawn_failed`, and free text would
  not aggregate. The comment context carries it instead.

## Dangers

- **D1** the reason must travel with its attempt, or a retry reports the wrong
  cause (pinned by the refused-retry test).
- **D2** a roster stub without `capabilities` makes the guard look green
  whether or not it works — which is why the fixture declares modes.
- **D3** "refused at the write" is not "the burst cannot fail": a band preset on
  `pi` still fails, which is why the comment names it.
- **D4** a refusal that resolves is invisible without the panel read.
- **D5** a fixture throwing a placeholder lets a hardcoded comment pass.
- **D6** the thrown text can be the plugin's own guard, so the comment says
  "the spawn was refused:" and never claims the host said it.

## Unanswered questions

- Why the `pi` provider declares only `full`: honest by design (pi never asks
  for approval), out of this card's scope, and not something to widen here.
- Whether the refusal should also disappear presets that cannot host it from
  the generation select, rather than offering them and refusing the write.
  Deferred: the write boundary is the protection; a filtered list is polish.
- Whether the message slot should carry a tone (error vs success). Deferred as
  documented debt with a revisit trigger in `audit.md`: the shared editor slot
  renders both, and separating them is a wider change than this bugfix.
