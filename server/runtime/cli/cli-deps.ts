import type { BbPluginApi } from "@get-bb/plugin-sdk";
import type { createCardUpdater } from "../card-state.js";
import type { createInboxServer } from "../../inbox.js";
import type { createPresetServer } from "../../presets.js";
import type { ResearchArtifactRuntime } from "../research-artifacts.js";
import type { Workers } from "../../workers.js";
import type { WorkerCard } from "../../workers-types.js";
import type { CliResult, CliRunContext } from "./cli-contract.js";
import type { rpcContract } from "../../rpc-contract.js";
import type { ActionRecorder } from "../action-log-runtime.js";

type Db = ReturnType<BbPluginApi["storage"]["database"]>;
type PresetServer = ReturnType<typeof createPresetServer>;
type InboxServer = ReturnType<typeof createInboxServer>;
type CardUpdater = ReturnType<typeof createCardUpdater>;

export type CardWorkspace = { path: string; hostId: string | null };
export type PendingAsk = Extract<
  Awaited<
    ReturnType<BbPluginApi["sdk"]["threads"]["interactions"]["list"]>
  >[number],
  { origin: { kind: "plugin" } }
>;
export type PendingQuestions = Awaited<
  ReturnType<typeof rpcContract.cardDetail.output.parse>
>["pendingQuestions"];
export type ResearchIndexResolution =
  | { ok: true; content: string; absolute: string; display: string }
  | { ok: false; error: string };

/** Every `bb stelow <verb>` implementation reads the same runtime: the card
 * row, its workspace and workflow state, the worker ledger, the preset pool,
 * and the plugin API itself. The composition root builds this object once;
 * command families declare what they use and never reach back into the root.
 * What a family can do without a host round-trip (pure `lib/` predicates, node
 * builtins) is imported directly, not injected. */
export type CliDeps = {
  db: Db;
  bb: BbPluginApi;
  now: () => number;
  randomId: (prefix: string) => string;
  /** The plugin's own flight recorder, so `bb stelow log` reads the same rows
   * the surfaces write instead of a second, CLI-only history. Optional so a
   * narrow test can build the bag without a database-backed log. */
  actions?: ActionRecorder;
  getCard: (cardId: string) => WorkerCard | undefined;
  getCardByWorkerThread: (threadId: string) => WorkerCard | undefined;
  cardWorkspace: (card: WorkerCard) => Promise<CardWorkspace | null>;
  updateCard: CardUpdater;
  logCardComment: (
    cardId: string,
    target: string,
    targetId: string,
    author: "user" | "agent",
    body: string,
  ) => string;
  recordInboxEvent: InboxServer["record"];
  recordStageEvent: (cardId: string, stage: string) => void;
  projectRoot: (projectId: string | null) => Promise<string | null>;
  workflowStateDir: (
    rootPath: string,
    workflowId: string,
    dirHash: string,
  ) => Promise<string | null>;
  spawnDisposable: (
    args: Parameters<BbPluginApi["sdk"]["threads"]["spawn"]>[0],
    site: string,
  ) => Promise<{ id: string }>;
  /** `null` is UNKNOWN: the ask read failed, and `done` must not close a card
   * over a question it could not see. */
  pendingQuestions: (threadId: string | null) => Promise<PendingQuestions | null>;
  pendingAsks: (threadId: string | null) => Promise<PendingAsk[] | null>;
  /** The card question wait, resolved from the plugin setting at call time. */
  askTimeoutMs: () => Promise<number>;
  openExpiredQuestionIds: (cardId: string) => string[];
  snapshotQuestionEvidence: (
    cardId: string,
    optionArtifacts: Array<{ artifact: { path: string } | null }>,
  ) => Promise<void>;
  strategyRounds: (
    card: Pick<WorkerCard, "research_strategies" | "research_strategy">,
  ) => Array<{ id: string; at: string; file: string }>;
  readResearchIndex: (card: WorkerCard) => Promise<ResearchIndexResolution>;
  researchArtifacts: Pick<
    ResearchArtifactRuntime,
    "researchReadiness" | "exploreArtifact"
  >;
  releaseCardClaims: (cardId: string) => Promise<void>;
  workers: Workers;
  presets: PresetServer;
  draftingCommand: (
    argv: string[],
    threadId?: string,
  ) => Promise<CliResult | null>;
  runInspection: (
    argv: string[],
    context: CliRunContext,
  ) => Promise<CliResult | null>;
};
