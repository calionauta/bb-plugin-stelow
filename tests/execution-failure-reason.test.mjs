import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { codeOf } from "./helpers/source-code.mjs";
import {
  resolvedFailureRunIds,
  retryableRunIds,
  runCanRetry,
  runFailureKind,
  runFailureSentence,
} from "../lib/run-failure.mjs";

/**
 * A failure must reach the card as the reason the host gave.
 *
 * Found in production on card_k9gei1jy, whose own comment log read:
 *
 *   Native scope-map failed with native status queued.
 *   Native interface-contrast failed with native status running.
 *
 * Two sentences that contradict themselves, both written by the same five
 * lines. The reason is a four-link chain, and the truth dies at link two:
 *
 *   1. the recipe script returns `{ state, error }`, and `scriptOutcome` in
 *      bb-workflow-bridge folds the real message into `scriptError` — including
 *      the silent no-op case, "the recipe produced no task outputs";
 *   2. the reconciler typed the native status as `{ state: string }`, so the
 *      message was thrown away at the type boundary;
 *   3. it wrote the literal `unknown-native-state`, at the exact point where the
 *      state had been matched from a known set — a name that says the STATE is
 *      unknown, which is the one thing it was not;
 *   4. the comment interpolated `run.nativeStatus`, the value BEFORE the
 *      transition, into a sentence about the one AFTER.
 *
 * And then a run-detail disclosure shipped that renders `errorCode` to the user
 * under a "Failed with" label, so the fabrication stopped being a database
 * lie and became a confident one on screen. A fix that makes bad data more
 * visible is a fix that increases the damage until the data is right.
 *
 * This pins the shape of the chain, not the strings: the signature must carry
 * the reason, the code must not name a state it just matched, and the sentence
 * must quote the value it just wrote.
 */
const server = (file) => readFileSync(join(fileURLToPath(import.meta.url), "..", "..", "server", file), "utf8");
const bridge = server("bb-workflow-bridge.ts");

/**
 * Source with comments stripped. The fix explains the string it removed, so the
 * file legitimately still CONTAINS `unknown-native-state` — in prose, saying
 * what used to be there. A test that cannot tell documentation from code is a
 * test people learn to work around, and the workaround is deleting the
 * explanation.
 */
const reconcile = codeOf(server("execution-reconcile-run.ts"));

test("the reason the host produced is the reason the card gets", () => {
  // Link 1: the host really does hand us a reason, so discarding it was a
  // choice and not a limitation of the platform. The no-op reason lives in
  // exactly one place (`lib/transient-run-retry.mjs`, the same module the
  // auto-retry policy reads) and the bridge references it — a literal written
  // twice is a rule that can drift, and drift here re-parks cards.
  assert.match(
    bridge,
    /scriptError: error/,
    "bb-workflow-bridge must fold the recipe's own error message into the outcome",
  );
  assert.match(
    bridge,
    /scriptError: EMPTY_OUTPUT_ERROR/,
    "and the silent no-op case must carry its own reason — that is the failure this whole chain was hiding",
  );
  assert.doesNotMatch(
    bridge,
    /scriptError: "the recipe produced no task outputs"/,
    "through the shared constant, not a second literal that can drift from the policy",
  );
});

test("the signature carries the reason instead of refusing it", () => {
  // Link 2. This is the one that actually broke: `{ state: string }` made
  // `scriptError` a type error, so the honest answer was unreachable.
  assert.match(
    reconcile,
    /type NativeStatus = \{\s*\n\s*state: string;\s*\n\s*scriptError\?: string \| null;/,
    "the reconciler's native status type must accept the reason the bridge already sends",
  );
  assert.doesNotMatch(
    reconcile,
    /native: \{ state: string \}/,
    "the old signature is the bug: it refused the reason that was on the wire",
  );
});

test("a known state is never recorded as an unknown one", () => {
  // Link 3. The name was a lie by construction: this function is only reached
  // when the state matched SIMPLE_STATES.
  assert.doesNotMatch(
    reconcile,
    /unknown-native-state/,
    "'unknown-native-state' is written at the one point where the state is known; a state problem is not what went wrong",
  );
  assert.match(
    reconcile,
    /the host reported a failure without a reason/,
    "when the host genuinely gives no reason, say THAT — a gap about the reason, which is a different and true claim",
  );
});

test("the log quotes the value it just wrote, not the one it replaced", () => {
  // Link 4, the one a reader sees. `run.nativeStatus` is the pre-transition
  // status; interpolating it into "failed with native status ..." is how the
  // card said "failed with native status queued".
  assert.doesNotMatch(
    reconcile,
    /failed with native status \$\{run\.nativeStatus\}/,
    "quoting the pre-transition status produced self-contradicting sentences in the card's own log",
  );
  assert.match(
    reconcile,
    /Native \$\{run\.recipeId\} failed: \$\{next\.errorCode \?\? reason\}/,
    "the sentence must read back the row that was just written",
  );
});

// ---------------------------------------------------------------------------
// Link five: the reason had reached the card, and the card still said "Failed".
//
// The board's tile gets six words because it has no room. The card has a row per
// run, and on card_r1u468bh two of them stopped without the page saying so: a
// verification run that produced no report, and an audit run somebody cancelled.
// Both rendered as a status label the reader had to interpret, and the human
// reading that card asked the obvious question — "shouldn't they run again?"
//
// The vocabulary is a pure function precisely so this can be asserted as words
// rather than as a component: a verifier with no report, a cancelled run and a
// build that failed are three different events, and a page that says the same
// sentence for all three has said nothing.
// ---------------------------------------------------------------------------

/** The raw reason the ticket was written from, verbatim. */
const NO_REPORT_REASON = "Task produced no result: verification-report — agent call failed: Workflow worker was archived";

const stopped = (patch) => ({ id: "exec_1", stage: "execution", normalizedStatus: "failed", errorCode: "boom", ...patch });

test("a stopped run is read as a family, never as the host's string", () => {
  assert.equal(runFailureKind(stopped({ errorCode: NO_REPORT_REASON })), "no-report", "a run that produced no report is its own event");
  const cancelled = stopped({ normalizedStatus: "cancelled", errorCode: "user-cancelled" });
  assert.equal(runFailureKind(cancelled), "cancelled", "a cancelled run is read from its status, not its reason");
  assert.equal(runFailureKind(stopped({ errorCode: "the recipe exited 1" })), "failed", "work that ran and failed is the third family");
  // The no-op the host proves by itself (`lib/transient-run-retry.mjs`) is the
  // same absence, and must not land in the generic arm just because it is
  // spelled as a code rather than a host sentence.
  assert.equal(runFailureKind(stopped({ errorCode: "the recipe produced no task outputs" })), "no-report");
});

test("a run that has not stopped gets no sentence at all", () => {
  for (const normalizedStatus of ["queued", "running", "needs_input", "succeeded"]) {
    assert.equal(runFailureKind(stopped({ normalizedStatus })), null, `${normalizedStatus} did not stop`);
    assert.equal(runFailureSentence(stopped({ normalizedStatus })), null, `${normalizedStatus} is owed no sentence`);
  }
});

test("the three families say three different things", () => {
  const sentences = {
    "no-report": runFailureSentence(stopped({ errorCode: NO_REPORT_REASON })),
    cancelled: runFailureSentence(stopped({ normalizedStatus: "cancelled" })),
    failed: runFailureSentence(stopped({ errorCode: "the recipe exited 1" })),
  };
  assert.equal(new Set(Object.values(sentences)).size, 3, "one sentence for three different events is a page that says nothing");
  for (const [kind, sentence] of Object.entries(sentences)) {
    assert.ok(sentence.startsWith(kind === "cancelled" ? "Cancelled" : "Failed"), `${kind} names the outcome in its first word`);
    assert.ok(!sentence.includes(NO_REPORT_REASON), `${kind} quotes the runtime: the raw reason is evidence, not the sentence`);
    assert.doesNotMatch(sentence, /Task produced no result|agent call failed/, `${kind} must not print the host's own sentence`);
  }
});

test("a failure a later run of the stage finished reads as resolved", () => {
  // The list is the ledger's: newest first.
  const runs = [
    { id: "exec_2", stage: "execution", normalizedStatus: "succeeded", startedAt: 200 },
    { id: "exec_1", stage: "execution", normalizedStatus: "failed", errorCode: NO_REPORT_REASON, startedAt: 100 },
  ];
  assert.deepEqual([...resolvedFailureRunIds(runs)], ["exec_1"], "the retry that finished answers the failure it retried");
  const resolved = runFailureSentence(runs[1], true);
  assert.match(resolved, /resolved/i, "it says so in a word");
  assert.doesNotMatch(resolved, /no output|stopped with an error/, "and it does not still read as an open failure");
});

test("only a later run of the SAME stage resolves a failure", () => {
  const otherStage = [
    { id: "exec_2", stage: "execution", normalizedStatus: "succeeded", startedAt: 200 },
    { id: "exec_1", stage: "scope", normalizedStatus: "failed", startedAt: 100 },
  ];
  assert.deepEqual([...resolvedFailureRunIds(otherStage)], [], "a success elsewhere is not this stage's answer");
  const earlierSuccess = [
    { id: "exec_1", stage: "scope", normalizedStatus: "failed", startedAt: 100 },
    { id: "exec_0", stage: "scope", normalizedStatus: "succeeded", startedAt: 50 },
  ];
  assert.deepEqual([...resolvedFailureRunIds(earlierSuccess)], [], "a success BEFORE the failure answered nothing — the clock decides, not the array");
  // With no timestamps the ledger's own order is the only evidence there is.
  const undated = [
    { id: "exec_9", stage: "scope", normalizedStatus: "succeeded" },
    { id: "exec_8", stage: "scope", normalizedStatus: "cancelled" },
  ];
  assert.deepEqual([...resolvedFailureRunIds(undated)], ["exec_8"], "a cancelled run a retry finished is settled too");
});

test("the retry is offered only where the server would accept it", () => {
  const failed = stopped({ id: "exec_failed" });
  const cancelled = stopped({ id: "exec_cancelled", normalizedStatus: "cancelled", stage: "audit" });
  assert.equal(runCanRetry(failed, [failed], { blocking: true, cardStage: "execution" }), true, "the blocking run is the door the advance refusal names");
  assert.equal(
    runCanRetry(cancelled, [cancelled], { cardStage: "audit" }),
    true,
    "a cancelled run at the card's stage can be started again, though it holds nothing",
  );
  // The server refuses a retry for a stage the card has left — and the button
  // is not drawn, because a control whose only outcome is a refusal is not a door.
  assert.equal(
    runCanRetry(cancelled, [cancelled], { cardStage: "execution" }),
    false,
    "a cancelled run from a stage the card has left is history — the server refuses that retry",
  );
  assert.equal(runCanRetry(cancelled, [cancelled], { cardStage: null }), false, "with no stage to compare against, no door");
  assert.equal(
    runCanRetry(failed, [failed], { blocking: false, cardStage: "execution", resolved: true }),
    false,
    "a failure a later run already answered is not re-opened",
  );
  assert.equal(
    runCanRetry(stopped({ normalizedStatus: "succeeded" }), [], { cardStage: "execution" }),
    false,
    "a finished run has nothing to retry, and the server says so — the button must not be drawn",
  );
});

test("one stage has one door: the newest run that stopped there", () => {
  // Fail → retry → fail is the ticket's own story, and it leaves two stopped
  // runs at one stage. Both rows calling retry would be one rule spelled twice,
  // and the copy that drifts is the copy a reader presses.
  const first = stopped({ id: "exec_1", startedAt: 100 });
  const again = stopped({ id: "exec_2", startedAt: 200 });
  const runs = [again, first];
  assert.deepEqual([...retryableRunIds(runs, { cardStage: "execution" })], ["exec_2"], "the newest stopped run carries it");
  assert.equal(runCanRetry(first, runs, { cardStage: "execution" }), false, "the attempt it replaced does not — that is the failure that was answered");
  assert.equal(runCanRetry(again, runs, { cardStage: "execution" }), true);
  // The ledger's own order is the fallback when the rows carry no clock.
  const undated = [
    { id: "exec_b", stage: "execution", normalizedStatus: "failed", errorCode: "boom" },
    { id: "exec_a", stage: "execution", normalizedStatus: "failed", errorCode: "boom" },
  ];
  assert.deepEqual([...retryableRunIds(undated, { cardStage: "execution" })], ["exec_b"]);
});

test("no door is drawn while a run at that stage is live", () => {
  // `startNativeStageForCard` refuses a card that already owns an active run,
  // so this button's only outcome would be a refusal toast — on screen straight
  // after the press that made it true.
  const failed = stopped({ id: "exec_1", startedAt: 100 });
  const running = stopped({ id: "exec_2", normalizedStatus: "running", startedAt: 200 });
  const runs = [running, failed];
  assert.deepEqual([...retryableRunIds(runs, { blockingRunId: "exec_1", cardStage: "execution" })], [], "the retry is already in flight");
  assert.equal(runCanRetry(failed, runs, { blocking: true, cardStage: "execution" }), false, "and the server fact does not override that");
});

test("retryableRunIds keeps the one door per stage, and none on history or a resolved failure", () => {
  const runs = [
    { id: "exec_audit", stage: "audit", normalizedStatus: "cancelled", errorCode: "user-cancelled", startedAt: 300 },
    { id: "exec_scope", stage: "scope", normalizedStatus: "failed", errorCode: "boom", startedAt: 100 },
    { id: "exec_done", stage: "scope", normalizedStatus: "succeeded", startedAt: 200 },
  ];
  assert.deepEqual(
    [...retryableRunIds(runs, { cardStage: "audit" })],
    ["exec_audit"],
    "the cancelled run at the card's stage, and nothing from the stage it left",
  );
  assert.deepEqual([...retryableRunIds(runs, { cardStage: "scope" })], [], "the scope failure was already answered by the run that finished");
});
