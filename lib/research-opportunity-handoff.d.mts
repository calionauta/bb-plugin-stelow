export function opportunityThreadPrompt(input: {
  card: { id: string; projectId: string; displayName?: string | null; workspaceKind?: string | null };
  opportunity: { id: string; title: string; checked: boolean; group: string | null };
  indexPath?: string | null;
}): string;

export function opportunityThreadProjectId(card: {
  projectId: string;
  workspaceKind?: string | null;
}): string;
