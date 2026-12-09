export type PolicyDecision = {
  ruleId: string | null;
  decision: string | null;
  escalate: boolean;
  previouslyTried: string[];
};

export declare const POLICY_RULES: ReadonlyArray<{
  id: string;
  when: string;
  decision: string;
  note: string;
}>;

export declare const POLICY_RULE_IDS: ReadonlyArray<string>;

export declare function resolvePolicyDecision(input?: {
  situation?: unknown;
  attempts?: number;
  madeProgress?: boolean;
  previouslyTried?: string[];
}): PolicyDecision;
