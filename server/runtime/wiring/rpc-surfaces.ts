/**
 * The RPC registry: the one object every handler is registered from.
 *
 * This is where a surface stops being a module and becomes a capability. Each
 * key here is a name a client calls; the value is the handler its owning
 * module built. The registry adds nothing of its own except the handful of
 * handlers whose body is genuinely one decision — the projects list, the
 * workflow spawn and seed, the stage advance — and those live in their own
 * functions below rather than inline, so this file reads as a table of names.
 */
import { rpcContract } from "../../rpc-contract.js";
import { registerRpcHandlers } from "../composition.js";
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
import { createCardByWorkerThread } from "../thread-card-lookup.js";
import { type BbPluginApi } from "@get-bb/plugin-sdk";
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
    cardDiff: gates.cardDiff,
    reseedCard: gates.reseedCard,
    promoteCard: cards.promoteCard,
    answerQuestions: gates.answerQuestions,
    listCards: cards.cards.handlers.listCards,
    cardByWorkerThread: createCardByWorkerThread(
      core.ledger.getCardByWorkerThread,
    ),
    readCardFile: cards.cards.handlers.readCardFile, listCardFiles: cards.cards.handlers.listCardFiles,
    gapSummary: gates.gapSummary,
    qualitySeal: gates.qualitySeal,
    ...cards.researchTrack,
    answerExpiredQuestions: gates.answerExpiredQuestions,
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
