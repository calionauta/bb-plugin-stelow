import { join } from "node:path";
import { existsSync } from "node:fs";
import { playbookEntries, renderPlaybook } from "../../lib/playbook.mjs";
import { isArchivedCard } from "../../lib/worker-action-policy.mjs";
import { OWNERSHIP_UNVERIFIED } from "../../lib/ownership-refusal.mjs";
import type { WorkerCard } from "../workers-types.js";
import type { CliResult, CliRunContext } from "./cli/cli-contract.js";
import { CARD_WORKSPACE_UNAVAILABLE } from "../../lib/workspace-refusal.mjs";

type InspectionDeps = {
  skillsDir: string;
  errors: { archived: string; workspace: string };
  getCard: (cardId: string) => WorkerCard | undefined;
  getCardForThread: (threadId: string) => WorkerCard | undefined;
  cardWorkspace: (card: WorkerCard) => Promise<{ path: string } | null>;
  listCards: (projectId: string | null) => Promise<Array<{ id: string; name: string; displayName?: string | null; status: string; kind: string }>>;
  workflowStateDir: (root: string, cardId: string, dirHash: string) => Promise<string | null>;
  researchStrategySkill: (id: string) => string | null;
  exploreTechnique: (id: string) => { skill: string; artifactFile: string } | null;
};

type InspectionCommand = (argv: string[], context: CliRunContext) => Promise<CliResult | null>;
const inspectionCommands = new Set(["status", "playbook"]);

function rejectCardArgs(argv: string[], usage: string): CliResult | null {
  const args = argv.slice(1);
  for (let index = 0; index < args.length; index++) {
    if (args[index] === "--card") { index++; continue; }
    return { exitCode: 2, stderr: usage };
  }
  return null;
}

function cardFromArgs(argv: string[], context: CliRunContext, getCardForThread: InspectionDeps["getCardForThread"]) {
  let cardId = context.threadId ? getCardForThread(context.threadId)?.id : undefined;
  const args = argv.slice(1);
  for (let index = 0; index < args.length; index++) {
    if (args[index] !== "--card") continue;
    cardId = args[index + 1];
    index++;
  }
  return { cardId };
}

async function statusCommand(argv: string[], context: CliRunContext, deps: InspectionDeps): Promise<CliResult> {
  const projectFlag = argv.indexOf("--project");
  const projectId = projectFlag >= 0 ? argv[projectFlag + 1] ?? null : context.projectId ?? null;
  const cards = await deps.listCards(projectId);
  if (argv.includes("--json")) return { exitCode: 0, stdout: JSON.stringify({ cards }, null, 2) };
  return {
    exitCode: 0,
    stdout: cards.map((card) => `${card.displayName ?? card.name}\t${card.kind}\t${card.status}\t${card.id}`).join("\n"),
  };
}

async function playbookCommand(argv: string[], context: CliRunContext, deps: InspectionDeps): Promise<CliResult> {
  const invalid = rejectCardArgs(argv, "Usage: bb stelow playbook [--card <card_id>]");
  if (invalid) return invalid;
  const { cardId } = cardFromArgs(argv, context, deps.getCardForThread);
  if (!cardId) return { exitCode: 2, stderr: "No card in context (run from the worker thread or pass --card <card_id>)." };
  const card = deps.getCard(cardId);
  if (!card) return { exitCode: 2, stderr: `Unknown card "${cardId}".` };
  if (isArchivedCard(card)) return { exitCode: 1, stderr: deps.errors.archived };
  const workspace = await deps.cardWorkspace(card);
  if (!workspace?.path) return { exitCode: 1, stderr: deps.errors.workspace ?? CARD_WORKSPACE_UNAVAILABLE };
  const stateDir = card.dir_hash ? await deps.workflowStateDir(workspace.path, card.id, card.dir_hash) : null;
  if (card.dir_hash && !stateDir) return { exitCode: 1, stderr: OWNERSHIP_UNVERIFIED };
  const technique = card.kind === "explore" ? deps.exploreTechnique(card.explore_stage ?? "") : null;
  const entries = playbookEntries({
    kind: card.kind,
    stateDir,
    statePath: join(stateDir ?? workspace.path, "state.md"),
    workspaceRoot: workspace.path,
    skillsDir: deps.skillsDir,
    strategySkill: card.kind === "research" ? deps.researchStrategySkill(card.research_strategy ?? "") : null,
    exploreSkill: technique?.skill ?? null,
    researchIndexPath: card.kind === "research" && stateDir ? join(stateDir, "research-index.md") : null,
    exploreArtifactPath: stateDir && technique ? join(stateDir, technique.artifactFile) : null,
  }, existsSync);
  return { exitCode: 0, stdout: renderPlaybook(entries) };
}

export function createInspectionCommand(deps: InspectionDeps): InspectionCommand {
  return async (argv, context) => {
    if (!inspectionCommands.has(argv[0] ?? "")) return null;
    if (argv[0] === "status") return statusCommand(argv, context, deps);
    return playbookCommand(argv, context, deps);
  };
}
