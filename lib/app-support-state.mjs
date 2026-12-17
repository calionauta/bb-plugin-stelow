/**
 * Cards a track tab promises to find: the ones actually on its board.
 *
 * The Bucket is not a rendered column (it carries its own count on the header
 * button), and Done/Archived are terminal history rather than active work.
 * Only Doing cards count as active.
 */
import { lightweightColumnForStatus } from "./tracks.mjs";

export function activeCardCount(cards) {
  return cards.filter((card) => lightweightColumnForStatus(card.status) === "doing").length;
}

export function accessoryTone(count, activeTone) {
  return count > 0 ? activeTone : "bg-muted text-muted-foreground";
}
