/**
 * The CLI surfaces: the `bb stelow` command, and the inspection it dispatches
 * into.
 *
 * One command surface, one context object. The inspection command is built
 * first because the dispatcher hands it the argv it could not route itself.
 * Everything here reads the same core the RPC
 * surfaces read, so `bb stelow` and the UI can never disagree about a card.
 */
import { createStelowCliRun } from "../cli/cli-dispatcher.js";
import { createInspectionCommand } from "../cli-inspection.js";
import { registerStelowCli } from "../composition.js";
import { PLUGIN_SKILLS_DIR } from "../../plugin-paths.js";
import { type BbPluginApi } from "@get-bb/plugin-sdk";
import type { RuntimeCore } from "../runtime-core.js";
import type { GateSurfaces } from "./gate-surfaces.js";

export type CliSurfaceDeps = {
  bb: BbPluginApi;
  core: RuntimeCore;
  gates: GateSurfaces;
};

/** Register `bb stelow` on the host, wired against the assembled surfaces. */
export function registerStelowCommand(deps: CliSurfaceDeps): void {
  const runInspection = createInspectionCommand(inspectionDeps(deps));
  const run = createStelowCliRun(
    {
      ...cliDeps(deps),
      runInspection,
    },
    {
      answerQuestions: deps.gates.answerQuestions,
      answerExpiredQuestions: deps.gates.answerExpiredQuestions,
    },
  );
  registerStelowCli(deps.bb, (argv, context) => run(argv, context), {
    actions: deps.core.actions,
    now: deps.core.now,
  });
}

/** The inspection command: reads, never writes, and refuses what it cannot. */
type InspectionConfig = Parameters<typeof createInspectionCommand>[0];

function inspectionDeps(deps: CliSurfaceDeps): InspectionConfig {
  const { bb, core } = deps;
  const ERRORS = core.ERRORS;
  return {
    skillsDir: PLUGIN_SKILLS_DIR,
    errors: {
      archived: ERRORS.cardArchived,
      workspace: ERRORS.workspaceUnavailable,
    },
    getCard: core.getCard,
    getCardForThread: core.ledger.getCardByWorkerThread,
    cardWorkspace: core.cardWorkspace,
    listCards: (projectId) => core.listCards({ projectId }).then((result) => result.cards),
    workflowStateDir: (root, cardId, dirHash) =>
      core.workflowStateDir(bb, root, cardId, dirHash),
    researchStrategySkill: core.trackCapabilities.researchStrategySkill,
    exploreTechnique: core.trackCapabilities.exploreTechnique,
  };
}

/** The dispatcher context: every seam the routed command families read. */
type CliRunConfig = Omit<
  Parameters<typeof createStelowCliRun>[0],
  "runInspection"
>;

function cliDeps(deps: CliSurfaceDeps): CliRunConfig {
  const { bb, core } = deps;
  const { workers } = core;
  return {
    db: core.db,
    bb,
    now: core.now,
    randomId: core.randomId,
    actions: core.actions,
    getCard: core.getCard,
    getCardByWorkerThread: core.ledger.getCardByWorkerThread,
    cardWorkspace: core.cardWorkspace,
    updateCard: core.updateCard,
    logCardComment: core.ledger.logCardComment,
    recordStageEvent: core.ledger.recordStageEvent,
    recordInboxEvent: core.recordInboxEvent,
    projectRoot: (projectId) => core.projectRoot(bb, projectId),
    workflowStateDir: (rootPath, workflowId, dirHash) =>
      core.workflowStateDir(bb, rootPath, workflowId, dirHash),
    spawnDisposable: core.spawnDisposable,
    pendingQuestions: core.fetchPendingQuestions,
    pendingAsks: core.questions.fetchPendingAsks,
    askTimeoutMs: core.askTimeoutMs,
    openExpiredQuestionIds: core.questions.openExpiredQuestionIds,
    snapshotQuestionEvidence: core.asks.snapshotQuestionEvidence,
    strategyRounds: core.strategyRounds,
    readResearchIndex: core.researchArtifacts.readResearchIndex,
    researchArtifacts: {
      researchReadiness: core.researchArtifacts.researchReadiness,
      exploreArtifact: core.researchArtifacts.exploreArtifact,
    },
    releaseCardClaims: core.claims.releaseCardClaimsAndNotify,
    workers,
    presets: core.presetServer,
    draftingCommand: (argv, threadId) => core.drafting.command(argv, threadId),
  };
}

