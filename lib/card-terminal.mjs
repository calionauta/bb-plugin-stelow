/**
 * Claim-terminal card statuses: a card in one of these must hold no workspace
 * file claims. `blocked` is included by convention — it is never written by
 * current code paths (only guarded in reads), but any past or future row in
 * this state must not park files hostage. Keep in sync with the blueprint
 * (§2 "Terminal states release workspace claims").
 */
/**
 * `paused` joined this list when a person gained the ability to stop a card
 * without ending it. The list's promise is "holds no claims", and pausing
 * releases them (the worker is gone, so a claim would be a file held hostage by
 * nothing) — while the card stays live and stays on the board. Every reader of
 * this list is a question about AUTOMATION (may a poll move it, may a visit
 * spend a turn, does it want attention), and the answer for a paused card is
 * no to all three until a person resumes it.
 */
export const CLAIM_TERMINAL_STATUSES = ["completed", "archived", "blocked", "paused"];

export function isClaimTerminal(status) {
  return typeof status === "string" && CLAIM_TERMINAL_STATUSES.includes(status);
}

/**
 * A stale last_error (or an error activity) counts as needs-attention only
 * on live cards. On terminal cards it is residue of finished work — Done
 * never asks for attention because of it. Both card-list and card-detail
 * attention signals share this predicate so the badge cannot disagree with
 * the open card.
 */
export function errorNeedsAttention(status, lastError, activity) {
  return !isClaimTerminal(status) && (Boolean(lastError) || activity === "error");
}
