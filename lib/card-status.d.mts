/** The statuses a card can hold. Derived by who writes them, not by word. */
export type CardStatus = "draft" | "pending" | "in-progress" | "completed" | "archived";

export declare const CARD_STATUSES: ReadonlyArray<CardStatus>;
export declare const CARD_STATUS_LABELS: Readonly<Record<CardStatus, string>>;
export declare function cardStatusLabel(status: unknown): string;
export declare function isKnownCardStatus(status: unknown): boolean;
export declare function readCardStatus(status: unknown): CardStatus;
export declare function assertCardStatus(status: unknown, where: string): void;
export declare function isTerminalCardStatus(status: unknown): boolean;
export declare function servesNoQuestions(status: unknown): boolean;
