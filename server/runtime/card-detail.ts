import { basename, isAbsolute, join } from "node:path";
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { reviewState } from "../../lib/artifact-review.mjs";
import { readOpenExpiredQuestions } from "../../lib/question-store.mjs";
import { gateClockFor } from "./gate-clock.js";
import { effectiveActivity as projectedActivity, openQuestionCount } from "../../lib/card-activity.mjs";
import { holdSentence } from "../../lib/host-hold.mjs";
import type { WorkerCard } from "../workers-types.js";
import { readDetailArtifacts } from "./card-detail-artifacts.js";
import { reviewMarks } from "./artifact-reviews.js";
import { recordContrastQuestions } from "./card-detail-contrast.js";
import { assembleDetail } from "./card-detail-presentation.js";
import { readHostHold } from "./worker-hold.js";

type Db = ReturnType<BbPluginApi["storage"]["database"]>;
import type {
  Attachment,
  CardDetailDeps,
  Preset,
  Question,
  Staleness,
  Workspace,
} from "./card-detail-types.js";

export type {
  Attachment,
  CardDetailDeps,
  Preset,
  Question,
  Staleness,
  Workspace,
};

export function createCardDetailHandler(deps: CardDetailDeps) {
  return (input: { cardId: string }) => readCardDetail(deps, input);
}

async function readCardDetail(
  deps: CardDetailDeps,
  { cardId }: { cardId: string },
) {
    const initial = deps.getCard(cardId);
    if (!initial) throw new Error(deps.cardNotFound);
    if (initial.worker_thread_id) {
      await deps.syncThreadState(cardId).catch(() => undefined);
    }
    const card = deps.getCard(cardId);
    if (!card) throw new Error(deps.cardNotFound);
    const inputs = await loadDetailInputs(deps, card, cardId);
    const detail = await assembleDetail(deps, inputs);
    return { ...detail, card: { ...detail.card, ...gateClockFor(deps.db, card) } };
}

/**
 * The card's open questions: what the detail renders, and what the activity
 * projection counts.
 *
 * The two answers are deliberately separate. A failed live read is UNKNOWN, so
 * it renders as nothing to show — there is no form to offer — while the count
 * comes back null rather than zero, because a zero would read as "the wait
 * ended, go ahead". Collapsing both into one number is how a poll hiccup used
 * to look like an answered question.
 */
async function readOpenQuestions(deps: CardDetailDeps, card: WorkerCard) {
  const live = await deps.fetchPendingQuestions(card.worker_thread_id);
  const pending = live ?? [];
  const expired = await readOpenExpiredQuestions(deps, card) as Question[];
  return {
    pending,
    expired,
    openCount: openQuestionCount(card, live?.length ?? null, expired.length),
  };
}

/**
 * The card's artifacts, with the reviewed marks joined.
 *
 * One query per card open, and the rows `reviewState` returns are 1:1 with the
 * artifacts in the order they were read. The state is derived ONCE so the rows
 * and the summary line cannot disagree about how much has been read
 * (`lib/artifact-review.mjs`).
 */
async function readReviewedArtifacts(
  deps: CardDetailDeps,
  card: WorkerCard,
  workspace: { path: string | null; hostId: string | null },
  cardId: string,
) {
  const artifacts = await readDetailArtifacts(
    {
      bb: deps.bb,
      stateDir: deps.stateDir,
      fileTimestamp: deps.fileTimestamp,
      workspaceRelative: deps.workspaceRelative,
    },
    card,
    workspace.path,
    workspace.hostId,
  );
  const review = reviewState(artifacts, reviewMarks(deps.db, cardId));
  const rowByPath = new Map(review.rows.map((row) => [row.path, row]));
  return {
    artifacts: artifacts.map((artifact) => ({
      ...artifact,
      reviewed: rowByPath.get(artifact.path)?.reviewed === true,
      stale: rowByPath.get(artifact.path)?.stale === true,
    })),
    reviewLine: review.line,
  };
}

async function loadDetailInputs(
  deps: CardDetailDeps,
  card: WorkerCard,
  cardId: string,
) {
  const comments = readComments(deps.db, cardId);
  const openQuestions = await readOpenQuestions(deps, card);
  const { pending, expired: expiredQuestions } = openQuestions;
  const workspace = await readWorkspace(deps, card);
  const mentionedFiles = await readMentionedFiles(deps, card, workspace);
  const attachments = readAttachments(deps, card, workspace);
  const fileEnvironmentId = await readFileEnvironment(deps, card, cardId);
  const reviewed = await readReviewedArtifacts(deps, card, workspace, cardId);
  await recordContrastQuestions(deps, card, workspace.path);
  const activity = effectiveActivity(card, openQuestions.openCount);
  const preset = deps.getReliablePreset(card.kind === "explore" ? "explore" : "research", card.id);
  const [workerHistory, questionStaleness, hold] = await Promise.all([
    deps.workers.history(cardId),
    deps.stalenessForQuestions(cardId, [...pending, ...expiredQuestions]),
    readHold(deps, card),
  ]);
  return {
    card, workspace, comments, pending, expired: expiredQuestions, mentionedFiles, attachments,
    fileEnvironmentId, artifacts: reviewed.artifacts,
    reviewLine: reviewed.reviewLine, activity, preset,
    workerHistory, questionStaleness, stageSkips: null,
    hold,
    fileLocks: null,
  };
}

/**
 * The host's hold on this card, or null.
 *
 * Read here, on the detail, rather than on the board: the board would pay one
 * queue call per card to learn a state the 45s sync already wrote to
 * `activity`, and the reason is only worth a round trip to someone who has
 * opened the card to ask. The board says "waiting on the host"; this says why.
 */
async function readHold(deps: CardDetailDeps, card: WorkerCard) {
  if (!card.worker_thread_id) return null;
  const hold = await readHostHold(deps.bb, card.worker_thread_id);
  return hold ? { ...hold, summary: holdSentence(hold) } : null;
}


async function readWorkspace(
  deps: CardDetailDeps,
  card: WorkerCard,
): Promise<{ projectName: string; path: string | null; hostId: string | null }> {
  const workspace = await deps.cardWorkspace(card);
  let projectName = card.project_id;
  if (card.workspace_kind === "project") {
    try {
      projectName = (await deps.bb.sdk.projects.get({ projectId: card.project_id })).name;
    } catch {
      /* project removed; keep card viewable */
    }
  }
  return {
    projectName,
    path: workspace?.path ?? null,
    hostId: workspace?.hostId ?? null,
  };
}

async function readMentionedFiles(
  deps: CardDetailDeps,
  card: WorkerCard,
  workspace: { path: string | null; hostId: string | null },
) {
  const files = await deps.detectMentionedFiles(deps.bb, workspace.path, card.prompt);
  if (!workspace.hostId) return [];
  return files.map((file) => ({
    ...file,
    hostId: workspace.hostId!,
    relPath: workspace.path
      ? deps.workspaceRelative(workspace.path, file.absolutePath) ??
        (isAbsolute(file.path) ? null : file.path)
      : null,
  }));
}

function readAttachments(
  deps: CardDetailDeps,
  card: WorkerCard,
  workspace: { path: string | null; hostId: string | null },
) {
  return deps.cardAttachments(card.attachments).map((attachment) => {
    const path = String(attachment.path ?? "");
    const absolute = workspace.path
      ? isAbsolute(path) ? path : join(workspace.path, path)
      : path;
    return {
      ...attachment,
      display: deps.workspaceRelative(workspace.path ?? "", path) ?? basename(path),
      relPath: workspace.path ? deps.workspaceRelative(workspace.path, absolute) : null,
      absolutePath: absolute,
      hostId: workspace.hostId,
    };
  });
}

async function readFileEnvironment(
  deps: CardDetailDeps,
  card: WorkerCard,
  cardId: string,
): Promise<string | null> {
  const hasRecoveryCheckout = card.workspace_kind === "exploratory" &&
    Boolean(deps.db.prepare("SELECT 1 FROM workspace_recoveries WHERE card_id = ?").get(cardId));
  const fileEnvironmentId = !hasRecoveryCheckout && card.worker_thread_id
    ? await deps.bb.sdk.threads
        .get({ threadId: card.worker_thread_id })
        .then((thread) => {
          const id = (thread as { environmentId?: unknown }).environmentId;
          return typeof id === "string" && id ? id : null;
        })
        .catch(() => null)
    : null;
  return fileEnvironmentId;
}

/** What the card's lock surfaces need from an enriched scope. Narrow on
 * purpose: the enriched row is a record the card renders, and this is the one
 * part the server itself reads back. */
function readComments(db: Db, cardId: string) {
  return (db
    .prepare("SELECT * FROM comments WHERE card_id = ? ORDER BY created_at ASC")
    .all(cardId) as Array<Record<string, unknown>>).map((row) => ({
    id: String(row.id),
    target: row.target as "card" | "scope" | "task",
    targetId: String(row.target_id),
    author: row.author as "user" | "agent",
    body: String(row.body),
    createdAt: Number(row.created_at),
  }));
}

function effectiveActivity(card: WorkerCard, openQuestions: number | null) {
  // The rule lives in `lib/card-activity.mjs` so the board projection and this
  // detail projection cannot answer the same question differently.
  return projectedActivity(
    card.activity as "idle" | "running" | "awaiting-answer" | "error" | "held",
    openQuestions,
  );
}



