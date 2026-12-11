import assert from "node:assert/strict";
import { resolveCardMove } from "../lib/card-move.mjs";

// Lightweight tracks (research + explore): columns map to statuses, build
// phases refuse.
for (const kind of ["research", "explore"]) {
  assert.deepEqual(resolveCardMove(kind, "inbox"), { ok: true, move: { type: "status", status: "pending" } }, `${kind}: inbox -> pending`);
  assert.deepEqual(resolveCardMove(kind, "doing"), { ok: true, move: { type: "status", status: "in-progress" } }, `${kind}: doing -> in-progress`);
  assert.deepEqual(resolveCardMove(kind, "done"), { ok: true, move: { type: "status", status: "completed" } }, `${kind}: done -> completed`);
  assert.deepEqual(resolveCardMove(kind, "archived"), { ok: true, move: { type: "status", status: "archived" } }, `${kind}: archived passes through`);
  for (const phase of ["analysis", "planning", "execution", "review", "completed"]) {
    const refused = resolveCardMove(kind, phase);
    assert.equal(refused.ok, false, `${kind} refuses ${phase}`);
    assert.match(refused.error, /Bucket, Doing, Done/, `${kind} refusal names the exit (${phase})`);
  }
}

// Build is no longer a track, so every one of its columns is an unknown column
// rather than a second move language. A historic `build` row is read as
// research by `normalizeKind` and moves through the lightweight catalog above;
// asked about directly, the build kind is refused everywhere.
for (const column of ["analysis", "planning", "execution", "review", "completed", "inbox", "doing", "done", "archived"]) {
  const refused = resolveCardMove("build", column);
  assert.equal(refused.ok, false, `build refuses ${column}`);
  assert.match(refused.error, /Unknown board column/, `build refusal names the cause (${column})`);
}

console.log("card move ok: lightweight columns, build refused everywhere");
