import assert from "node:assert/strict";
import {
  isDeliverableArtifactPath,
  isPublishableArtifactContent,
  parseArtifactManifest,
  resolveArtifactPath,
  unregisteredArtifactPaths,
} from "../lib/artifact-manifest.mjs";

const manifest = parseArtifactManifest(`---
name: workflow
artifacts:
  - stage: shape
    kind: document
    label: product spec
    path: .stelow/example/plans/spec-product_v1.md
  - stage: shape
    kind: document
    label: ui alternatives
    path: .stelow/example/interfaces/ui-alternatives.md
history: []
---`);

assert.deepEqual(manifest, [
  { stage: "shape", kind: "document", label: "product spec", path: ".stelow/example/plans/spec-product_v1.md" },
  { stage: "shape", kind: "document", label: "ui alternatives", path: ".stelow/example/interfaces/ui-alternatives.md" },
]);
assert.deepEqual(parseArtifactManifest("artifacts:\n  - stage: shape\n    path: .stelow/example/spec.md\n    generated_at: 2026-09-02T09:00:00Z\n"), [{ stage: "shape", path: ".stelow/example/spec.md" }], "timestamps are file metadata, not manifest data");
assert.deepEqual(parseArtifactManifest("artifacts:\n  shape: .stelow/example/spec.md\nhistory: []"), []);

assert.equal(resolveArtifactPath("/workspace/project", ".stelow/example/spec.md"), "/workspace/project/.stelow/example/spec.md");
assert.equal(resolveArtifactPath("/workspace/project", "/etc/passwd"), null, "absolute artifact paths are rejected");
assert.equal(resolveArtifactPath("/workspace/project", "../outside.md"), null, "parent traversal is rejected");
assert.equal(resolveArtifactPath("/workspace/project", ".stelow/../outside.md"), null, "embedded parent traversal is rejected");
assert.equal(isPublishableArtifactContent("# Ready\n"), true, "non-empty Markdown is publishable");
assert.equal(isPublishableArtifactContent("  \n\t "), false, "whitespace-only placeholders are not publishable");
assert.equal(isPublishableArtifactContent(null), false, "missing content is not publishable");

// The audit trail must not depend on the agent remembering to register its
// own output: whatever the manifest missed is still listed.
const stateDirPaths = [
  "/w/.stelow/2026-09-15/sw-x/state.md",
  "/w/.stelow/2026-09-15/sw-x/state.md.bak.20260915",
  "/w/.stelow/2026-09-15/sw-x/audit.md",
  "/w/.stelow/2026-09-15/sw-x/plans/spec-tech_v1.md",
  "/w/.stelow/2026-09-15/sw-x/session.log",
  "/w/.stelow/2026-09-15/sw-x/invariants.json",
];
assert.deepEqual(unregisteredArtifactPaths(stateDirPaths, ["/w/.stelow/2026-09-15/sw-x/plans/spec-tech_v1.md"]), ["/w/.stelow/2026-09-15/sw-x/audit.md"], "an unregistered document is listed; the registered one is not repeated");
assert.deepEqual(unregisteredArtifactPaths(stateDirPaths, []), ["/w/.stelow/2026-09-15/sw-x/audit.md", "/w/.stelow/2026-09-15/sw-x/plans/spec-tech_v1.md"], "state.md, its backups, logs, and json bookkeeping are never artifacts");
assert.deepEqual(unregisteredArtifactPaths(["/w/a.md", "/w/a.md"], []), ["/w/a.md"], "duplicates collapse");
assert.deepEqual(unregisteredArtifactPaths(null, null), [], "off-shape input is an empty list, never a throw");
assert.deepEqual(unregisteredArtifactPaths(["/w/.stelow/x/drafts/draft-1.md"], []), [], "disposable drafts never surface as unregistered");

// The same bar, named: the board read filters its own listing with this, so
// the two surfaces cannot drift into disagreeing about what a document is.
for (const [path, deliverable] of [
  ["audit.md", true],
  ["plans/spec-product_v1.md", true],
  ["explore/card_z9r4k/spec-product.md", true],
  ["reviews/review-2026-09-26T09-40-00Z.md", true],
  ["state.md", false],
  ["state.md.bak", false],
  ["context/state.md", false],
  ["drafts/draft-1.md", false],
  ["plans/nested/drafts/draft-2.md", false],
  ["plans\\spec-tech_v1.md", true],
  ["context/recon-receipt.json", false],
  ["session.log", false],
  ["", false],
]) {
  assert.equal(isDeliverableArtifactPath(path), deliverable, `isDeliverableArtifactPath(${JSON.stringify(path)})`);
}
assert.equal(isDeliverableArtifactPath(null), false, "off-shape input is not a deliverable path");
assert.deepEqual(
  stateDirPaths.filter(isDeliverableArtifactPath),
  ["/w/.stelow/2026-09-15/sw-x/audit.md", "/w/.stelow/2026-09-15/sw-x/plans/spec-tech_v1.md"],
  "the named bar and the sweep accept exactly the same files in a real state dir listing",
);

console.log("artifact manifest test ok: registration parsing, path resolution, inventory bar");
