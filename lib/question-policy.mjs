// Which situations a worker decides itself, and what it decides.
//
// The rule is the same one `lib/transient-run-retry.mjs` states for retries:
// a situation is answered by a named rule, not by per-card judgement. A worker
// that only changes HOW or WHEN the same delivery happens does not ask the
// person — it decides here and records the rule id, so a reader can see which
// rule answered and a person who disagrees can challenge it.
//
// The table is ordered and first-match-wins. Order is a design choice, not a
// guess made at call time: a dirty checkout that is also saturated is answered
// by the first rule that names it.
//
// Pure, host-free, so the whole matrix is pinned in
// `tests/question-policy.test.mjs` without standing up a card.

/** Named situations a flow question can be about, in precedence order. */
export const POLICY_RULES = Object.freeze([
  Object.freeze({
    id: "dirty-shared-checkout",
    when: "dirty-shared-checkout",
    decision: "use-side-worktree",
    note: "Never stash, reset or checkout a tree another thread may be using.",
  }),
  Object.freeze({
    id: "transient-run-failure",
    when: "transient-run-failure",
    decision: "retry-in-budget",
    note: "Retry inside the existing retry budget; the budget is the bound.",
  }),
  Object.freeze({
    id: "question-expired-unanswered",
    when: "question-expired-unanswered",
    decision: "reask-once-then-policy",
    note: "Re-ask once, then decide by policy and record; never re-ask forever.",
  }),
  Object.freeze({
    id: "host-saturated",
    when: "host-saturated",
    decision: "wait-and-ask-nothing",
    note: "Waiting is the decision; nothing is answerable, so nothing is asked.",
  }),
  Object.freeze({
    id: "done-in-worktree",
    when: "done-in-worktree",
    decision: "land-when-tree-frees",
    note: "done cannot run from a worktree; land when the shared tree frees.",
  }),
]);

/** The rule ids, in precedence order — the machine-readable answer surface. */
export const POLICY_RULE_IDS = Object.freeze(POLICY_RULES.map((rule) => rule.id));

/**
 * Answer one situation. Returns `{ ruleId, decision, escalate, previouslyTried }`
 * or an all-null result when no rule names the situation (caller then asks or
 * picks another path — this module never guesses).
 *
 * `attempts` is how many times THIS rule has already answered for the same
 * subject. The same rule answering again with no progress (`madeProgress`
 * false) escalates to the person, carrying what was already tried: a rule that
 * repeats forever is unbounded autonomy, which is the failure this exists to
 * prevent.
 */
export function resolvePolicyDecision({
  situation,
  attempts = 0,
  madeProgress = false,
  previouslyTried = [],
} = {}) {
  const key = String(situation ?? "").trim();
  const rule = POLICY_RULES.find((entry) => entry.when === key) ?? null;
  if (!rule) {
    return { ruleId: null, decision: null, escalate: false, previouslyTried: [] };
  }
  const used = Number.isInteger(attempts) && attempts > 0 ? attempts : 0;
  const escalate = used >= 1 && madeProgress !== true;
  const tried = Array.isArray(previouslyTried) ? previouslyTried.filter(Boolean) : [];
  return {
    ruleId: rule.id,
    decision: rule.decision,
    escalate,
    // On escalation the prior evidence travels with the answer so the person
    // sees what was already attempted, not just that it gave up.
    previouslyTried: escalate ? tried : tried,
  };
}
