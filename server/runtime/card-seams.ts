/**
 * The per-card reads every surface shares: which checkout a card owns, which
 * stage it is in, what its artifact parent is, and whether the documents it
 * registered are deep enough or covered by a passing review.
 *
 * These are deliberately shared rather than re-derived per surface. A managed
 * worktree must never fall back to the project's source checkout by accident,
 * and state.md is the stage's own record — reading the DB mirror instead would
 * let preview, diff, and the done gates disagree about where a card is.
 */
import { dirname } from "node:path";
import { resolveArtifactPath } from "../../lib/artifact-manifest.mjs";
import { readReviewFiles } from "./review-records.js";
import { type BbPluginApi } from "@get-bb/plugin-sdk";
import { reviewCoversFingerprint } from "../../lib/review-verdict.mjs";
import { publicationSource } from "../../lib/vcs-publication.mjs";
import { ROUNDS_DIR } from "../../lib/research-rounds.mjs";
import type { WorkerCard } from "../workers-types.js";
import { workspaceRelative } from "./card-files.js";
import { join } from "./root-paths.js";
import { workflowStateDir } from "./workflow-state.js";

type Db = ReturnType<BbPluginApi["storage"]["database"]>;

export type PreviewEnvironment = {
  id?: string | null;
  path?: string | null;
  hostId?: string | null;
  isWorktree?: boolean;
  workspaceProvisionType?: string | null;
  branchName?: string | null;
} | null;

export type CardCheckout = {
  path: string;
  hostId: string | null;
  environmentId: string | null;
  environment: PreviewEnvironment;
  source: string;
};

export type CardSeamsDeps = {
  bb: BbPluginApi;
  db: Db;
  getCard: (cardId: string) => WorkerCard | undefined;
  cardWorkspace: (
    card: WorkerCard,
  ) => Promise<{ path: string; hostId: string | null } | null>;
  workerEnvironmentOf: (
    card: WorkerCard,
  ) => Promise<PreviewEnvironment>;
};

async function stateDirFor(
  deps: CardSeamsDeps,
  card: WorkerCard,
): Promise<string | null> {
  if (!card.dir_hash) return null;
  const workspace = await deps.cardWorkspace(card).catch(() => null);
  if (!workspace?.path) return null;
  return workflowStateDir(
    deps.bb,
    workspace.path,
    card.id,
    card.dir_hash,
  ).catch(() => null);
}
async function cardCheckout(
  deps: CardSeamsDeps,
  card: WorkerCard,
): Promise<CardCheckout | null> {
  // A legacy exploratory card may have a user-confirmed, evidence-backed
  // external checkout. Prefer that audited target for read-only diff and
  // preview surfaces; publication still requires a live BB environment.
  if (card.workspace_kind === "exploratory") {
    const recovery = deps.db
      .prepare(
        "SELECT source_path FROM workspace_recoveries WHERE card_id = ?",
      )
      .get(card.id) as { source_path: string } | undefined;
    if (recovery?.source_path) {
      return {
        path: recovery.source_path,
        hostId: card.workspace_host_id,
        environmentId: null,
        environment: null,
        source: "Recovered project checkout",
      };
    }
  }
  const environment = await deps.workerEnvironmentOf(card);
  if (environment?.path) {
    return {
      path: environment.path,
      hostId: environment.hostId ?? null,
      environmentId: environment.id ?? null,
      environment,
      source: publicationSource(environment),
    };
  }
  const workspace = await deps.cardWorkspace(card);
  return workspace?.path
    ? {
        path: workspace.path,
        hostId: workspace.hostId,
        environmentId: null,
        environment: null,
        source: "Project source",
      }
    : null;
}
async function cardStageSlug(
  _deps: CardSeamsDeps,
  card: WorkerCard,
): Promise<string | null> {
  return card.explore_stage ?? null;
}
async function askContractChecklist(
  _deps: CardSeamsDeps,
  _cardId: string,
): Promise<Array<{ id: string; kind: string }> | null> {
  return null;
}
async function ensureArtifactParent(
  deps: CardSeamsDeps,
  workspacePath: string,
  relPath: string,
): Promise<void> {
  try {
    const full = resolveArtifactPath(workspacePath, relPath);
    if (!full) return;
    await deps.bb.sdk.files.mkdir({
      path: dirname(full),
      rootPath: workspacePath,
      recursive: true,
    });
  } catch {
    /* workers can still create parents with their native writer */
  }
}
/** The review records on a card, newest first. Delegates to the one reader so
 * the done gate, the metrics readout and the flow strip cannot disagree about
 * which reviews exist. */
async function reviewFilesFor(
  deps: CardSeamsDeps,
  card: WorkerCard,
): Promise<Array<{ name: string; content: string | null }>> {
  return readReviewFiles({ bb: deps.bb, cardWorkspace: deps.cardWorkspace }, card);
}

async function passingReviewCovers(
  deps: CardSeamsDeps,
  card: WorkerCard,
  fingerprint: string | null,
): Promise<boolean> {
  if (!fingerprint) return false;
  return reviewCoversFingerprint(await reviewFilesFor(deps, card), fingerprint);
}

export function createCardSeams(deps: CardSeamsDeps) {
  return {
    stateDirFor: stateDirFor.bind(null, deps),
    cardCheckout: cardCheckout.bind(null, deps),
    cardStageSlug: cardStageSlug.bind(null, deps),
    askContractChecklist: askContractChecklist.bind(null, deps),
    ensureArtifactParent: ensureArtifactParent.bind(null, deps),
    passingReviewCovers: passingReviewCovers.bind(null, deps),
    reviewFilesFor: reviewFilesFor.bind(null, deps),
  };
}

/**
 * Workspace-relative round path inside the state dir's rounds/. Pure, so the
 * spawn seams that must exist before the workers do can still hand it over.
 */
export function roundRelPath(
  stateDirAbs: string,
  workspacePath: string,
  base: string,
): string {
  return (
    workspaceRelative(
      workspacePath,
      join(stateDirAbs, `${ROUNDS_DIR}/${base}`),
    ) ?? `${ROUNDS_DIR}/${base}`
  );
}

