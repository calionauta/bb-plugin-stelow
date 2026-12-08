// What the settled-decisions section SAYS, separated from how it fetches.
//
// The component's summary line and subtitle are the two places where a wrong
// word is a wrong claim: "0 settled" over a failed read is the exact false
// absence this feature exists to prevent, and a subtitle that promises live
// data is a promise the read cannot keep. Keeping the wording here — pure
// functions over the response — means the promise is testable without mounting
// a host.

/**
 * A floor, not live copy. The section renders no section at all for a read with
 * nothing committed and nothing retired — the exact read this sentence describes
 * — so the only empty state a reader meets is the retired one below. Kept because
 * this module is pure and total over its input, not because a screen can show it.
 */
export const SETTLED_EMPTY_COPY = "No settled decision is committed for this project.";

/**
 * The empty state's one sentence, which must be TRUE of the repository it is read
 * from. "Nothing is committed" and "everything committed is retired" are the same
 * four-state shape carrying different facts, and only the retired count separates
 * them: saying nothing is committed over a corpus of retired records is the same
 * false absence the feature forbids for a failed read.
 */
export function settledEmptyCopy(read) {
  const retired = read?.retired ?? 0;
  if (read?.state !== "empty" || retired === 0) return SETTLED_EMPTY_COPY;
  const noun = retired === 1 ? "decision is" : "decisions are";
  return `${retired} committed ${noun} retired, so none is in force here.`;
}

export const SETTLED_UNREADABLE_COPY = {
  "no-workspace": "This card's checkout is gone and its recorded commit could not be read.",
  "not-a-repo": "This checkout is not a git repository.",
  "unborn-head": "This repository has no commit yet.",
  "exec-failed": "Reading the record set failed.",
  timeout: "Reading the record set timed out.",
};

export function shortSha(sha) {
  return typeof sha === "string" ? sha.slice(0, 12) : "";
}

/**
 * The closed summary's numbers. They appear only when the read succeeded: an
 * unreadable read shows nothing rather than a zero that would read as a clean,
 * empty corpus — that false absence is the one claim this feature forbids.
 *
 * `active` is the whole corpus (`records` is capped at 25, `remaining` is the
 * rest): a page reported as the corpus understates how many decisions are in
 * force, which is the same lie in the other direction. `shown` names the page so
 * a capped list can say it is one.
 */
export function settledCounts(read) {
  if (!read || read.state === "unreadable") return null;
  // Retired records are in neither the rows nor the refusal list, so without
  // their own number a reader cannot tell a fresh project from a corpus whose
  // decisions have all been retired (AC-2's "count it as superseded").
  const retired = read.retired ?? 0;
  if (read.state === "populated") {
    const shown = read.records.length;
    const remaining = read.remaining ?? 0;
    return {
      active: shown + remaining,
      shown,
      remaining,
      retired,
      refused: read.refusals?.length ?? 0,
      // A truncated read knows only a prefix, so its total is a floor.
      truncated: read.truncated === true,
    };
  }
  if (read.state === "refused") return { active: 0, shown: 0, remaining: 0, retired, refused: read.refusals.length };
  return { active: 0, shown: 0, remaining: 0, retired, refused: 0 };
}

/**
 * How long the set spans, in whole weeks.
 *
 * Derived from the returned rows plus the corpus-wide `oldestDate`, so a capped
 * page does not report its own window as the set's span. A single date spans
 * zero weeks, which is a fact rather than an omission; with no rows the signal
 * is omitted entirely, because there is no set to date.
 */
export function settledAgeWeeks(read) {
  // One record has no span: "over 0 weeks" would state a span that does not
  // exist, and that is how the normal first corpus reads as a measurement.
  if (!read || read.state !== "populated" || (read.records?.length ?? 0) < 2) return null;
  const newest = read.records.map((record) => Date.parse(`${record.date}T00:00:00Z`)).filter(Number.isFinite);
  const oldest = Date.parse(`${read.oldestDate ?? read.records[read.records.length - 1]?.date}T00:00:00Z`);
  if (newest.length === 0 || !Number.isFinite(oldest)) return null;
  const days = Math.max(0, (Math.max(...newest) - Math.min(oldest, ...newest)) / 86_400_000);
  return Math.floor(days / 7);
}

/** The count-and-span part of the summary, without the refusal tone. */
export function settledHintText(read) {
  const counts = settledCounts(read);
  if (!counts) return "";
  const weeks = settledAgeWeeks(read);
  const age = weeks === null ? "" : ` over ${weeks} ${weeks === 1 ? "week" : "weeks"}`;
  const capped = counts.remaining > 0 ? ` · showing ${counts.shown}` : "";
  const floor = counts.truncated ? "at least " : "";
  // Stated after the active count, because "0 settled" alone is the sentence a
  // fully retired corpus used to print beside "nothing is committed".
  const retired = counts.retired > 0 ? ` · ${counts.retired} retired` : "";
  return `${floor}${counts.active} settled${age}${capped}${retired}`;
}

/** The refusal suffix only, so its tone never tints a healthy count. */
export function settledRefusalSuffix(read) {
  const counts = settledCounts(read);
  if (!counts || counts.refused === 0) return "";
  return ` · ${counts.refused} refused`;
}

/**
 * The subtitle names the commit that was read and the omission that makes the
 * view honest. When the workspace HEAD differs from the commit the card
 * recorded, the same numbers describe two different trees, so the section calls
 * itself a branch view instead of asserting a project fact from a snapshot.
 */
export function settledSubtitle(read) {
  if (!read) return "Reading the committed records…";
  if (read.state === "unreadable") return "No record set could be read";
  // A read that had to fall back to the card's recorded commit is not a live
  // read: the checkout is gone, so the same caption as a live read would call a
  // snapshot current (AC-12's "labelled accordingly").
  if (read.source === "recorded") {
    return `Recorded commit ${shortSha(read.head)} · checkout is gone · uncommitted records are not shown · receipts not counted`;
  }
  const branch = read.recordedHead && read.recordedHead !== read.head;
  if (branch) {
    const readAt = shortSha(read.head);
    const recorded = shortSha(read.recordedHead);
    return `Branch view · read at ${readAt} · card recorded ${recorded} · uncommitted records are not shown · receipts not counted`;
  }
  // AC-24 names the subtitle as the place that says receipts are a different
  // counter: the X-ray's number sits on the closed card, so the disambiguation
  // has to be visible while the section is still closed.
  return `Read at ${shortSha(read.head)} · uncommitted records are not shown · receipts not counted`;
}
