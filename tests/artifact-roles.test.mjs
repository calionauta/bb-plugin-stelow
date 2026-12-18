import assert from "node:assert/strict";
import { artifactRole, splitArtifactsByRole, artifactRoleCounts } from "../lib/artifact-roles.mjs";

assert.equal(artifactRole({ kind: "document", path: "x/spec.md" }), "deliverable", "every document is a deliverable");
assert.equal(artifactRole({ kind: "unregistered", path: "x/notes.md" }), "deliverable", "unregistered strays stay visible");
assert.equal(artifactRole(null), "deliverable", "junk never hides");
assert.equal(artifactRole({ kind: "document", path: null }), "deliverable", "missing path never hides");

const mixed = [{ kind: "document", path: "a.md" }, { kind: "document", path: "b.md" }];
assert.deepEqual(splitArtifactsByRole(mixed), { deliverables: mixed, evidence: [] }, "all artifacts are deliverables");
assert.deepEqual(splitArtifactsByRole(null), { deliverables: [], evidence: [] }, "junk partitions empty");
assert.deepEqual(artifactRoleCounts(mixed), { deliverables: 2, evidence: 0 }, "counts every produced file");
assert.deepEqual(artifactRoleCounts([]), { deliverables: 0, evidence: 0 }, "empty list counts zero");
assert.deepEqual(artifactRoleCounts(null), { deliverables: 0, evidence: 0 }, "junk counts zero rather than throwing");

console.log("artifact roles test ok: partition and counts");
