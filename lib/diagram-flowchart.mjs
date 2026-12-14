/**
 * Data block → Mermaid flowchart.
 *
 * The only place diagram syntax is written: a validated model becomes
 * deterministic `flowchart` source, and a refused model becomes a refusal that
 * the viewer shows beside the prose. Nothing here renders or stores anything —
 * the panel derives the picture at view time, so it can never go stale
 * against the block beside it.
 */
import { diagramModel, diagramNodeId, splitDiagramBlock } from "./diagram-block.mjs";

const NODE_LABEL_CHARS = 60;
const EDGE_LABEL_CHARS = 40;

function escapeLabel(text) {
  return String(text).replace(/\\/g, "\\\\").replace(/"/g, "&quot;").replace(/[\r\n]+/g, " ");
}

/** One flattened, clipped line: a label that wraps turns the box into a wall. */
function clipped(text, max) {
  const flat = String(text).replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  return `${flat.slice(0, max - 1).trimEnd()}…`;
}

function nodeLine(node) {
  return `${diagramNodeId(node.id)}["${escapeLabel(clipped(node.label, NODE_LABEL_CHARS))}"]`;
}

function edgeLine(edge) {
  const from = diagramNodeId(edge.from);
  const to = diagramNodeId(edge.to);
  if (!edge.label) return `${from} --> ${to}`;
  return `${from} -->|"${escapeLabel(clipped(edge.label, EDGE_LABEL_CHARS))}"| ${to}`;
}

/** Draw a validated model: `links` as grouped boxes and arrows, `order` as waves. */
export function flowchartFromModel(model) {
  const lines = [model.shape === "order" ? "flowchart TB" : "flowchart LR"];
  const byId = new Map(model.nodes.map((node) => [node.id, node]));
  if (model.shape === "order") {
    model.waves.forEach((ids, index) => {
      lines.push(`  subgraph W${index + 1}["Wave ${index + 1}"]`);
      for (const id of ids) lines.push(`    ${nodeLine(byId.get(id))}`);
      lines.push("  end");
    });
  } else {
    const groups = [];
    for (const node of model.nodes) {
      if (node.group && !groups.includes(node.group)) groups.push(node.group);
    }
    for (const [index, group] of groups.entries()) {
      lines.push(`  subgraph G${index + 1}["${escapeLabel(clipped(group, NODE_LABEL_CHARS))}"]`);
      for (const node of model.nodes.filter((entry) => entry.group === group)) lines.push(`    ${nodeLine(node)}`);
      lines.push("  end");
    }
    for (const node of model.nodes.filter((entry) => !entry.group)) lines.push(`  ${nodeLine(node)}`);
  }
  for (const edge of model.edges) lines.push(`  ${edgeLine(edge)}`);
  return `${lines.join("\n")}\n`;
}

/**
 * Plan the picture for one artifact: the prose without the block, plus either
 * the derived Mermaid or the refusal that names what to fix.
 *
 * Null when the file carries no data block at all, so callers can hand it to
 * the legacy authored-fence path.
 */
export function planDiagram(markdown) {
  const split = splitDiagramBlock(markdown);
  if (!split) return null;
  const prose = split.prose;
  if (split.count > 1) {
    return { ok: false, reason: "one stelow-diagram block per file: use group to separate directions", prose };
  }
  if (!split.closed) return { ok: false, reason: "the stelow-diagram block is not closed", prose };
  let data;
  try {
    data = JSON.parse(split.json);
  } catch (error) {
    return { ok: false, reason: `the block is not JSON: ${error.message}`, prose };
  }
  const model = diagramModel(data);
  if (!model.ok) return { ok: false, reason: model.reason, prose };
  return { ok: true, shape: model.shape, mermaid: flowchartFromModel(model), prose };
}
