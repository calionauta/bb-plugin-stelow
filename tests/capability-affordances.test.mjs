/**
 * The card page advertises no other plugin.
 *
 * This file used to drive an Agent Graph capability: a status probe over
 * `bb plugin list`, an About row, and a dismissable nudge on every hero with a
 * worker thread. That whole surface is gone by decision — the card does not
 * report on, install, point at, or market another host plugin — so what is
 * guarded here is the absence, asked of the real modules rather than of prose.
 *
 * The wording sweep acceptance criterion 3 describes is an `rg` over
 * components/, server/, lib/, docs/ and FEATURES.md, run by hand and in review;
 * it is deliberately not repeated here. A test that reads source text and
 * asserts regexes against it passes on broken logic and breaks on refactors,
 * which is why the ratchet in tests/source-pins-guard.test.mjs counts those
 * files and only lets the count fall. Everything below is behavioral: real
 * modules, real trees.
 *
 * The failure this file is written against is a silent return: one import, one
 * contract entry, one detail string, and the coupling is back, rendering a
 * banner nobody asked for.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { register } from "node:module";
import { createPlatformHandlers } from "../server/runtime/platform.ts";
import { platformRpcContract } from "../server/platform-rpc-contract.ts";
import { root } from "./helpers/render-component.mjs";

const PLATFORM_DEPS = {
  bb: {},
  pluginDir: "/plugin",
  pluginSkillsDir: "/plugin/skills",
  buildInfo: { version: "0.0.0", builtAt: null },
  readPinnedStelowVersion: () => null,
  refreshPluginUpdate: async () => {},
  getPluginUpdate: () => ({
    outcome: "current", installed: null, installedDisplay: null, candidate: null,
    candidateDisplay: null, detail: null, checkedAt: null,
  }),
  getGithubRelease: () => null,
  resolveLocalBin: (name) => `/bin/${name}`,
  homeDir: "/home/test",
  localBinDir: "/home/test/bin",
  preview: { view: async () => null, start: async () => null, stop: async () => null, share: async () => null },
};

/**
 * The wording of the removed coupling, including the two shapes a reworded
 * nudge would take: selling the graph as "doing live" and sending the reader to
 * About to enable it. Either alone is the same promise this card retired.
 */
const COUPLING = /agent[-\s_]?graph|graph[-\s_]?nudge|live node graph|doing live|open about/i;

test("the removed modules stay removed", () => {
  // An unwired module is not harmless: it is the branch someone rebuilds the
  // nudge from. The capability factory, the About panel and the card nudge are
  // deleted — and a file that no longer exists cannot be imported back without
  // typecheck failing, which is the other half of this guard.
  for (const gone of [
    "server/runtime/agent-graph-capability.ts",
    "components/settings/capability-panel.tsx",
    "components/graph/agent-graph-action.tsx",
  ]) {
    assert.equal(existsSync(join(root, gone)), false, `${gone} is still in the tree`);
  }
});

test("the public RPC surface carries no status for the plugin", () => {
  // The contract is what a panel reads and what the host validates. An entry
  // here is a dedicated RPC for a capability this plugin does not have.
  assert.equal("agentGraphStatus" in platformRpcContract, false, "the contract publishes no such method");
  const contracted = Object.keys(platformRpcContract).filter((method) => COUPLING.test(method));
  assert.deepEqual(contracted, [], "no contracted method is named after the capability");

  const handlers = Object.keys(createPlatformHandlers(PLATFORM_DEPS));
  assert.deepEqual(handlers.filter((method) => COUPLING.test(method)), [], "no platform handler answers it");
  assert.ok(handlers.includes("workflowDependencyStatus"), "the handlers beside it are still wired");
});

// The hero is rendered, not grepped: what it says to a reader is a fact about
// the tree, and the card that carried the nudge is the same one that carries
// "Open thread".
const threadVisits = [];
globalThis.__bbPluginRuntime = {
  pluginSdkApp: {
    useRpc: () => ({ call: async () => ({}) }),
    useBbNavigate: () => ({
      toThread: (threadId) => threadVisits.push(threadId),
      toPluginPanel: () => {},
    }),
  },
};
register(pathToFileURL(new URL("./register-tsx.mjs", import.meta.url).pathname), import.meta.url);
await import("./dom-setup.mjs");
const { createElement: h } = await import("react");
const { render, screen, fireEvent, act, cleanup } = await import("@testing-library/react");
const { DetailHeroActions } = await import("../components/detail/detail-hero-actions.tsx");

test("every hero shape keeps exactly one thread opener and nothing else", async () => {
  // The live-graph button that used to sit here duplicated Open thread's
  // destination under a misleading label, because no cross-plugin thread-panel
  // seam exists. One opener per shape is the rule that replaced it, and the
  // nudge that followed is gone with it — a card with nothing to offer says
  // nothing.
  for (const heroKind of ["working", "error", "decision", "paused"]) {
    threadVisits.length = 0;
    render(h(DetailHeroActions, {
      card: { activity: "running", status: "in-progress", workerThreadId: "thr_1", lastError: null },
      heroKind,
      pending: false,
      preset: { stale: false, providerId: null, modelId: null },
      state: { starting: false, retrying: false, restarting: false },
      continuation: "Continue the same worker",
      onStart: async () => {},
      onRetry: async () => {},
      onRestart: () => {},
    }));
    await act(async () => {});
    const openers = screen.getAllByRole("button", { name: /Open thread/ });
    assert.equal(openers.length, 1, `${heroKind} offers exactly one thread opener`);
    fireEvent.click(openers[0]);
    assert.deepEqual(threadVisits, ["thr_1"], `${heroKind} opens the card's own worker thread`);
    assert.deepEqual(screen.queryAllByRole("button", { name: /about/i }), [], `${heroKind} sends nobody to About`);
    assert.doesNotMatch(document.body.textContent, COUPLING, `${heroKind} advertises no other plugin`);
    cleanup();
  }
});

console.log("capability affordances test ok: no other-plugin surface on the card, in the contract, or in the handler set");
