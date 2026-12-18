import assert from "node:assert/strict";
import { CONTRAST_ARTIFACT } from "../lib/contrast-artifact.mjs";
import {
  STATE_DIR_FILES,
  STATE_DIR_SUBDIRS,
  stateDirFileEntries,
  stateDirSubdirEntries,
} from "../lib/state-dir-files.mjs";

assert.deepEqual(
  STATE_DIR_FILES,
  [
    { name: "state.md", label: "state", conditional: false },
    { name: CONTRAST_ARTIFACT, label: "contrast-matrix", conditional: true },
  ],
  "the registry names exactly the files active tracks write",
);
assert.deepEqual(STATE_DIR_SUBDIRS, ["context", "rounds"]);
assert.deepEqual(stateDirFileEntries(null, () => true), [], "no state dir, no named paths");
assert.deepEqual(stateDirSubdirEntries(null), [], "no state dir, no layout claim");
assert.deepEqual(
  stateDirFileEntries("/sd/", () => true).map((entry) => entry.path),
  stateDirFileEntries("/sd", () => true).map((entry) => entry.path),
  "a trailing slash is not a different directory",
);
const entries = stateDirFileEntries("/sd", () => false);
assert.equal(entries.find((entry) => entry.label === "state").missing, true);
assert.equal(entries.find((entry) => entry.label === "contrast-matrix").missing, false, "conditional file carries no missing verdict");
console.log("state dir files test ok: registry names active files and no invented paths");
