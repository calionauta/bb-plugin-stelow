/**
 * Card lifecycle updates when new human work reaches an existing card.
 *
 * A completed card is a durable result, not a lock: a new request starts a
 * new worker turn. Parked and active cards keep their status.
 */
export function statusForNewCardWork({ status }) {
  if (status === "completed") return { status: "in-progress", reopened: true };
  return { status, reopened: false };
}
