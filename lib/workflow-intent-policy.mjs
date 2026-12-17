// Research and Explore cards have no selectable workflow type. Reseeding
// keeps the card's stored intent and always returns it to the pending Bucket.

export function resolveReseedIntent(card, requestedIntent) {
  if (requestedIntent && requestedIntent !== card.intent) return null;
  return { intent: card.intent ?? "unknown", reclassified: false };
}

export function freshStatusForReseed(card) {
  return card.kind === "research" || card.kind === "explore" ? "pending" : card.status;
}
