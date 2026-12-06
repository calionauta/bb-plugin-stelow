/**
 * A pause is a person stopping a card on purpose, and it is the one door in this
 * plugin that stops work WITHOUT ending the card.
 *
 * Archive already stopped a worker, but it also resolved the card's open
 * questions, took it off the board and put it beyond every person-facing action
 * except Delete and Restore. There was no way to say "not now" — so the
 * alternatives were to leave a card burning turns or to archive it and lose the
 * place, and `card_81ai9nag` asked for the missing middle.
 *
 * The rules live here, pure and imported by the handler, the hero and the board:
 *
 * - **Pausing is not archiving.** The stage is never touched, so resume returns
 *   to the stage the card stopped on and not to the phase's entry stage.
 * - **Pausing is not a drag target.** `paused` is not a board column, and every
 *   card move is refused while it holds — a drag is the most accidental gesture
 *   in the UI and reviving a stopped worker is not something it may do.
 * - **It is reversible by exactly one decision.** `resumeCard` is a named RPC,
 *   never a status write any poll can reach; nothing automated writes `paused`
 *   in either direction.
 * - **A paused card's questions close, and Resume re-asks.** They are not
 *   answerable: a question belongs to the worker that asked it, and that
 *   worker is gone. Leaving the rows open while the card renders none is the
 *   phantom wait this file's rules forbid, so pause closes them with reason
 *   "paused" and names it in the trail. `resumeCard`'s fresh worker re-asks
 *   what it still needs; `PAUSED_ANSWER_REFUSAL` covers the RPC/CLI caller.
 */
import { PAUSED_STATUS, cardStatusLabel, isTerminalCardStatus } from "./card-status.mjs";
import { stageLabel } from "./workflow-vocabulary.mjs";

/**
 * Why this card cannot be paused, or null when it can.
 *
 * A parked card has nothing to stop, and a finished one is already stopped for
 * good — both refusals name what the reader can do instead, because a refusal
 * without an exit is a deadlock with a good error message.
 */
export function pauseRefusal(card, { lightweight = false } = {}) {
  if (!card) return "This card no longer exists.";
  if (card.status === PAUSED_STATUS) {
    return `This card is already paused (at ${stageLabel(card.stage)}). Resume it, or archive it to end it.`;
  }
  if (isTerminalCardStatus(card.status)) {
    return `This card is ${cardStatusLabel(card.status).toLowerCase()} — a pause stops running work, `
      + "and nothing is running. Restore it first if it should continue.";
  }
  if (lightweight) {
    return "Pause applies to Build cards, which keep a stage to return to. "
      + "A Research or Explore card stops by archiving it, and Restore brings back its place.";
  }
  if (!card.worker_thread_id) {
    return "This card has no worker to stop. Start it first, or archive it — nothing is running.";
  }
  return null;
}

/**
 * Why this card cannot be resumed, or null when it can.
 *
 * Names the state the card IS in, because "not paused" alone leaves the reader
 * guessing which of five states they are looking at and what its own action is.
 */
export function resumeRefusal(card) {
  if (!card) return "This card no longer exists.";
  if (card.status !== PAUSED_STATUS) {
    return `This card is not paused (${cardStatusLabel(card.status) || card.status}). `
      + "Resume only continues a card that a person paused; nothing here is stopped.";
  }
  return null;
}

/**
 * The write that pauses: the status, an idle activity, and no worker.
 *
 * The thread id is cleared on purpose. `workers.stop` archives the thread, and a
 * card that keeps pointing at an archived thread offers Open thread for a
 * conversation nobody can reach and Resume against a dead id — the exact pair
 * `projectGoneThread` exists to repair. Resume opens a new worker either way, so
 * the id has no reader; the thread itself stays in Worker history, recorded when
 * it was spawned.
 */
export function pauseUpdates() {
  return { status: PAUSED_STATUS, activity: "idle", worker_thread_id: null };
}

/**
 * The trail entry a pause leaves: what stopped, where, and how to continue.
 *
 * The questions are stated without a count, and that is deliberate. A decision
 * lives in up to two stores — a live ask on the thread, a `question` inbox row,
 * a recovery row in `expired_questions` — and every attempted count of "how many
 * were open" had to pick one, which is how this trail came to print "No
 * questions were open." over a card holding a timed-out one. The sentence says
 * what is true of all of them instead: they went quiet with the worker.
 */
export function pauseTrail({ stageLabel, threadId }) {
  return [
    `Paused at ${stageLabel}. Nothing is running and the card kept its place:`,
    "its stage and its checkout are unchanged.",
    "Any question the paused worker had open went quiet with it and the card offers",
    "no answer form until Resume's new worker re-asks what it needs.",
    `Resume in the card actions menu continues from ${stageLabel} with a new worker;`,
    threadId ? `the paused worker thread ${threadId} stays in Worker history.` : "",
  ].filter(Boolean).join(" ");
}

/**
 * The refusal both answer doors share while a card is paused.
 *
 * Answering is how a worker is resumed, and there is no worker: a recorded
 * answer here would look like a decision the card acted on. The door that works
 * is Resume, so it is named.
 */
export const PAUSED_ANSWER_REFUSAL =
  "This card is paused — Resume it to continue from its stage; the new worker re-asks anything it still needs a decision on.";
