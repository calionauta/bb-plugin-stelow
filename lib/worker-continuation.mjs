export function buildContinueInput(text, visibility = "public") {
  const input = {
    type: "text",
    text,
    mentions: [],
  };
  if (visibility === "private") input.visibility = "agent-only";
  return [input];
}
