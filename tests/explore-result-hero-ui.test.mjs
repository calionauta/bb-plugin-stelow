import assert from "node:assert/strict";
import { createElement as h } from "react";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";

/**
 * The result is contextual to the hero that offers its handoff.
 *
 * The complaint this pins: "Open result in new thread…" sat in the status hero
 * while the result itself was only reachable in the Artifacts section far
 * below, so the card asked the reader to hand off a result they had no way to
 * open from where the button was. The hero now names the result and offers its
 * viewer control first, the handoff comes after it, and reading the result is
 * the one primary action on the finished card.
 *
 * Rendered, not grepped: the assertions are the accessible names, their order
 * in the DOM, and the viewer file the click actually sets.
 */
globalThis.__bbPluginRuntime = {
  pluginSdkApp: {
    useRpc: () => ({ call: async () => ({}) }),
    useRealtime: () => ({ on: () => () => {} }),
    useRealtimeConnectionState: () => "connected",
    useBbNavigate: () => () => {},
    useBbContext: () => ({}),
    useSettings: () => ({}),
    experimental_useAppPanel: () => null,
    experimental_useFixedTabTarget: () => null,
    useComposer: () => null,
    useComposerView: () => null,
    experimental_useSidebarThreads: () => [],
    experimental_useSidebarThreadActions: () => ({}),
    Markdown: ({ content }) => content,
  },
};

const { ExploreDetailContent } = await import("../components/detail/explore-detail-content.tsx");

const RESULT_PATH = ".stelow/card_1/explore-scope-map.md";
const RESULT_ABSOLUTE = `/work/${RESULT_PATH}`;
const resultArtifact = {
  stage: "scope-mapping",
  kind: "document",
  path: RESULT_PATH,
  display: "Scope Map",
  generatedAt: "2026-12-17T10:00:00.000Z",
  absolutePath: RESULT_ABSOLUTE,
  hostId: "host_1",
};
const earlierArtifact = {
  ...resultArtifact,
  path: ".stelow/card_1/notes.md",
  display: "Notes",
  absolutePath: "/work/.stelow/card_1/notes.md",
};

const card = {
  id: "card_1",
  status: "completed",
  activity: "idle",
  prompt: "Map the scope",
  workerThreadId: "thr_1",
  workspaceKind: "project",
  workspacePath: "/work",
  exploreStage: "scope-mapping",
  displayName: "Scope Map",
  kind: "explore",
  stage: "explore",
  intent: "feature",
  projectId: "proj_1",
  needsAttention: false,
  hasPendingReview: false,
};

function detailFor(artifacts) {
  return {
    card: { acceptanceLine: null, presetProviderId: null, presetModelId: null, presetName: null, environmentLabel: null },
    artifacts,
    pendingQuestions: [],
    expiredQuestions: [],
    comments: [],
    fileEnvironmentId: "env_1",
    workerHistory: [],
  };
}

function renderExplore(artifacts, { onOpenResult = () => {} } = {}) {
  const viewed = [];
  const opened = [];
  const state = {
    inboxEventRef: { current: null },
    viewerFile: null,
    setViewerFile: (file) => viewed.push(file),
    comment: "",
    setComment: () => {},
    submitComment: async () => {},
    setRestartWorkerOpen: () => {},
    setPresetDialogOpen: () => {},
    actions: { starting: false, retrying: false, restarting: false, repairing: false, start: () => {}, doRetry: () => {}, doQualityRepair: () => {} },
  };
  render(h(ExploreDetailContent, {
    inboxEventId: null,
    inboxEvent: null,
    card,
    detail: detailFor(artifacts),
    stageLabel: "Scope Mapping",
    state,
    onChanged: () => {},
    onOpenResult: () => { opened.push(artifacts); onOpenResult(); },
  }));
  return { viewed, opened };
}

// Positive: the deliverable (not the earlier file) is named and viewable in the
// hero, and it comes before the handoff that sends it to a thread.
const positive = renderExplore([earlierArtifact, resultArtifact]);
const hero = within(screen.getByRole("region", { name: "Exploration status" }));
const viewResult = hero.getByRole("button", { name: "View result: Scope Map" });
const handoff = hero.getByRole("button", { name: /Open result in new thread/ });
assert.ok(
  (viewResult.compareDocumentPosition(handoff) & 4) !== 0,
  "the affordance to read the result comes before the action that hands it to a thread",
);
fireEvent.click(viewResult);
assert.deepEqual(positive.viewed.at(-1), {
  display: "Scope Map",
  path: RESULT_ABSOLUTE,
  target: { kind: "host", hostId: "host_1", path: RESULT_ABSOLUTE },
  mode: undefined,
  optionLabel: undefined,
}, "View result opens the complete stage deliverable in the artifact viewer");
const openThread = hero.getByRole("button", { name: /Open thread/ });
const classes = (button) => button.className.split(/\s+/);
for (const [label, button] of [["View result", viewResult], ["thread handoff", handoff], ["Open thread", openThread]]) {
  assert.ok(classes(button).includes("min-h-11"), `${label} meets the 44px touch-target floor`);
}
assert.ok(classes(viewResult).includes("bg-foreground"), "reading the result is the primary action on a finished card");
assert.ok(!classes(handoff).includes("bg-foreground"), "the thread handoff stays secondary to reading the result");
fireEvent.click(handoff);
assert.equal(positive.opened.length, 1, "the handoff still opens the result thread");
cleanup();

// Control: without a result artifact neither control appears, even when a
// handoff callback was passed — there is nothing to view or carry.
renderExplore([], { onOpenResult: () => { throw new Error("handoff offered without a result"); } });
assert.equal(screen.queryByRole("button", { name: /View result/ }), null, "no result means no viewer control");
assert.equal(screen.queryByRole("button", { name: /Open result in new thread/ }), null, "no result means no handoff");
cleanup();

console.log("explore result hero ui: ok");
