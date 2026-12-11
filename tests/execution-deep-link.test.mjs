import assert from "node:assert/strict";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { executionRunDeepLink, executionRunFocus, executionRunSubPath, parseExecutionRunSubPath } from "../lib/execution-deep-link.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
// A build track is no longer a route, so it is refused like any other unknown.
assert.equal(
  executionRunDeepLink({ track: "build", cardId: "card_contract", localRunId: "exec_1", status: "running" }),
  null,
  "the removed build track is not a navigation target",
);

// The run-row UI left with the Build execution section, so the in-app route
// builder is exercised directly here instead of through the component that
// used to call it.
const inApp = { track: "research", cardId: "card_1", localRunId: "exec_1", status: "running" };
assert.equal(
  executionRunSubPath(inApp),
  "research/card/card_1/run/exec_1",
  "the route builder takes the in-app execution id",
);
assert.equal(
  executionRunSubPath({ ...inApp, localRunId: "native-1" }),
  null,
  "a native run identity is never accepted as an in-app id",
);

// The id a link aims at is behaviour, not source text: which element a deep
// link resolves to for every run state, and that no two elements claim the same
// id, live in `execution-run-focus-target.test.mjs` as a rendered-document
// model. These two lines used to assert that the string "execution-needs-input-
// questions" appeared in the source — which passed while the effect looked for
// an id that was not there, and while a run row and the question section
// answered to the same one.

const expectedFocus = {
  queued: "run",
  running: "run",
  needs_input: "question",
  succeeded: "history",
  failed: "history",
  cancelled: "history",
};

for (const [status, focus] of Object.entries(expectedFocus)) {
  const input = {
    track: "research",
    cardId: "card_contract",
    localRunId: `exec_${status}`,
    status,
    nativeRunId: "native-run-id",
    previewDirective: "preview-directive",
  };
  const link = executionRunDeepLink(input);
  assert.equal(link?.kind, "card-run", `${status} has an in-app run link`);
  assert.equal(link?.focus, focus, `${status} opens the ${focus} surface`);
  assert.equal(link?.localRunId, input.localRunId, `${status} navigates by the local ledger id`);
  assert.equal("nativeRunId" in (link ?? {}), false, `${status} exposes no native identity`);
  assert.equal("previewDirective" in (link ?? {}), false, `${status} exposes no preview evidence`);
  assert.equal(
    executionRunSubPath(input),
    `research/card/card_contract/run/${input.localRunId}`,
    `${status} has a stable panel subpath`,
  );
  assert.equal(
    executionRunFocus({ localRunId: input.localRunId, status, hasQuestion: true }),
    status === "needs_input"
      ? "execution-needs-input-questions"
      : `execution-run-${input.localRunId}`,
    `${status} has a deterministic focus target`,
  );
}

const base = { track: "research", cardId: "card_contract" };
assert.equal(
  executionRunDeepLink({ ...base, localRunId: "exec-paused", status: "paused" }),
  null,
  "unsupported states do not invent a route",
);
assert.equal(
  executionRunDeepLink({ ...base, localRunId: "run-native", status: "running" }),
  null,
  "native ids are not in-app route identities",
);
assert.equal(
  executionRunSubPath({ ...base, localRunId: "exec_running", status: "running", previewDirective: "preview" }),
  "research/card/card_contract/run/exec_running",
  "preview directives do not change the route",
);
assert.equal(
  executionRunFocus({ localRunId: "exec_needs_input", status: "needs_input", hasQuestion: false }),
  "execution-run-exec_needs_input",
  "a missing question falls back to the run row instead of failing silently",
);
assert.deepEqual(
  parseExecutionRunSubPath("research/card/card_contract/event/evt_boundary/run/exec_running"),
  { ...base, eventId: "evt_boundary", localRunId: "exec_running" },
  "tracked and event-plus-run paths parse through the shared grammar",
);
assert.deepEqual(
  parseExecutionRunSubPath("card/card_contract/run/exec_running"),
  { track: null, cardId: "card_contract", eventId: null, localRunId: "exec_running" },
  "bare card run paths remain supported",
);
assert.equal(
  parseExecutionRunSubPath("research/card/card_contract/run/run-native"),
  null,
  "parser refuses native ids",
);

console.log("execution deep-link test ok: six-state focus matrix, local identity, unsupported-state refusal");
