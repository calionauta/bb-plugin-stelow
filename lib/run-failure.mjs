// Why a card's newest host run failed, read as one fact for the board.
//
// The board already had a failure chip, and it meant one thing: the WORKER THREAD
// stopped (`errorActivityLabel` reads `activity === "error"` + `last_error`). A host
// Workflows run is a different subsystem with a different remedy — "Retry run"
// releases the stage hold (`lib/failed-run-gate.mjs`), which is not the same action
// as the worker's "Retry". That second failure was recorded correctly and rendered
// nowhere: `reconcileSimpleState` (`server/execution-reconcile-run.ts`) writes the
// `execution_runs` row, a trail comment and an auto-retry attempt, and never writes
// the card row. So the fact existed and the board could not show it.
//
// Four decisions this module exists to hold, each one a mistake this card made
// once and is now shaped against:
//
// 1. NEWEST RUN, NOT "A FAILED RUN EXISTS". A card accumulates a run for every
//    stage it passed, so an un-cleared "some run failed" badge would mark healthy
//    cards broken forever — and nothing in this plugin can delete the failed row to
//    clear it. That wedge is why `lib/failed-run-gate.mjs` was rewritten away from
//    that reading; this board signal must not rebuild it. A later success, a
//    retry in flight, or a cancellation all clear the badge honestly, because they
//    are all newer evidence.
//
// 2. `rowid DESC` IS LOAD-BEARING, NOT DECORATION. `listExecutionRuns` orders by
//    `created_at DESC` alone, two runs can share a millisecond, and SQLite promises
//    no order for a tie — so "newest" would be whatever the scan happened to yield.
//    `blockingFailedRun` carries the same clause for the same reason.
//
// 3. CARD-SCOPED, NOT STAGE-SCOPED. The stage-scoped derivation is right for the
//    ADVANCE GATE and wrong for the BOARD: a board badge that vanished the moment
//    the card moved on would be the opposite of "visible without opening it". This
//    is that derivation's sibling, not its replacement — same table, same ordering
//    discipline, different question.
//
// 4. TERMINALITY IS JUDGED ON THE RAW ROW. The tree holds two near-identically
//    named predicates with different argument shapes, and picking the wrong one
//    makes the `blocked` arm unreachable: `blocked` is not in `CARD_STATUSES`
//    (`lib/card-status.mjs`) and `readCardStatus` maps anything unknown to `draft`,
//    so the PROJECTED status can never be `blocked`. `isClaimTerminal(row.status)`
//    reads the raw row, which is what the sibling derivations in `server/cards.ts`
//    already receive. `cardIsTerminal` is the other one; do not use it here.
//
// The read is FAIL-SOFT, in the `stallCount` shape, and that is not defensive
// padding. Three board load paths swallow a rejected `listCards` into an empty card
// list (`explore-panel-state.ts:51`, `build-panel-state.ts:169`,
// `research-panel-state.ts:51`), so an unguarded throw here is not a chip-less board,
// it is NO board with no error message. A board that cannot answer about one card
// must still answer about the others.

import { BLOCKING_RUN_STATUS } from "./execution-run-ledger.mjs";
import { isClaimTerminal } from "./card-terminal.mjs";
import { truncateCause } from "./worker-failure.mjs";

/** The chip's label. One word is the whole vocabulary lesson: a RUN failed, not the worker. */
export const RUN_FAILURE_LABEL = "Run failed";

/** What the tile says when the row recorded no reason at all. Stated words, never an empty title, never an instruction. */
export const NO_RUN_REASON = "The host recorded no reason for this failure.";

/**
 * This plugin's OWN failure codes, in a reader's words.
 *
 * `error_code` is NOT a closed enum: `failureReason`
 * (`server/execution-reconcile-run.ts`) returns the host's `scriptError` verbatim
 * whenever the host supplies one, so free-form host text reaches this column. The
 * table therefore translates only the literals THIS plugin writes, and anything
 * else — an unmapped code, or a host's own sentence — passes through unchanged.
 * Inventing English for a code we do not own would be fabricating a diagnosis.
 *
 * The detail is truncated AFTER mapping, never before: a long host string cut at
 * 180 first could slice a mapped phrase in half.
 */
export const RUN_FAILURE_REASON_LABELS = Object.freeze({
  "native-start-timeout": "The host never confirmed the run started.",
  "native-start-failed": "The host could not start the run.",
  "native-unreachable": "The host stopped answering about this run.",
  "user-cancelled": "The run was cancelled.",
  "resumed-by-child": "A child run took this one over.",
  "resume-start-failed": "The host could not resume the run.",
  "invalid-interface-route": "The run's interface route was rejected.",
  "invalid-native-boundary": "The run's boundary was rejected.",
  // Added after the map shipped: the artifact-registration writer stores this
  // code, and without a row here the tile would print a raw slug. The test that
  // scans the writers for `errorCode:` literals is what found it.
  "artifact-registration-failed": "The run's artifacts could not be registered.",
});

/**
 * The raw newest-run failure for a card, or null.
 *
 * `{ errorCode } | null` — the RAW fact, deliberately. Formatting happens once, in
 * `runFailure`, so the wording is decided in a single place and the contract field
 * is literally what this module produced.
 */
export function lastRunFailure(db, cardId) {
  try {
    const row = db.prepare(
      "SELECT normalized_status, error_code FROM execution_runs "
      + "WHERE card_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1",
    ).get(cardId);
    if (!row || row.normalized_status !== BLOCKING_RUN_STATUS) return null;
    return { errorCode: row.error_code };
  } catch {
    return null;
  }
}

/**
 * The board signal for one card, or null when there is nothing to show.
 *
 * Takes the RAW row, not the projected card — that is what makes the terminal check
 * above reachable, and it matches `integrationPending(deps.db, row)` beside it.
 */
export function runFailure(db, row) {
  if (!row || isClaimTerminal(row.status)) return null;
  const newest = lastRunFailure(db, row.id);
  if (!newest) return null;
  return {
    label: RUN_FAILURE_LABEL,
    detail: runFailureDetail(newest.errorCode),
  };
}

/**
 * The one sentence the tile may carry: the reason, or a stated reason for its
 * absence. Never an instruction to go and look — the board names, the detail
 * explains.
 */
export function runFailureDetail(errorCode) {
  const raw = typeof errorCode === "string" ? errorCode.trim() : "";
  if (!raw) return NO_RUN_REASON;
  const mapped = RUN_FAILURE_REASON_LABELS[raw] ?? raw;
  return truncateCause(mapped) ?? NO_RUN_REASON;
}

// ---------------------------------------------------------------------------
// The card page: what a STOPPED run means, in one sentence.
//
// The board above gets six words because a tile has no room. A card page has a
// row per run, and on card_r1u468bh two of them stopped without the page ever
// saying so: a verification run carried "Task produced no result:
// verification-report — agent call failed: Workflow worker was archived", and
// the audit run was cancelled. Both rendered as a status label the reader had to
// interpret, so the person reading the card asked the only question left —
// "shouldn't they run again?"
//
// A stopped run therefore gets a SENTENCE, and the sentence is a FAMILY, never
// the host's string. Three events that look alike in one column have three
// different meanings: a verifier that produced no report, a run a person
// cancelled, and work that ran and failed. The host's own text is not deleted —
// it is the evidence, under the run's disclosure, exactly as before.
//
// The row's negotiation with its own action lives here too (`runCanRetry`),
// because "may this be started again" is the same question the advance refusal
// answers and it must not be spelled twice on the page.
// ---------------------------------------------------------------------------

/** The host stopped the run without producing anything to review. */
const NO_OUTPUT = /no (?:task )?(?:outputs?|results?)\b/i;

/** A run that has stopped for good, whatever the reason. */
const STOPPED_STATUSES = ["failed", "cancelled"];

/** One sentence per family. They are the card's words, not the runtime's. */
const RUN_FAILURE_SENTENCES = Object.freeze({
  "no-report": "Failed with nothing to show — the work produced no output.",
  cancelled: "Cancelled — the run was stopped before it finished.",
  failed: "Failed — the run stopped with an error.",
});

/** Said instead of the family's sentence when a later run finished the stage. */
const RUN_FAILURE_RESOLVED = "Resolved — a later run at this stage finished.";

/** Whether this run stopped for good, rather than working or having finished. */
function runStopped(run) {
  return STOPPED_STATUSES.includes(run?.normalizedStatus);
}

/**
 * Which family this stopped run belongs to, or null when it did not stop.
 *
 * Cancellation is read from the STATUS, not the reason: a cancelled run is a
 * decision, and its recorded code ("card-terminal", "user-cancelled") explains
 * who made it rather than changing what happened. A failure is read from the
 * reason, because the host's string is the only evidence of whether work ran
 * and failed or produced nothing at all.
 */
export function runFailureKind(run) {
  if (!runStopped(run)) return null;
  if (run.normalizedStatus === "cancelled") return "cancelled";
  const reason = typeof run.errorCode === "string" ? run.errorCode : "";
  return NO_OUTPUT.test(reason) ? "no-report" : "failed";
}

/**
 * The one sentence a stopped run gets, or null when it did not stop.
 *
 * `resolved` is not decoration: a failure a later run of the same stage already
 * answered must read as settled, or the page keeps asking the reader to fix work
 * that is done — which is how "shouldn't they run again?" gets asked about a
 * stage that already ran again, successfully.
 */
export function runFailureSentence(run, resolved = false) {
  const kind = runFailureKind(run);
  if (!kind) return null;
  return resolved ? RUN_FAILURE_RESOLVED : RUN_FAILURE_SENTENCES[kind];
}

/**
 * The stopped runs in `runs` that a later run of the same stage finished after.
 *
 * The list is the ledger's, newest first; timestamps decide where they disagree,
 * because the ledger orders by `created_at` and two runs can share a millisecond
 * (`lib/failed-run-gate.mjs` carries the same warning).
 */
export function resolvedFailureRunIds(runs) {
  const resolved = new Set();
  if (!Array.isArray(runs)) return resolved;
  runs.forEach((run, index) => {
    if (!runStopped(run)) return;
    const finished = runs.some((other, otherIndex) => other !== run
      && other.stage === run.stage
      && other.normalizedStatus === "succeeded"
      && startedAfter(other, run, otherIndex < index));
    if (finished) resolved.add(run.id);
  });
  return resolved;
}

/** Whether `candidate` started after `run`: by clock when both have one, else by list order. */
function startedAfter(candidate, run, earlierInList) {
  if (typeof candidate.startedAt === "number" && typeof run.startedAt === "number") {
    return candidate.startedAt > run.startedAt;
  }
  return earlierInList;
}

/** A run that is working or waiting on a person: the card already owns a live one. */
const LIVE_STATUSES = ["queued", "running", "needs_input"];

/**
 * Whether the page may offer this run's retry.
 *
 * Two doors, one action: the run the SERVER says is holding the card (the door
 * the advance refusal names), and a run that stopped at the stage the card is
 * still on. The second is the one this fixes — a cancelled run holds nothing by
 * design, so retrying it is a decision rather than a release, and the server
 * accepts it for exactly as long as the card has not moved on. History keeps no
 * door: re-running a stage the card has left would write that stage's artifacts
 * over work the card has done since, which is why the server refuses it and why
 * the button is not drawn.
 *
 * `runs` is the section's own list, and it answers the two questions a single
 * row cannot. ONE STAGE, ONE DOOR: a stage that failed, was retried and failed
 * again has two stopped runs, and both draws would call the same RPC for the
 * same stage — the door belongs to the newest of them, the one the gate itself
 * reads. And NO DOOR WHILE ONE IS OPEN: `startNativeStageForCard` refuses a card
 * that already owns an active run, so a failed row with its retry queued or
 * running would carry a button whose only outcome is a refusal toast, on screen
 * straight after the press that made it true.
 */
export function runCanRetry(run, runs, { blocking = false, cardStage = null, resolved = false } = {}) {
  if (resolved || !runStopped(run)) return false;
  if (typeof cardStage !== "string" || cardStage === "" || cardStage !== run.stage) return false;
  const list = Array.isArray(runs) ? runs : [];
  if (list.some((other) => other.stage === run.stage && LIVE_STATUSES.includes(other.normalizedStatus))) return false;
  if (blocking) return true;
  const index = list.indexOf(run);
  return !list.some((other, otherIndex) => runStopped(other) && other !== run
    && other.stage === run.stage
    && startedAfter(other, run, index >= 0 && otherIndex < index));
}

/**
 * The runs in `runs` that carry the retry door — at most one per stage, and none
 * at a stage whose retry is already running or whose failure a run finished after.
 *
 * Derived once for the whole list rather than per row, because "one door" is not
 * a property of a row: two rows asked separately both answer yes, which is the
 * bug this exists to make impossible.
 */
export function retryableRunIds(runs, { blockingRunId = null, cardStage = null } = {}) {
  const list = Array.isArray(runs) ? runs : [];
  const resolvedIds = resolvedFailureRunIds(list);
  const retryable = list.filter((run) => runCanRetry(run, list, {
    blocking: blockingRunId !== null && blockingRunId === run.id,
    cardStage,
    resolved: resolvedIds.has(run.id),
  }));
  return new Set(retryable.map((run) => run.id));
}
