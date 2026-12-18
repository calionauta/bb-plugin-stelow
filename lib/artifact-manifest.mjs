import { isAbsolute, relative, resolve, sep } from "node:path";

const ARTIFACT_FIELDS = new Set(["stage", "kind", "label", "path"]);

/**
 * Resolve only a manifest path that is explicitly relative to the project.
 * Artifact manifests are agent-produced input, so never let them name an
 * absolute file or traverse out of the workspace.
 */
export function resolveArtifactPath(projectRoot, artifactPath) {
  if (typeof projectRoot !== "string" || typeof artifactPath !== "string" || !artifactPath.trim()) return null;
  if (isAbsolute(artifactPath)) return null;
  if (artifactPath.split(/[\\/]+/).some((segment) => segment === "..")) return null;
  try {
    const root = resolve(projectRoot);
    const fullPath = resolve(root, artifactPath);
    const fromRoot = relative(root, fullPath);
    if (fromRoot === ".." || fromRoot.startsWith(`..${sep}`) || isAbsolute(fromRoot)) return null;
    return fullPath;
  } catch {
    return null;
  }
}

/**
 * Card inventory may expose an artifact only after it has reviewable content.
 * This intentionally differs from stage-completion checks: a short real note
 * can be useful, but blank placeholders must never render as documents.
 */
export function isPublishableArtifactContent(content) {
  return typeof content === "string" && content.trim().length > 0;
}

/**
 * Documents the workflow wrote but never registered in state.md.
 *
 * The audit trail must not depend on an agent remembering to declare its own
 * output: a produced artifact that was never registered would otherwise be
 * invisible on the card. `.md` is the same bar the board's `findArtifacts`
 * uses, so the card and the board agree on what counts as a document; the
 * workflow's own state is bookkeeping, not an artifact.
 */
const STATE_BOOKKEEPING = /^state\.md(\.bak|$)/;
// Disposable Tier G drafts: worker-judged scratch, never deliverables. They
// are recorded via the draft comment + thread output, so neither the card's
// unregistered list nor the strict audit gate may trip on them (a draft
// burst must never block done).
const DISPOSABLE_DIRS = new Set(["drafts"]);

/**
 * The one bar for "this path is a deliverable document", shared by every
 * surface that lists a state dir.
 *
 * The board and the card both read the same tree, so the bar lives here and
 * not in a caller's filter: a second copy of "not `state.md`, not a draft"
 * is how bookkeeping started rendering as a deliverable. Judge the path
 * relative to the state dir (the caller resolves it), so a workspace that
 * happens to sit under a `drafts/` parent is not emptied by this rule.
 */
export function isDeliverableArtifactPath(candidate) {
  if (typeof candidate !== "string" || !candidate) return false;
  const parts = candidate.replace(/\\/g, "/").split("/");
  const name = parts.pop() ?? "";
  if (!name.endsWith(".md") || STATE_BOOKKEEPING.test(name)) return false;
  return !parts.some((part) => DISPOSABLE_DIRS.has(part));
}

export function unregisteredArtifactPaths(allPaths, registeredPaths) {
  const registered = new Set(Array.isArray(registeredPaths) ? registeredPaths.filter((path) => typeof path === "string") : []);
  const seen = new Set();
  const result = [];
  for (const candidate of Array.isArray(allPaths) ? allPaths : []) {
    if (!isDeliverableArtifactPath(candidate)) continue;
    if (registered.has(candidate) || seen.has(candidate)) continue;
    seen.add(candidate);
    result.push(candidate);
  }
  return result;
}

/**
 * Every artifact the state registers, from every `artifacts:` block.
 *
 * The research and explore workers append their own block, so the reader
 * merges all blocks and keeps entries by path, with stage optional.
 */
export function parseArtifactManifest(stateBlob) {
  const lines = String(stateBlob).split("\n");
  const artifacts = [];
  const seenPaths = new Set();
  let current = null;
  let inside = false;
  const flush = () => {
    if (current?.path) artifacts.push(current);
    current = null;
  };
  for (const line of lines) {
    if (line === "artifacts:") {
      flush();
      inside = true;
      continue;
    }
    // A new top-level key ends the block: the `history:` list looks exactly
    // like a manifest list, and reading it as one produced entries with no
    // path.
    if (inside && /^\S/.test(line)) {
      flush();
      inside = false;
    }
    if (!inside) continue;
    const item = line.match(/^  - ([a-z_]+):\s*(.+)$/);
    const field = line.match(/^    ([a-z_]+):\s*(.+)$/);
    if (item && ARTIFACT_FIELDS.has(item[1])) {
      flush();
      current = { [item[1]]: item[2].trim() };
    } else if (field && current && ARTIFACT_FIELDS.has(field[1])) {
      current[field[1]] = field[2].trim();
    }
  }
  flush();
  // The same path in two blocks is one artifact, not two.
  return artifacts.filter((artifact) => {
    if (seenPaths.has(artifact.path)) return false;
    seenPaths.add(artifact.path);
    return true;
  });
}
