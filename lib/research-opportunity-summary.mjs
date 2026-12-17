/**
 * Human-facing status for the interactive Research opportunities list.
 *
 * The index keeps legacy checked boxes as history, never as proof a thread
 * exists: opening an opportunity drafts a thread without writing the index.
 */
export function researchOpportunityHint(available, total) {
  const ready = Math.max(0, Number.isInteger(available) ? available : 0);
  const all = Math.max(ready, Number.isInteger(total) ? total : 0);
  const used = all - ready;
  const opportunity = (count) => `${count} ${count === 1 ? "opportunity" : "opportunities"}`;

  if (all === 0) return "no opportunities yet";
  if (used === 0) return `${opportunity(ready)} available`;
  if (ready === 0) return `${opportunity(all)} already used`;
  return `${opportunity(ready)} available · ${opportunity(used)} already used`;
}
