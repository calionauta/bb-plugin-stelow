import assert from "node:assert/strict";
import {
  isOwnershipClass,
  namedPaths,
  ownershipRefusal,
  shadowRecord,
  situationForAsk,
} from "../lib/question-ownership.mjs";

const option = (label, description = "") => ({ label, description });
const groups = (question, options) => [{ question, options }];

// The contract: every ask carries an owner; both exits are named.
assert.match(ownershipRefusal({ owner: undefined, groups: groups("Proceed?", [option("Yes")]) }) ?? "", /no owner/);
assert.match(ownershipRefusal({ owner: undefined, groups: [] }) ?? "", /product\|flow\|blocked/);
assert.match(ownershipRefusal({ owner: "maybe", groups: [] }) ?? "", /not an ask owner/);
assert.equal(ownershipRefusal({ owner: "product", groups: groups("Pick a colour?", [option("Red")]) }), null);
assert.equal(ownershipRefusal({ owner: "blocked", groups: groups("Need a key?", [option("Here")]) }), null);

// Classification by shape, not self-label: any option that changes what is
// delivered refuses the flow label and names product.
for (const [why, text] of [
  ["scope", "changes the scope of the card"],
  ["acceptance", "rewrites the acceptance criteria"],
  ["cost", "raises the monthly cost"],
]) {
  const refusal = ownershipRefusal({ owner: "flow", groups: groups("Which?", [option("A", text)]) });
  assert.match(refusal ?? "", /owned "flow"/, why);
  assert.match(refusal ?? "", /product/, `${why} names the exit`);
}

// A file outside the declared scope is refused; one inside it is allowed.
assert.match(
  ownershipRefusal({
    owner: "flow",
    groups: groups("Which?", [option("B", "edit lib/b.mjs")]),
    declaredScopeFiles: ["lib/a.mjs"],
    scopeReadable: true,
  }) ?? "",
  /outside the declared scope/,
);
assert.equal(
  ownershipRefusal({
    owner: "flow",
    groups: groups("Which?", [option("A", "edit lib/a.mjs")]),
    declaredScopeFiles: ["lib/a.mjs"],
    scopeReadable: true,
  }),
  null,
);

// Fail open: with an unreadable scope the path check is skipped, but an
// explicit cue still refuses a mislabeled flow.
assert.equal(
  ownershipRefusal({
    owner: "flow",
    groups: groups("Which?", [option("B", "edit lib/b.mjs")]),
    declaredScopeFiles: [],
    scopeReadable: false,
  }),
  null,
);

// A genuine how/when flow question passes.
assert.equal(
  ownershipRefusal({
    owner: "flow",
    groups: groups("Use a side worktree or keep it parked?", [
      option("Side worktree", "build in isolation off origin/master"),
      option("Keep parked", "wait"),
    ]),
  }),
  null,
);

assert.equal(isOwnershipClass("FLOW"), true);
assert.equal(isOwnershipClass("nope"), false);
assert.deepEqual(namedPaths("edit lib/x.mjs and tests/y.test.mjs"), ["lib/x.mjs", "tests/y.test.mjs"]);

// Shadow record: a flow ask records what it would have decided; product does not.
const flowGroups = groups("The shared tree is dirty — side worktree or stash?", [option("Side worktree")]);
assert.equal(situationForAsk(flowGroups), "dirty-shared-checkout");
const record = shadowRecord({ cardId: "card_a", owner: "flow", groups: flowGroups });
assert.equal(record.pointId, "question-ownership");
assert.equal(record.shadow, true);
assert.equal(record.ruleId, "dirty-shared-checkout");
assert.equal(record.decision, "use-side-worktree");
assert.equal(shadowRecord({ cardId: "card_a", owner: "product", groups: flowGroups }), null);

// A flow classification with no policy rule still records — that gap is the
// evidence the table or the cues need work.
const gap = shadowRecord({ cardId: "card_a", owner: "flow", groups: groups("Which colour?", [option("Red")]) });
assert.equal(gap.ruleId, null);
assert.equal(gap.decision, "no-rule");
