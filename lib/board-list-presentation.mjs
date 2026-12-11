import { joinStrategyLabels } from "./detail-presentation.mjs";

export function pendingReview(card) {
  return card.status === "completed" && card.hasPendingReview;
}

export function researchListMeta(card, strategyLabelById) {
  return joinStrategyLabels(card.researchStrategies ?? [], strategyLabelById);
}

export function exploreListMeta(card, stageLabelById) {
  if (!card.exploreStage) return null;
  return stageLabelById.get(card.exploreStage) ?? card.exploreStage;
}
