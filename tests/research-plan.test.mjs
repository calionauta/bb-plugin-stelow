import test from "node:test";
import assert from "node:assert/strict";
import {
  RESEARCH_PLAN_CAP,
  RESEARCH_PLAN_MAX_ATTEMPTS,
  dropFirstStep,
  nextPlanStep,
  notePlanFailure,
  planFromOrder,
  planLine,
  planPending,
  planStatusLine,
  readPlan,
  strategySeed,
  writePlan,
} from "../lib/research-plan.mjs";

// The plan is the answer to "what still has to run". Every branch below is a
// behaviour the sweep relies on, so each assertion names the wrong behaviour
// it catches rather than a shape.

test("the cap is three strategies per card", () => {
  assert.equal(RESEARCH_PLAN_CAP, 3);
  assert.equal(RESEARCH_PLAN_MAX_ATTEMPTS, 3);
});

test("planFromOrder queues everything after the first pick, never past the cap", () => {
  assert.deepEqual(planFromOrder(["pricing"]), []);
  assert.deepEqual(planFromOrder(["pricing", "job-to-be-done"]), ["job-to-be-done"]);
  assert.deepEqual(planFromOrder(["a", "b", "c"]), ["b", "c"]);
  // Four ordered ids can only come from a caller that bypassed the picker:
  // the plan must still never queue more than the cap allows after round 1.
  assert.deepEqual(planFromOrder(["a", "b", "c", "d"]), ["b", "c"]);
});

test("readPlan accepts the stored object, a bare array, and a corrupt cell", () => {
  assert.deepEqual(readPlan(writePlan(["pricing"], 2)), { steps: ["pricing"], attempts: 2 });
  assert.deepEqual(readPlan('["pricing","ads"]'), { steps: ["pricing", "ads"], attempts: 0 });
  assert.deepEqual(readPlan("not json"), { steps: [], attempts: 0 });
  assert.deepEqual(readPlan(null), { steps: [], attempts: 0 });
  assert.deepEqual(readPlan({ steps: ["x", 7, ""], attempts: -3 }), { steps: ["x"], attempts: 0 });
});

test("nextPlanStep returns exactly one verb per branch", () => {
  // An empty plan is the only path to completion — this is the guard's half.
  assert.equal(nextPlanStep({ plan: writePlan([]) }).verb, "complete");
  // A queued step is started.
  assert.deepEqual(nextPlanStep({ plan: writePlan(["ads"]) }).step, "ads");
  assert.equal(nextPlanStep({ plan: writePlan(["ads"]) }).verb, "chain");
  // A live worker means wait: a second respawn is refused, not queued.
  assert.equal(nextPlanStep({ plan: writePlan(["ads"]), workerLive: true }).verb, "wait");
  // Enough failures stop the loop and name the step.
  const blocked = nextPlanStep({ plan: writePlan(["ads"], RESEARCH_PLAN_MAX_ATTEMPTS) });
  assert.equal(blocked.verb, "blocked");
  assert.equal(blocked.step, "ads");
  assert.match(blocked.reason, /attempts to start ads failed/);
  // An explicit attempts override wins over the stored one (the sweep passes
  // the row it just wrote).
  assert.equal(nextPlanStep({ plan: writePlan(["ads"], 0), attempts: 3 }).verb, "blocked");
});

test("notePlanFailure counts up without losing the steps", () => {
  const once = notePlanFailure(writePlan(["ads", "pricing"]));
  assert.deepEqual(readPlan(once), { steps: ["ads", "pricing"], attempts: 1 });
  const twice = notePlanFailure(once);
  assert.deepEqual(readPlan(twice), { steps: ["ads", "pricing"], attempts: 2 });
});

test("dropFirstStep pops exactly one step and resets the counter", () => {
  assert.deepEqual(readPlan(dropFirstStep(writePlan(["ads", "pricing"], 2))), {
    steps: ["pricing"],
    attempts: 0,
  });
  assert.deepEqual(readPlan(dropFirstStep(writePlan([]))), { steps: [], attempts: 0 });
});

test("planPending is false only for an empty, readable plan", () => {
  assert.equal(planPending(writePlan(["ads"])), true);
  assert.equal(planPending(writePlan([])), false);
  assert.equal(planPending(null), false);
  // A corrupt cell must not park a card forever.
  assert.equal(planPending("{oops"), false);
});

test("planLine names how many rounds remain, and is empty when none do", () => {
  assert.equal(planLine(writePlan([])), "");
  assert.equal(planLine(writePlan(["ads"])), "1 planned round left: ads");
  assert.equal(planLine(writePlan(["ads", "pricing"])), "2 planned rounds left: ads, pricing");
});

test("planLine speaks the catalog's names on the card, and keeps ids where none are known", () => {
  const labels = new Map([["ads", "Advertising"], ["jobs", "Jobs to be done"]]);
  assert.equal(
    planLine(writePlan(["jobs", "ads"]), labels),
    "2 planned rounds left: Jobs to be done, Advertising",
    "the card's plan line never prints raw strategy ids as user copy",
  );
  assert.equal(
    planLine(writePlan(["jobs", "market"]), labels),
    "2 planned rounds left: Jobs to be done, market",
    "a strategy the catalog does not know keeps its id instead of vanishing",
  );
});

test("the first pick runs now and the rest are the plan — one split, one function", () => {
  assert.deepEqual(
    strategySeed(["pricing", "jobs", "ads"]),
    { strategy: "pricing", plan: ["jobs", "ads"] },
    "seeding the plan from the last pick (or from nothing) is the regression this catches",
  );
  assert.deepEqual(strategySeed(["pricing"]), { strategy: "pricing", plan: [] }, "one pick owes nothing");
  assert.deepEqual(strategySeed(["a", "b", "c", "d"]), { strategy: "a", plan: ["b", "c"] }, "the cap holds at the seed");
  assert.deepEqual(strategySeed([]), { strategy: null, plan: [] }, "no picks, no card");
});

test("the card's plan line is null when nothing is owed and on a settled card", () => {
  const labels = new Map([["jobs", "Jobs to be done"]]);
  assert.equal(
    planStatusLine({ plan: writePlan(["jobs"]), labels, status: "in-progress" }),
    "Next — 1 planned round left: Jobs to be done. The card starts the next round itself.",
    "labels, not ids, reach the sentence a reader sees",
  );
  assert.equal(planStatusLine({ plan: writePlan([]), labels, status: "in-progress" }), null);
  assert.equal(
    planStatusLine({ plan: writePlan(["jobs"]), labels, status: "archived" }),
    null,
    "an archived card must not promise a round the round itself refuses to start",
  );
  assert.equal(planStatusLine({ plan: writePlan(["jobs"]), labels, status: "completed" }), null);
});
