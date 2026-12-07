import { createResearchStrategyRoundHandler } from "../research-strategy-rounds.js";
import type { RuntimeCore } from "../runtime-core.js";

/**
 * The round the sweep starts is the SAME handler the manual action calls, so a
 * chained round and a picked one cannot diverge. Built here (not re-wired in
 * the card surface) because the sweep owns the chaining decision.
 */
export function researchRoundSpawner(core: RuntimeCore) {
  const { bb, db, now, getCard, workers } = core;
  const ERRORS = core.ERRORS;
  return createResearchStrategyRoundHandler({
    db,
    bb,
    now,
    getCard,
    cardWorkspace: core.cardWorkspace,
    strategyRounds: core.strategyRounds,
    strategyList: core.strategyList,
    workflowStateDir: (rootPath, workflowId, dirHash) =>
      core.workflowStateDir(bb, rootPath, workflowId, dirHash),
    roundRelPath: core.roundRelPath,
    ensureParent: core.seams.ensureArtifactParent,
    logCardComment: core.ledger.logCardComment,
    reliablePreset: core.presetServer.getReliablePresetForBand,
    presetName: (presetId) => core.presetServer.getPresetById(presetId)?.name,
    respawn: workers.respawn,
    errors: { cardNotFound: ERRORS.cardNotFound, cardArchived: ERRORS.cardArchived },
  });
}
