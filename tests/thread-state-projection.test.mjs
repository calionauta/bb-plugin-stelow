import assert from "node:assert/strict";
import test from "node:test";
import { projectGoneThread, projectThreadError } from "../server/runtime/thread-state-projection.ts";

/**
 * A worker thread the host says does not exist is healed, not re-reported.
 *
 * Two cards were sitting on `HTTP 404: Thread not found` with the dead id still
 * recorded: every poll rewrote the same raw host string, every Retry re-read the
 * same missing thread, and one of them still advertised "The agent is waiting
 * for your answer to continue" over a thread that had been deleted. The string
 * appeared nowhere in `server/**` or `lib/**`, so nothing could tell "the thread
 * is gone" apart from "the host hiccuped".
 *
 * Asserted by behavior: the projection's own output for each message shape.
 */

test("a gone thread clears the worker id and says what to do", () => {
  for (const message of [
    "HTTP 404: Thread not found",
    "thread_not_found",
    "Thread Not Found",
  ]) {
    const update = projectThreadError(new Error(message));
    assert.equal(update.activity, "error");
    assert.equal(
      update.worker_thread_id,
      null,
      `"${message}" clears the dead id so Restart can spawn one`,
    );
    assert.match(
      String(update.last_error),
      /Start a new worker/,
      "and the message names the action instead of quoting a transport error",
    );
    assert.doesNotMatch(String(update.last_error), /404|thread_not_found/);
  }
});

test("an ordinary read failure keeps the raw message and the worker id", () => {
  const update = projectThreadError(new Error("Timed out waiting for command result"));
  assert.equal(update.activity, "error");
  assert.equal(
    Object.hasOwn(update, "worker_thread_id"),
    false,
    "a transport fault must not orphan a worker that is still there",
  );
  assert.equal(update.last_error, "Timed out waiting for command result");
});

test("a non-Error rejection still produces a usable message", () => {
  const update = projectThreadError("not an error object");
  assert.equal(update.last_error, "Unable to read worker thread.");
  assert.equal(update.activity, "error");
});

/**
 * A thread that still ANSWERS but is archived or deleted is gone too.
 *
 * `bb.sdk.threads.get()` returns a status for it — `idle` — so the poll read it
 * as a live parked worker and projected "Resume" over a thread the host will
 * never accept input for. The card offered a button that could only fail, every
 * 45s, forever. Only a 404 cleared `worker_thread_id` before, so nothing could
 * reach the archived/deleted shapes the host reports as a normal response.
 *
 * Asserted by behavior: the projection's own output for each shape.
 */

test("an archived or deleted thread clears the worker id and says what to do", () => {
  for (const [shape, _timestampFieldName, thread] of [
    ["archived", "archivedAt", { archivedAt: 1_700_000_000_000, deletedAt: null }],
    ["deleted", "deletedAt", { archivedAt: null, deletedAt: 1_700_000_000_000 }],
  ]) {
    const update = projectGoneThread(thread);
    assert.notEqual(
      update,
      null,
      `a ${shape} thread projects a repair, not the live idle worker that kept offering Resume`,
    );
    assert.equal(update.activity, "error", `a ${shape} worker is not idle work, so the card cannot offer Resume`);
    assert.equal(
      update.worker_thread_id,
      null,
      `${shape}: the stamp clears the dead id so Restart can spawn one`,
    );
    assert.match(
      String(update.last_error),
      /Start a new worker/,
      `and the ${shape} message names the action instead of quoting a transport error`,
    );
    assert.doesNotMatch(
      String(update.last_error),
      /404|thread_not_found/,
      `nothing about a ${shape} thread's removal is an HTTP status the reader can act on`,
    );
  }
});

test("a live thread and a missing thread both project nothing", () => {
  assert.equal(
    projectGoneThread({ archivedAt: null, deletedAt: null }),
    null,
    "a live worker keeps the card's own projection — returning updates here would overwrite it",
  );
  assert.equal(
    projectGoneThread(null),
    null,
    "and a null thread has no verdict: the 404 path owns that case, not this one",
  );
});

console.log(
  "thread state projection ok: a deleted or archived thread clears its id and names the action, "
  + "while a transport fault leaves the worker alone",
);
