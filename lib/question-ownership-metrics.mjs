// Measurement for the shadow cycle: how many questions per card are `flow`, and
// how many hours a card spends parked on one. The number is the evidence gate
// before enforcement (the `preset-tier` path: record, then flip).
//
// Pure, host-free: `shadowRowsFromActions` pairs the action log's own rows (an
// ask opens, it ends, and a flow ask carries one shadow record just before it)
// and `aggregateShadow` folds the result. Pinned in
// `tests/question-ownership-metrics.test.mjs` without standing up a card.

/** The action kinds the pairing reads. One list, so a renamed kind is one fix. */
export const QUESTION_ACTION_KINDS = Object.freeze([
  "question.ownership",
  "question.asked",
  "question.answered",
  "question.expired",
  "question.persisted",
]);

const OWNERSHIP_KIND = "question.ownership";
const ASK_OPENED_KIND = "question.asked";
const ASK_CLOSED_KINDS = new Set(["question.answered", "question.expired", "question.persisted"]);

/** Rows recorded in the same millisecond still have a real order. The record
 * sits beside its ask, and the close comes last, so a tie sorts that way. */
const KIND_RANK = new Map([
  [OWNERSHIP_KIND, 0],
  [ASK_OPENED_KIND, 1],
  ["question.answered", 2],
  ["question.expired", 2],
  ["question.persisted", 2],
]);

/**
 * Pair action-log rows into the `{cardId, kind, openedAtMs, answeredAtMs}` rows
 * `aggregateShadow` reads.
 *
 * The pairing is positional on purpose: a card is allowed one live ask at a
 * time (`questionOpenGuard`), so the rows for one card alternate
 * ask → close. A shadow record that never reached its ask (the ask was refused
 * after it was classified) is dropped rather than counted, because a question
 * that never opened cost the person no time.
 */
export function shadowRowsFromActions(rows) {
  const eventsByCard = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    const cardId = String(row?.cardId ?? "");
    const kind = String(row?.kind ?? "");
    const at = Number(row?.at);
    if (!cardId || !Number.isFinite(at) || !QUESTION_ACTION_KINDS.includes(kind)) continue;
    const events = eventsByCard.get(cardId) ?? [];
    events.push({ kind, at });
    eventsByCard.set(cardId, events);
  }
  const out = [];
  for (const [cardId, events] of eventsByCard) {
    events.sort((left, right) => left.at - right.at || KIND_RANK.get(left.kind) - KIND_RANK.get(right.kind));
    let pendingOwnership = null;
    let open = null;
    for (const event of events) {
      if (event.kind === OWNERSHIP_KIND) {
        pendingOwnership = event;
        continue;
      }
      if (event.kind === ASK_OPENED_KIND) {
        open = {
          cardId,
          kind: pendingOwnership ? "flow" : "other",
          openedAtMs: event.at,
          answeredAtMs: null,
        };
        pendingOwnership = null;
        out.push(open);
        continue;
      }
      if (open && ASK_CLOSED_KINDS.has(event.kind)) {
        open.answeredAtMs = event.at;
        open = null;
      }
    }
  }
  return out;
}

/** Hours are computed from milliseconds; keep the divisor named once. */
const MS_PER_HOUR = 3_600_000;

/**
 * Aggregate ask rows into per-card flow/total counts and parked hours on flow
 * questions. A row is `{ cardId, kind: "flow" | "other", openedAtMs, answeredAtMs }`.
 * Rows without a usable answer time contribute to the count but not to hours.
 */
export function aggregateShadow(rows) {
  const perCard = new Map();
  let parkedMsOnFlow = 0;
  for (const row of Array.isArray(rows) ? rows : []) {
    const cardId = String(row?.cardId ?? "");
    if (!cardId) continue;
    const isFlow = row?.kind === "flow";
    const agg = perCard.get(cardId) ?? { cardId, flow: 0, total: 0 };
    agg.total += 1;
    if (isFlow) agg.flow += 1;
    perCard.set(cardId, agg);
    if (!isFlow) continue;
    const open = Number(row?.openedAtMs);
    const closed = Number(row?.answeredAtMs);
    if (Number.isFinite(open) && Number.isFinite(closed) && closed >= open) {
      parkedMsOnFlow += closed - open;
    }
  }
  return {
    perCard: [...perCard.values()].sort((a, b) => a.cardId.localeCompare(b.cardId)),
    parkedHoursOnFlow: parkedMsOnFlow / MS_PER_HOUR,
  };
}
