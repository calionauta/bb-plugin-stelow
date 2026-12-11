export interface ResearchListCard {
  researchStrategies?: string[] | null;
}

export interface ExploreListCard {
  exploreStage?: string | null;
}

export interface ReviewState {
  status: string;
  hasPendingReview: boolean;
}

export interface ListRowCard extends ReviewState {
  kind: "research" | "explore";
}

export function pendingReview(card: ReviewState): boolean;
export function researchListMeta(
  card: ResearchListCard,
  labels: ReadonlyMap<string, string>,
): string | null;
export function exploreListMeta(
  card: ExploreListCard,
  labels: ReadonlyMap<string, string>,
): string | null;
