export interface CatchUpFact {
  kind: string;
  at: number;
  /** `null`/absent when the row recorded no text — the line then names the fact alone. */
  text?: string | null;
  stage?: string | null;
  open?: boolean | null;
}

export declare const CATCH_UP_KINDS: string[];

export declare function catchUpAnchor(input: {
  readAts?: unknown[];
  createdAt?: number | null;
}): { since: number; basis: "last-read" | "created" };

export declare function catchUpFacts(input?: {
  since?: number | null;
  stageEvents?: Array<{ stage: string; entered_at: number }>;
  inboxEvents?: Array<{
    kind: string;
    summary: string;
    occurred_at: number;
    resolved_at: number | null;
    /** The question itself; `summary` is the inbox notification, never the question. */
    question_summary?: string | null;
    /** `answered` is a person's decision; anything else closed the card, not the question. */
    resolved_reason?: string | null;
  }>;
}): CatchUpFact[];

export declare function catchUpSummary(facts: CatchUpFact[], input: { basis: string }): string;

/** One fact in the card's own words; an empty text renders the bare label. */
export declare function catchUpFactLine(fact: CatchUpFact | null | undefined): string;

/** `": " + text, or nothing when no text was recorded — the one place the
 * dangling colon is decided, shared by the card line and the briefing prompt. */
export declare function factTextSuffix(fact: CatchUpFact | null | undefined): string;
