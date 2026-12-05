import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { isClaimTerminal } from "../../lib/card-terminal.mjs";
import { PAUSED_STATUS } from "../../lib/card-status.mjs";
import { resolveCardMove } from "../../lib/card-move.mjs";
import { splitActionState } from "../../lib/split-proposal.mjs";
import { isArchivedCard } from "../../lib/worker-action-policy.mjs";
import { holdSentence, holdUpdates } from "../../lib/host-hold.mjs";
import { restoreCard } from "./card-restore.js";
import { sendAgentInput, sendError } from "./thread-send.js";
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
  cardStageSlug: (card: WorkerCard) => Promise<string | null>;
  fetchPendingAsks: (threadId: string) => Promise<unknown[] | null>;
  openExpiredQuestionIds: (cardId: string) => string[];
  logCardComment: (
    cardId: string,
    target: string,
    targetId: string,
    author: "user" | "agent",
    body: string,
  ) => string;
  resetAutoContinue: () => { count: number; stage: string | null };
  buildNudge: (card: WorkerCard) => string;
  buildContinueInput: (
    nudge: string,
    visibility: "public",
  ) => Parameters<BbPluginApi["sdk"]["threads"]["send"]>[0]["input"];
  splitRequestNudge: string;
  phaseEntryStages: Record<string, string>;
  /**
   * Every stage to the phase that owns it, from the workflow catalog — NOT
   * derivable from `phaseEntryStages`, which only knows each phase's FIRST
   * stage. Reverse-engineering it from those would classify `critique` and miss
   * `plan-gate`, `shape`, `verification` and `audit`, which are exactly the
   * stages a card is actually sitting in when this matters.
   */
  stagePhases: Record<string, string>;
  errors: { cardNotFound: string; cardArchived: string };
};

export function createCardOperationsHandlers(deps: CardOperationsDeps) {
  return {
    retryWorker: (input: { cardId: string }) => retryWorker(deps, input),
    startWorker: (input: { cardId: string }) => startWorker(deps, input),
    restartWorker: (input: { cardId: string }) => restartWorker(deps, input),
    requestSplitProposal: (input: { cardId: string }) =>
      requestSplitProposal(deps, input),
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
    deps.buildContinueInput(deps.buildNudge(card), "public"),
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

/**
 * Why Retry must refuse this card, or null when the thread can be nudged.
 *
 * A paused card is not a stalled one: its worker is gone on purpose, so there is
 * no thread to nudge and Resume is the only door — Retry would report a missing
 * thread for a state the reader themselves created, which is why pause is
 * checked before the thread is.
 */
function retryRefusalFor(deps: CardOperationsDeps, card: WorkerCard): string | null {
  if (card.status === PAUSED_STATUS) {
    return "This card is paused — Resume it in the card actions menu to continue from its stage.";
  }
  if (card.status === "archived") return deps.errors.cardArchived;
  if (card.status === "completed" || card.status === "blocked") {
    return "This card is completed — comment on it to reopen, or restart fresh.";
  }
  return null;
}

/**
 * Why a start or restart must refuse this card, or null.
 *
 * A paused card is stopped on purpose, so both spawn doors refuse it and name
 * Resume. This lives at the handler rather than in the UI because the RPC, the
 * CLI and the bulk bar all reach `startWorker` — a guard one of them can
 * bypass is a promise the others break. `workers.fresh` cannot carry it: it
 * refuses only archived cards, and a pause is reversible.
 */
function spawnRefusalFor(deps: CardOperationsDeps, card: WorkerCard | undefined): string | null {
  if (!card) return deps.errors.cardNotFound;
  if (card.status === PAUSED_STATUS) {
    return "This card is paused — Resume it in the card actions menu to continue from its stage.";
  }
  return null;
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

async function requestSplitProposal(
  deps: CardOperationsDeps,
  { cardId }: { cardId: string },
) {
  const card = deps.getCard(cardId);
  if (!card) return { ok: false, error: deps.errors.cardNotFound };
  if (isArchivedCard(card))
    return { ok: false, error: deps.errors.cardArchived };
  if (!card.worker_thread_id)
    return { ok: false, error: "This card has no worker thread." };
  const open = deps.db
    .prepare("SELECT 1 FROM split_proposals WHERE card_id = ? AND selected IS NULL")
    .get(cardId);
  const live = (await deps.fetchPendingAsks(card.worker_thread_id)) ?? [];
  const refusal = await splitRefusal(deps, card, open, live);
  if (refusal) return { ok: false, error: refusal };
  try {
    await deps.bb.sdk.threads.send({
      threadId: card.worker_thread_id,
      mode: "auto",
      input: [{ type: "text", text: deps.splitRequestNudge, mentions: [] }],
    });
  } catch (error) {
    return { ok: false, error: sendError(error) };
  }
  deps.logCardComment(
    cardId,
    "card",
    cardId,
    "agent",
    "Split proposal requested — the worker will ask with --tag split.",
  );
  deps.bb.realtime.publish("card-state", { cardId });
  return { ok: true, error: null };
}

async function splitRefusal(
  deps: CardOperationsDeps,
  card: WorkerCard,
  open: unknown,
  live: unknown[],
): Promise<string | null> {
  const action = splitActionState({
    kind: card.kind,
    stage: await deps.cardStageSlug(card),
    status: card.status,
    archived: false,
    openProposal: Boolean(open),
    openQuestions: live.length + deps.openExpiredQuestionIds(card.id).length,
    hasWorker: true,
  });
  return action.ok ? null : action.reason ?? "A split cannot be proposed on this card right now.";
}

async function moveCard(
  deps: CardOperationsDeps,
  { cardId, status }: { cardId: string; status: string },
) {
  const card = deps.getCard(cardId);
  if (!card) return { ok: false, error: deps.errors.cardNotFound };
  // A paused card moves only by Resume: a drag to a phase column would write a
  // live status and spawn a worker, which is exactly the resurrection a gesture
  // must never perform. Archive is the one exception — putting a stopped card
  // away is the same act it is on any other started card, and refusing it here
  // would leave Delete as the only way to clear a paused card.
  if (card.status === PAUSED_STATUS && status !== "archived") {
    return { ok: false, error: "This card is paused. Resume it to continue from its stage, or archive it to end it." };
  }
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
    // The card's real position. Without it the resolver cannot tell a one-phase
    // advance from a jump over the phases that produce the artifacts the target
    // is meant to review, and it used to permit the jump.
    stage: card.stage,
    stagePhases: deps.stagePhases,
    phaseEntryStages: deps.phaseEntryStages,
  });
  if (!decision.ok) return { ok: false, error: decision.error };
  const sameColumn = decision.move.type === "status"
    ? card.status === decision.move.status
    : card.stage === phaseEntryStage(deps, decision.move.phase);
  if (sameColumn) return { ok: true, error: null };
  if (decision.move.type === "status")
    return moveStatus(deps, card, cardId, decision.move.status);
  return movePhase(deps, card, cardId, decision.move.phase);
}

function phaseEntryStage(deps: CardOperationsDeps, phase: string): string | undefined {
  return deps.phaseEntryStages[phase];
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

async function movePhase(
  deps: CardOperationsDeps,
  card: WorkerCard,
  cardId: string,
  phase: string,
) {
  const entry = deps.phaseEntryStages[phase];
  if (!entry) return { ok: false, error: "Unknown phase." };
  const previous = { stage: card.stage, status: card.status };
  deps.updateCard(cardId, {
    stage: entry,
    status: entry === "triage" ? "draft" : "in-progress",
  });
  if (card.worker_thread_id) return { ok: true, error: null };
  const started = await deps.workers.fresh(cardId, "start");
  if (!started.ok) {
    deps.updateCard(cardId, previous);
    return { ok: false, error: started.error };
  }
  deps.bb.realtime.publish("card-state", { cardId });
  return { ok: true, error: null };
}

/** A refusal that names the exit when the worker thread itself is gone. */
function retryRefusal(error: string): string {
  if (/thread is archived|archived thread/i.test(error)) {
    return "This card's worker thread is archived. Restart the card to open a fresh worker.";
  }
  return error;
}
