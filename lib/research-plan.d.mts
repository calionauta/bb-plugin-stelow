export declare const RESEARCH_PLAN_CAP: number;
export declare const RESEARCH_PLAN_MAX_ATTEMPTS: number;
export interface ResearchPlan {
  steps: string[];
  attempts: number;
}
export declare function readPlan(raw: unknown): ResearchPlan;
export declare function writePlan(steps: unknown[], attempts?: number): string;
export declare function planFromOrder(orderedIds: unknown[]): string[];
export declare function dropFirstStep(raw: unknown): string;
export declare function strategySeed(orderedIds: unknown[]): { strategy: string | null; plan: string[] };
export type PlanVerb = "chain" | "complete" | "wait" | "blocked";
export interface PlanDecision {
  verb: PlanVerb;
  step: string | null;
  reason: string;
}
export declare function nextPlanStep(options: {
  plan: unknown;
  workerLive?: boolean;
  attempts?: number;
  maxAttempts?: number;
}): PlanDecision;
export declare function notePlanFailure(raw: unknown): string;
export declare function planPending(raw: unknown): boolean;
export declare function planLine(raw: unknown, labels?: Map<string, string>): string;
export declare function planStatusLine(options?: {
  plan?: unknown;
  labels?: Map<string, string>;
  status?: string | null;
}): string | null;
