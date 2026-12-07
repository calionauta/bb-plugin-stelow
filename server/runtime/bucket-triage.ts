/**
 * The Bucket's triage verdicts, projected into the cards the board already sends.
 *
 * The gallery renders a tile per card from `listCards`, so the flags have to
 * arrive there — a card that needs a second RPC to know it is a duplicate would
 * paint twice. This module is the join: it takes the cards, decides what is
 * checkable, runs the one repository read, and returns each card's own verdict.
 *
 * Three rules shape it, and each one is a refusal:
 *
 * - No model call. `docs/decision-routing.md` requires the deterministic check
 *   first, and the measurement (`docs/bucket-triage.md`) found the classes that
 *   need a model — "already superseded", "the change would break something" —
 *   produce nothing deterministically. They are reported as `unchecked` — in
 *   those words, on the surface — rather than guessed at.
 * - No verdict without evidence. A duplicate names the card it repeats and the
 *   words they share; a done-looking card names the file and the commit. A
 *   finding with neither is dropped, because a flag a reader cannot check is
 *   worse than no flag.
 * - Read, never act. Nothing here changes a card's status, stage or archive
 *   flag. The reader decides what to do with a duplicate.
 */
import { findRequestDuplicates, quotedEvidence, type BucketTriageCard } from "../../lib/bucket-triage.mjs";
import { cardTitle } from "../../lib/card-naming.mjs";
import { resolveTriageRef, sweepQuotedStrings, type TriageEvidence, type TriageSweep } from "./bucket-triage-git.js";

/** A card flag as the tile receives it, with the evidence it was decided on. */
export type BucketFlag = {
  /**
   * `duplicate` names another card. `present` means the string the card quotes is
   * on master; `removed` means master's own history had it and no longer does;
   * `unmerged` means some branch carries it and master's history never did;
   * `never` means no commit anywhere carries it. The tile renders each with its
   * own sentence, so a bug report that quotes an existing message is never
   * mistaken for a finished request — and an unmerged proposal is never reported
   * as a deletion.
   */
  kind: "duplicate" | "present" | "removed" | "unmerged" | "never";
  /** One line the tile can print without further work. */
  label: string;
  /** The proof: the card, the file, the commit, or the words shared. */
  evidence: string;
};

/** What one card's verdict is, plus the run that produced it. */
export type TriageVerdict = {
  flags: BucketFlag[];
  /** What could not be decided here, in the reader's words. */
  unchecked: string[];
};

export type TriageSummary = {
  /** When this check last ran, in epoch ms. */
  ranAt: number;
  /** The ref the repository read used, or null when nothing could be read. */
  ref: string | null;
  cardsChecked: number;
  duplicatePairs: number;
  flagged: number;
};

/**
 * What a duplicate flag calls each card: its title, or its id when it has none.
 *
 * `display_name` is the heuristic for a card the naming pass never reached, so
 * naming a card by it would carry the description's opening onto the board a
 * second time, one line above a tile that says the card has no title. The id is
 * the honest fallback: a reference a reader can follow, not a claim the flag is
 * not making.
 */
function duplicateNames(cards: BucketTriageCard[]): Map<string, string> {
  return new Map(
    cards.map((card): [string, string] => {
      const title = cardTitle(card);
      return [card.id, title.absent ? card.id : title.text];
    }),
  );
}

/**
 * The duplicate flags, one per card per pair — a pair reads as a pair from
 * either side, which is what "show which relate to which" asks for.
 */
function duplicateFlags(
  pairs: ReturnType<typeof findRequestDuplicates>,
  names: Map<string, string>,
): Map<string, BucketFlag[]> {
  const flags = new Map<string, BucketFlag[]>();
  for (const pair of pairs) {
    const words = pair.shared.join(", ");
    for (const [self, other] of [[pair.a, pair.b], [pair.b, pair.a]]) {
      const otherName = names.get(other) ?? other;
      const existing = flags.get(self) ?? [];
      existing.push({
        kind: "duplicate",
        label: `duplicate: repeats ${otherName}`,
        evidence: `the shared request: ${words}`,
      });
      flags.set(self, existing);
    }
  }
  return flags;
}

/**
 * The strings each card quotes, as a flag per string, plus the ones that could
 * not be searched.
 *
 * The sentences are the whole feature. "The string is on master" is printed as
 * exactly that and never as "done", because a bug report about a message quotes
 * that message: present is the report's premise, not its resolution. "Removed"
 * and "never" are kept apart for the same reason — one says a feature was taken
 * away and names the commit, the other says the card proposes a label nobody has
 * written, which is not staleness at all. The reader decides; the surface refuses
 * to.
 */
function stringFlags(sweep: TriageSweep, evidence: ReturnType<typeof quotedEvidence>) {
  const byNeedle = new Map(sweep.entries.map((entry) => [entry.needle, entry]));
  const flags = new Map<string, BucketFlag[]>();
  const unchecked = new Map<string, string[]>();
  for (const card of evidence) {
    const cardFlags = flags.get(card.cardId) ?? [];
    const cardUnchecked = unchecked.get(card.cardId) ?? [];
    for (const needle of card.needles) {
      const found = byNeedle.get(needle);
      if (!found) {
        if (sweep.unchecked.includes(needle)) cardUnchecked.push(`"${needle}" was not searched`);
        continue;
      }
      cardFlags.push(flagFor(found, sweep.ref));
    }
    if (cardFlags.length > 0) flags.set(card.cardId, cardFlags);
    if (cardUnchecked.length > 0) unchecked.set(card.cardId, cardUnchecked);
  }
  return { flags, unchecked };
}

/** One string's state, as the sentence and evidence the tile prints. */
function flagFor(found: TriageEvidence, ref: string | null): BucketFlag {
  const where = ref ?? "the repository";
  if (found.state === "present") {
    return {
      kind: "present",
      label: `possibly done: "${found.needle}" is already in the product`,
      evidence: found.commit
        ? `${found.file} in ${found.commit}`
        : `${found.file} (no introducing commit found)`,
    };
  }
  if (found.state === "removed") {
    return {
      kind: "removed",
      label: `stale: "${found.needle}" was removed from ${where}`,
      evidence: `no file carries it on ${where} now; ${found.commit} removed it`,
    };
  }
  if (found.state === "unmerged") {
    // Not staleness: the string exists, on a branch nobody has merged. Reporting
    // it as removed cited the commit that ADDED it as the thing that took it
    // away, which is how this ticket's own branch got named as a deletion.
    return {
      kind: "unmerged",
      label: `unmerged: "${found.needle}" is on a branch, not on ${where}`,
      evidence: `${found.commit} adds it, and ${where} does not have that commit`,
    };
  }
  return {
    kind: "never",
    label: `unverified: "${found.needle}" has never been committed to ${where}`,
    evidence: "no commit in this repository's history carries the string",
  };
}

/**
 * What no deterministic check can decide, said once per bucket rather than once
 * per card: these three questions need a model to read a request, and the
 * measurement (`docs/bucket-triage.md`) found no cheap form that beats guessing.
 */
const UNDECIDABLE = [
  "whether a request is superseded by a card that is already done (needs a model)",
  "whether the change it asks for would break something (needs a model)",
];

export function createBucketTriage(deps: {
  /** The project's checkout root, or null when the bucket has no project open. */
  rootFor: (projectId: string | null) => Promise<string | null>;
  execFile: Parameters<typeof resolveTriageRef>[0];
  now: () => number;
}) {
  return async ({
    cards,
    projectId,
  }: {
    cards: BucketTriageCard[];
    projectId: string | null;
  }): Promise<{ verdicts: Record<string, TriageVerdict>; summary: TriageSummary }> => {
    const names = duplicateNames(cards);
    const evidence = quotedEvidence(cards);
    const needles = evidence.flatMap((entry) => entry.needles);
    const root = needles.length > 0 ? await deps.rootFor(projectId).catch(() => null) : null;
    const ref = root ? await resolveTriageRef(deps.execFile, root).catch(() => null) : null;
    const sweep = await sweepQuotedStrings({ execFile: deps.execFile, root, ref }, needles).catch(
      () => ({ ref, entries: [], unchecked: needles }) as TriageSweep,
    );
    // One pairwise pass feeds both the flags and the header's pair count: run
    // twice they could disagree, and the count is what the reader checks the
    // flags against.
    const pairs = findRequestDuplicates(cards);
    const duplicates = duplicateFlags(pairs, names);
    const strings = stringFlags(sweep, evidence);
    const verdicts: Record<string, TriageVerdict> = {};
    let flagged = 0;
    for (const card of cards) {
      const flags = [...(duplicates.get(card.id) ?? []), ...(strings.flags.get(card.id) ?? [])];
      const unchecked = strings.unchecked.get(card.id) ?? [];
      if (flags.length > 0) flagged += 1;
      if (flags.length === 0 && unchecked.length === 0) continue;
      verdicts[card.id] = { flags, unchecked };
    }
    return {
      verdicts,
      summary: {
        ranAt: deps.now(),
        ref: sweep.ref,
        cardsChecked: cards.length,
        duplicatePairs: new Set(pairs.map((pair) => [pair.a, pair.b].sort().join(":"))).size,
        flagged,
      },
    };
  };
}

export { UNDECIDABLE };
