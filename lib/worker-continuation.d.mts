export type ContinueVisibility = "public" | "private";

export type ContinueInput = {
  type: "text";
  text: string;
  mentions: never[];
  visibility?: "agent-only";
};

export declare function buildContinueInput(
  text: string,
  visibility?: ContinueVisibility,
): ContinueInput[];
