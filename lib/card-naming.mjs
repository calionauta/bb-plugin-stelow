/**
 * The single answer to "what is this card's title?".
 *
 * Two questions live here, because they are the same question asked twice. The
 * first is whether the naming pass should run (`needsNaming`, asked by the
 * re-fire in `server/workers.ts` and the prompt-save refresh in
 * `server/runtime/card-mutations.ts`). The second is what a surface should
 * PRINT in the title's place (`cardTitle`, asked by every surface that prints a
 * title: the board tile, the hill dots, the open card's hero and breadcrumb, and
 * the ask door's header) — and until it had an answer, the board printed
 * `display_name`, which for a card the burst never named IS the heuristic: the
 * first eight words of the description wearing a title's typography.
 *
 * A title counts as unsettled exactly when it still equals what
 * `heuristicDisplayName` would produce from the current prompt: anything else is
 * either burst-improved or human-set, and neither is ever overwritten. A naming
 * pass that fails (no generation preset is the ordinary cause) leaves the
 * heuristic in place forever — nothing re-asks — so the display has to say so
 * rather than pass it off as a title.
 */
import { heuristicDisplayName } from "./draft-burst.mjs";

/** What a title surface prints in place of a title. */
export const NO_TITLE_LABEL = "No title yet";

export function needsNaming(input) {
  const record = input && typeof input === "object" ? input : {};
  const current = typeof record.displayName === "string" ? record.displayName : "";
  if (current.length === 0) return false;
  const fallback = typeof record.name === "string" && record.name.length > 0 ? record.name : "stelow";
  return current === heuristicDisplayName(record.prompt, fallback);
}

/**
 * What to print as the card's title, and whether that is a title at all.
 *
 * Three values reach a title slot without being titles. An empty value is
 * nothing to print. The slug is the second: the server coalesces a null
 * `display_name` to `name` (`row.display_name ?? row.name`), and that slug is a
 * 50-character cut of the request — the truncation this module exists to stop
 * showing as a title. The heuristic is a cut of it too, and `needsNaming`
 * already says so.
 *
 * The third is any value whose card arrived without its `prompt`. The decision
 * is a comparison against `heuristicDisplayName(prompt, name)`, and with no
 * prompt there is nothing to compare: the comparison answers "settled" for a
 * value that may well be the heuristic, which is the defect this module exists
 * to remove. A caller that cannot say what the request was cannot claim a title
 * either, so the absence is reported.
 *
 * The empty and slug cases are unreachable for a row created today (creation
 * always writes a heuristic); all three are guarded rather than assumed away:
 * the value a surface prints is never allowed to be something that is not a
 * title.
 */
export function cardTitle(input) {
  const record = input && typeof input === "object" ? input : {};
  const text = typeof record.displayName === "string" ? record.displayName : "";
  const slug = typeof record.name === "string" ? record.name : "";
  const comparable =
    typeof record.prompt === "string" && record.prompt.trim().length > 0;
  if (
    !comparable ||
    text.trim().length === 0 ||
    (slug.length > 0 && text === slug) ||
    needsNaming(record)
  ) {
    return { text: NO_TITLE_LABEL, absent: true };
  }
  return { text, absent: false };
}

/**
 * The card as its title presents it — `displayName` replaced by the decision above.
 *
 * An accessible name is a surface too, and the one that was missed: a
 * `role="button"` tile's `aria-label` replaces the text of its descendants, so a
 * tile whose heading said `No title yet` went on announcing the heuristic to
 * every screen-reader user. Callers that build a name from the card pass this in
 * rather than the card, so the one label builder keeps building labels.
 */
export function titledCard(record) {
  const card = record && typeof record === "object" ? record : {};
  return { ...card, displayName: cardTitle(card).text };
}
