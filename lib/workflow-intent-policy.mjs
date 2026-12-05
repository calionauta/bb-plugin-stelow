import { PAUSED_STATUS } from "./card-status.mjs";

// A Build card's type selects its stage route. Keep editing and reclassification
// rules shared so the UI cannot offer a mutation the server must reject.
function isBuildWorkflowCard(card) {
  return card?.kind === "build";
}

const FRESH_STATUS_BY_KIND = { research: "pending", explore: "pending" };

// Intents a build card may be seeded with at creation (explicit caller
// choice, import heuristic, or router seed). Anything else — including
// "unknown" and the explore-only "explore" — settles in triage.
const SEEDABLE_BUILD_INTENTS = ["new-product", "feature", "bugfix", "refactor", "investigate"];

export function normalizeBuildSeedIntent(value) {
  return SEEDABLE_BUILD_INTENTS.includes(value) ? value : "unknown";
}

export function canEditWorkflowIntent(card) {
  return isBuildWorkflowCard(card) && card.stage === "triage" && card.status !== "archived";
}

/**
 * Reclassification reseeds the card, which rewinds the stage to triage.
 *
 * A paused card is the one case where that is worse than a rejected offer: the
 * pause exists to keep the stage, `reseedRefusal` refuses a paused card for
 * exactly that reason, and offering it anyway sends the reader to a dialog whose
 * confirm can only fail. Resume is the exit, and it is on the menu already.
 */
export function canReclassifyWorkflow(card) {
  return isBuildWorkflowCard(card) && card.stage !== "triage"
    && card.status !== "archived" && card.status !== PAUSED_STATUS;
}

export function resolveReseedIntent(card, requestedIntent) {
  if (requestedIntent && !isBuildWorkflowCard(card)) return null;
  const intent = requestedIntent ?? card.intent;
  return { intent, reclassified: intent !== card.intent };
}

export function freshStatusForReseed(card, reclassified) {
  return FRESH_STATUS_BY_KIND[card.kind] ?? (reclassified ? "draft" : card.status);
}
