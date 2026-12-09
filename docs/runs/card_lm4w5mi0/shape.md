---
name: a-naming-burst-that-cannot-spawn-says-why-and-the-
product_type: software
intent: bugfix
stage: shape
quality: production
appetite: Lean
exploration_count: 3
exploration_hybrid: true
review_mode: Auto
review_mode_source: setup
appetite_fit: fits
appetite_fit_detail: >-
  Five IN scopes, no new file if the pure capability helper joins the module that already owns
  "disposables read, never write" (`lib/delegation-map.mjs`), no dependency, no schema, no new
  RPC. Roughly 55 lines of production code across seven files (two of them hand-written
  `.d.mts`), plus two test files. This is an ESTIMATE and the estimation-bias rules apply: it
  stops fitting only if the work widens into a provider-capability probe, a repair migration, or
  a new per-row flag on the preset list (§8).
created_at: 2026-12-09
approved: false
assumptions_resolved:
  - core_flow: >-
    CONFIRMED by the card and by setup's measurement: a burst whose spawn throws records
    `spawn_failed` and the host's message is discarded at `server/title-burst.ts:81-82`. Applied
    as given.
  - target_user: >-
    CONFIRMED by the surface: one operator on a single host configuring agent presets, and the
    next reader of the card's trail (often the same person, an hour later). No auth, no per-user
    preferences anywhere in the plugin.
  - business_rules: >-
    INFERRED — nothing here is billable, invited or entitled. The rules that bind are the repo's
    own: a refusal must name an exit (`AGENTS.md` · "a guard with no door"), a disabled control is
    not a protection (so the refusal lives in the RPC handler and is asserted there), and a
    user-facing change updates `FEATURES.md` in the same commit.
  - risk_domain: >-
    INFERRED — the risk is not regulatory. It is a guard that reads a roster field the existing
    test stub does not carry, so the guard silently degrades to "unverified" in every test and the
    refusal is never exercised (§2.7).
  - tech_hints: >-
    INFERRED — the SDK's spawn request exposes no tool allowlist (§2.3, measured key set), so the
    card's item 3 resolves to "say so and leave item 2 as the answer". No mobile, no design work.
decision_reads: >
  runs/exec_wt80vp8j/recon/setup.md (repository recon, measured at 3ebb11e3) ·
  runs/exec_wt80vp8j/context/recon-receipt.json · server/title-burst.ts ·
  lib/title-outcome.mjs · lib/title-outcome.d.mts · server/drafting.ts ·
  lib/draft-burst.mjs · lib/delegation-map.mjs · server/runtime/disposable-spawn.ts ·
  server/preset-handler-assignments.ts · server/preset-handler-crud.ts ·
  server/preset-contracts.ts · server/preset-migrations.ts · server/platform-rpc-contract.ts ·
  lib/preset-reasoning-level.mjs · lib/preset-delete-refs.mjs ·
  components/settings/preset-manager-band-routing.tsx ·
  components/settings/preset-manager-delete-confirm.tsx ·
  tests/{title-outcome,title-path,title-behaviour,server-presets,preset-reasoning-level-support,
  delegation-map}.test.mjs · node_modules/@get-bb/plugin-sdk/bundled-types/bb-plugin-sdk.d.ts ·
  FEATURES.md · docs/audits/2026-10-23-card-smoke-record.md · scripts/check-source-budgets.mjs ·
  `bb provider list --json` on this host
---

# Shape — a refused burst says why, and the preset that can never host it is refused first

**Stage:** `shape`. Recipe `shape-recon`, task `shape-evidence`, `human_boundary: none`.
**Card:** `card_lm4w5mi0`, intent `bugfix`, quality `production`, appetite `Lean`.
**Workspace:** `/home/deploy/repos/bb-plugin-stelow`, branch
`fix/retry-unreachable-after-host-returns`, HEAD `31c7b011`, clean tree. Every number below was
read at that commit on 2026-12-09 unless it says "live".
**Inputs:** `runs/exec_wt80vp8j/recon/setup.md` (measured at `3ebb11e3`),
`runs/exec_wt80vp8j/context/recon-receipt.json` (`method: cymbal`, `missing: []`, all five
optional tools available), and this pass's own reads.

This document is evidence for shaping. It records where the message dies, what the fix touches,
what the SDK cannot do, and what nothing in the repo can prove. It proposes a shape; it does not
decide the product.

---

## Workspace — read before branching

- HEAD `31c7b011` is `origin/master` **`91941e86`** (`chore(master): release 0.106.1`) **+ two
  commits belonging to another thread**: `475dc774` (`fix: retry a run the host could not reach`)
  and `31c7b011` (`chore: patch the two advisories the security gate reads`). `git diff --stat
  91941e86 HEAD` touches only `lib/retry-decision*`, `lib/transient-run-retry*`,
  `server/execution-*`, `tests/run-silence-retry.test.mjs`, `tests/transient-run-retry.test.mjs`,
  `FEATURES.md`, `package.json`.
- **No in-scope file differs from `origin/master`** — `git diff HEAD 91941e86 -- server/title-burst.ts
  lib/title-outcome.mjs lib/title-outcome.d.mts server/preset-handler-assignments.ts
  server/preset-handler-crud.ts server/drafting.ts components/settings/preset-manager-band-routing.tsx`
  is empty. So the ticket's line numbers hold here, and setup's measurements at `3ebb11e3` hold
  too (setup verified the same thing one branch earlier).
- **Cut a new branch from `origin/master`.** Branching here drags two unrelated commits into this
  ticket's PR — the same failure mode `AGENTS.md` · Releases names. The local `origin/master` ref
  was not re-fetched by this pass; re-fetch before branching.

---

## 0. Intent classification (first, per the card)

**`bugfix`, unchanged.** One operator-visible defect in a shipped surface (two faces of one
defect: a comment that names the wrong cause, and a settings write that guarantees that cause).
Neither face needs a new capability, a new surface, or a schema change.

The temptation to reclassify is worth refusing explicitly: "refuse a preset that can never host a
burst" sounds like a feature (a capability model). It is not — the capability is already declared
by the host (`ProviderInfo.capabilities.permissionModes`, §2.4), the refusal precedent already
exists one capability over (`assertProviderHonoursReasoningLevel`, §2.4), and the sentence the
card must say is already the house register (`Draft spawn failed: <message>.`, §2.1).

---

## 1. What setup measured, and what this pass adds

Setup's four root-cause claims were re-measured at `31c7b011` and all hold. Four additions change
how the fix should be written:

| # | Setup said | Measured at `31c7b011` / this pass | Effect on the shape |
|---|---|---|---|
| 1 | the swallow is at `title-burst.ts:81-83` | `:81` `} catch {`, `:82` `return { outcome: "spawn_failed", name: null };` — the message is not read, and `runAttempt`'s return type has no slot for it | the capture needs a third field on `runAttempt`'s return, not a new taxonomy value (§2.1) |
| 2 | the SDK has no tool allowlist | 23 top-level keys of `createThreadRequestSchema`, enumerated in §2.3; `permissionMode` accepts `"workspace-write"` but transforms back into the same three | item 3 is answered, not deferred: say so on the card |
| 3 | the roster carries `capabilities.permissionModes` | live: `pi` → `["full"]`; six others advertise `accept-edits` (§2.4) | the guard reads a field the crud module already fetches but **drops** (`readProviderRoster` maps `{id, reasoningLevels}` only, `preset-handler-crud.ts:35-38`) |
| 4 | the designation is host state that can vanish | `deletePreset` counts `card_presets` only, so a singleton designation is never counted as "in use" (`preset-handler-crud.ts:84-87`); the delete dialog *does* name it (`describePresetDeleteImpact`, `lib/preset-delete-refs.mjs:23-35`) | the guard must answer "no designation" as a normal state, and the delete path already gives the reader a warning — nothing to add there |

Two facts setup did not record:

- **The unset case is not hypothetical: it is in this repo's own record.** `docs/audits/2026-10-23-card-smoke-record.md:91`
  quotes a real card comment, verbatim: *"Title burst did not start on the Default (generation
  preset unset) preset — the spawn was refused."* The band/default fallback was a `pi`-class
  preset that day, so item 1 is not made redundant by item 2 — the designation guard cannot reach
  the fallback (§2.5).
- **No test pins the sentence.** `rg "did not start" tests/` → nothing. The only occurrences of the
  wording are `lib/title-outcome.mjs:114` and that dated audit record. The wording is free to
  change; the new test must be the thing that holds it.

---

## 2. Measurement record — executed at `31c7b011`, 2026-12-09

### 2.1 The message dies in four steps, and the fourth is where it becomes unreadable

1. `server/drafting.ts:284-299` `spawnTitle` → `deps.spawnDisposable({ …executionArgs(params)… }, "card-title")`.
2. `server/drafting.ts:102-108` `executionArgs` coerces `permissionMode: full → accept-edits`
   (`:107`). So `assertDisposableSpawn`'s own `full` refusal (`lib/delegation-map.mjs:81`) is
   **not** what fires here — the SDK call is reached.
3. `server/runtime/disposable-spawn.ts:22` `assertDisposableSpawn` passes, then `spawnThread`
   throws the host's own `HTTP 400: Provider pi only supports full permission mode.`
4. `server/title-burst.ts:81-82` discards it. `runAttempt` returns `{ outcome, name }` only; the
   caller's `context` (`:167`) carries `{ presetName, presetSource, retried }` and nothing else;
   `record(...)` at `:197` and `:201` passes only that. `lib/title-outcome.mjs:114` then prints a
   sentence about a **preset** for a cause that was a **provider**.

The register the card comment should match already exists one function away:
`server/drafting.ts:269` — `` `Draft spawn failed: ${message}.${permissionNote(params)}` `` where
`message` is `error instanceof Error ? error.message : "unknown error"`. Two vocabularies for the
same event would be a second source of truth.

**Why the message must not become a taxonomy value:** `classifyTitleOutcome` is a closed
11-value set (`lib/title-outcome.mjs:20-33`), pinned by `tests/title-outcome.test.mjs:22-36`
(exact list) and `:37-60` (every value reachable). The free text rides in the **comment context**,
where `titleOutcomeComment` already takes `{ presetName, presetSource, retried }`
(`lib/title-outcome.mjs:109`), typed by `CommentContext` in `lib/title-outcome.d.mts:46-50` —
which must be edited too, because `tsconfig` sets no `allowJs`.

**An attempt boundary the capture must respect:** `spawn_failed` is not retryable
(`lib/title-outcome.mjs:129-131`), but a **timeout is** — and the retry's own outcome overwrites
the first (`server/title-burst.ts:186-193`). A retry whose spawn throws produces `spawn_failed`
with a reason that belongs to attempt two. The message must travel with the attempt that produced
it, or the card quotes a cause from a call that never happened (§4, D1).

### 2.2 What the card actually says today

```
Title burst did not start on the <preset> preset — the spawn was refused. No retry applies to
this cause. Rename inline from the card header if you want a name now.
```

with `<preset>` rendered as `Generation` or `Generation (generation preset unset)`
(`presetClause`, `lib/title-outcome.mjs:97-100`). Everything except the cause is already right:
it names the preset that ran, the retry rule, and one next move. The defect is a single missing
clause after `refused:` — and the missing exit, because "rename inline" is not the fix for a
provider that can never host a burst (`AGENTS.md` · "a guard with no door is a trap").

### 2.3 Item 3, verified: the SDK spawn exposes no tool allowlist

`CreateThreadRequest` = `z.infer<typeof createThreadRequestSchema>`
(`bb-plugin-sdk.d.ts:11717-11920`). The complete top-level key set, printed from that schema:

```
environment · executionInputSources · input · lifecycleOwnerThreadId · model · origin ·
originKind · originPluginId · parentThreadId · permissionMode · pluginMetadata ·
pluginSubmission · projectId · providerId · reasoningLevel · sectionId · sendAt · serviceTier ·
sourceSeqEnd · sourceThreadId · startedOnBehalfOf · title · visibility · agentContextSeed
```

No `tools`, no `allowedTools`, no `disallowedTools`, no `providerOptions`. `disallowedTools` does
exist in the SDK — at `:6023`, `:6184`, `:6745`, `:6964`, inside **provider/environment
declaration** schemas, which a plugin here cannot contribute. `permissionMode` is a pipe over
`accept-edits | auto | full | workspace-write` that transforms `workspace-write` back into the
three (`:11877`) — a naming alias, not a tool filter.

So `pi --tools read,ls -p "…"` is a real lever the **host's pi provider** owns; this plugin cannot
reach it from a spawn. **Item 3's disposition is therefore: not exposed → say so on the card, and
leave item 2 as the answer.** Widening `pi` is explicitly out of scope, and there is no third
lever hiding in `pluginMetadata` (a `JsonValue` for plugin bookkeeping) or `agentContextSeed`
(input sources for a thread, not argv).

### 2.4 Item 2: the capability is already declared, and the refusal has a precedent to copy

`providerInfoSchema` types `capabilities.permissionModes` as
`("accept-edits" | "auto" | "full")[]` (`bb-plugin-sdk.d.ts:4044-4061`). Live on this host, read
now with `bb provider list --json`:

| provider | available | `capabilities.permissionModes` | can host a disposable |
|---|---|---|---|
| `pi` | true | `full` | **no** |
| `acp-opencode` | true | `accept-edits`, `full` | yes |
| `acp-pi-acp` | true | `accept-edits`, `full` | yes |
| `acp-grok` | true | `accept-edits`, `full` | yes |
| `acp-antigravity` | true | `accept-edits`, `full` | yes |
| `codex` | true | `accept-edits`, `auto`, `full` | yes |
| `claude-code` | true | `accept-edits`, `auto`, `full` | yes |

The disposable-safe predicate is therefore **"declares `accept-edits` or `auto`"**, because
`assertDisposableSpawn` forbids `full` (`lib/delegation-map.mjs:81`) and `executionArgs` coerces
`full → accept-edits` (`server/drafting.ts:107`). Six of seven pass; `pi` is the only one that
cannot, and its declaration is honest (pi never asks for approval).

The precedent is one capability over, and it is complete:

- `lib/preset-reasoning-level.mjs:74-114` — pure helpers over a plain roster:
  `declaredProviderLevels`, `ladderIncludes`, `isLevelDeclaredForProvider`,
  `unsupportedLevelMessage(providerId, level, declared)` →
  `Provider "pi" does not support reasoning level "ultra". It supports: none, low, …`.
- `server/preset-handler-crud.ts:28-45` `readProviderRoster` — reads
  `deps.bb.sdk.providers.list()` **inside** the try, returns `null` when the host cannot be asked,
  and maps **only** `{ id, reasoningLevels }` (`:35-38`). A capabilities read needs that map
  extended, not a second roster call.
- `server/preset-handler-crud.ts:154-163` `assertProviderHonoursReasoningLevel` — refuses only on
  **positive** knowledge (roster read OK, provider present, capability declared and missing);
  silently allows when the roster is unreadable. That is the degrade rule this guard must copy:
  an unreadable roster must never make a settings write impossible.
- `server/preset-handler-assignments.ts:134-148` `assignSingleton` is the single write point for
  all three role tables, reached through `designate` (`:129-133`), which publishes and refreshes
  only after `assignSingleton` returns no failure. The guard belongs **inside** `assignSingleton`
  (or beside it, keyed on the table) so a refusal publishes nothing and refreshes nothing —
  the ordering is already right, only the check is missing.
- `assignGenerationPreset` is `async` already (`:160-162`), so an `await`ed roster read needs no
  signature change at the RPC boundary; `designate` and `assignSingleton` must go async (or the
  read must be hoisted into the handler) — §3 H3.

One asymmetry worth stating: the guard is **generation-only**. `setBandPreset`
(`preset-handler-assignments.ts:69-86`) and `assignPreset` (card pin, `:92-107`) deliberately get
no such check, because a `pi` preset is the *correct* choice for a worker — pi's single permission
mode is what a full-autonomy worker wants. Only the disposable slot has a narrowed requirement.

### 2.5 The hole the designation guard cannot close — and why item 1 is not redundant

The title path resolves its preset as **generation designation → band preset**, with the card pin
excluded (`resolveGenerationPreset`, `server/drafting.ts:120-136`, `cardPin: null` at `:128`;
`resolveDraftPreset`, `lib/draft-burst.mjs:22-27`). The band fallback is whatever preset the human
created for that band, and nothing constrains its provider.

So after item 2 ships:

| state | what the guard does | what the burst does | what the card says |
|---|---|---|---|
| no designation, band preset is `acp-opencode` | n/a (unset is allowed) | succeeds | nothing |
| no designation, band preset is `pi` | n/a | **400** | the host's message, plus the exit → this is why item 1 is needed |
| designation is `pi` | refused at the write | never reached | nothing (the write was refused) |
| designation set, then deleted | cascade (FK) or dangling row (§2.6) | 400 again | the host's message again |
| designation is `acp-opencode` | allowed | succeeds | nothing |

Item 2 prevents one class of dead burst; item 1 is the safety net for every other class,
including a provider that later drops a permission mode. A shape that ships only one of them
leaves either the hour-long diagnosis or the dead settings write in place.

### 2.6 The two configurations that make the designation vanish

- `generation_preset.preset_id` is `FOREIGN KEY … ON DELETE CASCADE`
  (`server/preset-migrations.ts:225-232`), and `deletePreset` refuses only built-in, board-default
  and *card* assignments (`preset-handler-crud.ts:75-91`; `countCardAssignments` reads
  `card_presets` only, `:188-193`).
- The repo never runs `PRAGMA foreign_keys = ON`; better-sqlite3 defaults it **off**, so on this
  host a delete leaves a **dangling** row instead of cascading — `getPresetById` answers null and
  the burst silently falls back to the band preset (§2.5 row 4).
- A fresh install has no designation at all; the panel's empty option is a designed state, not an
  error: `emptyLabel="Use band preset"` (`components/settings/preset-manager-band-routing.tsx:316-321`).
- The delete dialog already names the consequence (`describePresetDeleteImpact`,
  `lib/preset-delete-refs.mjs:23-35`, test `tests/preset-delete-refs.test.mjs`), so the *human
  deleting it* is warned. What is unwarned is the *spawn that follows*.

Consequence for the shape: **absence must stay a working fallback.** A guard that starts refusing
"no designation" would break the default install and the documented cascade
(`FEATURES.md:2952-2964`, "board default, cascade board → band"). The card's "same named, actionable
message" requirement therefore applies to the **failure path** — the comment — where absence and
unusability must both end in a sentence that names the exit (§4).

### 2.7 What the tests hold, and the stub that would hide the guard

- `tests/title-outcome.test.mjs:22-36` — exactly eleven values. `:37-60` — every one reachable.
  Adding a twelfth is a reviewed change and not needed (§2.1).
- `tests/title-path.test.mjs:61` — the burst fixture's `spawnTitle` throws
  `new Error("spawn refused")`; `tests/title-behaviour.test.mjs:118` — `spawnDisposable` throws
  the same string, gated by `spawnThrows`/`spawnThrowsAt`, with `sink.comments` capturing bodies.
- **No test asserts the `spawn_failed` sentence** (§1). The behaviour test asserts comment
  *counts*, `tests/title-path.test.mjs` asserts *which* card.
- `tests/server-presets.test.mjs:16-22` — the roster stub carries `{ id, reasoningLevels }` and
  **no `capabilities`**. A guard reading `capabilities.permissionModes` sees `undefined` there and,
  if it copies the reasoning-level degrade rule, silently allows. Any new test must extend the
  stub, or it proves nothing about the refusal.
- `tests/server-presets.test.mjs:296` is the only place in the suite that calls
  `assignGenerationPreset` — the positive path. There is no refusal test to extend; there is one
  to write.
- `tests/delegation-map.test.mjs` pins the delegation registry topology (`// delegation-site:`
  markers, `:171-174` spawn-site counts in `tests/title-path.test.mjs`, and
  `tests/card-actions.test.mjs:96` pins the title spawn's literal shape
  `spawnDisposable({ …, "card-title" })` — additive changes only). Adding a pure helper to
  `lib/delegation-map.mjs` is additive; adding a **third spawn path** would break both on purpose
  and is out of scope.

### 2.8 The refusal is currently invisible to the one person who causes it

`assignGenerationPreset`'s output is `{ ok: boolean, error: string | null }`
(`server/platform-rpc-contract.ts:174-178`) — a refusal **resolves**, it does not reject.
`assignDelegatedPreset` (`components/settings/preset-manager-band-routing.tsx:244-276`) has a
`.catch(() => onMessage(DELEGATED_FAILURES[method]))` and **no `.ok`/`.error` read at all**
(`rg "\.ok" components/settings/preset-manager*.tsx` → 0). So today:

1. the refusal resolves → `.then` runs → `onChanged()` + `getGenerationPreset` re-reads the
   **unchanged** designation → the select snaps back;
2. no message is shown (the only message is the generic reject-path one at `:63-67`);
3. the operator sees a control that does not stick.

That is the trap `AGENTS.md` names: a refusal that exists only at the RPC and never reaches the
UI is a refusal the person cannot act on. `result.error` is the exit, and the panel must render
it. Precedent for a *visible* capability fact exists (`reasoningLevelSupported` per row,
`preset-handler-crud.ts:238-240`, rendered by `tests/preset-level-support-ui.test.mjs`), but
showing the fact before the write is a second surface — §3 H2.

### 2.9 Budgets and where the pure helper should live

| File | Lines | Ceiling |
|---|---|---|
| `server/title-burst.ts` | 203 | 400 (file), 50 (function) |
| `lib/title-outcome.mjs` | 131 | 400 |
| `lib/title-outcome.d.mts` | 55 | — |
| `lib/delegation-map.mjs` | 85 | 400; **already has** `delegation-map.d.mts` |
| `server/preset-handler-crud.ts` | 249 | 400 |
| `server/preset-handler-assignments.ts` | 178 | 400 |
| `server/drafting.ts` | 358 | 400, stated in its own docstring — **do not grow** |
| `components/settings/preset-manager-band-routing.tsx` | 361 | 400 |

`lib/` may not import `server/`, `components/` or the host (`.dependency-cruiser.cjs:23-28`
`lib-stays-host-neutral`), so the pure predicate and its message take a plain roster array,
exactly like `declaredProviderLevels`. The helper has two candidate homes (§6):

- **`lib/delegation-map.mjs`** — already owns "disposables read, never write" and the `full`
  refusal (`assertDisposableSpawn`, `:70-85`); its docstring opens "Pure guardrails for disposable
  spawns (no bb dependency, unit-tested)". Zero new files, one `.d.mts` edit.
- **a new `lib/preset-disposable-capability.mjs` + `.d.mts`** — mirrors
  `preset-reasoning-level.mjs` file-for-file (three files, one of them a new test).

### 2.10 The product record this changes

- `FEATURES.md:2952-2964` — "Delegated draft bursts … Tier G: disposable text-in/text-out on the
  generation preset (board default, cascade board → band …)". A changed designation rule and a
  changed card comment both touch this paragraph's truth.
- `FEATURES.md:3007` — prose about a past refusal ("a card whose creation burst was refused for
  want of a generation preset kept the description's first line…"). Still true, still worth
  reading, unaffected.
- `docs/audits/2026-10-23-card-smoke-record.md:91` — a **dated audit record** that quotes the old
  sentence. It is a record of what happened that day, not a live example, so it must **not** be
  rewritten; the new test is what keeps the *current* wording true. Stated so the next reader does
  not "fix" history.
- `tests/contract-truth-gate.test.mjs` (in `test:presets`) blocks `FEATURES.md` sentences that
  describe the pre-control product — so any added sentence must describe the shipped behaviour.

---

## 3. Hill chart

**Uphill — not settled here, on purpose:**

- **H1 (uphill) — how much the card says.** The minimum the card asks for is
  `the spawn was refused: <host message>`. The evidence says the reader also needs the exit
  ("designate a generation preset whose provider can host a read-only burst"), because the state
  that produced the refusal is otherwise unchanged (§2.5, `AGENTS.md` · no door). One sentence or
  two, and whether the exit appears only when `presetSource` is band/null (the state where the
  designation cannot help) or always. The recommendation is §4; it is a copy decision.
- **H2 (uphill) — whether the panel shows the fact *before* the write.** Reading
  `result.error` is required (otherwise the refusal is invisible, §2.8). Adding a per-row
  `disposableCapable` flag to `listPresets` so the picker can mark a `pi` preset would go further
  and has a precedent (`reasoningLevelSupported`) — but it is a new field on a shared payload, and
  the guard already refuses at the boundary. Recommended OUT for this card; the revisit trigger is
  a second operator hitting the same refusal.
- **H3 (uphill) — where the roster read happens.** `assignSingleton` is sync and shared by three
  tables; the guard needs an `await`. Either `designate`/`assignSingleton` become async (one
  signature change, three callers already async) or the check is hoisted into
  `assignGenerationPreset` before `designate` (no shared signature change, duplicated ordering
  risk if a fourth singleton appears). Technical, decided in planning; both keep the refusal
  before any write and any publish.

**Downhill — decided by evidence here:**

- **H4 (downhill) — item 3 is answered: no tool allowlist exists.** §2.3. Say so on the card; do
  not widen `pi`, do not add a spawn parameter the SDK would strip.
- **H5 (downhill) — the cause rides in the comment context, never in the taxonomy.** §2.1: the
  taxonomy is closed, pinned at eleven, and its reachability test would fail a twelfth anyway.
- **H6 (downhill) — the guard is generation-only.** §2.4: band and card-pin presets are the
  correct place for a `full`-only provider, because workers want autonomy.
- **H7 (downhill) — absence of a designation stays a working fallback.** §2.6, `FEATURES.md:2952-2964`.
  It is a designed state (`emptyLabel="Use band preset"`), not an error.
- **H8 (downhill) — no new RPC, no schema change, no migration.** The roster is readable inside
  the existing handler; the message is a string; the comment context is already an open record.
- **H9 (downhill) — the refusal message names providers from the roster at refusal time,** not a
  static list: the roster is what the host actually declares, and a hardcoded list drifts the day a
  provider is uninstalled. `unsupportedLevelMessage` is the shape to match.

---

## 4. Proposal

### Problem

A naming burst that cannot start tells its reader the wrong thing, and the settings screen lets a
human configure the one preset that can never start it.

1. **The host's reason is discarded.** `server/title-burst.ts:81-82` catches and returns
   `{ outcome: "spawn_failed", name: null }`. The message (`HTTP 400: Provider pi only supports
   full permission mode.`) exists, is the whole diagnosis, and is thrown away at the last possible
   moment. The card receives `Title burst did not start on the Generation preset — the spawn was
   refused.` — a sentence about a **preset** for a cause in the **provider** (§2.1, §2.2). The
   reader's next hour goes into re-deriving what the host already said.
2. **The write boundary stores a preset that guarantees that failure.**
   `assignGenerationPreset` (`server/preset-handler-assignments.ts:160-162`) stores whatever
   `presetId` it is given without consulting the provider roster, and `pi` declares only `full`
   (§2.4), while the disposable path forbids `full` and coerces to `accept-edits`
   (`lib/delegation-map.mjs:81`, `server/drafting.ts:107`). The result is a settings write whose
   only observable effect is a refused burst later.
3. **The refusal is invisible at the surface that writes it.** `assignDelegatedPreset` ignores
   `{ ok, error }` (§2.8), so even a correct refusal would resolve, refresh, and silently revert
   the select.

The three are one defect seen from three sides: *the operator is not told what the host told us*.

### Solution

**A. Capture the host's message and put it in the card's sentence.** `runAttempt` returns
`{ outcome, name, reason }`, where `reason` is
`error instanceof Error ? error.message : String(error)` — the same expression
`server/runtime/disposable-spawn.ts:26` and `server/drafting.ts:268` already use. `runBurst`
carries it in the `context` it already builds, per attempt, so a retry that throws reports the
retry's reason and not the first attempt's (§4 D1). `titleOutcomeComment` grows one optional
field, `reason`, and the `spawn_failed` line becomes:

```
Title burst did not start on the <preset> preset — the spawn was refused: <host message>.
No retry applies to this cause. <next move>
```

with `<next move>` staying `Rename inline from the card header if you want a name now.` — and,
when the preset came from the band fallback (`presetSource` `"band"`/null, i.e. no generation
preset is designated), one added sentence naming the real exit:

```
Designate a generation preset whose provider can host a read-only burst (accept-edits or auto) in
Settings → Presets; this one cannot.
```

That sentence is deliberately provider-agnostic: the comment has no roster, and naming
`acp-opencode` in a card comment would be a second, drifty source of truth. Naming providers is
the refusal's job (B), where the roster is in hand.

**B. Refuse a generation preset whose provider can never host a disposable.** A pure predicate +
message over a plain roster (H9 wording), and one read in the write path:

- `disposableSafeModes(roster, providerId)` → `"accept-edits" | "auto"` present? Three-valued in
  the reasoning-level sense: `true` / `false` / `null` (roster unreadable, provider absent, or
  `capabilities` missing → **unverified**, allowed).
- `refusedDisposableMessage(providerId, capableProviderIds)` →
  `Provider "pi" can only spawn with full permission, and a draft burst must spawn read-only. Pick a preset on one of: acp-opencode, codex, claude-code.`
  (ids from the roster, at refusal time.)
- `readProviderRoster` (`server/preset-handler-crud.ts:28-45`) passes `capabilities` through
  (one line) and is exported for the assignment module, so there is one roster read in the
  codebase, not two.
- `assignGenerationPreset` awaits the roster and returns `{ ok: false, error: refusedDisposableMessage(...) }`
  **before** `designate` writes, before `refreshReliable`, before `publish`. A refused write changes
  no row and publishes nothing — the existing ordering already does this once the check exists.

**C. Show the refusal.** `assignDelegatedPreset` reads `result` and routes
`result.ok === false` to `onMessage(result.error ?? DELEGATED_FAILURES[method])`, and does not
fire `onChanged` on a refusal. The select then stays where it was, and the reason appears beside
it. The generic reject-path message stays for a transport failure.

**D. Tests, one per behaviour, asserting what is said and what is refused.**

1. *The card carries the host's words.* Drive `createDraftingServer` (the
   `tests/title-behaviour.test.mjs` fixture) with `spawnDisposable` throwing
   `new Error("HTTP 400: Provider pi only supports full permission mode.")` and assert the single
   comment body **contains that string verbatim**, plus the preset name, plus the exit sentence
   when `getGenerationPresetId()` returns `null`. Assert the card's title is unchanged.
2. *The retry attempt's reason wins.* Status script `[24 × running, …]` so attempt one times out
   and attempt two throws; assert the comment quotes the second attempt's message and still says
   `after one retry`-free `spawn_failed` wording (i.e. one comment, one cause).
3. *The RPC refuses a `full`-only provider and names a working one.* Extend the
   `tests/server-presets.test.mjs` `ROSTER` stub with `capabilities.permissionModes`
   (`pi` → `["full"]`, `acp-opencode` → `["accept-edits","full"]`), then assert
   `assignGenerationPreset({ presetId: <pi preset> })` →
   `{ ok: false, error: /can only spawn with full permission/ }` **and** that the error contains
   `acp-opencode`; and `getGenerationPreset()` is still the previous value (nothing written).
4. *The same call succeeds for a disposable-safe provider, and degrades rather than blocking.*
   `acp-opencode` preset → `{ ok: true, error: null }` and the designation moves; roster read
   throwing, and a provider absent from the roster, both → `{ ok: true }` (unverified, allowed).
5. *The panel surfaces it.* `assignDelegatedPreset`'s path with a resolving `{ ok:false, error }`
   shows that error and does not call `onChanged` — the run-silence precedent
   (`tests/run-silence-retry.test.mjs`) is the shape to follow for driving a resolving RPC result.

Per `AGENTS.md` · Test value, each of these must fail if the behaviour is removed (delete the
`reason` field → test 1 goes red; delete the guard → tests 3 and 4 go red), and none of them may
be a regex over source.

**E. The record.** `FEATURES.md:2952-2964` gains the designation rule and the comment's new
clause, in the same commit as the code.

### Dangers (each with a measured trigger)

**D1 — the reason from the wrong attempt.** `spawn_failed` is unretryable, but `timed_out` is, and
the retry's outcome overwrites the first (`server/title-burst.ts:186-193`). Today's `context` is
built once before the first attempt (`:167`), so a naive `context.reason = message` written in
`runAttempt` would leak into a path that never threw. Trigger: a burst that times out and then
spawns into a 400. Mitigation: `reason` travels on the attempt result and is folded in where the
outcome is replaced.

**D2 — a guard that reads a field the stubs do not have.** `tests/server-presets.test.mjs:16-22`
carries no `capabilities`, so a guard that degrades on missing data passes every existing test
whether or not it works. Trigger: shipping a guard with no refusal test — it would look green and
do nothing. Mitigation: tests 3 and 4 above, plus the "delete the guard and watch it fail" check.

**D3 — "refused at the write" read as "burst cannot fail".** The designation guard cannot see the
band fallback (§2.5), and cannot stop a provider that drops a mode later. Trigger: the next
`pi`-default install, which is exactly the state the 2026-10-23 audit recorded. Mitigation: item A
ships in the same commit, and the acceptance names both states.

**D4 — a refusal that resolves is a refusal nobody sees.** Already measured (§2.8): the `.then`
branch runs and the select reverts with no message. Trigger: shipping B without C. Mitigation: C
is an acceptance criterion, not a nicety.

**D5 — a fixture that throws a placeholder string.** Both burst fixtures throw
`new Error("spawn refused")` (`tests/title-path.test.mjs:61`, `tests/title-behaviour.test.mjs:118`).
An assertion written against that text passes even if the code prints a hardcoded sentence.
Trigger: the obvious test. Mitigation: test 1 throws the host-shaped 400 string and asserts it
*verbatim*, which a hardcoded comment cannot satisfy.

**D6 — the message may be the plugin's own, not the host's.** If the args ever carried `full`
directly, `assertDisposableSpawn` (`lib/delegation-map.mjs:81`) throws first, and the captured
string would read *"Delegation site "card-title" must not spawn with full permission…"*. That is
still a true, actionable reason — but the comment must not be worded as "the host said". Trigger:
someone removes the `full → accept-edits` coercion in `drafting.ts`. Mitigation: the comment keeps
the neutral prefix `the spawn was refused:` and quotes whatever was thrown.

**D7 — the guard refuses the state that the default install is in.** "No designation" must not
become an error (§2.6). Trigger: adding the capability check to `readSingleton` or to the burst
itself. Mitigation: guard only the write, only for `presetId !== null`.

**D8 — budgets.** `preset-manager-band-routing.tsx` is at 361/400 (C is ~6 lines, fine);
`server/drafting.ts` at 358/400 must not gain a line (A lives in `title-burst.ts` +
`title-outcome.mjs`); functions stay under 50 lines (`assignDelegatedPreset` is ~30 today).

### Out of scope (stated, not implied)

- **Passing a tool allowlist to the spawn.** The SDK has no such field (§2.3). The alternative —
  asking the host to widen `pi`, or to accept `--tools` per spawn — is another repo's change and
  explicitly not wanted.
- **Creating a generation preset automatically** when none is designated, or auto-repointing it
  when a delete removes it.
- **Guarding band, tier or card-pin presets** against `full`-only providers: a worker wants
  exactly that mode (§2.4).
- **Repairing an already-unusable designation at startup** (a migration, a seeded designation, a
  new `unverified` flag).
- **Turning on `PRAGMA foreign_keys`** or changing the cascade (§2.6) — the delete dialog already
  names the loss.
- **Retrying the burst on another provider**, or spawning the burst without a preset.
- **Capturing a message for `internal_error`** (the outer catch at `:198`). Adjacent, same
  technique, not this card.
- **Rewriting the dated audit record** that quotes the old sentence (§2.10).

---

## 5. OUT/IN Scope Table

| IN scope | Outcome | Trade-off (what is sacrificed, and why) |
|---|---|---|
| 1. `runAttempt` returns the thrown message; `runBurst` folds it into the comment context; `CommentContext.reason` added in the `.d.mts` | The card says `the spawn was refused: HTTP 400: Provider pi only supports full permission mode.` — the diagnosis starts where the last one ended | The card comment grows by one clause and, in the unset case, one sentence. Cost: the comment is now two sentences longer than the strict "one line" the taxonomy's docstring describes; accepted because the missing clause is the whole cause of this card, and the exit is the door `AGENTS.md` requires. A second cost: `reason` is free text inside a record whose taxonomy is deliberately closed — contained by keeping it out of the classification |
| 2. Pure capability predicate + message, one roster read carrying `capabilities`, guard inside `assignGenerationPreset` | A designation that can never host a burst is refused at the write, naming providers that work | The roster is read on a settings write (`providers.list()` is an in-process read of loaded provider plugins, so cheap) and an unreadable roster means the write is allowed — the guard is a prevention, not a guarantee (§2.5). Accepted: refusing on an unreadable roster would make the settings form unusable during any host hiccup |
| 3. `assignDelegatedPreset` reads `result.ok`/`result.error` and shows it | The person who caused the refusal sees the reason and the exit, instead of a select that silently reverts | One more branch in a 361-line component; the generic `DELEGATED_FAILURES` copy stays for transport failures. Cost: two message sources on one control, distinguished only by whether the call resolved. Accepted because the alternative is a refusal that exists only in a log nobody opens |
| 4. Two behaviour tests for the comment (host message verbatim; the retry attempt's reason) and two for the refusal (pi refused with a named alternative + nothing written; safe provider allowed, unreadable roster allowed) plus one for the panel | Every acceptance clause has a test that fails when the behaviour is removed | New assertions in fixtures that today assert only counts and card identity. Cost: the preset roster stub must grow `capabilities`, touching tests other cards use. Accepted: without it the guard is untestable, and `AGENTS.md` · Test value forbids the regex-over-source substitute |
| 5. `FEATURES.md:2952-2964` — the designation rule and the comment's new clause | The product record matches what the card now says | Documentation work in the same commit; `tests/contract-truth-gate.test.mjs` already watches for stale sentences. Cost: none defensible |

| OUT scope | Why it is out | Revisit trigger |
|---|---|---|
| A tool allowlist on the spawn | The SDK exposes none (§2.3, measured key set); the lever belongs to the host's `pi` provider | The host adds a spawn-level tool filter |
| Widening `pi`'s declared permission modes | Not honest — pi genuinely never asks for approval — and not this repo's call | Never; the provider would have to gain an approval layer |
| Auto-creating or auto-repointing a generation preset | Config writes the human did not ask for; the card says "no presets created automatically" | An operator asks for a first-run default |
| A per-row `disposableCapable` flag on `listPresets` and in the picker | The guard at the write is the protection; a flag is presentation and a new field on a shared payload (precedent exists: `reasoningLevelSupported`) | A second operator hits the same refusal, or a design pass asks for it |
| Guarding band/tier/card-pin presets | A worker wants `full`; only the disposable slot is narrowed (§2.4) | A second disposable site lands on a band preset |
| Repairing existing unusable designations (migration) | No data loss, no wrong behaviour — only a burst that says why (§2.5). A migration would be scope with no user-visible outcome | A host reports repeated refusals with no way to notice |
| `PRAGMA foreign_keys` / cascade change | Different defect, already named in the delete dialog (§2.6) | Someone loses a designation silently and cannot explain it |
| Retrying the burst on another provider, or spawning without a preset | Adds a third spawn path and breaks two pins on purpose (§2.7); the retry rule is "timeout only" by design | The burst is expected to succeed rather than to be best-effort |
| `internal_error` message capture | Adjacent, same technique, not asked | The next hour lost to an unexplained `internal_error` |
| Rewriting the dated audit record | It is a record of a past run, not a live example (§2.10) | Never |

---

## 6. Alternatives considered

- **A. Reason in the comment context; guard at `assignGenerationPreset`; panel reads the error
  (recommended).** Three small changes on the three sides of one defect. Cost: three files'
  worth of surface for one bug, plus one `.d.mts` and one test-stub edit.
- **B. Add a twelfth outcome carrying the message (`spawn_failed_provider`).** Rejected: the
  taxonomy's whole value is aggregation ("free text would not aggregate"), the count is pinned at
  eleven by test, and the *cause* here is not a new kind of exit — it is the same exit with its
  evidence attached. A twelfth value would also mis-file a policy refusal like
  `assertDisposableSpawn`'s.
- **C. Put the message in the daemon log only, leaving the comment as-is.** Rejected: the ticket's
  acceptance is "a burst whose spawn throws records the host's message verbatim **on the card**",
  and `AGENTS.md` · State honesty requires a background operation to leave an openable record. A
  log line is not the surface the reader is on.
- **D. Refuse a `pi` preset at creation (`upsertPreset`) rather than at the generation
  designation.** Rejected: a `pi` preset is right for workers; refusing it at creation would
  remove the main use of the provider. The narrower rule is possible only because it is applied to
  the one slot that needs it.
- **E. Filter the picker's options client-side so a `pi` preset cannot be chosen for Generation.**
  Rejected as the *only* mechanism (it may still ship as presentation, OUT above): the RPC and the
  CLI reach the same handler, and `AGENTS.md` calls a UI-only refusal a promise either of them can
  break.
- **F. Put the pure helper in a new `lib/preset-disposable-capability.mjs`.** Defensible — it
  mirrors `preset-reasoning-level.mjs` file-for-file and gives the message its own 379-line-style
  test file. Rejected as the default because `lib/delegation-map.mjs` already owns this exact
  subject ("disposables read, never write", the `full` refusal, "pure guardrails … unit-tested"),
  and one module with two related rules beats two modules with one each. Cost of F: three files
  and a second `.d.mts` for ~20 lines of logic. **If the reviewer prefers the mirror, F is a
  clean swap** — the guard's call site does not change.
- **G. Carry the reason through `classifyTitleOutcome` as an input field.** Rejected: the
  classifier decides *which* exit, not *why*; a message field there would invite comparing
  messages to classify, which is exactly the free-text taxonomy this module refuses.

---

## 7. Unanswered questions (settled here, with the answer)

1. **Does the SDK expose a tool allowlist?** No. 23 top-level keys, none of them tools (§2.3).
   Item 3 is answered, not deferred.
2. **Should "no designation" refuse?** No. It is a designed, working fallback
   (`emptyLabel="Use band preset"`, `FEATURES.md:2952-2964`, §2.6). The same *message* requirement is
   satisfied on the failure path instead.
3. **Should the guard cover the band fallback?** No — a band preset legitimately hosts workers,
   and the title path's fallback cannot be distinguished from it at write time (§2.5).
4. **Can the card comment name providers?** No. The comment builder is pure and roster-free; a
   static list drifts, and a dynamic one would need the roster in the trail writer. The refusal
   names them (it has the roster); the comment names the exit.
5. **Does any test pin the current sentence?** No (`rg "did not start" tests/` → 0). Only a dated
   audit doc quotes it, which is history and stays (§2.10).
6. **Is `reason` free text in a closed taxonomy a contradiction?** No: it is attached to one
   outcome as evidence, never classified on. The taxonomy stays the countable axis (§2.1).
7. **Where does the guard's "unverified" state come from?** The same place the reasoning-level
   guard gets it: roster unreadable, provider absent, or `capabilities` missing → allow, and do
   not claim support (`preset-handler-crud.ts:154-163`).
8. **Does the refusal need to stop publishing?** Already satisfied if the check precedes
   `assignSingleton`'s write: `designate` publishes and refreshes only after it returns no failure
   (`preset-handler-assignments.ts:129-133`).

---

## 8. Rabbit holes (timeboxed, must not become scope)

- **Probing what a provider can *actually* do** (spawning a throwaway thread to test the mode).
  Expensive, side-effecting, and unnecessary: the host's declaration is the contract it enforces.
- **A "usable for a burst?" column in the preset list.** Precedent exists (`reasoningLevelSupported`),
  but it is a new payload field and a second truth. OUT; revisit on a second report.
- **Making the band fallback disposable-aware** — i.e. resolving a *different* preset for the
  title path when the band preset is `full`-only. That is a third spawn path and a second cascade;
  the card asks for a message, not a smarter resolver.
- **Repairing stale designations at startup** (a migration that clears an unusable `preset_id`).
  Silent config mutation, and it would hide the very state the card wants named.
- **Who wrote the pi-only preset?** Interesting (the preset manager offers every provider for
  every role), out of scope: the fix refuses the write rather than auditing past ones.

---

## 9. Definition of Done (Product)

- [ ] A burst whose spawn throws leaves a comment that contains the host's message verbatim, on
      the card, with the preset that ran and a next move.
- [ ] A card whose burst could not start because no generation preset is designated, or because
      the preset in use cannot host a read-only spawn, ends in the same comment shape — with a
      sentence naming the exit (designate a preset on a provider that can host a read-only burst).
- [ ] Designating a preset whose provider can only spawn `full` is refused, the reason names at
      least one provider that works, and nothing is written or published.
- [ ] The refusal is visible in Settings → Presets → Generation, and the select does not silently
      revert.
- [ ] Designating a disposable-safe preset, clearing the designation, and assigning while the host
      cannot answer all keep working.
- [ ] `FEATURES.md` describes the rule and the comment's new clause.
- [ ] `npm test` green.

## Acceptance Criteria

1. **Given** a generation preset on a provider that declares only `full`, **when** a card is
   created and its title burst throws, **then** the card receives exactly one comment whose body
   contains the thrown message verbatim (e.g. `HTTP 400: Provider pi only supports full permission
   mode.`), names the preset that ran, and still says the cause is not retried.
2. **Given** no generation preset designated and a band preset on a `full`-only provider, **when**
   the burst's spawn throws, **then** the comment contains the host's message **and** a sentence
   naming the fix (designate a preset on a provider that can host a read-only burst).
3. **Given** a burst that times out once and whose retry throws, **when** the record is written,
   **then** the comment quotes the retry attempt's message and there is exactly one comment.
4. **Given** a preset on provider `pi` (`permissionModes: ["full"]`), **when**
   `assignGenerationPreset` is called with it, **then** the result is `{ ok: false }`, the error
   contains `full permission` and at least one provider id that advertises `accept-edits`, and
   `getGenerationPreset` still returns the previous value.
5. **Given** a preset on `acp-opencode`, **when** it is designated as the generation preset,
   **then** `{ ok: true }` and the designation reads back.
6. **Given** the host cannot answer `providers.list()` (it throws), **when** a `pi` preset is
   designated, **then** the write succeeds — an unverifiable roster never blocks a settings write.
7. **Given** the panel's Generation select, **when** a refusal resolves from
   `assignGenerationPreset`, **then** the returned error text is shown to the operator and the
   selection is not reported as changed.
8. **Given** the whole suite, **when** the guard or the message capture is deleted, **then** at
   least one test goes red — no acceptance clause is asserted by a regex over source.
9. **Given** `FEATURES.md`, **when** the delegated-bursts section is read, **then** it states that
   the generation designation must name a provider that can host a read-only spawn, and quotes the
   comment's new clause.

---

## 10. `appetite_fit` — `fits` (Lean), as an estimate

| Check | Result |
|---|---|
| IN scopes | 5 |
| Files touched | `server/title-burst.ts` (~8 lines), `lib/title-outcome.mjs` (~3), `lib/title-outcome.d.mts` (1), `lib/delegation-map.mjs` (~20) + `lib/delegation-map.d.mts` (2), `server/preset-handler-crud.ts` (~3), `server/preset-handler-assignments.ts` (~12), `components/settings/preset-manager-band-routing.tsx` (~6), `FEATURES.md`, 2–3 test files |
| New files | 0 |
| New dependency / RPC / schema / migration | 0 / 0 / 0 / 0 |
| Hill decisions | 6 downhill (H4–H9), 3 uphill (H1 copy, H2 pre-write flag, H3 where the async read lands) |
| Highest-risk item | D2 — a guard that goes green because the stub cannot express the refusal |
| Lines of headroom | 39 in `band-routing.tsx`, 151 in `crud.ts`, 222 in `assignments.ts`, 197 in `title-burst.ts`, 269 in `title-outcome.mjs`; `drafting.ts` is not touched |

Nothing here is cut for seeming complex. The message capture is a third field on a return value
and one clause in a template; the guard is one pure predicate over data the server already fetches
and one `if` before a write; the visible refusal is one branch in a `.then`. The estimation-bias
rules apply — the model's instinct that "a capability check is a subsystem" is the bias being
corrected here.

**The named cut, if the human wants one:** scope 4's second pair (the retry-attempt reason test).
Dropping it saves one test and keeps the wrong-attempt bug (D1) undetected until it happens in
the wild. **That decision is the human's, not this document's.**

---

## 11. Evidence hygiene

- Every code fact carries `path:line`, read at `31c7b011` on 2026-12-09. No file in the repo was
  modified by this pass; `state.md`, gates and completion state were not touched.
- **Measured live for this pass:** the four-step message death path and the exact catch lines;
  `runAttempt`'s return shape and the comment context; `titleOutcomeComment`'s full wording; the
  `CommentContext` declaration; `executionArgs`' coercion line; `resolveGenerationPreset`'s
  `cardPin: null`; the draft path's error sentence; the delegation registry's `full` refusal; the
  whole `createThreadRequestSchema` key set and the `providerInfoSchema.capabilities` shape; the
  live provider roster (`bb provider list --json`, seven providers, `pi` = `["full"]`); the crud
  roster mapper; the reasoning-level precedent and its degrade rule; `assignSingleton`/`designate`
  ordering; the FK declaration and `deletePreset`'s counts; the panel's `.then`-only handler and
  its absence of `.ok` reads; the two burst fixtures' thrown strings; the roster stub in
  `tests/server-presets.test.mjs`; the pins in `tests/title-outcome.test.mjs`; the budgets;
  `FEATURES.md` and the dated audit record.
- **Derived, not executed:** the host's exact 400 string is taken from the card and from setup's
  live measurement, not re-triggered here — reproducing it would spawn a real thread on this
  board. The mechanism is independently confirmed by the roster (`pi` declares only `full`), the
  coercion (`full → accept-edits`), and the fact that `assertDisposableSpawn` therefore cannot be
  the thrower. The audit record at `docs/audits/2026-10-23-card-smoke-record.md:91` is an
  independent, dated observation of the same refusal.
- **Not run:** `npm test`, `typecheck`, `lint`, `quality:shape`, `test:draft`, `test:presets`,
  `test:preset-ui`. The shape stage does not execute code; the commands are named in
  `recon/setup.md`.
- **No fabrication:** no test output, no log line, no provider handshake is asserted. Where a
  claim is an inference — the UI's silent revert, the exact effect of a dangling FK row on this
  host — the text says "today" or names the measurement it rests on.
- **Reproducible greps** (repo root, `31c7b011`):

  ```
  sed -n '78,84p' server/title-burst.ts                    # the swallow, :81-82
  rg -n "spawn was refused" lib/title-outcome.mjs          # :114
  rg -c "did not start" tests/                             # 0
  rg -n "did not start" docs/ FEATURES.md                  # the dated audit only
  rg -n "cardPin: null" server/drafting.ts                 # :128
  rg -n "permissionModes" lib/preset-reasoning-level.mjs    # none: the capability read is new
  rg -n "reasoningLevels: provider.reasoningLevels" server/preset-handler-crud.ts   # :38
  rg -c "\.ok" components/settings/preset-manager*.tsx      # 0
  rg -n "ROSTER = \[" -A 6 tests/server-presets.test.mjs    # no capabilities
  bb provider list --json | jq -r '.[] | "\(.id) \(.capabilities.permissionModes)"'
  wc -l server/title-burst.ts lib/title-outcome.mjs server/preset-handler-crud.ts \
        server/preset-handler-assignments.ts components/settings/preset-manager-band-routing.tsx
  ```

---

```
stage          : shape
description    : One defect, three sides. (1) The host's reason dies at title-burst.ts:81-82:
                runAttempt returns { outcome, name } with no slot for the message, so the card says
                "the spawn was refused" and names a preset for a provider's refusal — the hour this
                card cost. Fix: a third field on the attempt result, folded into the comment
                context (title-outcome.mjs + .d.mts), so the card reads "the spawn was refused:
                HTTP 400: Provider pi only supports full permission mode.", plus the exit when the
                preset came from the band fallback, which is the state the 2026-10-23 audit
                recorded. The taxonomy stays closed at eleven and pinned. (2) assignGenerationPreset
                stores a pi preset without a word, and pi declares only full while the disposable
                path forbids full and coerces to accept-edits — a settings write that guarantees a
                dead burst. Fix: a pure predicate + message over the roster (permissionModes
                contains accept-edits or auto, unreadable = unverified = allowed), one roster read
                carrying capabilities, guard inside the generation write only; band and card-pin
                presets keep full, because a worker wants it. (3) The refusal resolves, and the
                panel never reads ok/error, so even a correct refusal would silently revert the
                select. Fix: read result.error and show it. Item 3 of the card (tool allowlist) is
                ANSWERED, not deferred: createThreadRequestSchema has 23 keys and no tools field,
                and permissionMode is a naming alias — say so on the card and leave the guard as
                the answer. No new file (delegation-map.mjs already owns "disposables read, never
                write"), no RPC, no schema, no migration. Five IN scopes; appetite_fit: fits.
status         : done
artifacts      : runs/exec_frnx9rgw/recon/shape.md
inputs         : runs/exec_wt80vp8j/recon/setup.md, runs/exec_wt80vp8j/context/recon-receipt.json,
                server/{title-burst,drafting,preset-handler-assignments,preset-handler-crud,
                preset-migrations,platform-rpc-contract}.ts, lib/{title-outcome.mjs,
                title-outcome.d.mts,delegation-map.mjs,preset-reasoning-level.mjs,
                preset-delete-refs.mjs,draft-burst.mjs},
                components/settings/preset-manager-band-routing.tsx,
                tests/{title-outcome,title-path,title-behaviour,server-presets}.test.mjs,
                node_modules/@get-bb/plugin-sdk/bundled-types/bb-plugin-sdk.d.ts, FEATURES.md,
                docs/audits/2026-10-23-card-smoke-record.md, bb provider list --json
next-candidate : critique
gate           : none
rework-on      : shape
```
