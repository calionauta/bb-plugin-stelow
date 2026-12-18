/**
 * Seeding a card's runtime state directory and its stelow.json tracking entry.
 * Research and explore cards are single-stage worker tracks: no transition
 * graph, review ladder, or stage template is seeded.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { type BbPluginApi } from "@get-bb/plugin-sdk";
import { withRuntimeIgnoreEntry } from "../../lib/card-seed-guard.mjs";
import {
  ownsWorkflowState,
  upsertWorkflowEntry,
  workflowDirHash,
  workflowEntryForOwner,
  workflowStateRelativeDir,
} from "../../lib/workflow-state-identity.mjs";
import { record, text, type LooseRecord } from "./values.js";
import { join } from "./root-paths.js";

export type SeedResult = {
  statePath: string | null;
  stateDir: string | null;
  dirHash: string | null;
  error: string | null;
};

function ignoreRuntimeState(rootPath: string): void {
  try {
    if (!existsSync(join(rootPath, ".git"))) return;
    const ignorePath = join(rootPath, ".gitignore");
    const current = existsSync(ignorePath) ? readFileSync(ignorePath, "utf8") : "";
    const next = withRuntimeIgnoreEntry(current);
    if (next !== null) writeFileSync(ignorePath, next, "utf8");
  } catch {
    /* hygiene never blocks seeding */
  }
}

function readTracking(trackingPath: string): LooseRecord {
  let trackingData: LooseRecord = {};
  try {
    trackingData = JSON.parse(readFileSync(trackingPath, "utf8")) as LooseRecord;
  } catch {
    /* create fresh */
  }
  if (!Array.isArray(trackingData.workflows)) trackingData.workflows = [];
  return trackingData;
}

async function existingSeed(
  bb: BbPluginApi, rootPath: string, workflowId: string, entry: unknown, fresh: boolean,
): Promise<SeedResult | null> {
  const entryDir = workflowStateRelativeDir(entry);
  const reusable = !fresh && entry && entryDir && (await bb.sdk.files
    .read({ path: join(rootPath, `${entryDir}/state.md`) })
    .then((file) => ownsWorkflowState(file.content, workflowId))
    .catch(() => false));
  if (reusable && entryDir) {
    const existingDir = join(rootPath, entryDir);
    return {
      statePath: join(existingDir, "state.md"),
      stateDir: existingDir,
      dirHash: text(record(entry).dirHash),
      error: null,
    };
  }
  return null;
}

function placeWorkflowState(rootPath: string, workflowId: string, entry: unknown, fresh: boolean) {
  const dirHash = workflowDirHash(workflowId, fresh);
  const created = text(record(entry).created) || new Date().toISOString();
  const relativeDir = workflowStateRelativeDir({ created, dirHash });
  if (!relativeDir) return null;
  const stateDir = join(rootPath, relativeDir);
  mkdirSync(stateDir, { recursive: true });
  return { dirHash, created, stateDir, statePath: join(stateDir, "state.md") };
}

function seedFailure(error: string): SeedResult {
  return { statePath: null, stateDir: null, dirHash: null, error };
}

export async function seedWorkflow(
  bb: BbPluginApi,
  rootPath: string,
  workflowId: string,
  name: string,
  intent: string,
  fresh = false,
): Promise<SeedResult> {
  const trackingPath = join(rootPath, "stelow.json");
  try {
    ignoreRuntimeState(rootPath);
    const trackingData = readTracking(trackingPath);
    const workflows = trackingData.workflows as unknown[];
    const entry = workflowEntryForOwner(workflows, workflowId);
    const existing = await existingSeed(bb, rootPath, workflowId, entry, fresh);
    if (existing) return existing;
    const placement = placeWorkflowState(rootPath, workflowId, entry, fresh);
    if (!placement) return seedFailure("Unable to derive the card state directory.");
    const { dirHash, created, stateDir, statePath } = placement;
    const state = [
      "---",
      `workflow_id: ${workflowId}`,
      `name: ${name}`,
      `intent: ${intent}`,
      "status: active",
      "---",
    ].join("\n");
    writeFileSync(statePath, state, "utf8");
    const at = new Date().toISOString();
    trackingData.workflows = upsertWorkflowEntry(workflows, {
      workflowId, name, description: "", status: "in-progress", cwd: rootPath,
      dirHash, created, updated: at,
    });
    writeFileSync(trackingPath, JSON.stringify(trackingData, null, 2), "utf8");
    return { statePath, stateDir, dirHash, error: null };
  } catch (error) {
    return seedFailure(error instanceof Error ? error.message : "Unable to seed card state.");
  }
}
