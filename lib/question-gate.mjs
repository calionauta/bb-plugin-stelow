export { SINGLE_SELECT_MAX_OPTIONS, askShapeRefusal } from "./ask-shape.mjs";
import { askShapeRefusal } from "./ask-shape.mjs";

/**
 * The durable definition of an answerable question. A proposal row or a
 * worker's chat message is merely intent; it never blocks progress by itself.
 * Only a live interaction or a persisted recovery question is visible to the
 * person who can answer it.
 *
 * @param {{ liveInteractions: number, expiredQuestions: number }} counts
 * @returns {{ canOpen: boolean, reason: string | null }}
 */
export function questionOpenGuard({ liveInteractions, expiredQuestions }) {
  if (liveInteractions > 0) {
    return {
      canOpen: false,
      reason: "A structured question is already pending on this card. Wait for its card answer instead of asking again.",
    };
  }
  if (expiredQuestions > 0) {
    return {
      canOpen: false,
      reason: "An earlier question is still answerable on this card. Wait for its card answer instead of asking again.",
    };
  }
  return { canOpen: true, reason: null };
}

/**
 * Whether a question carries enough to ask a human.
 *
 * An ask is the one call that interrupts a person. `decideAskGate` refuses a
 * duplicate, a misplaced, or an evidence-free ask — but it had no floor on the
 * text itself, so any non-empty string reached a live interaction. Observed on
 * card_48uuhus1: a worker probing "is a question already pending?" ran
 * `bb stelow ask --question "ping" --option "a" --option "b"`, and the host
 * pinged the human with a nonsense form. The probe was the worker's, but
 * answering it was not the human's choice, so the gate refuses it.
 *
 * Deliberate placeholders are not measured: `decideAskGate` already refuses a
 * second ask while one is answerable, so checking that first is what actually
 * answers "is something pending?" — and it never interrupts anyone.
 */

const PLACEHOLDER_QUESTIONS = new Set([
  "ping",
  "test",
  "teste",
  "ok",
  "todo",
  "tbd",
  "n/a",
  "na",
  "none",
  "asdf",
  "foo",
  "bar",
  "baz",
  "lorem ipsum",
  "does this work",
  "are you there",
  "any update",
  "quick check",
]);

// A probe names its options "a" / "b". Short labels are NOT on their own
// suspect: "Yes"/"No" are the correct options at an Approve gate, and
// gate-ask-evidence already commits to label-only options keeping working.
const PLACEHOLDER_OPTIONS = new Set(["a", "b", "c", "d", "x", "y", "z", "1", "2", "3"]);

function normalize(value) {
  return String(value ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

function isPlaceholderQuestion(text) {
  const value = normalize(text);
  if (!value) return true;
  // ponytail: only empty text and a curated token list are refused. Length
  // alone cannot tell "ping" from "Approve?" — both are short, and the second
  // is a legitimate gate question. Detecting arbitrary nonsense is not
  // decidable here; add a token when a real probe shows up, not a heuristic.
  return PLACEHOLDER_QUESTIONS.has(value);
}

function isPlaceholderOption(label) {
  const value = normalize(label);
  if (!value) return true;
  return PLACEHOLDER_OPTIONS.has(value);
}

function groupOptions(group) {
  return Array.isArray(group?.options) ? group.options : [];
}

function optionLabel(option) {
  return option === null || typeof option !== "object" ? option : option.label;
}

/**
 * Decide whether the ask is worth a person's attention. Returns
 * { allowed, error }: a refusal names the fix and never dead-ends.
 *
 * Pure (no BB host dependency), so the whole shape matrix is exercised by
 * `tests/question-substance.test.mjs`. The floor is absolute: `--force` is
 * not consulted here and `decideAskGate` does not apply it either, because a
 * probe that can be forced through is a probe that will be. The only exit a
 * refusal offers is the real one — ask the real question, or read status
 * instead of asking.
 */
export function questionSubstanceGate({ groups }) {
  const list = Array.isArray(groups) ? groups : [];
  if (list.length === 0) {
    return {
      allowed: false,
      error:
        "Refused: this ask carries no question. Pass --question <text> with enough of it "
        + "that a person can answer it without reading the card first — a form with nothing "
        + "to answer interrupts a human who cannot tell it was an accident.",
    };
  }
  for (const group of list) {
    const question = String(group?.question ?? "");
    if (isPlaceholderQuestion(question)) {
      return {
        allowed: false,
        error:
          `Refused: "${question.trim() || "(empty)"}" is a placeholder, not a question — it `
          + "interrupts a human with nothing to answer. Ask the real question; if you are "
          + "checking whether one is already pending, do not ask at all — run `bb stelow status`.",
      };
    }
    const options = groupOptions(group);
    for (const option of options) {
      const label = String(optionLabel(option) ?? "");
      if (isPlaceholderOption(label)) {
        return {
          allowed: false,
          error:
            `Refused: option "${label.trim() || "(empty)"}" is too short to name a decision — `
            + "every option is read by a human who has to choose between them. Give each one a "
            + "label that says what choosing it means.",
        };
      }
    }
  }
  return { allowed: true, error: null };
}
/** Decide whether an ask may reach the human. Duplicate wins, then substance, then shape. */
export function decideAskGate({ liveCount, expiredCount, groups, forced }) {
  const duplicate = questionOpenGuard({ liveInteractions: liveCount ?? 0, expiredQuestions: expiredCount ?? 0 });
  if (!duplicate.canOpen) return { allowed: false, reason: duplicate.reason, code: 1 };
  const substance = questionSubstanceGate({ groups });
  if (!substance.allowed) return { allowed: false, reason: substance.error, code: 2 };
  if (!forced) {
    const shape = askShapeRefusal({ groups });
    if (shape) return { allowed: false, reason: shape, code: 2 };
  }
  return { allowed: true, reason: null, code: 0 };
}

/* ---- merged from lib/question-gate.mjs ---- */
/**
 * Ask-cancellation policy. Pure logic, no BB host dependency, so the full
 * cancel-reason matrix is exercised in tests.
 *
 * Context: `bb stelow ask` blocks on a host interaction. When the wait ends
 * without an answer, the question must persist (expired_questions +
 * awaiting-answer) for infrastructure reasons (the user never saw it), and
 * pass through for explicit end states (the human or the thread ended it).
 * Getting this wrong silently loses decisions — as happened when a plugin
 * reload cancelled a gate approval with reason `plugin-disposed`.
 */

export const TRANSIENT_CANCEL_REASONS = ["timeout", "plugin-disposed", "server-restarted", "request-aborted"];

/**
 * Returns "persist" when a cancelled ask must be recorded as still-pending,
 * "passthrough" when the worker should simply see the cancellation.
 * A request that threw before returning counts as transient (the user
 * never saw the question either).
 */
export function classifyAskCancel(outcome, reason, requestFailed = false) {
  if (requestFailed) return "persist";
  if (outcome !== "cancelled" || reason == null) return "passthrough";
  return TRANSIENT_CANCEL_REASONS.includes(reason) ? "persist" : "passthrough";
}

/**
 * Worker-facing explanation for a persisted interruption. Never claims the
 * user is away when the infrastructure dropped the question instead.
 */
export function interruptionWhy(reason, requestFailed, elapsedSecs) {
  if (requestFailed) return "The question request failed before delivery.";
  if (reason === "timeout") return `No response after ${elapsedSecs}s — the user is away.`;
  const cause = reason === "plugin-disposed" ? "plugin reload" : reason;
  return `The question was interrupted by a ${cause} after ${elapsedSecs}s — the user never saw it.`;
}

/**
 * Whether a failed persist attempt is worth exactly one retry after a short
 * backoff. Only lock contention qualifies: a closed/missing DB, a readonly
 * filesystem, or a schema mismatch will fail identically on retry, so
 * retrying would only delay the honest re-ask-once message to the worker.
 */
export function isRetryablePersistError(message) {
  const text = String(message ?? "");
  return text.includes("SQLITE_BUSY") || text.includes("database is locked");
}
