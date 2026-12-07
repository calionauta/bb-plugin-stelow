/**
 * The ordered round plan of a research card: what still has to run.
 *
 * `research_strategies` holds what HAS run (one history row per recorded
 * round). What a multi-strategy card needs and nothing stored before is what
 * is QUEUED — the question `researchSettled` must answer before it may
 * complete a card, and the one a detail view renders as "Round 2 of 3".
 *
 * Stored in `cards.research_plan` as `{ steps, attempts }` (a bare array is
 * still read, for a row written before this shape existed). Pure — every
 * branch is asserted in tests/research-plan.test.mjs; the sweep is a caller.
 */

/** Creation-side cap. A card nobody can read is a card whose Summary nobody reads. */
export const RESEARCH_PLAN_CAP = 3;

/** Failed chaining attempts per step before the card says so instead of retrying. */
export const RESEARCH_PLAN_MAX_ATTEMPTS = 3;

function ids(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.filter((entry) => typeof entry === "string" && entry.length > 0);
}

/**
 * `{ steps, attempts }` from whatever the column holds.
 * A bare array is legacy/seedable input; anything unreadable is an empty plan
 * so a corrupt cell can never park a card forever.
 */
export function readPlan(raw) {
  if (typeof raw === "string" && raw.trim().length > 0) {
    try {
      return readPlan(JSON.parse(raw));
    } catch {
      return { steps: [], attempts: 0 };
    }
  }
  if (Array.isArray(raw)) return { steps: ids(raw), attempts: 0 };
  if (!raw || typeof raw !== "object") return { steps: [], attempts: 0 };
  const attempts = Number.isFinite(raw.attempts) && raw.attempts > 0 ? Math.trunc(raw.attempts) : 0;
  return { steps: ids(raw.steps), attempts };
}

/** The column value for a plan. `steps` is the ordered remainder. */
export function writePlan(steps, attempts = 0) {
  return JSON.stringify({ steps: ids(steps), attempts: Math.max(0, Math.trunc(attempts)) });
}

/** The queue a creation call seeds: everything after the first pick. */
export function planFromOrder(orderedIds) {
  return ids(orderedIds).slice(1).slice(0, RESEARCH_PLAN_CAP - 1);
}

/** The plan after its first step started. */
export function dropFirstStep(raw) {
  const plan = readPlan(raw);
  return writePlan(plan.steps.slice(1), 0);
}

/**
 * What a creation call stores for an ordered multi pick: the first pick is the
 * strategy that runs now, the rest are the plan the sweep chains. One function
 * so the strategy column and the plan can never disagree about which pick is
 * which — the split used to be re-spelled at the persist seam, where a
 * last-pick mutation survived the whole suite.
 */
export function strategySeed(orderedIds) {
  const ordered = ids(orderedIds);
  return { strategy: ordered[0] ?? null, plan: planFromOrder(ordered) };
}

/**
 * What the sweep should do with this card, now.
 *
 * One verb, so two callers cannot disagree: `chain` starts the next planned
 * round, `complete` hands off to the completion writer, `wait` means the card
 * already has a live worker (a second respawn is refused, not queued), and
 * `blocked` means this step has failed enough times to be named in the inbox
 * instead of retried forever.
 */
export function nextPlanStep({ plan, workerLive = false, attempts, maxAttempts = RESEARCH_PLAN_MAX_ATTEMPTS }) {
  const parsed = readPlan(plan);
  const step = parsed.steps[0] ?? null;
  if (!step) return { verb: "complete", step: null, reason: "the plan is empty" };
  const used = attempts ?? parsed.attempts;
  if (workerLive) return { verb: "wait", step, reason: "a worker is already live" };
  if (used >= maxAttempts) {
    return { verb: "blocked", step, reason: `${maxAttempts} attempts to start ${step} failed` };
  }
  return { verb: "chain", step, reason: "the plan has a next step" };
}

/** The column value after a failed chaining attempt. */
export function notePlanFailure(raw) {
  const plan = readPlan(raw);
  return writePlan(plan.steps, plan.attempts + 1);
}

/** True when the card still owes rounds. Used by the completion guard. */
export function planPending(raw) {
  return readPlan(raw).steps.length > 0;
}

/**
 * Human sentence for a refusal or a status line. `labels` maps ids to the names
 * a reader knows; without it the ids are printed as stored (authored and agent
 * copy), while the card passes the catalog labels.
 */
export function planLine(raw, labels) {
  const plan = readPlan(raw);
  if (plan.steps.length === 0) return "";
  const noun = plan.steps.length === 1 ? "round" : "rounds";
  const names = labels ? plan.steps.map((id) => labels.get(id) ?? id) : plan.steps;
  return `${plan.steps.length} planned ${noun} left: ${names.join(", ")}`;
}

/**
 * The card's own plan line, or null when there is nothing to say. A settled
 * card is one of those cases: a plan survives status changes, and an archived
 * card must not promise a round that can never run (the round refuses
 * archived cards, so the line would be a phantom wait).
 */
export function planStatusLine({ plan, labels, status } = {}) {
  if (status === "completed" || status === "archived") return null;
  if (!planPending(plan)) return null;
  return `Next — ${planLine(plan, labels)}. The card starts the next round itself.`;
}
