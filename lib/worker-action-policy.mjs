// Card lifecycle controls must agree with the card state. Keep this pure and
// shared so a visual convenience cannot reopen a terminal card or imply that
// a healthy, active worker needs recovery.
import { PAUSED_STATUS } from "./card-status.mjs";

export function isArchivedCard(card) {
  return card?.status === "archived";
}

/** Whether a person has stopped this card on purpose (see lib/card-pause.mjs). */
export function isPausedCard(card) {
  return card?.status === PAUSED_STATUS;
}

// Archived is terminal: no background poll, event, or error path may move a
// card back out (e.g. a stopping worker thread settling after Archive must
// not flip the card to completed). updateCard strips such resuscitations so
// every current and future writer is covered by one rule. Archiving itself
// (anything -> archived) and idempotent re-archives always pass through.
export function stripArchivedResuscitation(previousStatus, fields) {
  if (previousStatus !== "archived" || fields == null) return fields;
  if (fields.status === undefined || fields.status === "archived") return fields;
  const { status: _dropped, ...rest } = fields;
  return rest;
}

// `paused` gets the same protection for the same reason, and this one is
// belt-and-braces on purpose. Three rounds of review found three separate
// writers that could walk a paused card out of the state — an advance, a
// promotion, `bb stelow done` — each guarded one at a time, each found only
// because a reviewer drove it. A per-writer perimeter is the wrong shape for a
// status a PERSON owns: the next writer nobody thought of is the next bug, and
// `done` was already reachable from the worker `resumeCard` spawns.
//
// So the choke point refuses too. `updateCard` strips any status write while the
// card is paused, except the two writers that legitimately leave the state:
// Archive (any -> archived, which ends the card and is always a person's
// decision) and Resume (which opts in the way `restoreCard` opts in to leaving
// Archived). Everything else a writer might want to change — activity, errors,
// text — still lands, so this cannot wedge a card: it only refuses to change
// WHICH state it is in.
export function stripPausedResuscitation(previousStatus, fields, leavePaused = false) {
  if (leavePaused) return fields;
  if (previousStatus !== PAUSED_STATUS || fields == null) return fields;
  // Archiving is always allowed, exactly as `stripArchivedResuscitation` lets
  // anything -> archived through: archiving a paused card is a decision the
  // person makes, it is the ending the pause deliberately does not do, and AC4
  // requires it to behave as it does for any started card. The status this
  // strip guards is the one that would RESUME work
  // (`completed`, `in-progress`, `draft`, `blocked`), not the one that ends it.
  if (fields.status === undefined || fields.status === PAUSED_STATUS || fields.status === "archived") {
    return fields;
  }
  const { status: _dropped, ...rest } = fields;
  return rest;
}

/** Both terminal-state rules in one call: Archived (terminal to everything) and
 *  `paused` (a decision only Resume leaves, or Archive ends). One function
 *  rather than two nested calls at every write site, so a new choke point cannot
 *  apply half the rule by forgetting the second wrapper. */
export function stripResuscitations(previousStatus, fields, { leavePaused = false } = {}) {
  return stripPausedResuscitation(
    previousStatus,
    stripArchivedResuscitation(previousStatus, fields),
    leavePaused,
  );
}

/**
 * Whether this card has a worker to stop.
 *
 * The CARD SHAPE the UI passes is camelCase (`workerThreadId`), and a policy
 * that read only the snake_case row field answered "no worker" forever: Pause
 * was silently never offered in the card actions menu while the hero — which
 * reads the camelCase field — offered it. Both spellings are accepted because
 * this module is handed cards from two layers, and being wrong here is
 * invisible: a false makes the action disappear, not crash.
 */
function hasWorker(card) {
  return Boolean(card?.workerThreadId ?? card?.worker_thread_id);
}

/**
 * A Build card keeps a stage to return to; the lightweight tracks do not pause.
 *
 * `pauseRefusal(card, { lightweight: true })` refuses every Research and Explore
 * card on the server, so offering Pause on one is an offer that only produces a
 * refusal. The hero is handed no `onPause` on those tracks; this is the same
 * rule where the menu reads it. An unknown kind is treated as not-pausable for
 * the same reason: the server will refuse, and a hidden entry hides nothing the
 * reader can use.
 */
function isBuildCard(card) {
  return card?.kind === "build";
}

export function workerActionPolicy(card, needsAttention = false) {
  const archived = isArchivedCard(card);
  const paused = isPausedCard(card);
  const hasActiveWorker = card?.activity === "running" || card?.activity === "awaiting-answer";
  const recoverable = card?.activity === "error"
    || (card?.activity === "idle" && needsAttention);

  return {
    archived,
    paused,
    hasActiveWorker,
    showPresetControls: !archived && !paused,
    showRestartFresh: !archived && recoverable,
    // Pause and Resume are each other's mirror image, and neither is offered
    // for an archived card (Restore is the only door out) or for a card with
    // nothing to stop. Only a Build card can pause at all: the lightweight
    // tracks have no stage to return to, which is what their refusal says.
    // Resume stands alone on a paused card: it is that state's one primary
    // action, so the recovery family stands down.
    showPause: !archived && !paused && isBuildCard(card) && hasWorker(card),
    showResume: paused,
    showArchive: !archived,
    showDelete: archived,
    // Restore is the only door out of Archived, and only a person can open
    // it: a separate confirmed action in Manage, never a drag, never a poll.
    showRestore: archived,
    // Discard is offered everywhere except terminal Done: preview gates on
    // git evidence, so a clean checkout refuses honestly instead of hiding.
    showDiscard: card?.status !== "completed" && card?.status !== "blocked",
  };
}

export function workerSectionPolicy(card, needsAttention = false, { hasGithubLink = false, historyCount = 0 } = {}) {
  const actions = workerActionPolicy(card, needsAttention);
  return {
    ...actions,
    showSection: actions.showPresetControls || hasGithubLink || historyCount > 0,
  };
}
