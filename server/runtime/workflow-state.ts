/**
 * Where a card's runtime state lives. Ownership comes from stelow.json and the
 * state file, so a lookup can never adopt another card's directory.
 */
import { unseededWorkflowRefusal } from "../../lib/card-seed-guard.mjs";
import { type BbPluginApi } from "@get-bb/plugin-sdk";
import { OWNERSHIP_UNVERIFIED } from "../../lib/ownership-refusal.mjs";
import {
  ownsWorkflowState,
  workflowEntryForOwner,
  workflowStateRelativeDir,
} from "../../lib/workflow-state-identity.mjs";
import { array } from "./values.js";
import { existsSync } from "node:fs";
import { join } from "./root-paths.js";

export type WorkflowStateResolution =
  | { kind: "resolved"; path: string; state: string }
  | { kind: "unreadable" }
  | { kind: "unowned" };

export async function resolveWorkflowStateDir(
  bb: BbPluginApi, rootPath: string, workflowId: string, dirHash: string,
): Promise<WorkflowStateResolution> {
  const workflows = await bb.sdk.files
    .read({ path: join(rootPath, "stelow.json") })
    .then((file) => trackingWorkflows(file.content))
    .catch(() => null);
  if (!workflows) return { kind: "unreadable" };
  const workflow = workflowEntryForOwner(workflows, workflowId, dirHash);
  const relativeDir = workflowStateRelativeDir(workflow);
  if (!relativeDir) return { kind: "unowned" };
  const path = join(rootPath, relativeDir);
  const state = await bb.sdk.files
    .read({ path: join(path, "state.md") })
    .then((file) => file.content)
    .catch(() => null);
  if (state === null) return { kind: "unreadable" };
  return ownsWorkflowState(state, workflowId)
    ? { kind: "resolved", path, state }
    : { kind: "unowned" };
}

function trackingWorkflows(content: string): unknown[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return null;
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  return array((parsed as { workflows?: unknown }).workflows);
}

export async function workflowStateDir(
  bb: BbPluginApi, rootPath: string, workflowId: string, dirHash: string,
): Promise<string | null> {
  const resolution = await resolveWorkflowStateDir(bb, rootPath, workflowId, dirHash);
  return resolution.kind === "resolved" ? resolution.path : null;
}

export async function ensureProjectArtifacts(
  bb: BbPluginApi, rootPath: string, stateDir?: string | null, requireOwnedState = false,
): Promise<string | null> {
  const tracking = join(rootPath, "stelow.json");
  if (requireOwnedState && !stateDir) return OWNERSHIP_UNVERIFIED;
  const state = stateDir ? join(stateDir, "state.md") : join(rootPath, "state.md");
  if (!existsSync(state) || !(await bb.sdk.files.read({ path: state })
    .then((file) => file.content.includes("workflow_id:"))
    .catch(() => false))) {
    return unseededWorkflowRefusal("state.md");
  }
  if (!existsSync(tracking)) return unseededWorkflowRefusal("stelow.json");
  return null;
}
