export declare const SETTLED_DECISION_STATUSES: readonly ["active", "superseded", "withdrawn"];
export declare const SETTLED_DECISION_FIELDS: readonly [
  "id",
  "title",
  "status",
  "author",
  "date",
  "supersedes",
];

export type SettledDecisionStatus = "active" | "superseded" | "withdrawn";

export type SettledDecisionRecord = {
  id: string;
  title: string;
  status: SettledDecisionStatus;
  author: string;
  date: string;
  supersedes: string[];
  path: string;
};

export type SettledDecisionRefusal = {
  kind: "file";
  files: string[];
  field: string | null;
  value: string | null;
  reason: string;
  door: string;
};

export declare function parseSettledDecision(
  text: unknown,
  path: string,
): { record: SettledDecisionRecord } | { refusal: SettledDecisionRefusal };
