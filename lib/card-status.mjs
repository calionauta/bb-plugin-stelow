/**
 * A card's status, and what a person calls it.
 *
 * `cards.status` had no single authority behind it: four values were scattered
 * across whichever code path happened to write them:
 * `draft` from creation and from a move reset, `in-progress` from thread sync
 * and a move to Doing, `completed` and `archived` from the board terminals.
 *
 * So this is the declaration. It is the third such module, not the first, and it
 * is last only because it was the only one nobody had looked at.
 *
 * **The values, and how they were established.** Not guessed from the live
 * database, which holds three of them and would have missed `pending` and
 * `archived`. Every status literal in the repository was classified by axis, and
 * every one that is not one of these belongs to a different machine:
 * `ready`, `missing`, `invalid`, `needs-depth` are research artifacts; `open` and
 * `answered` are execution boundary contracts; `human-review` is a review
 * verdict; `approved` is a scope map; `unverified` and `verified` are quality
 * seals.
 *
 * `insertCard` writes `pending` for every Research and Explore card,
 * `lib/tracks.mjs` maps the Bucket column to it, and `track-projection.ts`
 * reads it back to promote to `in-progress`. The status list therefore includes
 * every value a live writer produces.
 *
 * **Enforced at the write boundary, not by a CHECK constraint — deliberately.**
 * SQLite cannot add a CHECK to an existing table; it takes a rename, a rebuild,
 * a copy and a drop. This repo has done that before (`rebuildLegacyBandTable` in
 * preset-migrations.ts), so the pattern is not foreign — but `cards` is the
 * central table, several threads write to it continuously, and a rebuild buys
 * little over what the write boundary already gives. Every card write in the app
 * goes through exactly two functions: `writeCard` for updates and `insertCard`
 * for creation. Both refuse an unknown status, loudly, with the value named.
 *
 * What a CHECK would add is protection against writes that bypass the app —
 * hand-run SQL, a future script using the storage API directly. That is a real
 * gap and it is left open on purpose: a loud refusal at the boundary is worth
 * more than a constraint that fails during a migration, and the cost of the
 * constraint is paid at the worst possible moment. If the column is ever
 * rebuilt for another reason, add the CHECK then, from this list.
 */

/**
 * The statuses a card can hold. Derived by who writes them, not by word.
 */
export const CARD_STATUSES = Object.freeze([
  "draft",
  "pending",
  "in-progress",
  "completed",
  "archived",
]);

/**
 * What a card's status is called when a person reads it.
 *
 * Note the board deliberately does NOT use these words. Board columns are
 * Bucket, Doing, Done and Archived, so a mid-flight card shows "Doing", not
 * "In progress". These labels serve the surfaces that genuinely ask for the
 * status: the mention picker, and any diagnostic output.
 *
 * `pending` is the Bucket status, so on a board it reads "Bucket" and here it
 * reads "Pending" — the same fact, asked two ways.
 *
 * `completed` reads "Completed" here and "Done" as a board column. "Done" is
 * where a card lands; "Completed" is its status. Same state, two surfaces.
 */
export const CARD_STATUS_LABELS = Object.freeze({
  draft: "Draft",
  pending: "Pending",
  "in-progress": "In progress",
  completed: "Completed",
  archived: "Archived",
});

/** The name for a card status, falling back to the raw value. */
export function cardStatusLabel(status) {
  if (typeof status !== "string" || !status) return "";
  return CARD_STATUS_LABELS[status] ?? status;
}

/** Whether a value is one of the five. The write boundary asks this. */
export function isKnownCardStatus(status) {
  return typeof status === "string" && CARD_STATUSES.includes(status);
}

/**
 * Whether the card is past answering: completed or archived.
 *
 * A finished card's open questions closed with it (the completion transition
 * resolves their inbox rows), so serving them as answerable forms is a phantom
 * affordance — submitting wakes nothing the card can still use. Archived
 * joins completed because terminality protects from automation AND from a
 * person answering into a card nobody can open.
 */
export function isTerminalCardStatus(status) {
  return status === "completed" || status === "archived";
}

/**
 * Whether the card can serve an answer form at all.
 *
 * A terminal card's questions closed with it, so its surfaces serve no answer
 * form. The rows themselves stay in the record.
 */
export function servesNoQuestions(status) {
  return isTerminalCardStatus(status);
}

/**
 * Read a card's status, without borrowing a pendency's vocabulary to do it.
 *
 * This exists because card status was being run through the SCOPE normalizer —
 * `normalizeStatus(card.status)` in ten places — which only ever worked by
 * accident: the scope's vocabulary was a twelve-value superset that happened to
 * contain every card status, so every value passed through unchanged. The
 * moment the scope vocabulary is described accurately, that function returns
 * `pending` for `draft` and `archived`, and every check of the form
 * `normalizeStatus(card.status) === "archived"` silently starts answering false.
 * A card's archive guard that stops guarding is not a type error; it is a card
 * that cannot be archived and a board that cannot tell an archived card from a
 * live one.
 *
 * So the axes read through their own reader. A value the write boundary would
 * have refused is a legacy row, and the honest reading of an unknown card status
 * is `draft` — not started — rather than a word borrowed from a pendency.
 */
export function readCardStatus(value) {
  if (isKnownCardStatus(value)) return value;
  return "draft";
}

/**
 * Refuse a status this plugin does not know, naming what it was and what exists.
 *
 * The message is the whole point. A bare CHECK failure says
 * `CHECK constraint failed: cards` and leaves the writer guessing; this says
 * which value, where, and what the options are — so the bug is a one-line
 * fix at the call site instead of an archaeology exercise.
 *
 * `undefined` passes, because most card writes do not touch the status at all and
 * a validator that complained about an absent field would be noise.
 */
export function assertCardStatus(status, where) {
  if (status === undefined || status === null) return;
  if (isKnownCardStatus(status)) return;
  throw new Error(
    `Unknown card status ${JSON.stringify(status)} in ${where}. `
    + `A card's status is one of: ${CARD_STATUSES.join(", ")}.`,
  );
}
