import assert from "node:assert/strict";
import {
  exploreResultArtifact,
  exploreResultThreadPrompt,
  exploreThreadProjectId,
} from "../lib/explore-handoff.mjs";

const card = {
  id: "card_x1",
  projectId: "proj_1",
  displayName: "Pricing exploration",
  prompt: "Map the pricing options",
  exploreStage: "scope-mapping",
  workspaceKind: "project",
  workspacePath: "/work/project",
};
const primary = {
  role: "deliverable",
  path: ".stelow/card_x1/explore-scope-map.md",
  display: "Scope map",
  absolutePath: "/work/project/.stelow/card_x1/explore-scope-map.md",
};
const extra = { role: "deliverable", path: ".stelow/card_x1/notes.md", display: "Notes" };
assert.equal(exploreResultArtifact([extra, primary], "scope-mapping"), primary, "stage artifact wins");
assert.equal(exploreResultArtifact([extra], "scope-mapping"), extra, "first deliverable is the fallback");
assert.equal(exploreResultArtifact([null], "scope-mapping"), null, "junk is never a handoff result");

const prompt = exploreResultThreadPrompt({ card, artifact: primary });
assert.match(prompt, /Pricing exploration/, "names the card");
assert.match(prompt, /Map the pricing options/, "carries the request");
assert.match(prompt, /Scope map/, "names the result");
assert.match(prompt, /explore-scope-map\.md/, "links the artifact");
assert.match(prompt, /card_x1/, "links the card");
assert.match(prompt, /technique scope-mapping/, "names the technique");
assert.match(prompt, /\/work\/project/, "names the workspace");
assert.equal(exploreThreadProjectId(card), "proj_1");
assert.equal(exploreThreadProjectId({ ...card, workspaceKind: "exploratory" }), "proj_personal");

console.log("explore handoff tests passed");
