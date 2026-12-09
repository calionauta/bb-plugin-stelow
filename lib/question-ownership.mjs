// Ask ownership: a question reaches the human only when its answer changes
// WHAT is delivered. A `flow` question changes only how or when the same
// delivery happens, so the worker decides it (see `lib/question-policy.mjs`).
//
// The red-proof this module carries: classification is by SHAPE, not by the
// worker's self-label. A worker that wants to avoid asking will label a product
// question `flow`; if any option changes scope, acceptance, a file outside the
// declared scope, or cost, the `flow` label is refused and the worker is
// redirected to `product`. The label alone is never trusted.
//
// Pure, host-free, so the whole matrix is pinned in
// `tests/question-ownership.test.mjs` without standing up a card.

import { resolvePolicyDecision } from "./question-policy.mjs";

export const OWNERSHIP_CLASSES = Object.freeze(["product", "flow", "blocked"]);

/** Both exits of a missing/mislabeled owner: pass one, or default to product. */
export const OWNERSHIP_EXITS =
  "Pass --owner product|flow|blocked; if you cannot classify the question, it is product.";

/**
 * Options that change WHAT is delivered, not how/when. These are unambiguous:
 * a flow label on one of them is refused regardless of any scope read.
 */
const DELIVERY_CUES = Object.freeze([
  Object.freeze({ id: "scope", re: /\b(scope|in-scope|out-of-scope|boundar(?:y|ies)|exclude|excluded|in\/out)\b/i }),
  Object.freeze({ id: "acceptance", re: /\b(acceptance|definition of done|done criterion|done criteria)\b/i }),
  Object.freeze({ id: "cost", re: /\b(cost|costs|price|pricing|budget|spend|spending|expensive)\b/i }),
]);

/** A path-like token: something with a directory or an extension. */
const PATH_TOKEN = /(?:^|[\s("'`])((?:[\w.-]+\/)+[\w.-]+|[\w.-]+\.(?:mjs|mts|ts|tsx|jsx|js|md|json|css|yml|yaml))(?:$|[\s)"'`,.;:])/g;

function normalize(value) {
  return String(value ?? "").trim().toLowerCase();
}

/** Whether a value names one of the three ownership classes. */
export function isOwnershipClass(value) {
  return OWNERSHIP_CLASSES.includes(normalize(value));
}

/** A group's options array, tolerating a malformed group. */
function groupOptions(group) {
  return Array.isArray(group?.options) ? group.options : [];
}

function optionText(option) {
  if (option === null || typeof option !== "object") return String(option ?? "");
  return `${option.label ?? ""} ${option.description ?? ""}`.trim();
}

/** Every path-like token an option names. */
export function namedPaths(text) {
  const found = [];
  for (const match of String(text ?? "").matchAll(PATH_TOKEN)) found.push(match[1]);
  return found;
}

function outsideDeclaredScope(paths, declaredScopeFiles) {
  if (!Array.isArray(declaredScopeFiles) || declaredScopeFiles.length === 0) return false;
  const declared = new Set(declaredScopeFiles.map((entry) => String(entry).replace(/^\.\//, "")));
  return paths.some((path) => {
    const clean = String(path).replace(/^\.\//, "");
    if (declared.has(clean)) return false;
    // A declared directory covers everything under it.
    return ![...declared].some((dir) => clean.startsWith(`${dir.replace(/\/+$/, "")}/`));
  });
}

function flowRefusal(owner, label, why) {
  return `Refused: this ask is owned "flow", but option "${label}" changes ${why} — that changes `
    + "what is delivered, so it must go to the person. Pass --owner product for this ask.";
}

/**
 * Decide whether an ask may carry the owner it claims. Returns the refusal
 * sentence, or null when the owner is valid (and, for `flow`, shape-clean).
 *
 * `declaredScopeFiles` is the card's declared scope when readable; when it is
 * not (`scopeReadable` false or empty), the explicit cues still refuse a
 * mislabeled flow, but the file-path check is skipped so an unreadable
 * state.md can never silence a real ask.
 */
export function ownershipRefusal({
  owner,
  groups,
  declaredScopeFiles = [],
  scopeReadable = true,
} = {}) {
  const norm = normalize(owner);
  if (!norm) {
    return `Refused: this ask carries no owner. ${OWNERSHIP_EXITS}`;
  }
  if (!isOwnershipClass(norm)) {
    return `Refused: "${String(owner)}" is not an ask owner. ${OWNERSHIP_EXITS}`;
  }
  if (norm !== "flow") return null;
  for (const group of Array.isArray(groups) ? groups : []) {
    for (const option of groupOptions(group)) {
      const text = optionText(option);
      const cue = DELIVERY_CUES.find((entry) => entry.re.test(text));
      if (cue) return flowRefusal(owner, optionLabel(option), cue.id);
      if (scopeReadable && outsideDeclaredScope(namedPaths(text), declaredScopeFiles)) {
        return flowRefusal(owner, optionLabel(option), "a file outside the declared scope");
      }
    }
  }
  return null;
}

function optionLabel(option) {
  if (option === null || typeof option !== "object") return String(option ?? "");
  return String(option.label ?? "").trim();
}

/** Situation cues, in POLICY_RULES precedence order, read from question text. */
const SITUATION_CUES = Object.freeze([
  Object.freeze({ situation: "dirty-shared-checkout", re: /\b(dirty|uncommitted|shared (?:tree|checkout)|stash|reset|checkout)\b/i }),
  Object.freeze({ situation: "transient-run-failure", re: /\b(retry|retries|transient|failed run|rerun|re-run)\b/i }),
  Object.freeze({ situation: "question-expired-unanswered", re: /\b(expired|unanswered|timed? out|timeout)\b/i }),
  Object.freeze({ situation: "host-saturated", re: /\b(saturat\w*|queue[d]?|busy|active run|capacity)\b/i }),
  Object.freeze({ situation: "done-in-worktree", re: /\b(worktree|land|merge back)\b/i }),
]);

/** The situation a flow ask names, or null when no cue matches. */
export function situationForAsk(groups) {
  const text = (Array.isArray(groups) ? groups : [])
    .flatMap((group) => [group?.question, ...groupOptions(group).map(optionText)])
    .filter(Boolean)
    .join(" ");
  const match = SITUATION_CUES.find((entry) => entry.re.test(text));
  return match ? match.situation : null;
}

/**
 * What a valid `flow` ask would have decided, in shadow. Returns a plain record
 * (the worker persists it as an action-log entry plus a trail comment) or null
 * for a non-flow owner. When no policy rule names the situation, ruleId is
 * null and decision is "no-rule" — a flow classification with no rule is itself
 * the evidence that the cues or the table need work.
 */
export function shadowRecord({
  cardId,
  owner,
  groups = [],
  situation = null,
  attempts = 0,
  madeProgress = false,
  previouslyTried = [],
  at = null,
} = {}) {
  if (normalize(owner) !== "flow") return null;
  const resolved = situation ?? situationForAsk(groups);
  const decided = resolvePolicyDecision({ situation: resolved, attempts, madeProgress, previouslyTried });
  return {
    pointId: "question-ownership",
    shadow: true,
    cardId: String(cardId ?? ""),
    owner: "flow",
    ruleId: decided.ruleId,
    decision: decided.decision ?? "no-rule",
    escalate: decided.escalate,
    situation: resolved == null ? null : String(resolved),
    at: at ?? null,
  };
}
