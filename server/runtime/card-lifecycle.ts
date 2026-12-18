import { rmSync } from "node:fs";
import { deleteArchivedCards } from "./card-bulk-delete.js";
import type { WorkerCard } from "../workers-types.js";
import type { BbPluginApi } from "@get-bb/plugin-sdk";

type Db = ReturnType<BbPluginApi["storage"]["database"]>;
type Workspace = { path: string; hostId: string | null };

type CardLifecycleDeps = {
  db: Db;
  bb: BbPluginApi;
  getCard: (cardId: string) => WorkerCard | undefined;
  cardWorkspace: (card: WorkerCard) => Promise<Workspace | null>;
  workflowStateDir: (
    bb: BbPluginApi,
    rootPath: string,
    workflowId: string,
    dirHash: string,
  ) => Promise<string | null>;
  workers: {
    stop: (threadId: string | null) => Promise<unknown>;
    deleteCard: (cardId: string) => void;
  };
  updateCard: (cardId: string, values: Record<string, unknown>) => void;
  releaseClaims: (cardId: string) => Promise<void>;
  removeCardPreset: (cardId: string) => void;
  logCardComment: (
    cardId: string,
    target: string,
    targetId: string,
    author: "user" | "agent",
    body: string,
  ) => string;
  errors: { cardNotFound: string };
};

export function createCardLifecycleHandlers(deps: CardLifecycleDeps) {
  return {
    cancelCard: (input: { cardId: string }) => cancelCard(deps, input),
    deleteCard: (input: { cardId: string }) => deleteCard(deps, input),
    deleteArchivedCards: (input: { cardIds: string[] }) =>
      deleteArchivedCards((cardId) => deleteCard(deps, { cardId }), input.cardIds),
  };
}

async function cancelCard(deps: CardLifecycleDeps, { cardId }: { cardId: string }) {
  const card = deps.getCard(cardId);
  if (!card) return { archived: false };
  await deps.workers.stop(card.worker_thread_id);
  deps.updateCard(cardId, { status: "archived", activity: "idle" });
  await deps.releaseClaims(cardId);
  publishCardLifecycle(deps, cardId);
  return { archived: true };
}

async function deleteCard(deps: CardLifecycleDeps, { cardId }: { cardId: string }) {
  const card = deps.getCard(cardId);
  if (!card) return { deleted: false, error: deps.errors.cardNotFound };
  if (card.status !== "archived") return {
    deleted: false,
    error: "Only archived cards can be deleted. Archive it first.",
  };
  await deps.workers.stop(card.worker_thread_id);
  await deps.releaseClaims(cardId);
  await removeOwnedState(deps, card);
  deleteCardRows(deps, cardId);
  publishCardLifecycle(deps, cardId);
  return { deleted: true, error: null };
}

async function removeOwnedState(deps: CardLifecycleDeps, card: WorkerCard): Promise<void> {
  try {
    const workspace = await deps.cardWorkspace(card).catch(() => null);
    const stateDir = workspace?.path && card.dir_hash
      ? await deps.workflowStateDir(deps.bb, workspace.path, card.id, card.dir_hash).catch(() => null)
      : null;
    if (stateDir) rmSync(stateDir, { recursive: true, force: true });
  } catch {
    /* bookkeeping rows below still delete */
  }
}

function deleteCardRows(deps: CardLifecycleDeps, cardId: string): void {
  for (const table of ["comments", "expired_questions", "ask_contracts", "inbox_events", "artifact_reviews"]) {
    deps.db.prepare(`DELETE FROM ${table} WHERE card_id = ?`).run(cardId);
  }
  deps.removeCardPreset(cardId);
  deps.workers.deleteCard(cardId);
  deps.db.prepare("UPDATE github_imports SET card_id = NULL WHERE card_id = ?").run(cardId);
  deps.db.prepare("DELETE FROM cards WHERE id = ?").run(cardId);
}

function publishCardLifecycle(deps: CardLifecycleDeps, cardId: string): void {
  deps.bb.realtime.publish("card-state", { cardId });
  deps.bb.realtime.publish("board-changed", { cardId });
}
