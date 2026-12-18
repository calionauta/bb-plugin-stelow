// Card runtime state is pre-seeded at spawn with the card id as its owner.
export function withRuntimeIgnoreEntry(content) {
  const text = typeof content === "string" ? content : "";
  const covered = text.split("\n").some((line) => [".stelow/", ".stelow", "/.stelow/", "/.stelow"].includes(line.trim()));
  if (covered) return null;
  const prefix = text.length > 0 && !text.endsWith("\n") ? "\n" : "";
  return `${text}${prefix}# Stelow runtime state\n.stelow/\n`;
}
export function unseededWorkflowRefusal(file) {
  return `${file} is missing for this card. Archive it and start a new card; there is no separate seed command.`;
}
