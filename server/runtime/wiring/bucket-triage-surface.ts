import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { createBucketTriageHandler, type ExecFile } from "../bucket-triage-handler.js";
import type { RuntimeCore } from "../runtime-core.js";
import type { CardSurfaces } from "./card-surfaces.js";

/**
 * The Bucket's triage sweep, wired to the same reads the board already uses.
 *
 * A module of its own rather than another member of the handler table: the table
 * is where a name is bound, and this is where a decision lives. Two of them —
 * the card list is the SAME read the board performs, so a card cannot be flagged
 * that the bucket does not show, and the repository root is the project's own
 * checkout, resolved through the board read whose job that already is.
 *
 * The handler table was at its line budget when this was added, which is the
 * other half of the reason: a wiring file that grows past what one reader can
 * hold is where the next mistake hides, and the seam here is real.
 */
export function bucketTriageFor({
  core,
  bb,
  cards,
  execFile,
}: {
  core: RuntimeCore;
  bb: BbPluginApi;
  cards: CardSurfaces;
  execFile: ExecFile;
}) {
  return createBucketTriageHandler({
    execFile,
    now: core.now,
    listCards: cards.cards.handlers.listCards as never,
    rootFor: async (projectId) => {
      const board = await core.loadBoard(bb, projectId) as { rootPath: string | null };
      return board.rootPath;
    },
  });
}
