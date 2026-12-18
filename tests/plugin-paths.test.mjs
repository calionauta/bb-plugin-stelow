import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { resolvePluginRoot } from "../lib/plugin-paths.mjs";

// Regression: managed installs run dist/server.js, so import.meta.url points
// at dist/ and the root must climb to the layout marker.
const root = mkdtempSync(join(tmpdir(), "stelow-paths-test-"));
try {
  const marker = ["package.json"];
  mkdirSync(join(root, "dist"), { recursive: true });
  mkdirSync(join(root, ...marker.slice(0, -1)), { recursive: true });
  writeFileSync(join(root, ...marker), "{}");

  // Source layout: entry dir already holds the marker.
  assert.equal(resolvePluginRoot(root), root, "source layout resolves to itself");
  // Bundled layout: dist/ falls back one level up.
  assert.equal(resolvePluginRoot(join(root, "dist")), root, "dist layout resolves to parent");
  // Unknown layout: fail-open to the entry dir (previous behavior).
  const empty = mkdtempSync(join(tmpdir(), "stelow-paths-empty-"));
  try {
    assert.equal(resolvePluginRoot(empty), empty, "unknown layout falls back to entry dir");
  } finally {
    rmSync(empty, { recursive: true, force: true });
  }
  // Degenerate input never throws.
  assert.equal(resolvePluginRoot(""), "", "empty dir passes through");

  console.log("plugin paths test ok: source, dist, and unknown layouts");
} finally {
  rmSync(root, { recursive: true, force: true });
}
