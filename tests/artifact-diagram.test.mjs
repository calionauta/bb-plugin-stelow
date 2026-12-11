import assert from "node:assert/strict";
import { extractFencedMermaid } from "../lib/fenced-mermaid.mjs";
import { derivedDiagram } from "../lib/artifact-diagram.mjs";

// --- First fenced ```mermaid block, trimmed. --------------------------------
assert.equal(
  extractFencedMermaid("# T\n\n```mermaid\nflowchart TB\n  A-->B\n```\n"),
  "flowchart TB\n  A-->B",
  "the first fence is returned",
);
assert.equal(
  extractFencedMermaid("```mermaid\n   flowchart TB   \n```"),
  "flowchart TB",
  "the block is trimmed",
);
assert.equal(
  extractFencedMermaid("before\n```mermaid\n  one  \n```\nmid\n```mermaid\ntwo\n```\nafter"),
  "one",
  "the second fence is ignored",
);
assert.equal(extractFencedMermaid("# No fence here\n```js\ncode\n```\n"), null, "no mermaid fence reads as null");
assert.equal(extractFencedMermaid("# Title only\n"), null, "prose without a fence reads as null");
assert.equal(extractFencedMermaid("```mermaid\n   \n```"), null, "an empty fence reads as null");
for (const bad of [null, undefined, 42, {}, [], ""]) {
  assert.equal(extractFencedMermaid(bad), null, `${String(bad)} reads as null`);
}

console.log("fenced mermaid ok: first block trimmed, second ignored, degenerate reads null");

// --- Which diagram, if any, the viewer derives for one file. -----------------
// (a) `.mmd` is the source itself: no derivation, no staleness.
for (const path of ["scope.mmd", "x/breadboard.mmd"]) {
  const got = derivedDiagram(path, "flowchart TB\n  A-->B", { truncated: false });
  assert.ok(got && got.mermaid === "flowchart TB\n  A-->B", `${path} returns its own source`);
}

// (d) Diagrammable Markdown renders only an authored fence; prose stays prose.
const fenced = "# Tech\n\n```mermaid\nflowchart TB\n  A-->B\n```\n";
const fencedOut = derivedDiagram("notes/diagram.md", fenced, {});
assert.ok(fencedOut, "a fenced tech spec derives its block");
assert.equal(fencedOut.mermaid, "flowchart TB\n  A-->B", "the derivation is the authored block");
assert.equal(
  derivedDiagram("notes/diagram.md", "# Tech\nNo fence here.\n", {}),
  null,
  "a fence-less tech spec derives nothing",
);

// (e) A truncated file never derives: a cut fence would render a hole as evidence.
assert.equal(derivedDiagram("scope.mmd", "flowchart TB", { truncated: true }), null, "truncated .mmd derives nothing");
assert.equal(derivedDiagram("notes/diagram.md", fenced, { truncated: true }), null, "truncated fence derives nothing");

// (f) No content is no diagram, and never a throw.
for (const content of [null, undefined, "", 42, {}]) {
  assert.equal(derivedDiagram("scope.mmd", content, {}), null, `${String(content)} .mmd derives nothing`);
  assert.equal(derivedDiagram("notes/diagram.md", content, {}), null, `${String(content)} prose derives nothing`);
}

console.log("artifact diagram ok: .mmd passthrough, fenced prose, truncation honesty");
