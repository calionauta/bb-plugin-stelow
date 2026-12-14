// Type declarations for lib/artifact-diagram.mjs

export interface DerivedDiagram {
  mermaid: string | null;
  caption: string;
  prose: string | null;
  refusal: string | null;
}
export declare function derivedDiagram(
  path: unknown,
  content: unknown,
  options?: { truncated?: boolean },
): DerivedDiagram | null;
