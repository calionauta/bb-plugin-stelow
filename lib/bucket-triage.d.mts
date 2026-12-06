/** The card fields triage reads: its identity, what it asks for, and its title. */
export type BucketTriageCard = {
  id: string;
  prompt?: string | null;
  displayName?: string | null;
  name?: string | null;
  /** The project the card was captured under; null when it has none. */
  projectId?: string | null;
};

export type RequestPair = {
  a: string;
  b: string;
  /** The fraction of the shorter request's content words the longer one also has. */
  score: number;
  /** The content words both requests carry, sorted — the evidence for the pair. */
  shared: string[];
};

export type QuotedEntry = {
  cardId: string;
  needles: string[];
};

export const DUPLICATE_THRESHOLD: number;
export const DUPLICATE_MIN_SHARED: number;
export const TRIAGE_CARD_CAP: number;

export function requestWords(text: unknown): Set<string>;

export function requestOverlap(
  left: Set<string>,
  right: Set<string>,
): { score: number; shared: string[] };

export function findRequestDuplicates<T extends BucketTriageCard>(
  cards: T[],
  options?: { threshold?: number; minShared?: number; cardCap?: number },
): RequestPair[];

export function quotedStrings(text: unknown): string[];

export function quotedEvidence(cards: BucketTriageCard[]): QuotedEntry[];
