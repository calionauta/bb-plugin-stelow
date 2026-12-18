export declare function ensureAutoContinueColumns(db: { prepare(sql: string): { all(): Array<{ name: string }>; }; exec(sql: string): void }): void;
export declare function resetAutoContinue(): { count: number; stage: null };
