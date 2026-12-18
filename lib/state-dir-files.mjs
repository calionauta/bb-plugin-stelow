import { CONTRAST_ARTIFACT } from "./contrast-artifact.mjs";

export const STATE_DIR_FILES = [
  { name: "state.md", label: "state", conditional: false },
  { name: CONTRAST_ARTIFACT, label: "contrast-matrix", conditional: true },
];
export const STATE_SUBDIR_FILES = [];
export const STATE_DIR_SUBDIRS = ["context", "rounds"];

export function stateDirFileEntries(stateDir, exists) {
  if (!stateDir) return [];
  const root = stateDir.replace(/[/\\]+$/, "");
  return STATE_DIR_FILES.map((file) => ({
    label: file.label, path: `${root}/${file.name}`,
    missing: file.conditional ? false : !exists(`${root}/${file.name}`),
  }));
}
export function stateDirSubdirEntries(stateDir) {
  if (!stateDir) return [];
  const root = stateDir.replace(/[/\\]+$/, "");
  return [{ label: "state dirs", path: `${root}/{${STATE_DIR_SUBDIRS.join(",")}}`, missing: false }];
}
export function workspaceFileEntries(workspaceRoot) {
  if (!workspaceRoot) return [];
  const root = workspaceRoot.replace(/[/\\]+$/, "");
  return [{ label: "runtime-state", path: `${root}/stelow.json`, missing: false }];
}
