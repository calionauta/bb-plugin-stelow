// Type declarations for lib/diagram-block.mjs

export declare const DIAGRAM_BLOCK_FENCE: string;
export declare const DIAGRAM_NODE_LIMIT: number;

export interface DiagramBlockSplit {
  json: string | null;
  prose: string;
  count: number;
  closed: boolean;
}

export declare function splitDiagramBlock(markdown: unknown): DiagramBlockSplit | null;
export declare function diagramNodeId(raw: unknown): string;

export interface DiagramModelNode {
  id: string;
  label: string;
  group?: string;
}

export interface DiagramModelEdge {
  from: string;
  to: string;
  label?: string;
}

export type DiagramModel =
  | { ok: true; shape: "links"; nodes: DiagramModelNode[]; edges: DiagramModelEdge[] }
  | { ok: true; shape: "order"; nodes: DiagramModelNode[]; edges: DiagramModelEdge[]; waves: string[][] }
  | { ok: false; reason: string };

export declare function diagramModel(data: unknown): DiagramModel;
