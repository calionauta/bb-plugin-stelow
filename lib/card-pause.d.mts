/** What a pause/resume decision reads off a card. */
export type PauseCardState = {
  status: string;
  stage: string;
  workerThreadId?: string | null;
} | null | undefined;

/** Why this card cannot be paused, or null when it can. */
export declare function pauseRefusal(
  card: PauseCardState,
  options?: { lightweight?: boolean },
): string | null;

/** Why this card cannot be resumed, or null when it can. */
export declare function resumeRefusal(card: PauseCardState): string | null;

/** The card write that pauses: status, idle activity, no worker. */
export declare function pauseUpdates(): {
  status: string;
  activity: string;
  worker_thread_id: null;
};

/** The trail comment a pause leaves. */
export declare function pauseTrail(input: {
  stageLabel: string;
  threadId: string | null;
}): string;

/** The refusal both answer doors share while a card is paused. */
export declare const PAUSED_ANSWER_REFUSAL: string;
