export type OwnershipClass = "product" | "flow" | "blocked";

export type ShadowRecord = {
  pointId: "question-ownership";
  shadow: true;
  cardId: string;
  owner: "flow";
  ruleId: string | null;
  decision: string;
  escalate: boolean;
  situation: string | null;
  at: string | null;
};

export declare const OWNERSHIP_CLASSES: ReadonlyArray<OwnershipClass>;
export declare const OWNERSHIP_EXITS: string;

export declare function isOwnershipClass(value: unknown): boolean;
export declare function namedPaths(text: unknown): string[];

export declare function ownershipRefusal(input?: {
  owner?: unknown;
  groups?: unknown;
  declaredScopeFiles?: string[];
  scopeReadable?: boolean;
}): string | null;

export declare function situationForAsk(groups?: unknown): string | null;

export declare function shadowRecord(input?: {
  cardId?: unknown;
  owner?: unknown;
  groups?: unknown;
  situation?: string | null;
  attempts?: number;
  madeProgress?: boolean;
  previouslyTried?: string[];
  at?: string | null;
}): ShadowRecord | null;
