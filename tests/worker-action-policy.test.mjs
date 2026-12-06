import assert from "node:assert/strict";
import {
  isArchivedCard,
  isPausedCard,
  stripArchivedResuscitation,
  stripPausedResuscitation,
  stripResuscitations,
  workerActionPolicy,
  workerSectionPolicy,
} from "../lib/worker-action-policy.mjs";

// A started card carries its worker thread id — that is what Pause stops, and
// what `pauseRefusal` requires before it will write anything.
//
// The fixture is the PRODUCTION card shape the UI passes (`workerThreadId`,
// camelCase — server/cards.ts, card-detail-presentation.ts). It used to be
// snake_case, a shape no caller produces, and that is why this file stayed green
// while the real card actions menu offered no Pause at all: the policy read a
// field nothing sets, and a false simply hides the action instead of crashing.
assert.deepEqual(
  workerActionPolicy({ kind: "build", status: "in-progress", activity: "running", workerThreadId: "thr_1" }),
  {
    archived: false, paused: false, hasActiveWorker: true, showPresetControls: true,
    showRestartFresh: false, showPause: true, showResume: false,
    showArchive: true, showDelete: false,
    showRestore: false, showDiscard: true,
  },
  "a healthy worker has no recovery action but can be paused",
);
// Pause replaces the recovery actions rather than joining them: a paused card
// has no worker, so there is nothing to restart and nothing to pause again —
// Resume is its one door. Retry and the board's Resume must both refuse it
// (`retryWorker`, `resumeCard`), which is what these two booleans drive.
assert.deepEqual(
  workerActionPolicy({ kind: "build", status: "paused", activity: "idle" }),
  {
    archived: false, paused: true, hasActiveWorker: false, showPresetControls: false,
    showRestartFresh: false, showPause: false, showResume: true,
    showArchive: true, showDelete: false,
    showRestore: false, showDiscard: true,
  },
  "a paused card offers Resume and Archive, nothing else",
);
assert.equal(isPausedCard({ status: "paused" }), true, "paused status is recognised");
assert.equal(isPausedCard({ status: "in-progress" }), false, "a working card is not paused");
assert.equal(workerActionPolicy({ kind: "build", status: "draft", activity: "idle" }).showPause, false, "a card with no worker has nothing to stop");
assert.equal(
  workerActionPolicy({ kind: "build", status: "in-progress", activity: "idle" }).showPause,
  false,
  "a card with no worker thread has nothing to stop",
);
// Both spellings are read, because this module is handed cards from two layers.
// The camelCase one is the UI's and is the case that was dead.
assert.equal(
  workerActionPolicy({ kind: "build", status: "in-progress", activity: "running", worker_thread_id: "thr_1" }).showPause,
  true,
  "the server-side row spelling still answers",
);
// Pause is Build-only. The server refuses every Research and Explore card
// (`pauseRefusal(card, { lightweight: true })`: "Pause applies to Build cards,
// which keep a stage to return to"), so an entry offered there is an entry that
// can only produce a refusal. The menu offered it on both tracks and no test
// rendered either — `tests/card-pause-menu.test.mjs` now renders them.
assert.equal(
  workerActionPolicy({ kind: "research", status: "in-progress", activity: "running", workerThreadId: "thr_1" }).showPause,
  false,
  "a Research card has no stage to return to, so it does not pause",
);
assert.equal(
  workerActionPolicy({ kind: "explore", status: "in-progress", activity: "running", workerThreadId: "thr_1" }).showPause,
  false,
  "Explore does not pause either",
);
assert.equal(
  workerActionPolicy({ status: "in-progress", activity: "running", workerThreadId: "thr_1" })
    .showPause,
  false,
  "a card whose kind is unknown is not offered a pause the server would refuse",
);
assert.equal(workerActionPolicy({ status: "in-progress", activity: "error" }).showRestartFresh, true, "worker error can recover");
assert.equal(workerActionPolicy({ status: "in-progress", activity: "idle" }, true).showRestartFresh, true, "attention-needed idle worker can recover");
assert.equal(workerActionPolicy({ status: "completed", activity: "idle" }).showRestartFresh, false, "completed card is not a recovery case");
assert.equal(isArchivedCard({ status: "archived" }), true, "archived status is terminal");
assert.equal(isArchivedCard({ status: "completed" }), false, "completed is not archived");
assert.deepEqual(
  workerActionPolicy({ status: "archived", activity: "error" }, true),
  {
    archived: true, paused: false, hasActiveWorker: false, showPresetControls: false,
    showRestartFresh: false, showPause: false, showResume: false,
    showArchive: false, showDelete: true,
    showRestore: true, showDiscard: true,
  },
  "archived cards are terminal",
);
assert.equal(workerSectionPolicy({ status: "archived", activity: "idle" }, false, { historyCount: 0 }).showSection, false, "an archived card with no worker context omits the Worker section");
assert.equal(workerSectionPolicy({ status: "archived", activity: "idle" }, false, { historyCount: 1 }).showSection, true, "worker history keeps the archived Worker section useful");
assert.equal(workerSectionPolicy({ status: "archived", activity: "idle" }, false, { hasGithubLink: true }).showSection, true, "a GitHub link keeps the archived Worker section useful");
assert.equal(workerSectionPolicy({ status: "in-progress", activity: "idle" }).showSection, true, "live cards retain their preset controls");

assert.deepEqual(
  stripArchivedResuscitation("archived", { status: "completed", activity: "idle" }),
  { activity: "idle" },
  "a settling worker cannot flip an archived card back to completed",
);
assert.deepEqual(
  stripArchivedResuscitation("archived", { status: "archived", activity: "idle" }),
  { status: "archived", activity: "idle" },
  "archiving itself always passes through",
);
assert.deepEqual(
  stripArchivedResuscitation("completed", { status: "archived" }),
  { status: "archived" },
  "live cards archive normally",
);
assert.deepEqual(
  stripArchivedResuscitation("archived", { activity: "error" }),
  { activity: "error" },
  "non-status writes are untouched",
);

// `paused` is a decision a person made, so the choke point refuses a status
// write out of it too — the net under the per-door guards, which had to be found
// one at a time (four rounds, four doors, and the last one, `done`, would have
// finished the card).
assert.deepEqual(
  stripPausedResuscitation("paused", { status: "completed", activity: "idle" }),
  { activity: "idle" },
  "no writer completes a paused card",
);
assert.deepEqual(
  stripPausedResuscitation("paused", { status: "in-progress", activity: "running" }),
  { activity: "running" },
  "and no writer resumes it either — Resume is the only door",
);
assert.deepEqual(
  stripPausedResuscitation("paused", { status: "archived", activity: "idle" }),
  { status: "archived", activity: "idle" },
  "Archive still ends a paused card, exactly as before",
);
assert.deepEqual(
  stripPausedResuscitation("paused", { status: "paused", activity: "idle" }),
  { status: "paused", activity: "idle" },
  "a re-pause is a no-op, not a resurrection",
);
assert.deepEqual(
  stripPausedResuscitation("paused", { status: "in-progress" }, true),
  { status: "in-progress" },
  "Resume opts in, and is the one writer that may",
);
assert.deepEqual(
  stripPausedResuscitation("in-progress", { status: "completed" }),
  { status: "completed" },
  "a live card is untouched: the strip is about `paused`, not a general freeze",
);
assert.deepEqual(
  stripResuscitations("archived", { status: "completed", activity: "idle" }),
  { activity: "idle" },
  "the combined rule keeps the archived behaviour that preceded it",
);
assert.deepEqual(
  stripResuscitations("paused", { status: "completed", activity: "idle" }),
  { activity: "idle" },
  "and applies the paused rule at the same call site",
);

console.log("worker action policy test ok: lifecycle actions and Worker visibility stay coherent");
