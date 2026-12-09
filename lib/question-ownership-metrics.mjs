// Measurement for the shadow cycle: how many questions per card are `flow`, and
// how many hours a card spends parked on one. The number is the evidence gate
// before enforcement (the `preset-tier` path: record, then flip).
//
// Pure, host-free. The caller composes the rows from question open/answer
// times (already recorded) plus whether a shadow record exists; this function
// only aggregates, so it is pinned in `tests/question-ownership-metrics.test.mjs`
// without standing up a card.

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
