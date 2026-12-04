// Card workers must never seed: their workflow is pre-seeded at spawn with
// the card id as the immutable owner. A `bb stelow seed` from inside a card
// thread mints a name-derived owner at the project root — an orphan state
// dir no card resolves back (the card keeps reading its own state dir while
// the worker advances a ghost workflow). The seed CLI therefore refuses card
// workers; the refusal names the card's own state dir as the valid redirect
// (a refusal without an exit is a deadlock with a good error message).
export function cardWorkerSeedRefusal({ cardName, stateDirText }) {
  const where = stateDirText
    ? `Your workflow is already seeded at ${stateDirText}`
    : `Your card workflow is already seeded`;
  const what = cardName ? ` for card "${cardName}"` : "";
  return `Refused: card workers never run \`bb stelow seed\`. ${where}${what} — keep working in it. Seeding here would create a second, ownerless workflow at the project root that no card can resolve back. If your own state dir is missing or unreadable, report it and stop instead of seeding.`;
}

/**
 * Seed-time workspace hygiene: `.stelow/` holds live per-card runs and
 * must never be committed — the committed record is the exported
 * `docs/runs/<card>/` bundle. Returns the updated .gitignore content, or
 * null when the entry is already covered (exact variants only; a bare
 * `stelow` substring elsewhere does not count).
 */
export const RUNTIME_IGNORE_ENTRY = ".stelow/";

/**
 * The workflow's state files are missing, and the sentence has to say what
 * clears it.
 *
 * It used to end at "Reseed the workflow.", which names no command: the reader
 * was left to guess `bb stelow seed`, and the log shows the same sentence
 * returned by `next`, `doctor` and `audit-trail` across four threads (11
 * occurrences). The two readers differ, so the sentence names both exits: a
 * project thread can seed, and a card worker must NOT (see
 * `cardWorkerSeedRefusal`) — for that reader the exit is to report the state and
 * stop, which is what the seed refusal already tells it.
 *
 * @param {string} file the missing state file, e.g. `state.md`
 */
export function unseededWorkflowRefusal(file) {
  const command = "`bb stelow seed --project <proj_id> --name <name> --intent <intent>`";
  return `${file} is missing for the Stelow workflow. Re-seed it from the project checkout: ${command}. `
    + "A card worker cannot seed — if this is your card's own state, report it and stop instead.";
}

export function withRuntimeIgnoreEntry(content) {
  const text = typeof content === "string" ? content : "";
  const covered = text.split("\n").some((line) => {
    const trimmed = line.trim();
    return trimmed === ".stelow/" || trimmed === ".stelow" || trimmed === "/.stelow/" || trimmed === "/.stelow";
  });
  if (covered) return null;
  const prefix = text.length > 0 && !text.endsWith("\n") ? "\n" : "";
  return `${text}${prefix}# Stelow runtime state (live per-card runs — commit docs/runs/<card>/ instead)\n${RUNTIME_IGNORE_ENTRY}\n`;
}
