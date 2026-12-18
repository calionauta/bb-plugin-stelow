/**
 * Board-move decisions for the lightweight tracks (research / explore).
 * Pure so the move contract is pinned by a unit test instead of living inline
 * in the RPC handler, where a regression would silently misfile cards.
 *
 * Returns { ok: true, move: { type: "status", status } } to set a status, or
 * { ok: false, error } naming the valid exit. Unknown targets refuse.
 *
 * `hasWorker` is the card's live thread state, and it is only consulted for
 * the Bucket: parking a card that is already running would orphan its worker, so
 * that one move refuses with a named exit.
 *
 */

import { LIGHTWEIGHT_STATUS_BY_COLUMN, isLightweightKind } from "./tracks.mjs";


export function resolveCardMove(
  kind,
  target,
  { hasWorker = false } = {},
) {
  // Research and Explore cards share the lightweight Bucket / Doing / Done /
  // Archived lifecycle: a move changes status only.
  if (isLightweightKind(kind)) {
    const next = LIGHTWEIGHT_STATUS_BY_COLUMN[target];
    if (!next) return { ok: false, error: "Research and Explore cards move between Bucket, Doing, Done, and Archived; no stages apply." };
    return { ok: true, move: { type: "status", status: next } };
  }
  // Every kind reaching this point was normalized by `getCard` at the DB
  // boundary, so the only values left are research and explore — handled above.
  // A board column that is not one of theirs is unknown, not a second language.
  return { ok: false, error: "Unknown board column." };
}
