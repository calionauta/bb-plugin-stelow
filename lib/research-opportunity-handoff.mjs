/**
 * Draft prompt for opening a bb thread from a ranked research opportunity.
 * Pure so the panel can seed the draft without touching the research index.
 */
export function opportunityThreadPrompt({ card, opportunity, indexPath }) {
  const cardTitle = String(card.displayName || card.id || "").trim();
  const full = String(opportunity?.title ?? "").trim();
  const [title, ...rest] = full.split(/\s+—\s+/);
  const why = rest.join(" — ").trim();
  const group = opportunity?.group ? ` (${opportunity.group})` : "";
  const index = indexPath || "research-index.md";
  const lines = [
    `Research opportunity from "${cardTitle}"${group}:`,
    "",
    full || title,
  ];
  if (why) lines.push(`Why: ${why}`);
  lines.push("", `Context: research card ${card.id}; full evidence in the research index at ${index}.`);
  return lines.join("\n");
}

export function opportunityThreadProjectId(card) {
  return card.workspaceKind === "exploratory" ? "proj_personal" : card.projectId;
}
