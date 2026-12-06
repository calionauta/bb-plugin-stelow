export type CardAttentionState = {
  status: string;
  activity: string;
  needsAttention: boolean;
  workerThreadId: string | null;
};

export function cardIsTerminal(card: CardAttentionState): boolean;
export function cardIsPaused(card: CardAttentionState): boolean;
export function cardCanResume(card: CardAttentionState): boolean;
/** The paused card's own Resume, which starts a worker rather than nudging one. */
export function cardCanResumePaused(card: CardAttentionState): boolean;
export function cardShowsAttention(card: CardAttentionState): boolean;
export function cardNeedsReview(card: { status: string; hasPendingReview: boolean }): boolean;
