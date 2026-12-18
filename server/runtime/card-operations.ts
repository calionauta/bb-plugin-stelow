import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { isClaimTerminal } from "../../lib/card-terminal.mjs";
import { resolveCardMove } from "../../lib/card-move.mjs";
import { isArchivedCard } from "../../lib/worker-action-policy.mjs";
import { holdSentence, holdUpdates } from "../../lib/host-hold.mjs";
import { restoreCard } from "./card-restore.js";
import { sendAgentInput } from "./thread-send.js";
import { buildContinueInput } from "../../lib/worker-continuation.mjs";
import { readHostHold } from "./worker-hold.js";
import type { WorkerCard } from "../workers-types.js";

type Db = ReturnType<BbPluginApi["storage"]["database"]>;

type CardOperationsDeps = {
  db: Db;
  bb: BbPluginApi;
  now: () => number;
  getCard: (cardId: string) => WorkerCard | undefined;
  workers: {
    fresh: (cardId: string, reason: "start" | "restart") => Promise<{
      ok: boolean;
      error: string | null;
    }>;
    stop: (threadId: string | null) => Promise<unknown>;
  };
  updateCard: (
    cardId: string,
    values: Record<string, unknown>,
    options?: { suppressCompletionEvent?: boolean; restoreFromArchive?: boolean },
  ) => void;
  releaseClaims: (cardId: string) => Promise<void>;
  recordStageEvent: (cardId: string, stage: string) => void;
  logCardComment: (
    cardId: string,
    target: "card" | "scope" | "task",
    targetId: string,
    author: "user" | "agent",
    body: string,
  ) => void;
  resetAutoContinue: () => { count: number; stage: string | null };
  recoveryNudge: (card: WorkerCard) => string;
  errors: { cardNotFound: string; cardArchived: string };
};

export function createCardOperationsHandlers(deps: CardOperationsDeps) {
  return {
    retryWorker: (input: { cardId: string }) => retryWorker(deps, input),
    startWorker: (input: { cardId: string }) => startWorker(deps, input),
    restartWorker: (input: { cardId: string }) => restartWorker(deps, input),
    moveCard: (input: { cardId: string; status: string }) =>
      moveCard(deps, input),
    restoreCard: (input: { cardId: string }) => restoreCard(deps, input),
  };
}

async function retryWorker(
  deps: CardOperationsDeps,
  { cardId }: { cardId: string },
) {
  const card = deps.getCard(cardId);
  if (!card) return { ok: false, error: "This card has no worker thread." };
  const refused = retryRefusalFor(deps, card);
  if (refused) return { ok: false, error: refused };
  const threadId = card.worker_thread_id;
  if (!threadId)
    return { ok: false, error: "This card has no worker thread." };
  // The card is held, so its next message is already queued and waiting for the
  // host. Resuming would queue a SECOND copy of a message that is about to be
  // delivered on its own — the button the card used to show in exactly this
  // state. Refuse, and name what releases it: a refusal without an exit is a
  // deadlock with a good error message.
  const hold = await readHostHold(deps.bb, threadId);
  if (hold) return { ok: false, error: holdSentence(hold) };
  const dispatch = await sendAgentInput(
    deps.bb,
    card,
    buildContinueInput(deps.recoveryNudge(card), "public"),
  );
  if (dispatch.delivery === "refused") {
    // The host's 409 "Thread is archived" is accurate and useless: the reader
    // pressed Retry and needs the door that exists. Restart opens a fresh
    // worker; Retry can never revive an archived thread.
    return { ok: false, error: retryRefusal(dispatch.error) };
  }
  if (dispatch.delivery === "queued") {
    // The host took it between the read and the send. Same card state as any
    // other hold, and the budget is untouched for the same reason.
    deps.updateCard(cardId, holdUpdates(card.last_assistant_text));
    deps.bb.realtime.publish("card-state", { cardId });
    return { ok: false, error: holdSentence(dispatch.hold) };
  }
  const reset = deps.resetAutoContinue();
  deps.updateCard(cardId, {
    activity: "running",
    last_error: null,
    auto_continue_count: reset.count,
    auto_continue_stage: reset.stage,
  });
  deps.bb.realtime.publish("card-state", { cardId });
  return { ok: true, error: null };
}

/** Why Retry must refuse this card, or null when the thread can be nudged. */
function retryRefusalFor(deps: CardOperationsDeps, card: WorkerCard): string | null {
  if (card.status === "archived") return deps.errors.cardArchived;
  if (card.status === "completed" || card.status === "blocked") {
    return "This card is completed. To continue it, start a new card or comment on it to reopen.";
  }
  return null;
}

function spawnRefusalFor(deps: CardOperationsDeps, card: WorkerCard | undefined): string | null {
  return card ? null : deps.errors.cardNotFound;
}

function startWorker(
  deps: CardOperationsDeps,
  { cardId }: { cardId: string },
) {
  const refusal = spawnRefusalFor(deps, deps.getCard(cardId));
  if (refusal) return Promise.resolve({ ok: false, error: refusal });
  return deps.workers.fresh(cardId, "start");
}

function restartWorker(
  deps: CardOperationsDeps,
  { cardId }: { cardId: string },
) {
  const refusal = spawnRefusalFor(deps, deps.getCard(cardId));
  if (refusal) return Promise.resolve({ ok: false, error: refusal });
  return deps.workers.fresh(cardId, "restart");
}

async function moveCard(
  deps: CardOperationsDeps,
  { cardId, status }: { cardId: string; status: string },
) {
  const card = deps.getCard(cardId);
  if (!card) return { ok: false, error: deps.errors.cardNotFound };
  // Archived is terminal, and the guard is on the DESTINATION rather than the
  // card: nothing may move a card OUT of archived, but a card already there
  // being dropped back onto the archived column is a no-op, not a violation.
  // Reading it the other way made the most common drag in this UI — nudging a
  // card a few pixels and letting go where it already sat — answer "This card
  // is archived" for a move that changes nothing.
  if (isArchivedCard(card)) {
    if (status === "archived") return { ok: true, error: null };
    return { ok: false, error: deps.errors.cardArchived };
  }
  const decision = resolveCardMove(card.kind, status, {
    hasWorker: Boolean(card.worker_thread_id),
  });
  if (!decision.ok) return { ok: false, error: decision.error };
  if (card.status === decision.move.status) return { ok: true, error: null };
  return moveStatus(deps, card, cardId, decision.move.status);
}

async function moveStatus(
  deps: CardOperationsDeps,
  card: WorkerCard,
  cardId: string,
  status: string,
) {
  if (status === "archived") await deps.workers.stop(card.worker_thread_id);
  if (status === "in-progress" && !card.worker_thread_id) {
    const started = await deps.workers.fresh(cardId, "start");
    if (!started.ok) return { ok: false, error: started.error };
  }
  // Archiving through the drag is a terminal move, and a terminal card shows no
  // worker state. Writing only `status` left five cards archived-and-`error`
  // (three), archived-and-`running` (one) and archived-and-`awaiting-answer`
  // (one): the hero rendered a live-looking state on a card the reader had just
  // put away. `cancelCard` always wrote `{status:"archived", activity:"idle"}`;
  // the drag reached the same place by a path that did not.
  const activity = status === "archived" ? { activity: "idle" as const } : {};
  deps.updateCard(cardId, { status, ...activity }, { suppressCompletionEvent: true });
  if (status === "completed") deps.recordStageEvent(cardId, "done");
  if (isClaimTerminal(status)) await deps.releaseClaims(cardId);
  return { ok: true, error: null };
}

/** A refusal that names the exit when the worker thread itself is gone. */
function retryRefusal(error: string): string {
  if (/thread is archived|archived thread/i.test(error)) {
    return "This card's worker thread is archived. Restart worker opens a fresh thread on the current preset.";
  }
  return error;
}
