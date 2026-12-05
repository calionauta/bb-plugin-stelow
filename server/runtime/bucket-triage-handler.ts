/**
 * The `bucketTriage` RPC: the bucket's own card list, checked, in one payload.
 *
 * The sweep is assembled here rather than in the card server because it needs
 * three things from three layers — the bucket's card rows, the project's
 * checkout root, and a process to run git in — and the card server has only the
 * first. It reads those rows through the same `listCards` handler the board
 * calls, so the blocks a reader sees flagged are exactly the blocks the board
 * would have shown, and a caller cannot point the sweep at other cards.
 *
 * The runner is injected, not imported: `node:child_process` at this seam would
 * make the RPC untestable without starting a process, and the test that matters
 * is "given these cards and this repository read, which blocks carry which
 * flag".
 */
import type { execFile } from "node:child_process";
import { TRIAGE_CARD_CAP, type BucketTriageCard } from "../../lib/bucket-triage.mjs";
import {
  createBucketTriage,
  UNDECIDABLE,
  type TriageSummary,
  type TriageVerdict,
} from "./bucket-triage.js";

export type ExecFile = typeof execFile;

/** The bucket is the build track's draft column; the research and explore
 * tracks have their own piles and their own semantics for "parked". */
const BUCKET_STATUS = "draft";

export type BucketTriagePayload = {
  verdicts: Record<string, TriageVerdict>;
  summary: TriageSummary;
  undecidable: string[];
  unavailable: string | null;
};

export type BucketTriageDeps = {
  execFile: ExecFile;
  now: () => number;
  /** The board's own card read, so the sweep and the tiles cannot disagree. */
  listCards: (input: { projectId?: string | null; kind?: string | null }) => Promise<{
    cards: BucketTriageCard[];
  }>;
  /** The project's checkout root, exactly as the board read resolves it. */
  rootFor: (projectId: string | null) => Promise<string | null>;
};

/**
 * A card is a candidate when it is parked in the bucket. The board's read
 * carries the whole board, so this is the filter that keeps the sweep to the
 * cards the reader can actually act on — flagging a running card as a duplicate
 * would be advice nobody can take.
 */
function parkable(card: BucketTriageCard & { status?: string; kind?: string }): boolean {
  return card.status === BUCKET_STATUS && (card.kind ?? "build") === "build";
}

export function createBucketTriageHandler(deps: BucketTriageDeps) {
  const triage = createBucketTriage({
    execFile: deps.execFile,
    now: deps.now,
    rootFor: deps.rootFor,
  });
  return async ({ projectId }: { projectId?: string | null }): Promise<BucketTriagePayload> => {
    const read = await deps.listCards({ projectId: projectId ?? null, kind: "build" });
    const cards = read.cards.filter(parkable);
    if (cards.length === 0) {
      return {
        verdicts: {},
        summary: { ranAt: deps.now(), ref: null, cardsChecked: 0, duplicatePairs: 0, flagged: 0 },
        undecidable: UNDECIDABLE,
        unavailable: "the bucket is empty, so there was nothing to check",
      };
    }
    // Past the cap the sweep is not run at all, and the payload says so: a
    // half-finished pairwise pass would report the bucket free of duplicates on
    // the strength of the cards it reached first, which is a false clean.
    if (cards.length > TRIAGE_CARD_CAP) {
      const verdicts: Record<string, { flags: never[]; unchecked: string[] }> = {};
      const why = `this bucket holds ${cards.length} cards, over the ${TRIAGE_CARD_CAP}-card limit, so it was not compared`;
      for (const card of cards) verdicts[card.id] = { flags: [], unchecked: [why] };
      return {
        verdicts,
        summary: { ranAt: deps.now(), ref: null, cardsChecked: 0, duplicatePairs: 0, flagged: 0 },
        undecidable: UNDECIDABLE,
        unavailable: why,
      };
    }
    const { verdicts, summary } = await triage({ cards, projectId: projectId ?? null });
    return {
      verdicts,
      summary,
      undecidable: UNDECIDABLE,
      unavailable: summary.ref === null
        ? "no git ref was available in this project's checkout, so no string was searched"
        : null,
    };
  };
}
