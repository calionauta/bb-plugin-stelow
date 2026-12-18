import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { cardStatusLabel } from "../../lib/card-status.mjs";

type Db = ReturnType<BbPluginApi["storage"]["database"]>;

type MentionDeps = {
  db: Db;
};

type MentionItem = {
  id: string;
  title: string;
  subtitle: string;
};

type CardRow = {
  id: string;
  display_name: string | null;
  name: string;
  stage: string;
  status: string;
  intent: string;
  dir_hash: string | null;
};

function cardRows(deps: MentionDeps, projectId: string | null): CardRow[] {
  const sql = projectId
    ? "SELECT id, display_name, name, stage, status, intent, dir_hash FROM cards WHERE project_id = ? AND status != 'archived'"
    : "SELECT id, display_name, name, stage, status, intent, dir_hash FROM cards WHERE status != 'archived'";
  return (projectId ? deps.db.prepare(sql).all(projectId) : deps.db.prepare(sql).all()) as CardRow[];
}

async function searchWorkflowMentions(
  deps: MentionDeps,
  query: string,
  projectId: string | null,
): Promise<MentionItem[]> {
  const needle = query.toLowerCase();
  return cardRows(deps, projectId)
    .filter((card) => (card.display_name ?? card.name).toLowerCase().includes(needle))
    .slice(0, 20)
    .map((card) => ({
      id: card.dir_hash ?? card.id,
      title: card.display_name ?? card.name,
      subtitle: `${cardStatusLabel(card.status)} · ${card.intent}`,
    }));
}

async function resolveWorkflowMention(_bb: BbPluginApi, deps: MentionDeps, itemId: string) {
  const card = deps.db.prepare(
    "SELECT display_name, name, status, intent FROM cards WHERE dir_hash = ? OR id = ?",
  ).get(itemId, itemId) as Pick<CardRow, "display_name" | "name" | "status" | "intent"> | undefined;
  if (card) return { context: `Stelow card ${card.display_name ?? card.name}: status=${card.status}, intent=${card.intent}.` };
  throw new Error("Stelow card no longer exists.");
}

async function searchFileMentions(
  bb: BbPluginApi,
  query: string,
  projectId: string | null,
): Promise<MentionItem[]> {
  if (!projectId) return [];
  const project = await bb.sdk.projects.get({ projectId }).catch(() => null);
  const root = project?.sources.find((entry) => entry.isDefault)?.path ?? null;
  if (!root) return [];
  const listed = await bb.sdk.files.list({ path: root, query, limit: 20 }).catch(() => null);
  return (listed?.files ?? []).slice(0, 20).map((file) => ({
    id: file.path,
    title: file.path.split("/").pop() ?? file.path,
    subtitle: file.path,
  }));
}

function fileMentionProvider(bb: BbPluginApi) {
  return {
    id: "file",
    label: "Workspace files",
    triggers: ["@"] as const,
    search: ({ query, projectId }: { query: string; projectId?: string | null }) =>
      searchFileMentions(bb, query, projectId ?? null),
    resolve: (itemId: string) => ({ context: `Workspace file: ${itemId}` }),
  };
}

function cardMentionProvider(bb: BbPluginApi, deps: MentionDeps) {
  return {
    id: "card",
    label: "Stelow cards",
    triggers: ["@"] as const,
    search: ({ query, projectId }: { query: string; projectId?: string | null }) =>
      searchWorkflowMentions(deps, query, projectId ?? null),
    resolve: (itemId: string) => resolveWorkflowMention(bb, deps, itemId),
  };
}

export function registerMentionProviders(bb: BbPluginApi, deps: MentionDeps): void {
  bb.ui.registerMentionProvider(cardMentionProvider(bb, deps));
  bb.ui.registerMentionProvider(fileMentionProvider(bb));
}
