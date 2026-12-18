// Archived cards keep their history, but must never read as live work.
export function archivedCardDetailPresentation(card) {
  if (card?.status !== "archived") return null;
  return {
    hero: {
      kind: "calm",
      title: "Archived",
      sub: "This card is kept for reference. No action is needed.",
    },
    workflow: {
      title: "History",
      hint: "This card was archived.",
      emptyScopes: "",
    },
  };
}
