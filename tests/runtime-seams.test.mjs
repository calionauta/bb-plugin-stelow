import assert from "node:assert/strict";
import { stripMessageDirectives } from "../server/runtime/message-text.ts";
import { recoveryNudge } from "../server/runtime/card-copy.ts";
import { fileTimestamp, join as joinPath, projectRoot } from "../server/runtime/root-paths.ts";

assert.equal(stripMessageDirectives("done ::stelow-artifact{path: audit.md} — finished"), "done — finished");
assert.equal(stripMessageDirectives("kept ::a{1} ::b{2} spaced"), "kept spaced");
assert.equal(stripMessageDirectives(null), "", "missing output is empty text");
assert.match(recoveryNudge({ kind: "research" }, "check"), /research-index\.md/);
assert.match(recoveryNudge({ kind: "explore" }, "x"), /bb stelow ask/);
assert.equal(joinPath("/w/", "/docs/a.md"), "/w/docs/a.md");
assert.equal(fileTimestamp({ modifiedAtMs: 0 }, "unknown"), "unknown");
assert.equal(fileTimestamp({ modifiedAtMs: 1_700_000_000_000 }, "unknown"), new Date(1_700_000_000_000).toISOString());
assert.equal(await projectRoot({ sdk: { projects: { get: async () => ({ sources: [{ isDefault: true, path: "/p" }] }) } } }, "p1"), "/p");
assert.equal(await projectRoot({ sdk: { projects: { get: async () => { throw new Error("gone"); } } } }, "p1"), null);
console.log("runtime seams ok: text directives, recovery copy, root paths");
