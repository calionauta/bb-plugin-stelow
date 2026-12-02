/**
 * Shared refusal copy.
 *
 * Identical wording everywhere so the same failure reads the same on every
 * surface, and defined in one place so a fix lands on all of them at once.
 */
import { CARD_ERRORS } from "./composition.js";

export const ERRORS = {
  cardNotFound: CARD_ERRORS.cardNotFound,
  cardArchived: "This card is archived. Restore it from Manage to move it again.",
  // A finished card has nothing left to answer, and answering resumes the
  // worker: a stale question let through either door wakes a card the board no
  // longer shows as live. The UI hides the form, so the refusal has to live at
  // the handler the CLI and the RPC also reach.
  cardFinished: "This card is done, so its questions closed with it. Move it back to an open column to keep working.",
  workspaceUnavailable: "Workspace is unavailable — recover it from the card's Manage section, then retry.",
  presetNotFound: CARD_ERRORS.presetNotFound,
} as const;
