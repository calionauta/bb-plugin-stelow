import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { pathToFileURL } from "node:url";

/**
 * A scope row is the one place its work is read — asserted of the markup.
 *
 * The rule that places a run or a file in a scope is guarded in
 * build-progress-presentation.test.mjs; this file guards the re-composition
 * itself, which nothing else could do: reverting it left every suite that reads
 * these components green, because the changes were deletions of card-level
 * sections and neighbours, and a neighbour cannot see the section that stopped
 * rendering.
 *
 * Two halves, for two different kinds of claim:
 *
 *  - RENDERED (React + happy-dom). `ScopesList` is mounted for real, so "the run
 *    is inside the scope" is asked of the document, not of the source that made
 *    it. This is also where the round-1 deep-link defect is pinned: the runs
 *    arrive AFTER the first render, so a mount-time seed could never see them.
 *  - TOPOLOGY PINS. Which component a section is (`Dialog`, not a
 *    `DisclosureSection`), where a region lives, and which control opens it cannot
 *    be read off a mounted subtree without a whole-card fixture, so those are
 *    source pins — the same register tests/manage-build-contracts.test.mjs uses for
 *    `<BuildProgressSection` < `<StageSection` < `<BuildArtifacts`. Each names the
 *    regression it catches.
 */

// The host surface the real components read: `@get-bb/plugin-sdk/app` snapshots
// these off the runtime at import time, so the stub must exist before the first
// component import (see tests/helpers/plugin-sdk-app-stub.mjs for why the
// boundary is stubbed and the components under test are not).
globalThis.__bbPluginRuntime = {
  pluginSdkApp: {
    useRpc: () => ({ call: async () => ({}) }),
    // A run row renders its detail link through the host's navigate handle.
    // tests/run-failure-rendered.test.mjs records the same boundary for BoardCard:
    // a subtree that reaches an unstubbed host hook is not renderable at all.
    useBbNavigate: () => ({ toThread: () => {}, toPluginPanel: () => {}, toProject: () => {} }),
  },
};
register(pathToFileURL(new URL("./register-tsx.mjs", import.meta.url).pathname), import.meta.url);
await import("./dom-setup.mjs");

const { createElement: h } = await import("react");
const { render, cleanup } = await import("@testing-library/react");
const HOUR = 60 * 60 * 1000;
const T0 = Date.parse("2026-09-26T09:00:00Z");
const iso = (offset) => new Date(T0 + offset).toISOString();

// --- The re-composition itself, rendered ------------------------------------
// The rule above is guarded by its own assertions, but a rule that nothing renders
// is not a card. These render `ScopesList` for real (React + happy-dom) so the
// claim is asked of the markup: a scope row that stops nesting its runs, its files
// or its gap fails here, and so does a run that reappears at card level.
const { ScopesList } = await import("../components/detail/scopes-list.tsx");

const renderScopes = [
  {
    id: "scope-a",
    name: "Handle the retry",
    status: "done",
    tasks: [{ id: "task-1", name: "Add the retry", status: "done" }],
    gap: null,
    source: "spec",
  },
  {
    id: "scope-b",
    name: "Trim the strategy id",
    status: "done",
    gap: "Plan line renders raw strategy ids",
    source: "audit-gap",
    tasks: [],
  },
];
const renderWork = (runsByScope) => ({
  byScope: new Map(runsByScope),
  gapItems: [
    { description: "Plan line renders raw strategy ids", resolution: "escalate", scopeStatus: "done" },
  ],
  runFeed: {
    card: { id: "card_scope_rows", status: "working", stage: "execution", kind: "build" },
    focusRunId: "run-a",
    stoppingRunId: null,
    retryingRunId: null,
    blockingRunId: null,
    onCancel: () => {},
    onRetry: () => {},
  },
  cardWork: true,
  workspaceKind: "local",
  fileEnvironmentId: null,
  onView: () => {},
});
const runA = {
  id: "run-a",
  status: "completed",
  normalizedStatus: "succeeded",
  stage: "execution",
  startedAt: iso(HOUR),
};
const runFeedRows = (runs) => ["scope-a", "scope-b"].map((id) => [id, {
  window: id === "scope-a" ? { id, start: T0, end: T0 + HOUR } : null,
  runs: id === "scope-a" ? runs : [],
  artifacts: id === "scope-a"
    ? [{ path: "lib/retry.ts", display: "lib/retry.ts", absolutePath: null, hostId: null, stage: "execution", role: "code", review: null }]
    : [],
}]);

const scopesRender = render(h(ScopesList, {
  scopes: renderScopes,
  statusTone: () => "",
  statusGlyph: () => "",
  statusLabel: (status) => status,
  work: renderWork(runFeedRows([runA])),
}));
const scopeRowText = (container, name) => [...container.querySelectorAll("details")]
  .find((row) => row.textContent.includes(name))?.textContent ?? "";
const scopeA = scopeRowText(scopesRender.container, "Handle the retry");
assert.match(scopeA, /1 succeeded/, "a scope row nests the run started while it was open (AC1)");
assert.match(scopeA, /lib\/retry\.ts/, "and the file written while it was open (AC1)");
assert.match(scopeA, /Add the retry/, "and its own tasks (AC1)");
const scopeB = scopeRowText(scopesRender.container, "Trim the strategy id");
assert.match(scopeB, /Plan line renders raw strategy ids/, "a rework scope reads the gap it amends (AC1)");
assert.doesNotMatch(scopeA, /Plan line renders raw strategy ids/, "and no other scope claims that gap");
assert.equal(
  scopesRender.container.textContent.split("Execution runs").length - 1,
  1,
  "exactly one run list in the document — a card-level copy of the same runs did not come back",
);
assert.match(
  scopeB,
  /Gaps and rework/,
  "the gaps region lives inside the rework scope that owns it, not on the card (AC2)",
);
assert.equal(
  scopeB.split("Plan line renders raw strategy ids").length - 1,
  1,
  "the scope states the finding it amends once — `Rework for:` plus the registry row said it twice",
);
assert.equal(
  scopesRender.container.textContent.split("Gaps and rework").length - 1,
  1,
  "one gaps region in the document, named by the scope that owns it",
);
const openRow = [...scopesRender.container.querySelectorAll("details")]
  .find((row) => row.textContent.includes("Handle the retry"));
assert.equal(openRow.open, true, "a scope owning the deep-linked run is open on arrival");
const closable = [...scopesRender.container.querySelectorAll("details")]
  .find((row) => row.textContent.includes("Handle the retry"));
closable.dispatchEvent(new window.Event("toggle"));
closable.open = false;
closable.dispatchEvent(new window.Event("toggle"));
assert.equal(
  [...scopesRender.container.querySelectorAll("details")].find((row) => row.textContent.includes("Handle the retry")).open,
  false,
  "and the reader can close it — a derived || forced re-opened it on every render",
);
cleanup();

// The round-1 defect, at the level it actually happened: the runs arrive after
// the first render, so a mount-time seed cannot see them.
const late = render(h(ScopesList, {
  scopes: renderScopes,
  statusTone: () => "",
  statusGlyph: () => "",
  statusLabel: (status) => status,
  work: renderWork(runFeedRows([])),
}));
const reopened = [...late.container.querySelectorAll("details")].find((row) => row.textContent.includes("Handle the retry"));
assert.equal(reopened.open, false, "nothing is open before the runs exist");
late.rerender(h(ScopesList, {
  scopes: renderScopes,
  statusTone: () => "",
  statusGlyph: () => "",
  statusLabel: (status) => status,
  work: renderWork(runFeedRows([runA])),
}));
const arrived = [...late.container.querySelectorAll("details")].find((row) => row.textContent.includes("Handle the retry"));
assert.equal(
  arrived.open,
  true,
  "the scope that owns the deep-linked run opens in the same render the run rows appear",
);
cleanup();

// --- The rest of the shape, as topology -------------------------------------
// These are the claims a rendered assertion cannot reach without a whole card
// fixture: which component a section is, where a region lives, and which control
// opens it. Each names the regression it would catch.
const read = (relative) => readFileSync(new URL(`../${relative}`, import.meta.url), "utf8");
const scopeList = read("components/detail/scopes-list.tsx");
const scopeWorkSource = read("components/detail/scope-work.tsx");
const buildProgressSource = read("components/detail/build-progress.tsx");
const stageSource = read("components/detail/stage-section.tsx");
const progressSource = read("components/detail/build-detail-progress.tsx");

assert.match(scopeList, /<ScopeRow/, "the scope list still renders one row per scope");
assert.match(scopeWorkSource, /<ExecutionRunsSection/, "AC1: the runs are nested in the scope, not in a card section");
assert.match(scopeWorkSource, /<ScopeGaps/, "AC2: the gap is read inside the rework scope");
assert.doesNotMatch(
  buildProgressSource,
  /<ScopeGaps/,
  "AC2 regression: a card-level gaps section coming back to the progress body",
);
assert.doesNotMatch(
  stageSource,
  /Stage reference[\s\S]{0,80}DisclosureSection/,
  "AC3 regression: the stage reference reverting from Dialog to a section",
);
assert.match(stageSource, /<Dialog/, "AC3: the stage reference opens in a dialog");
assert.match(stageSource, /<UnscopedRuns/, "AC4: runs in no scope still have a home in the stage section");
assert.match(stageSource, /<StageTimeline/, "AC5: the timeline is the section's own reading");
assert.equal(
  (stageSource.match(/scopes\.map\(/g) ?? []).length,
  0,
  "AC5 regression: a scope index leaking back into the stage section (the seventeen rows the ticket removed)",
);
assert.match(progressSource, /defaultOpen=/, "the progress disclosure's open default is stated once");
assert.match(
  progressSource,
  /view\.focusRunId !== null/,
  "a run deep link opens the progress disclosure that now contains the run rows",
);

// --- The card-level line still names what no scope row can (findings 3 and 5) ---
const { CardGaps } = await import("../components/detail/progress/build-gaps.tsx");
const gapsLine = render(h(CardGaps, {
  summary: {
    matched: true,
    total: 3,
    fixed: 1,
    escalated: 1,
    unscoped: 1,
    pendingScopes: 0,
    done: false,
    rounds: 1,
    reviews: 2,
    leadMs: 60000,
    cycleMs: 120000,
    items: [
      { description: "Plan line renders raw strategy ids", resolution: "escalate", scopeStatus: null },
      { description: "Retry constant kept for the migration", resolution: "documented", scopeStatus: null },
      { description: "Retry loop had no backoff", resolution: "fixed", scopeStatus: null },
    ],
  },
}));
const gapsText = gapsLine.container.textContent;
assert.match(
  gapsText,
  /No rework scope yet: “Plan line renders raw strategy ids”/,
  "the escalated finding no rework scope answers is named, not just counted (AC2)",
);
assert.match(
  gapsText,
  /Documented, not fixed: “Retry constant kept for the migration”/,
  "a documented finding never gets a rework scope, so its sentence lives here too",
);
assert.doesNotMatch(
  gapsText,
  /Done waits on 1 escalated gap/,
  "the named finding is not stated a second time as a count — the cause is what survives",
);
assert.match(gapsText, /loops back/, "and the cause the count sentence carried is still printed");
cleanup();

// Severity, not registry order, decides what survives the two-item cut: the
// escalated gap is the one item a reader has to act on, so it is never the one
// reduced to `+N more`.
const orderedLine = render(h(CardGaps, {
  summary: {
    matched: true,
    total: 3,
    fixed: 0,
    escalated: 1,
    unscoped: 1,
    pendingScopes: 0,
    done: false,
    rounds: [],
    reviews: [],
    leadMs: null,
    cycleMs: null,
    items: [
      { description: "Retry constant kept for the migration", resolution: "documented", scopeStatus: null },
      { description: "Retry loop had no backoff", resolution: "unknown", scopeStatus: null },
      { description: "Plan line renders raw strategy ids", resolution: "escalate", scopeStatus: null },
    ],
  },
}));
const orderedText = orderedLine.container.textContent;
assert.match(
  orderedText,
  /No rework scope yet: “Plan line renders raw strategy ids”/,
  "the escalated finding is named even when registry order puts it last",
);
assert.match(orderedText, /\+1 more/, "and a documented one is what the cut drops");
cleanup();

console.log("scope row nesting test ok: runs, files and gaps render inside the scope that owns them");
