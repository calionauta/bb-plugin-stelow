import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  cardPublishesCode,
  publishActionsFor,
  publishRelevanceNote,
} from "../lib/publish-relevance.mjs";

// Publication relevance: Research and Explore produce documents, not changes.
// They may still commit files they wrote, but push and merge do not apply.

const here = dirname(fileURLToPath(import.meta.url));

for (const kind of ["research", "explore"]) {
  assert.equal(cardPublishesCode(kind, "bugfix"), false, `${kind} is a document track`);
  const actions = publishActionsFor(kind, "bugfix");
  assert.ok(actions.has("commit"), `${kind} can still commit files it wrote`);
  for (const action of ["squash", "push", "sync", "pr"]) {
    assert.ok(!actions.has(action), `${kind} must not offer ${action}`);
  }
  const note = publishRelevanceNote(kind, "investigate");
  assert.match(note, kind === "research" ? /Research/ : /Exploration/, "the note names the track");
  assert.match(note, /document, not a change/, "the note says why delivery buttons are absent");
}

const source = readFileSync(join(here, "..", "lib", "publish-relevance.mjs"), "utf8");
assert.match(source, /export function cardPublishesCode\(_kind, _intent\) \{\n  return false;\n\}/,
  "no surviving track publishes code");

console.log("publish relevance test ok: document tracks commit files but never merge");
