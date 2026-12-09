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
