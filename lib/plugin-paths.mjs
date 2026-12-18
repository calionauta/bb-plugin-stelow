/**
 * Plugin root resolution. The server entry runs from two layouts and every
 * runtime file read (skills/, data/) hangs off the root:
 *
 * - source layout (path installs, dev): `<root>/server.ts` — skills beside it
 * - bundled layout (git/npm managed installs): `<root>/dist/server.js` —
 *   skills one level up (dist/ ships only built bundles)
 *
 * Resolving from `import.meta.url` alone points at dist/ under managed
 * installs, so the bundled root lookup must climb one level. The marker is
 * package.json, present in both layouts. Unknown layouts fall back to the
 * entry dir.
 */
import { basename, dirname, join } from "node:path";
import { existsSync } from "node:fs";

const MARKER = ["package.json"];

export function resolvePluginRoot(hereDir, exists = existsSync) {
  if (typeof hereDir !== "string" || hereDir.length === 0) return hereDir;
  if (exists(join(hereDir, ...MARKER))) return hereDir;
  const parent = dirname(hereDir);
  if (basename(hereDir) === "dist" && parent !== hereDir && exists(join(parent, ...MARKER))) return parent;
  return hereDir;
}
