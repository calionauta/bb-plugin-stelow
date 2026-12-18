import assert from "node:assert/strict";
import {
  isArchivedCard,
  stripArchivedResuscitation,
  stripResuscitations,
  workerActionPolicy,
  workerSectionPolicy,
} from "../lib/worker-action-policy.mjs";

// Pause is gone with the Build board, so the policy offers no Pause anywhere.
assert.deepEqual(
  workerActionPolicy({ kind: "research", status: "in-progress", activity: "running", workerThreadId: "thr_1" }),
  {
    archived: false, hasActiveWorker: true, showPresetControls: true,
    showArchive: true, showDelete: false,
    showRestore: false,
  },
  "a running card offers lifecycle actions and no Pause",
);
for (const kind of ["research", "explore", undefined]) {
  assert.equal(
    "showPause" in workerActionPolicy({ kind, status: "in-progress", activity: "running", workerThreadId: "thr_1" }),
    false,
    `${kind ?? "an unknown kind"} is never offered a Pause, because no kind has a stage to return to`,
  );
}
assert.equal(isArchivedCard({ status: "archived" }), true, "archived status is terminal");
assert.equal(isArchivedCard({ status: "completed" }), false, "completed is not archived");
assert.deepEqual(
  workerActionPolicy({ status: "archived", activity: "error" }, true),
  {
    archived: true, hasActiveWorker: false, showPresetControls: false,
    showArchive: false, showDelete: true,
    showRestore: true,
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

assert.deepEqual(
  stripResuscitations("archived", { status: "completed", activity: "idle" }),
  { activity: "idle" },
  "the combined rule keeps the archived behaviour that preceded it",
);

console.log("worker action policy test ok: lifecycle actions and Worker visibility stay coherent");
