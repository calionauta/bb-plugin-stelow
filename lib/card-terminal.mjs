/** Statuses after which no worker work is pending; `blocked` is a read guard only. */
export const WORK_SETTLED_CARD_STATUSES = ["completed", "archived", "blocked"];

export function isWorkSettledCardStatus(status) {
  return typeof status === "string" && WORK_SETTLED_CARD_STATUSES.includes(status);
}

/**
 * A stale last_error (or an error activity) counts as needs-attention only
 * on live cards. On terminal cards it is residue of finished work — Done
 * never asks for attention because of it. Both card-list and card-detail
 * attention signals share this predicate so the badge cannot disagree with
 * the open card.
 */
export function errorNeedsAttention(status, lastError, activity) {
  return !isWorkSettledCardStatus(status) && (Boolean(lastError) || activity === "error");
}
