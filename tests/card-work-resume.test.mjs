import assert from "node:assert/strict";
import { statusForNewCardWork } from "../lib/card-work-resume.mjs";

assert.deepEqual(
  statusForNewCardWork({ status: "completed" }),
  { status: "in-progress", reopened: true },
  "a completed card reopens for new work",
);
for (const status of ["draft", "pending", "in-progress", "paused", "archived"]) {
  assert.deepEqual(
    statusForNewCardWork({ status }),
    { status, reopened: false },
    `${status} keeps its status when new work arrives`,
  );
}

console.log("card work resume test ok: completed reopens, others keep their status");
