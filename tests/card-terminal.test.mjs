import assert from "node:assert/strict";
import { WORK_SETTLED_CARD_STATUSES, isWorkSettledCardStatus, errorNeedsAttention } from "../lib/card-terminal.mjs";

assert.deepEqual([...WORK_SETTLED_CARD_STATUSES].sort(), ["archived", "blocked", "completed"]);
for (const status of ["completed", "archived", "blocked"]) {
  assert.equal(isWorkSettledCardStatus(status), true, `${status} is terminal`);
}
for (const status of ["draft", "pending", "in-progress", "done", "skipped", "escalated", "failed", null, undefined, 42]) {
  assert.equal(isWorkSettledCardStatus(status), false, `${String(status)} is live`);
}

for (const status of ["completed", "archived", "blocked"]) {
  assert.equal(errorNeedsAttention(status, "boom", "idle"), false, `${status} with a stale error asks for nothing`);
  assert.equal(errorNeedsAttention(status, null, "error"), false, `${status} in error activity asks for nothing`);
}
assert.equal(errorNeedsAttention("in-progress", "boom", "idle"), true, "a live card with a last_error needs attention");
assert.equal(errorNeedsAttention("in-progress", null, "error"), true, "a live card in error activity needs attention");
assert.equal(errorNeedsAttention("in-progress", null, "idle"), false, "a clean live card asks for nothing");
assert.equal(errorNeedsAttention("in-progress", "", "idle"), false, "an empty error is not an error");
assert.equal(errorNeedsAttention(null, "boom", "idle"), true, "an unknown status counts as live, never silently muted");

console.log("card-terminal: ok");
