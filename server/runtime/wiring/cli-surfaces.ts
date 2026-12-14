/**
 * The CLI surfaces: the `bb stelow` command, and the inspection it dispatches
 * into.
 *
 * One command surface, one context object. The inspection command is built
 * first because the dispatcher hands it the argv it could not route itself,
 * and the scope command is a seam of its own because it records trackable
 * events the CLI does not own. Everything here reads the same core the RPC
 * surfaces read, so `bb stelow` and the UI can never disagree about a card.
 */
import { createStelowCliRun } from "../cli/cli-dispatcher.js";
import { createInspectionCommand } from "../cli-inspection.js";
import { registerStelowCli } from "../composition.js";
import { runScopeCommand } from "../../scopes.js";
import { seedWorkflow } from "../workflow-seeding.js";
import { PLUGIN_SKILLS_DIR } from "../../plugin-paths.js";
import { recordTrackableEvent } from "../../../lib/trackable-events.mjs";
import { type BbPluginApi } from "@get-bb/plugin-sdk";
import type { WorkerCard } from "../../workers-types.js";
import type { RuntimeCore } from "../runtime-core.js";
import type { GateSurfaces } from "./gate-surfaces.js";
import type { CliDeps } from "../cli/cli-deps.js";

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
      scopeCommand: scopeCommand(deps),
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
    loadBoard: (projectId) => core.loadBoard(bb, projectId),
    boardFromRoot: (root, dirHash) => core.boardFromRoot(bb, root, dirHash),
    openQuestionsByCard: async (cardIds: string[]) => {
      const cards = cardIds
        .map((id) => core.getCard(id))
        .filter((card): card is NonNullable<typeof card> => Boolean(card));
      return core.questions.countOpenQuestions(cards);
    },
    projectRoot: (projectId) => core.projectRoot(bb, projectId),
    workflowStateDir: (root, cardId, dirHash) =>
      core.workflowStateDir(bb, root, cardId, dirHash),
    ensureProjectArtifacts: (root, stateDir, hasOwnedState) =>
      core.ensureProjectArtifacts(bb, root, stateDir, hasOwnedState),
    runHelper: (args, root, stateDir) => core.runHelper(args, root, stateDir),
    readText: (path) =>
      bb.sdk.files
        .read({ path })
        .then((file) => file.content)
        .catch(() => null),
    researchStrategySkill: core.trackCapabilities.researchStrategySkill,
    exploreTechnique: core.trackCapabilities.exploreTechnique,
  };
}

/** The dispatcher context: every seam the routed command families read. */
type CliRunConfig = Omit<
  Parameters<typeof createStelowCliRun>[0],
  "runInspection" | "scopeCommand"
>;

function cliDeps(deps: CliSurfaceDeps): CliRunConfig {
  const { bb, core } = deps;
  const { seams, workers } = core;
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
    ensureProjectArtifacts: (rootPath, stateDir, requireOwnedState) =>
      core.ensureProjectArtifacts(bb, rootPath, stateDir, requireOwnedState),
    runHelper: (args, cwd, stateDir) => core.runHelper(args, cwd, stateDir),
    seedWorkflow: (rootPath, workflowId, name, intent) =>
      seedWorkflow(bb, rootPath, workflowId, name, intent),
    spawnDisposable: core.spawnDisposable,
    cardStageSlug: seams.cardStageSlug,
    passingReviewCovers: seams.passingReviewCovers,
    pendingQuestions: core.fetchPendingQuestions,
    pendingAsks: core.questions.fetchPendingAsks,
    askTimeoutMs: core.askTimeoutMs,
    openExpiredQuestionIds: core.questions.openExpiredQuestionIds,
    askContractChecklist: seams.askContractChecklist,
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
    reviewPolicy: () => core.decision.reviewPolicy(),
    draftingCommand: (argv, threadId) => core.drafting.command(argv, threadId),
  };
}

/**
 * The scope command, recorded as a trackable event on the card. It is wired
 * here rather than handed to the dispatcher whole because the event write is
 * the one thing the CLI does not own the schema for.
 */
type ScopeCommandDeps = NonNullable<
  Parameters<typeof runScopeCommand<WorkerCard>>[2]
>;

function scopeCommand(deps: CliSurfaceDeps) {
  const { bb, core } = deps;
  const scopeDeps: ScopeCommandDeps = {
    bb,
    getCardByWorkerThread: core.ledger.getCardByWorkerThread,
    cardWorkspace: core.cardWorkspace,
    projectRoot: (projectId) => core.projectRoot(bb, projectId),
    workflowStateDir: (rootPath, card) =>
      core.workflowStateDir(bb, rootPath, card.id, card.dir_hash!),
    ensureProjectArtifacts: (rootPath, stateDir, requireOwnedState) =>
      core.ensureProjectArtifacts(bb, rootPath, stateDir, requireOwnedState),
    runHelper: core.runHelper,
    recordTrackableEvent: (event) => {
      recordTrackableEvent(core.db, event);
    },
    logCardComment: core.ledger.logCardComment,
    db: core.db,
  };
  const run: CliDeps["scopeCommand"] = (argv, context) =>
    runScopeCommand(argv, context, scopeDeps);
  return run;
}
