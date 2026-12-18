# Server runtime architecture

The package entry `server.ts` is a composition root: it re-exports the canonical
RPC contract and default plugin from `server/plugin-runtime.ts`; capability code
must not import the entry. `server/plugin-runtime.ts` builds the runtime core
and the wiring layers and registers their handlers without owning feature
behaviour.

## Contract composition

`server/rpc-contract.ts` composes the public contract from:

- `card-rpc-contract.ts`, `card-detail-rpc-contract.ts`, and
  `cards-create-rpc-contract.ts` for card reads, writes, boards, and detail;
- `lifecycle-rpc-contract.ts` for card lifecycle, questions, and worker actions;
- `activity-rpc-contract.ts`, `inbox-contract.ts`, `artifact-review-rpc-contract.ts`,
  `project-releases-contract.ts`, and `platform-rpc-contract.ts` for support and
  side surfaces;
- `github-rpc-contract.ts`, `workspaces-recovery-contract.ts`, and the decision
  contract for their feature-local methods.

`composeRpcFragments` rejects duplicate method names; startup registers one
handler for every composed method through `bb.rpc.register`.

## Capability map

- `server/cards.ts`, `cards-create.ts`, `workers*.ts`, `presets.ts`,
  `drafting.ts`, and `runtime/` own card creation, workers, presets, and reads.
- `server/decision-*.ts` and `decisions/` own decision routing and judges.
- `server/github-*.ts`, `workspaces-recovery*.ts`, and `inbox.ts` own their
  feature tables and handlers.
- `server/runtime/composition.ts` assembles the shared dependencies and owns
  lifecycle, scheduler, skill visibility, RPC, CLI, and preview disposal.
- `server/runtime/lifecycle-startup.ts` runs core migrations and registers the
  plugin-update schedule.
- `server/runtime/thread-lifecycle.ts` maps thread events to live-card sync and
  the startup catch-up pass.
- `server/runtime/reconciler.ts` owns the 45-second live-card sync and inbox
  aging timer.
- `server/runtime/pending-questions.ts` projects host interactions and recovery
  questions into pending card questions.
- `server/runtime/card-preview.ts` adapts `lib/preview-runtime.mjs` to card
  workspace selection.
- `server/runtime/mentions.ts` registers board and file mention providers;
  `cli-registry.ts` and `cli-dispatch.ts` own the `stelow` CLI entry.
- Pure policy lives in `lib/`; server modules are host adapters and composition
  boundaries.

## Startup and registration order

`server/runtime/lifecycle-startup.ts` constructs the update checker and runs
`runPluginMigrations` before public contract registration. Composition then
builds storage, card, preset, inbox, worker, drafting, preview, platform, and
Research/Explore capability objects; registers thread lifecycle and the card
timer; constructs decision, GitHub, and publication capabilities; registers RPC,
CLI, mentions, and worker skill visibility.

Named background schedules are host-owned. Capability schedulers do not run
while their feature kill switch is disabled.

## Disposal and hot reload

- `preview.dispose()` stops preview processes and dev servers started by this
  plugin instance.
- `startReconciler` intervals are cleared.
- Worker retry and deferred-respawn timers are cancelled through
  `workers.dispose()`.
- Disposal never calls `threads.stop`; live worker threads survive hot reload.
  Startup sync resynchronises their cards.

`tests/plugin-startup.test.mjs` executes every registered disposer twice and
fails if disposal tries to stop a live thread. `tests/runtime-reconciler.test.mjs`
pins timer cleanup and closed-database behaviour.
