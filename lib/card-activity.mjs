/**
 * What a card's activity MEANS right now, given how many questions are actually
 * open.
 *
 * The stored `activity` column is a projection, and `awaiting-answer` is the one
 * value in it that describes a fact outside the row: a question is live on the
 * worker thread. When that question is answered, expires, or disappears with the
 * thread that carried it, nothing rewrites the column — so the projection has to
 * be re-derived on every read, and the read has three states, not two.
 *
 * It used to have two. `openQuestions > 0 ? "awaiting-answer" : stored` treats
 * "the question source answered zero" and "we could not read the question
 * source" as the same input, so a card whose question vanished kept saying
 * `awaiting-answer` forever: the badge counted it, the inbox carried a row
 * nobody could answer, and the worker itself was told "the card won't take a
 * second question while one is pending". Three cards were sitting in exactly
 * that state (card_hce4tykn, card_qimjr9z4, card_g89gtmwt) when this was
 * written.
 *
 * So: an unreadable source propagates `null` and keeps the last verified
 * projection — refusing to guess is the honest answer. A successful read of zero
 * questions ENDS an await; a stored `idle` or `running` is a fact about the
 * worker that no question count contradicts. `error` and `held` outrank both,
 * because they are about the worker rather than about a question.
 */

import { servesNoQuestions } from "./card-status.mjs";

const WORKER_STATES = new Set(["idle", "running", "awaiting-answer", "error", "held"]);

/**
 * How many questions still hold this card, from the two reads.
 *
 * `live` is `null` when the interaction read failed — an unknown, never a zero.
 * The card's own status outranks both reads: a finished card's questions closed
 * with it, and a paused card's closed with the worker a person stopped
 * (`servesNoQuestions`), so a leftover `expired_questions` row must not project
 * a wait nobody can answer. The board, the detail and the CLI status line all
 * count through here because they answered this question differently once
 * already, and the board's answer put "Waiting for you" on Done tiles over cards
 * that open with nothing to answer.
 *
 * The terminal check comes FIRST, before the failed read becomes an unknown:
 * terminality is a fact readable from the card row itself, so a poll hiccup
 * cannot turn "this card is done" into a question. Checking the read first kept
 * a Done tile's wait alive whenever the interaction store was briefly
 * unreadable, which is the same phantom wait through a narrower door.
 *
 * @param {{ status?: string | null } | null | undefined} card
 * @param {number | null} live
 * @param {number} expired
 * @returns {number | null}
 */
export function openQuestionCount(card, live, expired) {
  // A paused card counts as zero for the same reason a terminal one does: no
  // reader can answer it, so a count would project a wait nobody can end —
  // "Waiting for you" over a card whose every answer door names Resume.
  if (servesNoQuestions(card?.status)) return 0;
  if (live === null) return null;
  return live + expired;
}

/** The activity to show. `openQuestions` is `null` when the read failed. */
export function effectiveActivity(storedActivity, openQuestions) {
  const stored = WORKER_STATES.has(storedActivity) ? storedActivity : "idle";
  if (stored === "error" || stored === "held") return stored;
  if (openQuestions === null || openQuestions === undefined) return stored;
  if (openQuestions > 0) return "awaiting-answer";
  // A read that succeeded and found nothing ends the wait it described.
  return stored === "awaiting-answer" ? "idle" : stored;
}

/**
 * Whether the card's attention badge counts it, from the same two inputs.
 *
 * Kept beside `effectiveActivity` so a change to one cannot leave the badge
 * describing a state the card is not in. The badge used to be derived from the
 * stored activity directly, which is how a resolved question stayed amber.
 */
export function attentionFromQuestions(storedActivity, openQuestions) {
  const activity = effectiveActivity(storedActivity, openQuestions);
  return activity === "awaiting-answer" ? "question" : null;
}
