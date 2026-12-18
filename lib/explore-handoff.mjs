/**
 * Draft prompt for opening a bb thread from an Explore card's deliverable.
 * Pure so the panel can seed the draft without touching the artifact list.
 */
import { artifactRole } from "./artifact-roles.mjs";
import { exploreArtifactFile } from "./research-artifacts.mjs";

function baseName(path) {
  return String(path ?? "").replace(/\\/g, "/").split("/").pop() ?? "";
}

/** The card's primary deliverable: the stage artifact, else its first file. */
export function exploreResultArtifact(artifacts, stageId) {
  const deliverables = (Array.isArray(artifacts) ? artifacts : []).filter(
    (item) => item && artifactRole(item) === "deliverable",
  );
  if (stageId) {
    const expected = exploreArtifactFile(stageId);
    const primary = deliverables.find((item) => baseName(item.path) === expected);
    if (primary) return primary;
  }
  return deliverables[0] ?? null;
}

export function exploreResultThreadPrompt({ card, artifact }) {
  const title = String(card.displayName || card.id || "").trim();
  const request = String(card.prompt ?? "").trim();
  const lines = [`Explore result from "${title}":`, ""];
  if (request) lines.push(`Request: ${request}`, "");
  if (artifact) {
    const display = String(artifact.display || artifact.path || "").trim();
    const path = String(artifact.path || "").trim();
    lines.push(`Result: ${display}${path && path !== display ? ` (${path})` : ""}`);
  }
  const context = [`Context: explore card ${card.id}`];
  if (card.exploreStage) context.push(`technique ${card.exploreStage}`);
  const workspace = String(card.workspacePath ?? "").trim();
  if (workspace) context.push(`workspace at ${workspace}`);
  if (artifact?.absolutePath) context.push(`artifact at ${artifact.absolutePath}`);
  lines.push("", `${context.join("; ")}.`);
  return lines.join("\n");
}

export function exploreThreadProjectId(card) {
  return card.workspaceKind === "exploratory" ? "proj_personal" : card.projectId;
}
