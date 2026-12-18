// Host-served playbook paths for research and explore workers.
import { stateDirFileEntries, stateDirSubdirEntries, workspaceFileEntries } from "./state-dir-files.mjs";

export function playbookEntries(
  {
    kind, stateDir, statePath, workspaceRoot, skillsDir, strategySkill,
    exploreSkill, researchIndexPath, exploreArtifactPath,
  },
  exists,
) {
  const dir = stateDir ?? null;
  const entries = dir ? stateDirFileEntries(dir, exists) : [{ label: "state", path: statePath, missing: !exists(statePath) }];
  entries.push(...stateDirSubdirEntries(dir));
  entries.push(...workspaceFileEntries(workspaceRoot));
  const file = (label, path) => entries.push({ label, path, missing: !exists(path) });
  if (kind === "research") {
    if (researchIndexPath) file("index", researchIndexPath);
    if (strategySkill) file("strategy", `${skillsDir}/${strategySkill}/SKILL.md`);
  } else if (kind === "explore") {
    if (exploreArtifactPath) file("artifact", exploreArtifactPath);
    if (exploreSkill) file("technique", `${skillsDir}/${exploreSkill}/SKILL.md`);
  }
  return entries;
}

export function renderPlaybook(entries) {
  const lines = entries.map((entry) => `${entry.label}: ${entry.path}${entry.missing ? "  (missing — report it, do not work around it)" : ""}`);
  return `${lines.join("\n")}\nRead in order. Do not search for alternatives.`;
}
