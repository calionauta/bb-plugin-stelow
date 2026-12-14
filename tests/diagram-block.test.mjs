/**
 * The stelow-diagram data block: split out of prose, validated into a model,
 * drawn as Mermaid. The picture is derived, never authored, so the same block
 * must yield byte-identical source, and every refusal must name the field or
 * id the worker has to fix.
 */
import assert from "node:assert/strict";
import { diagramModel, splitDiagramBlock } from "../lib/diagram-block.mjs";
import { flowchartFromModel, planDiagram } from "../lib/diagram-flowchart.mjs";
import { validateExplore } from "../lib/artifact-validation.mjs";

const LINKS = {
  nodes: [
    { id: "a", label: "API edge", group: "Direction A" },
    { id: "b", label: "Queue", group: "Direction A" },
    { id: "c", label: "Postgres", group: "Direction B" },
  ],
  edges: [
    { from: "a", to: "b", label: "publishes" },
    { from: "b", to: "c" },
  ],
};

const ORDER = {
  nodes: [
    { id: "s1", label: "Capture" },
    { id: "s2", label: "Shape", dependsOn: ["s1"] },
    { id: "s3", label: "Slice", dependsOn: ["s1", "s2"] },
  ],
};

const refused = (data, needle, label) => {
  const model = diagramModel(data);
  assert.equal(model.ok, false, label);
  assert.ok(model.reason.includes(needle), `${label}: reason names "${needle}" (got: ${model.reason})`);
  return model;
};

// --- Split: the block comes out of the prose, in one piece or not at all. ---
const doc = [
  "# Contrast",
  "",
  "Option A wins on latency.",
  "",
  "```stelow-diagram",
  JSON.stringify(LINKS, null, 2),
  "```",
  "",
  "Option B is cheaper.",
].join("\n");
const split = splitDiagramBlock(doc);
assert.equal(split.count, 1, "one block is counted");
assert.equal(split.closed, true, "a closed block reads as closed");
assert.ok(JSON.parse(split.json).nodes.length === 3, "the block body is the JSON");
assert.ok(split.prose.includes("Option A wins on latency."), "prose before the block survives");
assert.ok(split.prose.includes("Option B is cheaper."), "prose after the block survives");
assert.ok(!split.prose.includes("stelow-diagram"), "the fence is gone from the prose");
assert.ok(!split.prose.includes('"nodes"'), "the JSON is gone from the prose");
assert.equal(splitDiagramBlock("# Prose only\n\nNo block here."), null, "no block reads as null");
for (const bad of [null, undefined, 42]) {
  assert.equal(splitDiagramBlock(bad), null, `${String(bad)} reads as null`);
}

const unclosed = splitDiagramBlock("# T\n\n```stelow-diagram\n{\"nodes\":[]}\n");
assert.equal(unclosed.closed, false, "a fence that never closes reads as unclosed");
assert.equal(unclosed.json, null, "an unclosed block carries no body");
const TWO_BLOCKS = "```stelow-diagram\n{}\n```\n\n```stelow-diagram\n{}\n```\n";
assert.equal(splitDiagramBlock(TWO_BLOCKS).count, 2, "two blocks are counted");

// --- Model: links and order, and a label defaults to the id. ---------------
const linksModel = diagramModel(LINKS);
assert.equal(linksModel.ok, true, "a well-formed links block is accepted");
assert.equal(linksModel.shape, "links", "edges pick links");
assert.deepEqual(linksModel.edges, LINKS.edges, "edges survive validation in order");
assert.equal(diagramModel({ nodes: [{ id: "a" }, { id: "b" }], edges: [{ from: "a", to: "b" }] }).nodes[0].label, "a", "an unlabelled node reads as its id");

const orderModel = diagramModel(ORDER);
assert.equal(orderModel.ok, true, "a well-formed order block is accepted");
assert.equal(orderModel.shape, "order", "dependsOn picks order");
assert.deepEqual(orderModel.waves, [["s1"], ["s2"], ["s3"]], "waves are topological depth");

// --- Emitter: deterministic, clipped, and the renderer accepts the result. --
const linksSource = flowchartFromModel(linksModel);
assert.equal(linksSource, flowchartFromModel(diagramModel(LINKS)), "same block, same source");
assert.match(linksSource, /^flowchart LR\n/, "links draw left to right");
assert.match(linksSource, /subgraph G1\["Direction A"\]/, "a group becomes a subgraph");
assert.match(linksSource, /-->|"publishes"|/, "an edge label is rendered");
assert.match(linksSource, /^ {4}a\["API edge"\]$/m, "grouped nodes keep their label");

const orderSource = flowchartFromModel(orderModel);
assert.match(orderSource, /^flowchart TB\n/, "order draws top to bottom");
assert.match(orderSource, /subgraph W2\["Wave 2"\]/, "each wave is a subgraph");
assert.match(orderSource, /s1 --> s2/, "a dependency is drawn from the prerequisite");
assert.match(orderSource, /s1 --> s3/, "a node in two dependencies draws both edges");

const clipped = flowchartFromModel(
  diagramModel({
    nodes: [{ id: "a", label: `A "${"x".repeat(90)}` }, { id: "b", label: "B" }],
    edges: [{ from: "a", to: "b", label: "y".repeat(80) }],
  }),
);
assert.ok(clipped.includes("A &quot;xxx"), "a quote in a label is escaped");
assert.ok(clipped.includes("…"), "an overlong label is clipped");
assert.ok(!/^.*x{60}/m.test(clipped), "no label line exceeds the box budget");

const { render } = await import("pele");
for (const [name, source] of [["links", linksSource], ["order", orderSource], ["escaped", clipped]]) {
  const result = render(source);
  assert.ok(result?.svg, `the bundled pele renders the ${name} diagram`);
}

// --- Refusals: every one names the field or id that broke it. ---------------
refused([], "JSON object", "an array is not a block");
refused(null, "JSON object", "null is not a block");
refused({ ...LINKS, title: "x" }, "title", "an unknown root field is named");
refused({ nodes: [{ id: "a", note: "x" }, { id: "b" }], edges: [{ from: "a", to: "b" }] }, "nodes[0].note", "an unknown node field names its path");
refused({ nodes: [{ id: "a" }, { id: "b" }], edges: [{ from: "a", to: "b", weight: 1 }] }, "edges[0].weight", "an unknown edge field names its path");
refused({ nodes: [{ id: "a" }], edges: [] }, "fewer than 2", "a single box is refused");
const manyNodes = Array.from({ length: 41 }, (_, i) => ({ id: `n${i}` }));
refused({ nodes: manyNodes, edges: [{ from: "n0", to: "n1" }] }, "more than 40", "an oversized picture is refused");
refused({ nodes: [{ id: "a" }, { id: "a" }], edges: [{ from: "a", to: "a" }] }, 'duplicate node id "a"', "a duplicate id is named");
refused({ nodes: [{ id: "a-b" }, { id: "a_b" }], edges: [{ from: "a-b", to: "a_b" }] }, '"a-b" and "a_b"', "ids colliding after sanitizing are both named");
refused({ nodes: [{ id: "a" }, { id: "b" }], edges: [{ from: "a", to: "z" }] }, '"z"', "a dangling edge names the unknown id");
refused({ nodes: [{ id: "a" }, { id: "b" }], edges: [{ from: "a", to: "a" }] }, '"a"', "a self edge names the node");
refused({ nodes: [{ id: "a" }, { id: "b", dependsOn: ["z"] }] }, '"z"', "a dangling dependency names the unknown id");
refused({ nodes: [{ id: "a" }, { id: "b", dependsOn: ["b"] }] }, '"b"', "a self dependency names the node");
refused({ nodes: [{ id: "a", dependsOn: ["b"] }, { id: "b" }], edges: [{ from: "a", to: "b" }] }, "both present", "edges and dependsOn together are refused");
refused({ nodes: [{ id: "a" }, { id: "b" }] }, "no relation", "nodes with no relation are refused");
refused({ nodes: [{ id: "a" }, { id: "b" }, { id: "c" }], edges: [{ from: "a", to: "b" }] }, '"c"', "an isolated node is named");
refused({ nodes: [{ id: "a", group: "G" }, { id: "b" }], edges: [{ from: "a", to: "b" }] }, '"b"', "the ungrouped node is named");
refused({ nodes: [{ id: "a", group: "G" }, { id: "b", group: "G", dependsOn: ["a"] }] }, '"a"', "a group in order mode names the node");
refused({ nodes: [{ id: "a", dependsOn: ["b"] }, { id: "b", dependsOn: ["a"] }] }, "cycle", "a dependency cycle is refused");

// --- Plan: prose out, source or refusal beside it. --------------------------
const planned = planDiagram(doc);
assert.equal(planned.ok, true, "a valid block plans a diagram");
assert.equal(planned.mermaid, linksSource, "the plan draws the block's model");
assert.ok(!planned.prose.includes("stelow-diagram"), "the planned prose has no block");
assert.equal(planDiagram("# Prose only\n"), null, "a file with no block has no plan");

for (const [source, needle, label] of [
  ["# T\n\n```stelow-diagram\n{not json}\n```\n", "not JSON", "a malformed block is a refusal, not a throw"],
  ["# T\n\n```stelow-diagram\n{\"nodes\":[]}\n", "not closed", "an unclosed block is refused"],
  [`# T\n\n${TWO_BLOCKS}`, "one stelow-diagram block", "a second block is refused"],
  ["# T\n\n```stelow-diagram\n{\"nodes\":[{\"id\":\"a\"}]}\n```\n", "fewer than 2", "a refused model keeps its reason"],
]) {
  const plan = planDiagram(source);
  assert.equal(plan.ok, false, label);
  assert.ok(plan.reason.includes(needle), `${label}: reason says "${needle}" (got: ${plan.reason})`);
  assert.ok(plan.prose.includes("# T"), `${label}: the prose stays beside the refusal`);
}

// --- Seal: a block that cannot be drawn fails validateExplore, first. -------
const pad = (n) => Array(n).fill("filler").join(" ");
const architectureDoc = [
  "# Tech strategy",
  "## Construction Pattern", pad(200),
  "## Trade-Off", pad(200),
  "## Scope Compatibility", pad(200),
  "| A | B |", "|---|---|", "| 1 | 2 |", "| 3 | 4 |",
].join("\n");
const dataBlock = (data) => `\n\n\`\`\`stelow-diagram\n${JSON.stringify(data)}\n\`\`\`\n`;
assert.equal(validateExplore("architecture-alternatives", architectureDoc).pass, true, "the plain document passes the seal");
assert.equal(
  validateExplore("architecture-alternatives", `${architectureDoc}${dataBlock(LINKS)}`).pass,
  true,
  "a drawable block beside a passing document still passes",
);
const refusedBlock = dataBlock({ nodes: [{ id: "a" }, { id: "b" }], edges: [{ from: "a", to: "z" }] });
const refusedResult = validateExplore("architecture-alternatives", `${architectureDoc}${refusedBlock}`);
assert.equal(refusedResult.pass, false, "a block that cannot be drawn fails the seal even when the prose passes");
assert.equal(
  refusedResult.failures[0].detail,
  'diagram block refused: edges[0].to names unknown node "z"',
  "the refusal names the field and the id, first in the list",
);
assert.equal(
  validateExplore("architecture-alternatives", `${architectureDoc}${dataBlock(LINKS)}`)
    .failures.some((f) => f.code === "diagram-block"),
  false,
  "a drawable block adds no failure",
);

console.log("diagram block ok: split, model, faithful refusals, deterministic source renders in pele");
