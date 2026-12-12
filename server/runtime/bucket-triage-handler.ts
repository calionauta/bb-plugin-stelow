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
 * would be advice nobody can take. Kind is not part of it: the check reads the
 * parked rows whatever track they arrived on, and the build-only clause that
 * used to sit here emptied the sweep once the build track was removed.
 */
function parkable(card: BucketTriageCard & { status?: string }): boolean {
  return card.status === BUCKET_STATUS;
}

/**
 * Why this bucket cannot be checked as one repository, or null when it can.
 *
 * The sweep reads one checkout — `rootFor` resolves a single root — and one ref
 * inside it. A bucket read with no project filter (the board with no project
 * selected) holds every project's cards, and grepping one checkout for all of
 * them would report another repository's work as `never committed`, which is the
 * false negative this check exists to prevent. So it refuses and names the exit
 * rather than answering about the wrong repository.
 */
function scopeProblemOf(cards: BucketTriageCard[]): string | null {
  const projects = new Set(cards.map((card) => card.projectId ?? null));
  if (projects.size === 1 && !projects.has(null)) return null;
  const exit = "open the board on a project and check there";
  if (projects.size > 1) {
    return `this bucket holds cards from ${projects.size} projects, and the check reads one checkout per project — ${exit}`;
  }
  return `this bucket is not scoped to a project, so there is no checkout to read — ${exit}`;
}

/** Every card left unchecked for one reason, and the payload that says so. */
function refused(cards: BucketTriageCard[], why: string, now: number): BucketTriagePayload {
  const verdicts: Record<string, TriageVerdict> = {};
  for (const card of cards) verdicts[card.id] = { flags: [], unchecked: [why] };
  return {
    verdicts,
    summary: { ranAt: now, ref: null, cardsChecked: 0, duplicatePairs: 0, flagged: 0 },
    undecidable: UNDECIDABLE,
    unavailable: why,
  };
}

export function createBucketTriageHandler(deps: BucketTriageDeps) {
  const triage = createBucketTriage({
    execFile: deps.execFile,
    now: deps.now,
    rootFor: deps.rootFor,
  });
  return async ({ projectId }: { projectId?: string | null }): Promise<BucketTriagePayload> => {
    const read = await deps.listCards({ projectId: projectId ?? null });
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
      return refused(
        cards,
        `this bucket holds ${cards.length} cards, over the ${TRIAGE_CARD_CAP}-card limit, so it was not compared`,
        deps.now(),
      );
    }
    const scope = scopeProblemOf(cards);
    if (scope) return refused(cards, scope, deps.now());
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
