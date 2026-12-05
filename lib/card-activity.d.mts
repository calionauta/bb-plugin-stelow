/** The activity a card shows: idle, running, awaiting-answer, error, or held. */
export type CardActivity = "idle" | "running" | "awaiting-answer" | "error" | "held";

/**
 * The activity to show, given the stored column and how many questions are
 * actually open (`null` when the question source could not be read).
 *
 * A successful read of zero ENDS an `awaiting-answer`; an unreadable source
 * keeps the last verified projection; a live question re-asserts the wait.
 * `error` and `held` describe the worker and outrank the question count.
 */
export declare function effectiveActivity(
  storedActivity: unknown,
  openQuestions: number | null | undefined,
): CardActivity;

/** The badge the card's attention state derives from, using the same two inputs. */
export declare function attentionFromQuestions(
  storedActivity: unknown,
  openQuestions: number | null | undefined,
): "question" | null;

/**
 * How many questions still hold the card: the live count plus the recovery rows
 * (`null` when the live read failed, an unknown). A finished OR PAUSED card counts
 * zero — its questions closed with it (or with the paused worker), so a leftover
 * row cannot project a wait nothing can end.
 */
export declare function openQuestionCount(
  card: { status?: string | null } | null | undefined,
  live: number | null,
  expired: number,
): number | null;
