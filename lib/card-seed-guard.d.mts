export declare function cardWorkerSeedRefusal(options: { cardName?: string | null; stateDirText?: string | null }): string;

export declare const RUNTIME_IGNORE_ENTRY: string;

export declare function withRuntimeIgnoreEntry(content: string | null | undefined): string | null;

/** The refusal for a workflow whose state files are gone, naming the seed command. */
export declare function unseededWorkflowRefusal(file: string): string;
