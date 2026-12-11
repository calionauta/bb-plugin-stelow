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

// Pause is gone with the Build board. It was a Build-only door — every other
// track refuses it (`pauseRefusal(card, { lightweight: true })`: "Pause applies
// to Build cards, which keep a stage to return to") — so with no pausable kind
// left the policy offers no Pause anywhere. The assertions below pin that
// absence, because a reintroduced `showPause` with no track to serve is an
// offer that can only produce a refusal.
assert.deepEqual(
  workerActionPolicy({ kind: "research", status: "in-progress", activity: "running", workerThreadId: "thr_1" }),
  {
    archived: false, hasActiveWorker: true, showPresetControls: true,
    showRestartFresh: false,
    showArchive: true, showDelete: false,
    showRestore: false, showDiscard: true,
  },
  "a running card offers lifecycle actions and no Pause",
);
assert.equal(isPausedCard({ status: "paused" }), true, "paused status is still recognised, for the resume path");
assert.equal(isPausedCard({ status: "in-progress" }), false, "a working card is not paused");
for (const kind of ["research", "explore", undefined]) {
  assert.equal(
    "showPause" in workerActionPolicy({ kind, status: "in-progress", activity: "running", workerThreadId: "thr_1" }),
    false,
    `${kind ?? "an unknown kind"} is never offered a Pause, because no kind has a stage to return to`,
  );
}
assert.equal(workerActionPolicy({ status: "in-progress", activity: "error" }).showRestartFresh, true, "worker error can recover");
assert.equal(workerActionPolicy({ status: "in-progress", activity: "idle" }, true).showRestartFresh, true, "attention-needed idle worker can recover");
assert.equal(workerActionPolicy({ status: "completed", activity: "idle" }).showRestartFresh, false, "completed card is not a recovery case");
assert.equal(isArchivedCard({ status: "archived" }), true, "archived status is terminal");
assert.equal(isArchivedCard({ status: "completed" }), false, "completed is not archived");
assert.deepEqual(
  workerActionPolicy({ status: "archived", activity: "error" }, true),
  {
    archived: true, hasActiveWorker: false, showPresetControls: false,
    showRestartFresh: false,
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
