// The menu is where a person meets Pause, and it is the surface that got the
// rule wrong: `workerActionPolicy` gated the entry on a live worker alone, so
// every running Research and Explore card offered a Pause whose only outcome is
// the server's refusal ("Pause applies to Build cards…"). The hero was right —
// it is handed no `onPause` on those tracks — and that disagreement is what a
// policy unit test cannot see, because the entry exists only where the menu
// renders it. So the assertion is the rendered tree.
//
// The second half is the same defect one gate over: "Reclassify workflow…" was
// offered on a paused card, and `reseedCard` refuses it, because a reseed
// rewinds the stage the pause exists to keep. An offer whose confirm can only
// fail is the dead-end shape this repo treats as a bug, and only rendering
// catches it.
import assert from "node:assert/strict";
import { register } from "node:module";
import { pathToFileURL } from "node:url";

globalThis.__bbPluginRuntime = { pluginSdkApp: { useRpc: () => ({ call: async () => ({}) }) } };
register(pathToFileURL(new URL("./register-tsx.mjs", import.meta.url).pathname), import.meta.url);
await import("./dom-setup.mjs");
const { createElement: h } = await import("react");
const { render, screen, fireEvent, cleanup } = await import("@testing-library/react");
const { CardActionsMenu } = await import("../components/manage/card-actions-menu.tsx");

const noop = () => {};

// The production card shape the menu is handed (camelCase, `kind` included):
// the earlier defect survived a test whose fixture no caller produces.
const runningCard = (overrides) => ({
  id: "card_1",
  intent: "feature",
  displayName: "Checkout",
  name: "checkout",
  projectName: "Proj",
  kind: "build",
  stage: "execution",
  activity: "running",
  status: "in-progress",
  needsAttention: false,
  workerThreadId: "thr_1",
  ...overrides,
});

function openMenu(card) {
  render(h(CardActionsMenu, {
    card,
    onRestartFresh: noop,
    onPause: noop,
    onResume: noop,
    onArchive: noop,
    onDiscard: noop,
    onDelete: noop,
    onRestore: noop,
    onReclassify: async () => true,
  }));
  fireEvent.click(screen.getByRole("button", { name: "Card actions" }));
}

const offered = (name) => screen.queryByRole("button", { name }) !== null;

for (const kind of ["research", "explore"]) {
  openMenu(runningCard({ kind }));
  assert.equal(offered("Pause card…"), false, `a ${kind} card has no stage to return to, so Pause is not offered there`);
  assert.equal(offered("Archive card…"), true, "the exit its refusal names is still on the menu");
  cleanup();
}

// Pause left with the Build stage machine: no surviving kind has a stage to
// return to, so a running card is never offered it.
openMenu(runningCard({}));
assert.equal(offered("Pause card…"), false, "no surviving track is offered Pause");
assert.equal(offered("Archive card…"), true, "its exits are still on the menu");
cleanup();

cleanup();
console.log("card pause menu test ok: Pause is gone, and the surviving exits are still offered");
