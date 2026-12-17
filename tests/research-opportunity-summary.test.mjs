import assert from "node:assert/strict";
import { researchOpportunityHint } from "../lib/research-opportunity-summary.mjs";
import { opportunityThreadProjectId, opportunityThreadPrompt } from "../lib/research-opportunity-handoff.mjs";

assert.equal(researchOpportunityHint(4, 4), "4 opportunities available", "all opportunities are available");
assert.equal(researchOpportunityHint(1, 1), "1 opportunity available", "singular opportunity");
assert.equal(researchOpportunityHint(3, 4), "3 opportunities available · 1 opportunity already used", "mixed handoff state");
assert.equal(researchOpportunityHint(0, 4), "4 opportunities already used", "all opportunities handed off");
assert.equal(researchOpportunityHint(0, 0), "no opportunities yet", "empty index");
assert.equal(researchOpportunityHint(-1, 2), "2 opportunities already used", "invalid available count is safe");

const card = { id: "card_r1", projectId: "proj_1", displayName: "Pricing research", workspaceKind: "project" };
const opportunity = {
  id: "opp_marketplace",
  title: "Second marketplace launch — demand is thin",
  checked: false,
  group: "Business models",
};
const prompt = opportunityThreadPrompt({ card, opportunity, indexPath: "/w/research-index.md" });
assert.match(prompt, /Pricing research/, "the draft names the source research card");
assert.match(prompt, /Second marketplace launch — demand is thin/, "the draft carries the full opportunity title");
assert.match(prompt, /Why: demand is thin/, "the draft carries the evidence line");
assert.match(prompt, /card_r1/, "the draft links back to the card");
assert.match(prompt, /\/w\/research-index\.md/, "the draft links back to the research index");
assert.equal(opportunityThreadProjectId(card), "proj_1", "project research opens in its project");
assert.equal(
  opportunityThreadProjectId({ ...card, workspaceKind: "exploratory" }),
  "proj_personal",
  "exploratory research opens in the personal project",
);

console.log("research opportunity summary tests passed");
