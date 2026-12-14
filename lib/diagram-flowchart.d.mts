// Type declarations for lib/diagram-flowchart.mjs

import type { DiagramModel } from "./diagram-block.mjs";

export declare function flowchartFromModel(model: Extract<DiagramModel, { ok: true }>): string;

export type DiagramPlan =
  | { ok: true; shape: "links" | "order"; mermaid: string; prose: string }
  | { ok: false; reason: string; prose: string };

export declare function planDiagram(markdown: unknown): DiagramPlan | null;
