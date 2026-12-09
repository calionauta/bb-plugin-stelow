export type AskRow = {
  cardId: string;
  kind: "flow" | "other";
  openedAtMs?: number;
  answeredAtMs?: number;
};

export declare function aggregateShadow(rows?: AskRow[]): {
  perCard: Array<{ cardId: string; flow: number; total: number }>;
  parkedHoursOnFlow: number;
};

export declare const QUESTION_ACTION_KINDS: readonly string[];

export type ActionRowForShadow = {
  cardId?: string | null;
  kind?: string | null;
  at?: number | null;
};

export declare function shadowRowsFromActions(rows?: ActionRowForShadow[]): AskRow[];
