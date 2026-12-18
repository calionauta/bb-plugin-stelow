/**
 * The execution layer: one thread-state sync for the research and explore
 * tracks. Both tracks are worker threads; no native workflow run or
 * publication reconciler belongs to them.
 */
import { researchRoundSpawner } from "./research-round-wiring.js";
import { createResearchTrackSync } from "../research-track-sync.js";
import { readHostHold } from "../worker-hold.js";
import { registerRuntimeLifecycle } from "../composition.js";
import { shouldSyncThread } from "../thread-state-projection.js";
import { IDLE_ATTENTION_MS } from "../attention-window.js";
import type { RuntimeCore } from "../runtime-core.js";

export type ExecutionSurfaces = ReturnType<typeof createExecutionSurfaces>;

export function createExecutionSurfaces(deps: { core: RuntimeCore }) {
  return {
    ...buildThreadSync(deps.core),
  };
}

function buildThreadSync(core: RuntimeCore) {
  const trackSync = buildTrackSync(core);
  return {
    syncThreadState: async (cardId: string) => {
      const card = core.getCard(cardId);
      if (!shouldSyncThread(card)) return;
      if (card.kind === "research") {
        await trackSync.syncResearch(card);
        return;
      }
      await trackSync.syncExplore(card);
    },
  };
}

function buildTrackSync(core: RuntimeCore) {
  const { bb, db, now, getCard, updateCard, workers } = core;
  const runStrategyRound = researchRoundSpawner(core);
  return createResearchTrackSync({
    bb,
    db,
    now,
    getCard,
    updateCard,
    recordInboxEvent: core.recordInboxEvent,
    upsertPausedEvent: core.upsertPausedEvent,
    resolvePausedEvents: (cardId, at) =>
      core.resolveInboxEvents(cardId, at, ["paused"], "completed"),
    recordStageEvent: core.ledger.recordStageEvent,
    markThreadRunning: core.trackProjection.markThreadRunning,
    syncQuestions: core.questions.syncOpenQuestionInbox,
    readHold: (card) => Promise.resolve(
      card.worker_thread_id ? readHostHold(bb, card.worker_thread_id) : null,
    ),
    noteAgentOutput: core.trackProjection.noteAgentOutput,
    applyFailed: (cardId, threadId, error) =>
      workers.applyFailed(cardId, threadId, error),
    escalateIfStalled: core.claims.escalateIfStalled,
    researchReadiness: core.researchArtifacts.researchReadiness,
    exploreArtifact: core.researchArtifacts.exploreArtifact,
    runStrategyRound: (input) => runStrategyRound(input),
    idleAttentionMs: IDLE_ATTENTION_MS,
  });
}

/** Register the boot reconcile and the interval that keeps it honest. */
export function registerExecutionLifecycle(
  core: RuntimeCore,
  execution: ExecutionSurfaces,
): void {
  const { bb, db, getCard, cardWorkspace, workers } = core;
  registerRuntimeLifecycle({
    bb,
    db,
    syncThreadState: execution.syncThreadState,
    applyFailed: (cardId, threadId, error) =>
      workers.applyFailed(cardId, threadId, error),
    getCard,
    cardWorkspace,
    maybeBumpSeverity: core.decision.maybeBumpSeverity,
    notifyClaimWaiters: core.notifyClaimWaiters,
    disposeWorkers: () => workers.dispose(),
    actions: core.actions,
  });
}
