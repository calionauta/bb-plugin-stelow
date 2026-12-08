export declare function needsNaming(input?: { displayName?: string | null; name?: string | null; prompt?: string | null }): boolean;
export declare const NO_TITLE_LABEL: string;
export declare function fallbackTitle(input?: string | { displayName?: string | null; name?: string | null; prompt?: string | null }): string;
export declare function cardTitle(input?: { displayName?: string | null; name?: string | null; prompt?: string | null }): { text: string; absent: boolean };
export declare function titledCard<T extends { displayName?: string | null; name?: string | null; prompt?: string | null }>(card: T): T;
