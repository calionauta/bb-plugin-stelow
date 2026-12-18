export declare type ArchivedCard = {
  status?: string | null;
} | null | undefined;

export declare function archivedCardDetailPresentation(card: ArchivedCard): {
  hero: { kind: "calm"; title: string; sub: string };
  workflow: { title: string; hint: string; emptyScopes: string };
} | null;
