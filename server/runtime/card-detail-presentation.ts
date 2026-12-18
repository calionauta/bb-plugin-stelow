import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { acceptanceLine, isAccepted } from "../../lib/card-acceptance.mjs";
import { hasPendingReview } from "../../lib/inbox-events.mjs";
import { errorNeedsAttention, isWorkSettledCardStatus } from "../../lib/card-terminal.mjs";
import { normalizeKind } from "../../lib/tracks.mjs";
import { stallCount } from "../../lib/worker-ledger.mjs";
import type { HostHold } from "../../lib/host-hold.mjs";
import { readCardStatus } from "../../lib/card-status.mjs";
import type { WorkerCard } from "../workers-types.js";
import type {
  Attachment,
  CardDetailDeps,
  Preset,
  Question,
  Staleness,
} from "./card-detail-types.js";

type Db = ReturnType<BbPluginApi["storage"]["database"]>;

export type DetailParts = {
  card: WorkerCard;
  workspace: { projectName: string; path: string | null; hostId: string | null };
  comments: Array<{
    id: string;
    author: "user" | "agent";
    body: string;
    createdAt: number;
  }>;
  pending: Question[];
  expired: Question[];
  mentionedFiles: Array<{
    path: string;
    display: string;
    absolutePath: string;
    hostId: string;
    relPath: string | null;
  }>;
  attachments: Array<Attachment & {
    display: string;
    relPath: string | null;
    absolutePath: string;
    hostId: string | null;
  }>;
  fileEnvironmentId: string | null;
  artifacts: unknown[];
  /** "3 of 7 reviewed…", derived from the marks joined into `artifacts`. */
  reviewLine: string | null;
  activity: "idle" | "running" | "awaiting-answer" | "error" | "held";
  preset: Preset;
  workerHistory: unknown[];
  questionStaleness: Map<string, Staleness>;
  /** The host's hold on the card's next dispatch, with its derived sentence.
   * Null when the thread is free. Read on the detail only — see readHold. */
  hold: (HostHold & { summary: string | null }) | null;
};

export function assembleDetail(deps: CardDetailDeps, parts: DetailParts) {
  const { card } = parts;
  return {
    card: detailCard(deps, parts, deps.flowTimes(card)),
    attachments: parts.attachments,
    mentionedFiles: parts.mentionedFiles,
    comments: parts.comments,
    pendingQuestions: withStaleness(parts.pending, parts.questionStaleness),
    expiredQuestions: withStaleness(parts.expired, parts.questionStaleness),
    artifacts: parts.artifacts,
    reviewLine: parts.reviewLine,
    workerHistory: parts.workerHistory,
    fileEnvironmentId: parts.fileEnvironmentId,
    githubLink: readGithubLink(deps.db, card.id),
  };
}

function withStaleness(
  questions: Question[],
  staleness: Map<string, Staleness>,
): Question[] {
  return questions.map((question) => ({
    ...question,
    staleness: staleness.get(question.id) ?? null,
  }));
}

function detailCard(
  deps: CardDetailDeps,
  parts: DetailParts,
  flow: { leadMs: number | null; cycleMs: number | null },
) {
  const { card, preset } = parts;
  return {
    ...cardIdentity(deps, card, parts),
    ...cardLifecycle(deps, card, parts),
    ...cardPreset(preset),
    ...cardProgress(deps, card, parts, flow),
  };
}

/** Who the card is. */
function cardIdentity(deps: CardDetailDeps, card: WorkerCard, parts: DetailParts) {
  return {
    id: card.id,
    name: card.name,
    displayName: card.display_name ?? card.name,
    prompt: card.prompt,
    intent: card.intent,
    projectId: card.project_id,
    projectName: card.workspace_kind === "exploratory"
      ? "Exploratory work"
      : parts.workspace.projectName,
    workspaceKind: card.workspace_kind,
    workspacePath: card.workspace_path,
    environmentLabel: card.environment_label ?? null,
    kind: normalizeKind(card.kind),
    researchStrategy: card.research_strategy, researchPlan: card.research_plan,
    researchStrategies: deps.strategyList(card),
    exploreStage: card.explore_stage ?? null,
  };
}

/**
 * What the card is doing, and the two waits that explain an idle one.
 *
 * `hostHold` explains why the card is not moving: the host is holding the next dispatch.
 */
function cardLifecycle(deps: CardDetailDeps, card: WorkerCard, parts: DetailParts) {
  const db = deps.db;
  const cardId = card.id;
  return {
    status: readCardStatus(card.status),
    workerThreadId: card.worker_thread_id,
    activity: parts.activity,
    lastError: card.last_error,
    // The host-read latch, with its sentence derived where the measurement
    // lives. Read beside `activity`, which it never overwrites.
    readMissSince: card.read_miss_since ?? null,
    hostHold: parts.hold,
    needsAttention: detailAttention(deps, card, parts.activity) !== null,
    hasPendingReview: hasPendingReview(db, cardId),
    // The human acceptance receipt, read beside the review request it answers.
    // The line is derived where the receipt lives so the card, the trail
    // comment and any future surface cannot say it three ways.
    acceptedAt: isAccepted(card.accepted_at) ? card.accepted_at : null,
    acceptanceLine: acceptanceLine(card.accepted_at),
  };
}

/** Which preset the card's worker runs on, and whether the card overrode it. */
function cardPreset(preset: DetailParts["preset"]) {
  return {
    presetName: preset.name,
    presetProviderId: preset.provider_id,
    presetModelId: preset.model_id,
    presetId: preset.id,
  };
}

/** The counters and timings the card's own header reads. */
function cardProgress(
  deps: CardDetailDeps,
  card: WorkerCard,
  parts: DetailParts,
  flow: { leadMs: number | null; cycleMs: number | null },
) {
  return {
    presetOverridden: hasPresetOverride(deps.db, card.id),
    updatedAt: card.updated_at,
    // The stall's own clock, beside the row's write time — the open card and
    // the board tile now measure a wait from the same field.
    lastIdleAt: card.last_idle_at ?? null,
    stallCount: stallCount(deps.db, card.id),
    workerPresetId: card.worker_preset_id,
    presetRestartPending: (card.preset_restart_pending ?? 0) === 1,
    leadMs: flow.leadMs,
    cycleMs: flow.cycleMs,
  };
}

function hasPresetOverride(db: Db, cardId: string): boolean {
  return Boolean(
    db.prepare("SELECT preset_id FROM card_presets WHERE card_id = ?").get(cardId),
  );
}

function detailAttention(
  deps: CardDetailDeps,
  card: WorkerCard,
  effectiveActivity: string,
): "question" | "error" | "idle" | null {
  if (effectiveActivity === "awaiting-answer") return "question";
  if (errorNeedsAttention(
    card.status,
    card.last_error,
    effectiveActivity,
  )) return "error";
  const idleAt = card.last_idle_at && card.last_idle_at > 0
    ? card.last_idle_at
    : card.updated_at;
  const idle = effectiveActivity === "idle" && card.worker_thread_id !== null &&
    !isWorkSettledCardStatus(card.status) && deps.now() - idleAt >= deps.idleAttentionMs;
  return idle ? "idle" : null;
}

function readGithubLink(db: Db, cardId: string) {
  const row = db
    .prepare("SELECT repo, number, commented_at FROM github_imports WHERE card_id = ?")
    .get(cardId) as
    | { repo: string; number: number; commented_at: number | null }
    | undefined;
  return row
    ? {
        repo: row.repo,
        number: row.number,
        url: `https://github.com/${row.repo}/issues/${row.number}`,
        postedAt: row.commented_at,
      }
    : null;
}
