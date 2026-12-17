export declare type WorkflowIntentCard = {
  kind?: string | null;
  intent?: string | null;
  status?: string | null;
} | null | undefined;

export declare function resolveReseedIntent(card: Exclude<WorkflowIntentCard, null | undefined>, requestedIntent?: string): { intent: string; reclassified: boolean } | null;
export declare function freshStatusForReseed(card: Exclude<WorkflowIntentCard, null | undefined> & { status: string }): string;
