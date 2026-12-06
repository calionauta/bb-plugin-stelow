/**
 * The RPC registry: the one object every handler is registered from.
 *
 * This is where a surface stops being a module and becomes a capability. Each
 * key here is a name a client calls; the value is the handler its owning
 * module built. The registry adds nothing of its own except the handful of
 * handlers whose body is genuinely one decision — the projects list, the
 * stored board defaults, the workflow spawn and seed, the stage advance — and
 * those live in their own functions below rather than inline, so this file
 * reads as a table of names.
 */
import { boardWorkflowDefaultsSchema } from "../../contracts.js";
import { withoutUndefined } from "../../../lib/workflow-config.mjs";
import { resolveKnobInput } from "../../../lib/workflow-config.mjs";
import { rpcContract } from "../../rpc-contract.js";
import { registerRpcHandlers } from "../composition.js";
import { workflowIdForName } from "../../../lib/workflow-state-identity.mjs";
import {
  legacyLabelForGates,
  normalizeReviewGates,
} from "../../../lib/review-gates.mjs";
import { seedWorkflow } from "../workflow-seeding.js";
import { findSingleLegacyStateDir } from "../workflow-state.js";
import { buildProjectReleases } from "../release-surfaces.js";
import { flowMetrics } from "../flow-metrics.js";
import { buildFlowCoverage } from "../flow-coverage.js";
import { reportClientError } from "../client-error-report.js";
import { bucketTriageFor } from "./bucket-triage-surface.js";
import { execFile } from "node:child_process";
import type { FlowCoverage } from "../flow-coverage.js";

/** What the strip renders when the coverage read fails outright: the same
 * shape, with nothing counted and both lines empty. A board that cannot read
 * the files still shows its ledger timings, and says nothing it did not measure. */
const EMPTY_COVERAGE: FlowCoverage = {
  rework: { cardsWithRounds: 0, comparable: 0, reworked: 0, rate: null, descriptions: [] },
  reviews: { counted: 0, truncated: 0, headCuts: 0 },
  reworkLine: "",
  coverageLine: "",
};

type FlowMetricsInput = Parameters<typeof flowMetrics>[1];
import { startWorkflowPrompt } from "../start-workflow-prompt.js";
import { createCardByWorkerThread } from "../thread-card-lookup.js";
import { type BbPluginApi } from "@get-bb/plugin-sdk";
import type { z } from "zod";
import type { RuntimeCore } from "../runtime-core.js";
import type { ClientErrorReport } from "../client-error-report.js";
import type { GateSurfaces } from "./gate-surfaces.js";
import type { ExecutionSurfaces } from "./execution-surfaces.js";
import type { CardSurfaces } from "./card-surfaces.js";
import type { HostSurfaces } from "./host-surfaces.js";

export type RpcSurfacesDeps = {
  bb: BbPluginApi;
  core: RuntimeCore;
  gates: GateSurfaces;
  execution: ExecutionSurfaces;
  cards: CardSurfaces;
  host: HostSurfaces;
};

/** The flow strip's handler: the ledger summary, plus the two readings that
 * need the files a card left behind.
 *
 * Module scope rather than inline in the handler table, because the seam is
 * real: `flowMetrics` is pure over the ledger and returns synchronously, while
 * the coverage read walks each card's workspace. A board panel that died on
 * one unreadable workspace would be worse than one that reports less, so the
 * coverage read is fail-soft to an empty, well-shaped reading rather than
 * taking the whole strip down.
 */
async function buildFlowMetrics(
  deps: Pick<RpcSurfacesDeps, "bb" | "core" | "gates">,
  input: FlowMetricsInput,
) {
  const result = flowMetrics(deps.core.db, input);
  const coverage = await buildFlowCoverage(
    {
      bb: deps.bb,
      getCard: deps.core.getCard,
      critiqueGapState: deps.gates.critiqueGapState,
      cardWorkspace: deps.core.cardWorkspace,
    },
    result.items.map((item) => item.cardId),
  ).catch(() => EMPTY_COVERAGE);
  return { ...result, coverage };
}

/** The card readers: detail, checkout exposure, verify blockage. One-call
 * reports, never mutations — grouped because the table otherwise buries three
 * reads among three mutation spreads that look identical at a glance. */
function cardReaderHandlers(cards: CardSurfaces) {
  return {
    cardDetail: cards.cardDetail as never,
    sharedCheckoutExposure: cards.sharedCheckoutExposure as never,
    verifyBlockage: cards.verifyBlockage as never,
  };
}

/**
 * The card's activity, newest first, in the shape the RPC contract declares.
 *
 * `detail` is passed through as the stored JSON string: the card renders the
 * row, and a caller that needs the payload parses it deliberately rather than
 * receiving an `any`-shaped object it did not ask for.
 */function cardActivity(
  core: RuntimeCore,
  input: { cardId: string; limit?: number },
) {
  const rows = core.actions
    .list({ cardId: input.cardId, limit: input.limit ?? 50 })
    .map((row) => ({
      at: Number(row.at),
      lastAt: Number(row.lastAt),
      kind: String(row.kind),
      outcome: String(row.outcome),
      cause: typeof row.cause === "string" ? row.cause : null,
      occurrences: Number(row.occurrences ?? 1),
      durationMs: Number.isFinite(Number(row.durationMs)) ? Number(row.durationMs) : null,
      lastDurationMs: Number.isFinite(Number(row.lastDurationMs))
        ? Number(row.lastDurationMs)
        : null,
      detail: typeof row.detail === "string" ? row.detail : "{}",
    }));
  return { rows, events: rows.reduce((sum, row) => sum + row.occurrences, 0) };
}

/** Register every Stelow RPC on the host, from the assembled surfaces. */
export function registerStelowRpc(deps: RpcSurfacesDeps): void {
  registerRpcHandlers(deps.bb, rpcContract, createRpcHandlers(deps), {
    actions: deps.core.actions,
    now: deps.core.now,
    resolveCardId: (threadId) =>
      deps.core.ledger.getCardByWorkerThread(threadId)?.id ?? null,
  });
}

/** The handler table: the surfaces by name, plus the inline decisions. */
export function createRpcHandlers(deps: RpcSurfacesDeps) {
  const { bb, core, gates, cards, host } = deps;
  return {
    ...passThroughHandlers(deps),
    cardActivity: (input: { cardId: string; limit?: number }) => cardActivity(core, input),
    reportClientError: (input: ClientErrorReport) => reportClientError(core.actions, input),
    draftDoneComment: ({ cardId }: { cardId: string }) => core.drafting.draftDoneComment(cardId),
    catchUp: (input: { cardId: string }) => core.briefings.catchUp(input.cardId),
    board: cards.cards.handlers.board as never,
    bucketTriage: bucketTriageFor({ core, bb, cards, execFile }),
    projects: listProjects(bb), projectReleases: (input: { projectId?: string | null }) => buildProjectReleases(bb, input),
    flowMetrics: (input: FlowMetricsInput) =>
      buildFlowMetrics({ bb, core, gates }, input),
    boardWorkflowDefaults: async () => withoutUndefined(await readBoardWorkflowDefaults(bb)),
    cardDiff: gates.cardDiff,
    auditTrailStatus: gates.auditTrailStatus,
    settledDecisions: gates.settledDecisions,
    reseedCard: gates.reseedCard,
    promoteCard: cards.promoteCard,
    answerQuestions: gates.answerQuestions,
    startWorkflow: startWorkflow(deps),
    ensureWorkflow: ensureWorkflow(deps),
    listCards: cards.cards.handlers.listCards,
    cardByWorkerThread: createCardByWorkerThread(
      core.ledger.getCardByWorkerThread,
    ),
    readCardFile: cards.cards.handlers.readCardFile, listCardFiles: cards.cards.handlers.listCardFiles,
    createCard: cards.cards.handlers.createCard,
    gapSummary: gates.gapSummary,
    qualitySeal: gates.qualitySeal,
    ...cards.researchTrack,
    answerExpiredQuestions: gates.answerExpiredQuestions,
    advance: advanceStage(deps),
    ...core.presetServer.handlers,
    ...host.platform,
  };
}

/**
 * The surfaces that are pure pass-throughs: their handler table IS the surface.
 *
 * Module scope because the entry table beside them is at its line budget, and
 * because these lines decide nothing — they are a list of names being forwarded,
 * and a list of forwarded names reads better as one named group than as the
 * opening of a table a reader has to scan past to reach the handlers that do
 * decide something.
 */
function passThroughHandlers({ core, host, cards, execution }: RpcSurfacesDeps) {
  return {
    ...core.decision.handlers,
    ...host.github.handlers,
    ...core.inbox.handlers,
    ...cards.workspacesRecovery.handlers,
    ...host.artifactsPublication.handlers,
    ...execution.executionLifecycle.handlers,
    ...execution.executionReconcile.handlers,
    ...execution.executionAdvance.handlers,
    ...execution.worktreeCleanup.handlers,
    approveScopeMap: execution.approval.approveScopeMap as never,
    ...cards.cardMutations,
    ...cards.cardLifecycle,
    ...cards.cardOperations,
    ...cards.artifactReviews,
    ...cardReaderHandlers(cards),
  };
}

/** Every project the host knows, as the id/name pair the board lists. */
function listProjects(bb: BbPluginApi) {
  return async () => {
    const list = await bb.sdk.projects.list();
    return {
      projects: list.map((project) => ({ id: project.id, name: project.name })),
    };
  };
}

/**
 * The board's default run knobs and review ladder.
 *
 * An explicit migration, never a silent safeParse fallback: a stored ladder
 * string maps to its set, so a saved "Tech Review" default survives instead of
 * degrading to Auto; a stored legacy appetite maps once to knobs (rigor
 * always strongest), so a saved "Core" default survives as breadth 3.
 *
 * The caller wraps the result in `withoutUndefined`: `redFirst` is absent by
 * contract when unchosen, and a key holding `undefined` is not a JSON value, so the
 * wire refused the whole call with "rpc result at $result.redFirst is not a JSON
 * value (undefined)". Three call sites built such a key by hand; the guard is at the
 * boundary so a fourth cannot.
 */
type BoardWorkflowDefaults = z.infer<typeof boardWorkflowDefaultsSchema>;

async function readBoardWorkflowDefaults(bb: BbPluginApi): Promise<BoardWorkflowDefaults> {
  const stored = await bb.storage.kv.get<unknown>("board-workflow-defaults");
  const parsed = boardWorkflowDefaultsSchema.safeParse(stored);
  if (!parsed.success) return DEFAULT_BOARD_WORKFLOW_DEFAULTS;
  const record = stored as {
    reviewMode?: unknown;
    reviewGates?: unknown;
  };
  const reviewGates = normalizeReviewGates(
    record.reviewGates ?? record.reviewMode ?? [],
  ) as BoardWorkflowDefaults["reviewGates"];
  const knobs = resolveKnobInput({
    quality: parsed.data.quality,
    explorationCount: parsed.data.explorationCount,
    appetite: parsed.data.appetite,
    redFirst: parsed.data.redFirst,
  });
  // `redFirst` is pass-through and is deliberately ABSENT when the caller did not choose
  // one — `resolveKnobInput` returns undefined for "derive me downstream" rather than a
  // mode. Spreading it conditionally is what keeps that absence from reaching the wire:
  // an object with the key PRESENT and holding undefined is not a JSON value, and the
  // host validates the result before serialising, so it refused the whole call with
  // "rpc result at $result.redFirst is not a JSON value (undefined)". The default path
  // below never had the bug because it names "strict" explicitly; only a card whose
  // stored defaults predate red-first hit it, which is why the board worked for some
  // people and failed for others.
  return {
    quality: knobs.quality as BoardWorkflowDefaults["quality"],
    explorationCount: knobs.explorationCount as BoardWorkflowDefaults["explorationCount"],
    ...(typeof knobs.redFirst === "string" ? { redFirst: knobs.redFirst as BoardWorkflowDefaults["redFirst"] } : {}),
    reviewMode: legacyLabelForGates(reviewGates) ?? "Auto",
    reviewGates,
  };
}

const DEFAULT_BOARD_WORKFLOW_DEFAULTS: BoardWorkflowDefaults = {
  quality: "production",
  explorationCount: 3,
  redFirst: "strict",
  reviewMode: "Auto",
  reviewGates: [],
};

/** Spawn the workflow thread that shapes and executes a free-text request. */
function startWorkflow(deps: RpcSurfacesDeps) {
  const { core } = deps;
  return async function startWorkflowThread({
    projectId,
    prompt,
  }: {
    projectId: string | null;
    prompt: string;
  }) {
    if (!projectId) {
      throw new Error("A workflow needs a project to run in.");
    }
    const thread = await core.workers.spawnWorkflow({
      projectId,
      environment: { type: "project-default" },
      title: `Stelow: ${prompt.slice(0, 70)}`,
      prompt: startWorkflowPrompt(prompt),
    });
    return { threadId: thread.id };
  };
}

/** Seed (or adopt) the workflow a named board column tracks. */
function ensureWorkflow(deps: RpcSurfacesDeps) {
  const { core } = deps;
  const { bb } = core;
  return async function ensureWorkflowSeeded({
    projectId,
    name,
    intent,
  }: {
    projectId: string | null;
    name: string;
    intent: string;
  }) {
    if (!projectId) {
      return {
        rootPath: null,
        statePath: null,
        error: "Project workspace path is unavailable.",
      };
    }
    const rootPath = await core.projectRoot(bb, projectId);
    if (!rootPath) {
      return {
        rootPath: null,
        statePath: null,
        error: "Project workspace path is unavailable.",
      };
    }
    const result = await seedWorkflow(
      bb,
      rootPath,
      workflowIdForName(name),
      name,
      intent,
    );
    if (result.error) return { rootPath, statePath: null, error: result.error };
    bb.realtime.publish("board-changed", { reason: "seeded" });
    return { rootPath, statePath: result.statePath, error: null };
  };
}

/**
 * Advance the project's own stage. The board's stage is a different contract
 * from a card's (a valid index, not a valid stage artifact), so it gets its
 * own handler rather than the card advance.
 */
function advanceStage(deps: RpcSurfacesDeps) {
  const { bb, core } = deps;
  return async function advanceProjectStage({
    projectId,
    stage,
  }: {
    projectId: string | null;
    stage: string;
  }) {
    if (!projectId) {
      return { stage: "", stdout: "", error: "Project workspace path is unavailable." };
    }
    const rootPath = await core.projectRoot(bb, projectId);
    if (!rootPath) {
      return { stage: "", stdout: "", error: "Project workspace path is unavailable." };
    }
    const legacy = findSingleLegacyStateDir(rootPath);
    if (legacy.kind === "ambiguous") {
      return {
        stage,
        stdout: "",
        error: `${legacy.count} cardless workflows under .stelow — leave exactly one to advance it from the CLI.`,
      };
    }
    const stateDir = legacy.kind === "single" ? legacy.stateDir : null;
    const guard = await core.ensureProjectArtifacts(bb, rootPath, stateDir ?? undefined);
    if (guard) return { stage, stdout: "", error: guard };
    const result = await core.runHelper(["advance", stage], rootPath, stateDir ?? undefined);
    if (result.code !== 0) {
      return {
        stage,
        stdout: result.stdout,
        error: result.stderr || "stelow advance failed",
      };
    }
    bb.realtime.publish("board-changed", { stage });
    return { stage, stdout: result.stdout, error: null };
  };
}
