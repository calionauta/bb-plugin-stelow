// The refusal sentence and the predicate that recognises it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isOwnershipRefusal, OWNERSHIP_UNVERIFIED } from "../lib/ownership-refusal.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

assert.equal(isOwnershipRefusal(OWNERSHIP_UNVERIFIED), true, "the sentence recognises itself");
for (const notIt of [
  null, undefined, "",
  "Provider error 400 from the model endpoint.",
  "The worker thread did not accept the message.",
  "Build completion is blocked because the state records disagree (Workflow state ownership cannot be verified).",
  "  Workflow state ownership cannot be verified: indented copy.",
]) {
  assert.equal(isOwnershipRefusal(notIt), false, `not an ownership refusal: ${JSON.stringify(notIt)}`);
}

const refusalSources = [
  ["server/runtime/workflow-state.ts", "the requireOwnedState card-worker guard"],
  ["server/runtime/worker-respawn-preparation.ts", "the Restart-worker path"],
];
for (const [file, role] of refusalSources) {
  const source = readFileSync(join(root, file), "utf8");
  assert.match(source, /OWNERSHIP_UNVERIFIED/, `${file} (${role}) reads the shared sentence`);
  const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  assert.doesNotMatch(code, /"(?:[^"\\]|\\.)*(?:cannot be verified|owns this card)(?:[^"\\]|\\.)*"/i,
    `${file} (${role}) re-spells the refusal inline`);
}
console.log("ownership refusal ok: one sentence and one predicate per remaining server surface");
