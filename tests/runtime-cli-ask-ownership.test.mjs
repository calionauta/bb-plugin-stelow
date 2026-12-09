import assert from "node:assert/strict";
import test from "node:test";
import { callsNamed, cliHarness, commentBodies } from "./helpers/cli-harness.mjs";

/**
 * The shadow record is written when the ask opens, not while the refusals are
 * still deciding. Two consequences are pinned here at the CLI seam: a valid
 * `flow` ask reaches the person exactly like any other ask (leaving one
 * `question.ownership` row immediately before its `question.asked` row, which
 * is what `shadowRowsFromActions` pairs on), while an ask refused after
 * classification writes nothing at all — no action row, no trail comment.
 * Recording before the gate would count a wait for a question nobody saw.
 */

const ask = (owner, question, options) => [
  "ask",
  ...(owner ? ["--owner", owner] : []),
  "--thread",
  "thr_worker",
  "--question",
  question,
  ...options,
];

const actionRows = (calls) => callsNamed(calls, "action").map(([, entry]) => entry);
const shadowComments = (calls) => commentBodies(calls).filter((body) => /shadow/i.test(body));

/** The harness mirrors the composition root, which binds the action log; this
 * adds that seam to a live harness so a test can see which rows an ask wrote. */
const withActionLog = () => {
  const harness = cliHarness();
  harness.deps.actions = {
    enabled: true,
    record: (entry) => {
      harness.calls.push(["action", entry]);
      return { id: "act_1", occurrences: 1, deduped: false };
    },
    list: () => [],
    summarize: () => ({ rows: [], totals: {} }),
    prune: () => ({ deleted: 0, kept: 0 }),
  };
  return harness;
};

const FLOW_QUESTION = "The shared tree is dirty — side worktree or keep it parked?";
const FLOW_OPTIONS = ["--option", "Side worktree", "--option", "Keep parked"];

test("a valid flow ask still opens, shadowed once, with the rule in its trail", async () => {
  const { invoke, calls } = withActionLog();
  const result = await invoke(ask("flow", FLOW_QUESTION, FLOW_OPTIONS));
  assert.equal(result.exitCode, 0, "a shadow record never suppresses the question");
  assert.equal(callsNamed(calls, "requestInput").length, 1, "the person still sees the form");
  const rows = actionRows(calls);
  assert.deepEqual(
    rows.map((row) => row.kind),
    ["question.ownership", "question.asked", "question.answered"],
    "the ownership row is immediately before the asked row the metric pairs",
  );
  const ownership = rows[0];
  assert.equal(ownership.cardId, "card_1");
  assert.equal(ownership.detail.owner, "flow");
  assert.equal(ownership.detail.ruleId, "dirty-shared-checkout");
  const trail = commentBodies(calls).join("\n");
  assert.match(trail, /Decided by the agent \(shadow\): rule dirty-shared-checkout -> use-side-worktree/);
  assert.match(trail, /still reaches you/, "the comment says the cycle is measuring, not enforcing");
});

test("a flow label whose option changes cost is refused before anything is written", async () => {
  const { invoke, calls } = withActionLog();
  const result = await invoke(
    ask("flow", "Which rollout do we take?", [
      "--option", "Standard rollout", "--desc", "raises the monthly cost by 20%",
      "--option", "Lean rollout", "--desc", "keeps the cost flat",
    ]),
  );
  assert.equal(result.exitCode, 2);
  assert.match(result.stderr, /owned "flow"/);
  assert.match(result.stderr, /product/, "the refusal redirects the ask to the person");
  assert.deepEqual(callsNamed(calls, "requestInput"), [], "nothing reaches the human");
  assert.deepEqual(actionRows(calls), [], "a refused ask writes no action row at all");
  assert.deepEqual(shadowComments(calls), [], "a refused ask leaves no shadow trail");
});

test("an ask with no owner is refused, naming both exits", async () => {
  const { invoke, calls } = withActionLog();
  const result = await invoke(ask(null, "Which slice ships first?", [
    "--option", "First slice ships first",
    "--option", "Second slice ships first",
  ]));
  assert.equal(result.exitCode, 2);
  assert.match(result.stderr, /no owner/);
  assert.match(result.stderr, /product\|flow\|blocked/);
  assert.deepEqual(callsNamed(calls, "requestInput"), []);
});

test("a product ask is not refused for ownership and records no shadow", async () => {
  const { invoke, calls } = withActionLog();
  const result = await invoke(ask("product", "Which slice ships first?", [
    "--option", "First slice ships first",
    "--option", "Second slice ships first",
  ]));
  assert.equal(result.exitCode, 0, "product is the default destination, never a refusal");
  assert.doesNotMatch(result.stderr ?? "", /owner/i);
  const ownership = actionRows(calls).filter((row) => row.kind === "question.ownership");
  assert.deepEqual(ownership, [], "only a flow ask shadows the decision");
  assert.ok(
    actionRows(calls).some((row) => row.kind === "question.asked"),
    "the ask itself is still logged; only its shadow is absent",
  );
  assert.deepEqual(shadowComments(calls), []);
});
