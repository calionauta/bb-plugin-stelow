import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// What the app bundle can reach must not import a Node builtin.
//
// #542 put `import { dirname } from "node:path"` in `lib/audit-verification.mjs`
// to compute a repository root. `components/detail/frozen-acceptance-row.mjs`
// imports `isCertifyingRedProof` from that same module, so esbuild followed the
// import into the browser bundle and the published plugin refused to install:
//
//   update refused: install failed: frontend bundle build for "stelow" failed:
//   lib/audit-verification.mjs:7:24: ERROR: Could not resolve "node:path"
//
// No test saw it. `npm test`, `typecheck` and `quality:shape` never build the
// app bundle, so the break reached users through the install path only. This
// test walks the graph the bundle walks and fails on the specifier itself,
// which is the cheap half of what esbuild would have told us.

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const APP_ENTRY = "app.tsx";

// Resolvers esbuild applies to a relative import in this repo.
const CANDIDATES = ["", ".ts", ".tsx", ".mjs", ".js", "/index.ts", "/index.tsx", "/index.mjs", "/index.js"];

// `import x from "y"`, `export { x } from "y"`, `import "y"`, `import("y")`.
const SPECIFIERS = /(?:^|[\s;])(?:import|export)\s+(?:[^"'`;]*?\sfrom\s+)?["']([^"']+)["']|import\s*\(\s*["']([^"']+)["']\s*\)/g;

function resolveModule(fromFile, specifier) {
  if (!specifier.startsWith("./") && !specifier.startsWith("../")) return null;
  const base = resolve(dirname(fromFile), specifier);
  for (const suffix of CANDIDATES) {
    const candidate = base + suffix;
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

function specifiersIn(file) {
  const source = readFileSync(file, "utf8");
  const found = [];
  for (const match of source.matchAll(SPECIFIERS)) {
    const specifier = match[1] ?? match[2];
    if (specifier) found.push(specifier);
  }
  return found;
}

function reachableFrom(entry) {
  const seen = new Set();
  const queue = [entry];
  while (queue.length > 0) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    for (const specifier of specifiersIn(file)) {
      const next = resolveModule(file, specifier);
      if (next) queue.push(next);
    }
  }
  return seen;
}

const entry = join(root, APP_ENTRY);
assert.ok(existsSync(entry), `the app entry ${APP_ENTRY} exists`);

const modules = reachableFrom(entry);
assert.ok(modules.size > 20, `the walk reaches the app's modules (saw ${modules.size})`);

const offenders = [];
for (const file of modules) {
  for (const specifier of specifiersIn(file)) {
    if (specifier.startsWith("node:")) {
      offenders.push(`${file.slice(root.length + 1)} imports "${specifier}"`);
    }
  }
}

assert.deepEqual(
  offenders,
  [],
  "no module the app bundle reaches may import a Node builtin — esbuild cannot "
    + "resolve it for the browser, so the plugin fails to install.\n"
    + offenders.join("\n"),
);
