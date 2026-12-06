export type TriageRunSummary = {
  ranAt: number;
  ref: string | null;
  cardsChecked: number;
  duplicatePairs: number;
  flagged: number;
};

export type TriageRunState =
  | { state: "never" }
  | { state: "running" }
  | { state: "failed"; message: string }
  | { state: "done"; summary: TriageRunSummary; undecidable: string[]; unavailable: string | null };

export function triageRunLine(run: TriageRunState): string;

export function triageButtonLabel(run: TriageRunState): string;
