/**
 * The one data block a stelow worker may put in a Markdown artifact, and the
 * model it describes.
 *
 * A worker never writes diagram syntax: it writes facts (nodes, and either
 * links or dependencies) inside one ```stelow-diagram fence, and the panel
 * draws them deterministically through the bundled pele. The same block always
 * yields the same picture, and a diff in the picture means a diff in the facts.
 *
 * Everything is validated here and every refusal names the offending field or
 * id, because "the diagram did not render" with no path is a dead end for the
 * worker that has to fix it.
 */

export const DIAGRAM_BLOCK_FENCE = "stelow-diagram";

export const DIAGRAM_NODE_LIMIT = 40;

const OPEN_FENCE = /^[ \t]*```[ \t]*stelow-diagram(?:[ \t]+json)?[ \t]*$/i;
const CLOSE_FENCE = /^[ \t]*```[ \t]*$/;

const ROOT_FIELDS = new Set(["nodes", "edges"]);
const NODE_FIELDS = new Set(["id", "label", "group", "dependsOn"]);
const EDGE_FIELDS = new Set(["from", "to", "label"]);

/**
 * Split the diagram fences out of a Markdown artifact.
 *
 * Returns null when the file carries no block. `prose` is the artifact with
 * every diagram fence removed — the contract checks count prose, and a JSON
 * block counted as words would satisfy a word floor with data. `json` is the
 * first block's body, or null when that block never closed.
 */
export function splitDiagramBlock(markdown) {
  if (typeof markdown !== "string") return null;
  const lines = markdown.split("\n");
  const proseLines = [];
  const bodyLines = [];
  let count = 0;
  let closed = false;
  let open = false;
  let json = null;
  for (const line of lines) {
    if (!open && OPEN_FENCE.test(line)) {
      count++;
      open = true;
      bodyLines.length = 0;
      continue;
    }
    if (open) {
      if (CLOSE_FENCE.test(line)) {
        open = false;
        closed = true;
        if (json === null) json = bodyLines.join("\n").trim();
        continue;
      }
      bodyLines.push(line);
      continue;
    }
    proseLines.push(line);
  }
  if (count === 0) return null;
  const prose = `${proseLines.join("\n").replace(/\n{3,}/g, "\n\n").trim()}\n`;
  return { json, prose, count, closed };
}

/** The Mermaid-safe node id for a raw id. */
export function diagramNodeId(raw) {
  const base = String(raw).replace(/[^A-Za-z0-9_]/g, "_");
  return base || "diagram";
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function refuse(reason) {
  return { ok: false, reason };
}

function unknownField(object, allowed, prefix) {
  for (const key of Object.keys(object)) {
    if (!allowed.has(key)) return `${prefix}${key} is not a field: ${[...allowed].join(", ")}`;
  }
  return null;
}

function textField(raw, field, where) {
  const value = raw[field];
  if (value === undefined) return { ok: true, value: undefined };
  if (typeof value !== "string" || !value.trim()) return refuse(`${where}.${field} must be a non-empty string`);
  return { ok: true, value: value.trim() };
}

function readNodes(data) {
  if (!Array.isArray(data.nodes)) return refuse("nodes must be an array of node objects");
  if (data.nodes.length < 2) return refuse("fewer than 2 nodes: a box alone is not a diagram");
  if (data.nodes.length > DIAGRAM_NODE_LIMIT) {
    return refuse(`more than ${DIAGRAM_NODE_LIMIT} nodes: split the picture or keep the table`);
  }
  const nodes = [];
  const rawIds = new Set();
  const mermaidIds = new Map();
  for (let index = 0; index < data.nodes.length; index++) {
    const raw = data.nodes[index];
    const where = `nodes[${index}]`;
    if (!isPlainObject(raw)) return refuse(`${where} is not an object`);
    const unknown = unknownField(raw, NODE_FIELDS, `${where}.`);
    if (unknown) return refuse(unknown);
    if (typeof raw.id !== "string" || !raw.id.trim()) return refuse(`${where}.id must be a non-empty string`);
    const id = raw.id.trim();
    if (rawIds.has(id)) return refuse(`duplicate node id "${id}"`);
    const mermaidId = diagramNodeId(id);
    if (mermaidIds.has(mermaidId)) {
      return refuse(`ids "${mermaidIds.get(mermaidId)}" and "${id}" collide after sanitizing`);
    }
    rawIds.add(id);
    mermaidIds.set(mermaidId, id);
    const label = textField(raw, "label", where);
    if (!label.ok) return label;
    const group = textField(raw, "group", where);
    if (!group.ok) return group;
    if (raw.dependsOn !== undefined && !Array.isArray(raw.dependsOn)) {
      return refuse(`${where}.dependsOn must be an array of node ids`);
    }
    nodes.push({
      id,
      label: label.value ?? id,
      group: group.value,
      dependsOn: raw.dependsOn ?? [],
    });
  }
  return { ok: true, nodes };
}

function readEdges(data, rawIds) {
  if (data.edges === undefined) return { ok: true, edges: [] };
  if (!Array.isArray(data.edges)) return refuse("edges must be an array of edge objects");
  const edges = [];
  for (let index = 0; index < data.edges.length; index++) {
    const raw = data.edges[index];
    const where = `edges[${index}]`;
    if (!isPlainObject(raw)) return refuse(`${where} is not an object`);
    const unknown = unknownField(raw, EDGE_FIELDS, `${where}.`);
    if (unknown) return refuse(unknown);
    for (const end of ["from", "to"]) {
      if (typeof raw[end] !== "string" || !raw[end].trim()) return refuse(`${where}.${end} must be a node id`);
      if (!rawIds.has(raw[end].trim())) return refuse(`${where}.${end} names unknown node "${raw[end]}"`);
    }
    if (raw.from === raw.to) return refuse(`${where} links "${raw.from}" to itself`);
    const label = textField(raw, "label", where);
    if (!label.ok) return label;
    edges.push({ from: raw.from, to: raw.to, ...(label.value ? { label: label.value } : {}) });
  }
  return { ok: true, edges };
}

function readDependencies(nodes, rawIds) {
  for (const node of nodes) {
    for (const dep of node.dependsOn) {
      if (typeof dep !== "string" || !rawIds.has(dep)) {
        return refuse(`node "${node.id}" depends on unknown node "${String(dep)}"`);
      }
      if (dep === node.id) return refuse(`node "${node.id}" depends on itself`);
    }
  }
  return { ok: true };
}

/** Topological waves (1 = no dependency) of an acyclic node list, or the cycle. */
function wavesOf(nodes) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const depth = new Map();
  let cycle = null;
  const walk = (node, trail) => {
    if (cycle) return 0;
    if (depth.has(node.id)) return depth.get(node.id);
    if (trail.has(node.id)) {
      cycle = node.id;
      return 0;
    }
    trail.add(node.id);
    let d = 1;
    for (const dep of node.dependsOn) d = Math.max(d, walk(byId.get(dep), trail) + 1);
    trail.delete(node.id);
    if (!cycle) depth.set(node.id, d);
    return d;
  };
  for (const node of nodes) walk(node, new Set());
  if (cycle) return { ok: false, cycle };
  const waves = [];
  for (let d = 1; d <= Math.max(...depth.values()); d++) {
    waves.push(nodes.filter((node) => depth.get(node.id) === d).map((node) => node.id));
  }
  return { ok: true, waves };
}

function linksShape(nodes, edges) {
  const linked = new Set();
  for (const edge of edges) {
    linked.add(edge.from);
    linked.add(edge.to);
  }
  const isolated = nodes.find((node) => !linked.has(node.id));
  if (isolated) return refuse(`node "${isolated.id}" has no link: a box with no relation is a bullet`);
  const grouped = nodes.filter((node) => node.group !== undefined);
  if (grouped.length > 0 && grouped.length < nodes.length) {
    const bare = nodes.find((node) => node.group === undefined);
    return refuse(`group is missing on node "${bare.id}": every node has a group or none does`);
  }
  const shaped = nodes.map((node) => (node.group
    ? { id: node.id, label: node.label, group: node.group }
    : { id: node.id, label: node.label }));
  return { ok: true, shape: "links", nodes: shaped, edges };
}

function orderShape(nodes) {
  const groupedNode = nodes.find((node) => node.group !== undefined);
  if (groupedNode) return refuse(`group is not allowed with dependsOn (node "${groupedNode.id}"): waves group the nodes`);
  const waves = wavesOf(nodes);
  if (!waves.ok) return refuse(`dependency cycle through "${waves.cycle}"`);
  return {
    ok: true,
    shape: "order",
    nodes: nodes.map((node) => ({ id: node.id, label: node.label })),
    edges: nodes.flatMap((node) => node.dependsOn.map((dep) => ({ from: dep, to: node.id }))),
    waves: waves.waves,
  };
}

/**
 * Validate parsed block data into a model the emitter can draw.
 *
 * Two shapes and only two: `links` (edges: what connects to what) and `order`
 * (dependsOn: what must land before what). Both at once is a mixed picture,
 * neither is a bullet list in boxes.
 */
export function diagramModel(data) {
  if (!isPlainObject(data)) return refuse("the block is not a JSON object");
  const unknown = unknownField(data, ROOT_FIELDS, "");
  if (unknown) return refuse(unknown);
  const nodesResult = readNodes(data);
  if (!nodesResult.ok) return nodesResult;
  const nodes = nodesResult.nodes;
  const rawIds = new Set(nodes.map((node) => node.id));
  const edgesResult = readEdges(data, rawIds);
  if (!edgesResult.ok) return edgesResult;
  const dependencyCheck = readDependencies(nodes, rawIds);
  if (!dependencyCheck.ok) return dependencyCheck;

  const ordered = nodes.filter((node) => node.dependsOn.length > 0);
  if (edgesResult.edges.length > 0 && ordered.length > 0) {
    return refuse("edges and dependsOn are both present: pick one — edges draws links, dependsOn draws order");
  }
  if (edgesResult.edges.length === 0 && ordered.length === 0) {
    return refuse("no relation: nodes alone are a bullet list — add edges or dependsOn");
  }
  return edgesResult.edges.length > 0 ? linksShape(nodes, edgesResult.edges) : orderShape(nodes);
}
