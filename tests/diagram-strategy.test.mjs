import assert from "node:assert/strict";
import {
  PELE_HOMEPAGE,
  PELE_PIN,
  PELE_PLAYGROUND,
  PELE_REPO,
  diagramForArtifact,
  isDiagrammable,
  pelePlaygroundUrl,
} from "../lib/diagram-strategy.mjs";

// The pin and links are the contract the About panel and the artifact viewer
// share: a pin bump that leaves one surface behind ships two truths.
assert.equal(PELE_PIN, "1.8.0", "pele pin stays on 1.8.0");
assert.ok(PELE_REPO.includes("github.com/obsidianmd/pele"), "pele repo link points at obsidianmd/pele");
assert.equal(PELE_HOMEPAGE, "https://pele.run", "pele homepage is pele.run");

// --- A `.mmd` artifact is the universal case. ------------------------------
// Any card, on any track, may ship Mermaid source; it needs no schema and no
// derivation step, so it is the one row the table keeps.
let rec = diagramForArtifact("x/breadboard.mmd");
assert.deepEqual(rec.kinds, ["flowchart"], ".mmd renders as a flowchart");
assert.equal(rec.derived, true, ".mmd diagram is derived");
assert.equal(isDiagrammable("docs/diagram.mmd"), true, "any .mmd at any path is diagrammable");

// --- Anything else has no recommendation, and the predicate agrees. ---------
for (const path of ["state.md", "", null, 42]) {
  assert.equal(diagramForArtifact(path), null, `${String(path)} has no diagram`);
  assert.equal(isDiagrammable(path), false, `${String(path)} is not diagrammable`);
}
assert.equal(isDiagrammable("notes/flow.mmd"), true, "a .mmd is diagrammable");
assert.equal(isDiagrammable("interfaces/breadboard.json"), false, "a build-only artifact no longer recommends a diagram");

// --- Playground links preload small sources and refuse broken ones. ---------
assert.equal(pelePlaygroundUrl(""), PELE_PLAYGROUND, "empty source links the bare playground");
assert.equal(pelePlaygroundUrl(null), PELE_PLAYGROUND, "null source links the bare playground");
assert.equal(pelePlaygroundUrl("x".repeat(5000)), PELE_PLAYGROUND, "oversize source falls back to the bare playground");
const preloaded = pelePlaygroundUrl("flowchart TB");
assert.ok(preloaded.startsWith(`${PELE_PLAYGROUND}#source=`), "small source preloads via #source=");
assert.ok(preloaded.includes(encodeURIComponent("flowchart TB")), "preloaded source is encoded");

console.log("diagram strategy ok: pins, per-artifact kinds, and playground links hold");

import { derivedDiagram } from "../lib/artifact-diagram.mjs";

// --- A fenced diagram inside a .mmd survives; build-only artifacts do not. ---
const fenced = "flowchart TB\n  A-->B\n";
const mmdOut = derivedDiagram("docs/flow.mmd", fenced, {});
assert.equal(
  mmdOut && mmdOut.mermaid.trim(),
  "flowchart TB\n  A-->B",
  "a .mmd artifact's own Mermaid source is passed through",
);

console.log("diagram strategy ok: the universal .mmd row is the whole table");
