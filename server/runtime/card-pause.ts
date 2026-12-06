/**
 * Pause and resume: the two named actions that write and leave `paused`.
 *
 * Their own module rather than three functions inside `card-lifecycle.ts` for
 * the reason `card-restore.ts` exists: that file sits at its size budget, and
 * these two are a self-contained seam — a card, a worker facade, and the claim
 * release — with injected collaborators. It also keeps the rule that `paused`
 * has exactly two authors visible in one place: `pauseCard` writes it, and
 * `resumeCard` is the only thing that writes it away. Nothing in the sync poll,
 * the reconciler, a board move or an answer door can produce either, which is
 * what makes this a decision instead of a state automation can wander into.
 *
 * The order of operations is the contract, and the same one outline the other
 * terminal paths use:
 *
 *   pause:  stop the native runs (refuse if they will not stop), stop the
 *           worker, sweep the scope batches, write the card, release claims,
 *           leave the trail.
 *   resume: flip the status first (a spawn refuses a paused card), spawn, and
 *           roll the status back if the spawn fails — a card must never claim
 *           in-progress with no worker behind it.
 *
 * A refusal that halts the pause leaves the card exactly as it was. That is why
 * the run stop happens before any card write: half-pausing — a stopped run, a
 * live worker, a status nobody chose — is worse than not pausing at all.
 */
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { pauseRefusal, pauseTrail, pauseUpdates, resumeRefusal } from "../../lib/card-pause.mjs";
import { resolveActionInboxEvents } from "../../lib/inbox-events.mjs";
import { isLightweightKind } from "../../lib/tracks.mjs";
import { stageLabel } from "../../lib/workflow-vocabulary.mjs";
import { restoreTargetStatus } from "./card-restore.js";
import type { WorkerCard } from "../workers-types.js";

type Db = ReturnType<BbPluginApi["storage"]["database"]>;

export type CardPauseDeps = {
  db: Db;
  bb: BbPluginApi;
  /** Reads the clock for the inbox close, so a pause is recorded at its own time. */
  now: () => number;
  getCard: (cardId: string) => WorkerCard | undefined;
  workers: {
    stop: (threadId: string | null) => Promise<unknown>;
    fresh: (cardId: string, reason: "start" | "restart") => Promise<{
      ok: boolean;
      error: string | null;
    }>;
  };
  /** Stops the native runs this card still owns; false when one will not stop. */
  stopOwnedRuns: (cardId: string, reason: string) => Promise<boolean>;
  /** Sweeps the card's scope batches so no batch still believes it owns files. */
  cancelScopeBatches: (cardId: string, reason: string) => void;
  updateCard: (
    cardId: string,
    values: Record<string, unknown>,
    options?: { leavePaused?: boolean },
  ) => void;
  releaseClaims: (cardId: string) => Promise<void>;
  logCardComment: (
    cardId: string,
    target: "card" | "scope" | "task",
    targetId: string,
    author: "user" | "agent",
    body: string,
  ) => string;
  /**
   * The environment id of the checkout this card owns, or null when it has none.
   * Used only to read the push state before stopping anything: a pause during a
   * `git push` is the half-pause this feature must refuse, and the publication
   * panel is the surface that already treats a running push as "Check result
   * instead of starting another".
   */
  cardEnvironmentId: (card: WorkerCard) => Promise<string | null>;
  /** The live `Stelow push` shell for that environment, or null. */
  livePushShell: (environmentId: string) => Promise<{ id: string } | null>;
  errors: { cardNotFound: string };
};

export function createCardPauseHandlers(deps: CardPauseDeps) {
  return {
    pauseCard: (input: { cardId: string }) => pauseCard(deps, input),
    resumeCard: (input: { cardId: string }) => resumeCard(deps, input),
  };
}

async function pauseCard(
  deps: CardPauseDeps,
  { cardId }: { cardId: string },
) {
  const card = deps.getCard(cardId);
  if (!card) return { paused: false, error: deps.errors.cardNotFound };
  const refusal = pauseRefusal(card, { lightweight: isLightweightKind(card.kind) });
  if (refusal) return { paused: false, error: refusal };
  // A push already in flight is the case the ticket names as must-refuse: the
  // worker is not the only thing using that checkout, and stopping it mid-push
  // would leave the trail claiming a clean stop over a `git push` still running
  // against the directory the trail says was kept. Checked before the native-run
  // stop so a refusal leaves the card exactly as it was.
  const pushRefusal = await publishingRefusal(deps, card);
  if (pushRefusal) return { paused: false, error: pushRefusal };
  // A native run that will not stop must abort the pause, not survive it: the
  // card would then be paused with a workflow still burning tokens against it.
  if (!await deps.stopOwnedRuns(cardId, "card-paused")) {
    return {
      paused: false,
      error: "The card's native workflow run would not stop, so the card was not paused. Try again, or archive the card.",
    };
  }
  const threadId = card.worker_thread_id;
  await deps.workers.stop(threadId);
  deps.cancelScopeBatches(cardId, "card-paused");
  closeQuestionRows(deps, cardId);
  deps.updateCard(cardId, pauseUpdates());
  await deps.releaseClaims(cardId);
  deps.logCardComment(
    cardId,
    "card",
    cardId,
    "user",
    pauseTrail({
      stageLabel: stageLabel(card.stage),
      threadId,
    }),
  );
  deps.bb.realtime.publish("card-state", { cardId });
  deps.bb.realtime.publish("board-changed", { cardId });
  return { paused: true, error: null };
}

/** The card's open question rows close with the worker that asked them.
 *
 * Leaving them open is a phantom wait — the card shows no questions (its thread
 * is gone), so the inbox row pointing here has nothing behind it, and the answer
 * door refuses. Reason "paused" says what happened without claiming the question
 * was answered; Resume's worker re-asks what it needs.
 *
 * The `expired_questions` rows are NOT marked answered: nobody answered them,
 * and a question belongs to the worker that asked it (`card-restore-pending`
 * settled that for the archive path). `servesNoQuestions` keeps them off the
 * card — the row is the record, the surface is what must not lie. */
function closeQuestionRows(deps: CardPauseDeps, cardId: string) {
  resolveActionInboxEvents(deps.db, cardId, deps.now(), ["question"], "paused");
}

async function publishingRefusal(deps: CardPauseDeps, card: WorkerCard) {
  // A live push refuses the pause; an UNREADABLE one does not. Those are two
  // different facts and the difference is deliberate: a push we can see running
  // is a checkout in use, while a failed read means the host SDK could not
  // answer — and treating "cannot read" as "busy" would make Pause permanently
  // unusable on a broken host, which is its own trap. So both reads fall through
  // to the pause, and only a shell we actually saw refuses it.
  const environmentId = await deps.cardEnvironmentId(card).catch(() => null);
  if (!environmentId) return null;
  const live = await deps.livePushShell(environmentId).catch(() => null);
  if (!live) return null;
  return "A push is running in this card's checkout, so the card was not paused. "
    + "Wait for it to finish (Check result in the publication panel), then pause — "
    + "or Archive the card to stop it now.";
}

async function resumeCard(
  deps: CardPauseDeps,
  { cardId }: { cardId: string },
) {
  const card = deps.getCard(cardId);
  if (!card) return { ok: false, error: deps.errors.cardNotFound };
  const refusal = resumeRefusal(card);
  if (refusal) return { ok: false, error: refusal };
  // The stage is the whole point of a pause, so it is read from the row and
  // never re-derived: resume returns to where the card stopped, not to the
  // phase's entry stage, and not to whatever state.md last said. The STATUS is
  // derived by the same rule restore uses, because no previous-status column
  // exists — one rule for "what status a card at this stage holds", not a
  // second one that can disagree with it.
  const previous = { status: card.status, activity: card.activity };
  // `leavePaused` is what opens the door the writer-side strip closes: Resume is
  // the one action that means to take the card out of `paused`, and it says so
  // explicitly rather than being recognised by shape. Everything else that
  // writes a card while it is paused keeps its activity, error and text writes
  // and loses only the status change — which is the fact nobody gets to decide.
  deps.updateCard(
    cardId,
    { status: restoreTargetStatus(card.stage), activity: "idle" },
    { leavePaused: true },
  );
  const started = await deps.workers.fresh(cardId, "restart");
  if (!started.ok) {
    deps.updateCard(cardId, previous, { leavePaused: true });
    return { ok: false, error: started.error };
  }
  deps.logCardComment(
    cardId,
    "card",
    cardId,
    "user",
    `Resumed at ${stageLabel(card.stage)} with a fresh worker. The card kept its stage and its checkout; `
    + "the questions the paused worker had open closed with it, and this worker re-asks what it needs.",
  );
  deps.bb.realtime.publish("card-state", { cardId });
  deps.bb.realtime.publish("board-changed", { cardId });
  return { ok: true, error: null };
}
