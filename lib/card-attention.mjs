import { pendingReview } from "./board-list-presentation.mjs";
import { cardIsStalled } from "./card-stall.mjs";
import { PAUSED_STATUS } from "./card-status.mjs";

/**
 * Whether a card is past its own life.
 *
 * `paused` is deliberately NOT here: it is a stop with a door, and every reader
 * of this predicate uses the answer to decide whether to render an action. A
 * paused card rendered as terminal would lose Resume, which is the only exit it
 * has. Terminality here answers "may anything move this card", and a person
 * holding `resumeCard` may.
 */
export function cardIsTerminal(card) {
  return card.status === "completed" || card.status === "archived" || card.status === "blocked";
}

export function cardIsPaused(card) {
  return card.status === PAUSED_STATUS;
}

/**
 * The board tile offers a Resume, and it is a DIFFERENT promise from the stalled
 * worker's: a stall is a worker that ran out of output and needs a nudge in
 * place, while a pause is a worker a person stopped and needs STARTED again.
 * Both used to funnel into `retryWorker`, which nudges a thread — and a paused
 * card has no thread, so Retry answers "This card has no worker thread."
 *
 * So a paused card answers `false` here and carries its own footer button. The
 * card owns one primary action per state, and the paused state's primary action
 * is not the stalled state's.
 */
export function cardCanResume(card) {
  return !cardIsTerminal(card)
    && !cardIsPaused(card)
    && Boolean(card.workerThreadId)
    && (card.activity === "error" || cardIsStalled(card));
}

/**
 * The paused card's own action: Resume, and only for a card whose state is
 * actually paused. Kept separate from `cardCanResume` on purpose — merging them
 * is what makes one button promise two different things.
 */
export function cardCanResumePaused(card) {
  return cardIsPaused(card) && !cardIsTerminal(card);
}

/**
 * The amber chip, which means "there is something here for you to do".
 *
 * An ALLOWLIST, not a denylist, and the allowlist is one state wide. Every
 * other activity renders its own pill (ActivityPill), and the pair must never
 * say the same thing twice — so `idle` is the only state left for the chip to
 * carry. The two callers that compute `needsAttention` could each widen it one
 * day, and a denylist would then light a card that needs nothing: the amber
 * chip is the signal people learn to trust, so it may only appear for a stall a
 * person can clear. A held card is exactly the state that must never produce
 * one — it rendered as a pause until this became an allowlist.
 *
 * The predicate is `cardIsStalled`, shared with the pause chip and the Resume
 * button rather than written out here a third time. What this function adds is
 * the READ of that predicate by the amber channel; what it must not add is a
 * second copy of the condition, because a copy is how the board ended up
 * rendering one pause as two chips.
 */
export function cardShowsAttention(card) {
  return cardIsStalled(card);
}

export function cardNeedsReview(card) {
  return pendingReview(card);
}
