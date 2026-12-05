/**
 * The bucket check's last-run line, and the one sentence it has to say.
 *
 * Kept out of `card-gallery.tsx` because it is a rule, not a layout: what the
 * line may claim is decided by the payload, and the decisions are all refusals —
 * a check that has not run says so instead of saying "clean", a check whose git
 * read failed says so instead of reporting no findings, and a check that ran and
 * found nothing says how many cards it looked at, because "nothing to report" is
 * only meaningful next to the number it examined.
 */

/** How an instant reads next to the check's own age: a clock, not a duration. */
function clockOf(ranAt) {
  return new Date(ranAt).toLocaleString();
}

/**
 * The line under the button.
 *
 * A duplicate pair is counted once, not once per card, because the reader is
 * being told how many pairs to go and look at — and a pair counted twice reads as
 * two problems. The "what it could not decide" list is appended to every done
 * state, including the clean one: a run that found nothing while three classes
 * went unchecked has not cleared the bucket, and saying so is the difference
 * between an honest surface and a green tick that means nothing.
 */
export function triageRunLine(run) {
  if (run.state === "never") {
    return "Not checked yet — the bucket has not been compared against master.";
  }
  if (run.state === "running") return "Checking…";
  if (run.state === "failed") return `Check failed: ${run.message}`;
  const { summary, unavailable, undecidable } = run;
  const when = `Last checked ${clockOf(summary.ranAt)}`;
  if (unavailable) return `${when} — ${unavailable}.`;
  const pairs = `${summary.duplicatePairs} repeated request${summary.duplicatePairs === 1 ? "" : "s"}`;
  const found = summary.flagged === 0
    ? `no card flagged of ${summary.cardsChecked} checked`
    : `${summary.flagged} of ${summary.cardsChecked} cards flagged, in ${pairs}`;
  const ref = summary.ref ? ` against ${summary.ref}` : "";
  const undecided = undecidable.length > 0
    ? ` Not decided here: ${undecidable.join("; ")}.`
    : "";
  return `${when}${ref} — ${found}.${undecided}`;
}

/** Whether the button may run the check again, and what it says while it does. */
export function triageButtonLabel(run) {
  if (run.state === "running") return "Checking…";
  return run.state === "done" || run.state === "failed" ? "Check again" : "Check bucket";
}
