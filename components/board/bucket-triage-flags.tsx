import { TEXT_META, TEXT_SECTION } from "../../lib/design-tokens";

/**
 * The bucket check's verdict shape, as `bucketTriage` sends it.
 *
 * Exported from here rather than from the tile because this file is what renders
 * it: a caller that passes a triage should not have to import the whole card to
 * name the type.
 */
export type BucketTriageView = {
  flags: Array<{ kind: "duplicate" | "present" | "removed" | "unmerged" | "never"; label: string; evidence: string }>;
  unchecked: string[];
};

/**
 * The flags as one sentence, for the tile's accessible label.
 *
 * The chips are `aria-hidden`, because the card root is `role="button"` and that
 * role removes descendants from the accessibility tree. So the label on the root
 * is the only channel a screen reader has, and it must carry both the flags and
 * the fact that some strings were never searched — "unchecked" is a state a
 * reader has to be able to hear, or an unverified card sounds cleared.
 */
export function triageSentenceOf(triage: BucketTriageView | null): string {
  if (!triage) return "";
  const parts = triage.flags.map((flag) => `${flag.label} (${flag.evidence})`);
  if (triage.unchecked.length > 0) parts.push(`not checked: ${triage.unchecked.join("; ")}`);
  return parts.length > 0 ? `Bucket check: ${parts.join(". ")}.` : "";
}

/**
 * The flag's tone. One class per state, never a border of its own: the card's
 * chips all live on the same surface (`SectionSurface` precedent), and what
 * differs between them is what they mean, not how they are drawn.
 *
 * `present` is deliberately NOT the error channel. A string being on master is a
 * fact the reader weighs, not a fault: a bug report quotes the message it is
 * about, so the string's presence is the report's premise. Red here would tell
 * the reader the card is wrong when the check has only said where the string is.
 */
const TRIAGE_TONE: Record<BucketTriageView["flags"][number]["kind"], string> = {
  duplicate: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  present: "bg-muted text-muted-foreground",
  removed: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
  unmerged: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
  never: "bg-muted text-muted-foreground",
};

/**
 * The bucket check's verdict, on the tile, with the evidence behind it.
 *
 * Every flag prints its own proof underneath: a duplicate names the card it
 * repeats and the words they share, a string flag names the file and the commit.
 * That is the whole requirement — a flag a reader cannot verify is worse than no
 * flag — and it is why the evidence is a rendered line rather than a `title=`,
 * which a touch reader never sees.
 *
 * Nothing here is actionable on purpose. There is no archive button and no
 * dismiss: the check reports, and the reader decides.
 */
export function BucketTriageFlags({ triage }: { triage: BucketTriageView | null }) {
  if (!triage || (triage.flags.length === 0 && triage.unchecked.length === 0)) return null;
  return (
    <div className="mt-2 min-w-0 space-y-1.5" aria-hidden>
      <p className={`${TEXT_SECTION} m-0`}>Bucket check</p>
      {triage.flags.map((flag, index) => (
        <div key={`${flag.kind}-${index}`} className="min-w-0">
          <span className={`inline-flex max-w-full items-center rounded-full px-2 py-0.5 text-xs font-medium ${TRIAGE_TONE[flag.kind]}`}>
            <span className="min-w-0 truncate">{flag.label}</span>
          </span>
          <p className={`mt-0.5 break-words ${TEXT_META}`}>{flag.evidence}</p>
        </div>
      ))}
      {triage.unchecked.length > 0 ? (
        <p className={`m-0 break-words ${TEXT_META}`}>
          Not checked: {triage.unchecked.join("; ")}
        </p>
      ) : null}
    </div>
  );
}
