import assert from "node:assert/strict";
import { register } from "node:module";
import { pathToFileURL } from "node:url";
import { gapSummaryPresentation, qualitySealPresentation, summarizeScopeProgress } from "../lib/build-progress-presentation.mjs";
import { ownerOf, scopeGapItems, scopeSpine, scopeWindows } from "../lib/stage-summary.mjs";

// The seal's host seam, stubbed before the SDK module is imported: it reads
// `globalThis.__bbPluginRuntime` at import time, so the stub has to exist first.
let sealAnswer = () => Promise.resolve({ status: "verified" });
globalThis.__bbPluginRuntime = {
  pluginSdkApp: {
    useRpc: () => ({ call: (name, payload) => sealAnswer(name, payload) }),
  },
};
register(pathToFileURL(new URL("./register-tsx.mjs", import.meta.url).pathname), import.meta.url);
await import("./dom-setup.mjs");

const scopes = [
  { name: "Finished", status: "done", tasks: [{ name: "Task done", status: "completed" }] },
  { name: "Doing", status: "in-progress", tasks: [{ name: "Task doing", status: "in-progress" }] },
  { name: "Waiting", status: "pending", tasks: [] },
  { name: "Blocked", status: "blocked", tasks: [] },
  { name: "Failed", status: "failed", tasks: [] },
  { name: "Escalated", status: "escalated", tasks: [] },
  { name: "Skipped", status: "skipped", tasks: [] },
];
const progress = summarizeScopeProgress(scopes);
assert.deepEqual(progress.scopes, { done: 1, total: 7, percent: 14 }, "only terminal-good scopes count as complete");
assert.deepEqual(progress.tasks, { done: 1, total: 2, percent: 50 }, "task completion uses the same terminal-good contract");
assert.deepEqual(progress.blockedNames, ["Blocked", "Failed", "Escalated"], "all actionable blocked states surface without suppressing doing work");
assert.deepEqual(progress.doingNames, ["Doing"], "a task inside a doing scope is not listed twice");
assert.equal(progress.doingCount, progress.doingNames.length, "the overflow count matches visible doing work after nested tasks are deduplicated");
assert.equal(progress.allComplete, false, "skipped and pending scopes do not claim completion");
assert.deepEqual(summarizeScopeProgress([]), {
  scopes: { done: 0, total: 0, percent: 0 },
  tasks: { done: 0, total: 0, percent: 0 },
  doingNames: [], doingCount: 0, blockedNames: [], allComplete: false,
}, "empty work has no progress and never claims completion");
assert.equal(summarizeScopeProgress([{ name: "Done", status: "completed", tasks: [] }]).allComplete, true, "nonempty terminal-good work completes");

const combined = gapSummaryPresentation({ matched: true, escalated: 2, unscoped: 1, pendingScopes: 2, done: false });
assert.equal(combined.blocked, true, "unscoped and open rework scopes both block unfinished done state");
assert.match(combined.waitCopy, /Done waits on 1 escalated gap without a rework scope/, "missing rework scope names the actionable loop");
assert.match(combined.waitCopy, /2 rework scopes still open/, "open rework scopes remain visible beside the missing-scope warning");
assert.deepEqual(
  gapSummaryPresentation({ matched: true, escalated: 1, unscoped: 0, pendingScopes: 1, done: false }),
  { blocked: true, waitCopy: "1 rework scope still open.", resolvedCopy: null },
  "an open rework scope blocks Done independently of a missing rework scope",
);
assert.equal(gapSummaryPresentation({ matched: true, escalated: 1, unscoped: 1, pendingScopes: 0, done: true }).waitCopy, null, "terminal cards suppress the live blocker warning");
assert.deepEqual(
  gapSummaryPresentation({ matched: true, escalated: 1, unscoped: 0, pendingScopes: 0, done: false }),
  { blocked: false, waitCopy: null, resolvedCopy: "Every escalation links a finished rework scope." },
  "a resolved escalation reads as history, not a live blocker",
);
assert.equal(gapSummaryPresentation({ matched: false, escalated: 0, unscoped: 0, pendingScopes: 0, done: false }), null, "unmatched gaps stay absent before the first critique");

assert.deepEqual(
  ["verified", "hypothesis-only", "needs-revision", "load-failed", "unknown"].map((status) => qualitySealPresentation({ status }, "file.ts").text),
  ["verified", "hypothesis", "needs work", "unavailable", "unverified"],
  "quality keeps loading distinct from every live and unknown verdict",
);
assert.equal(qualitySealPresentation(null, "file.ts").text, "quality…", "quality starts in an honest loading state");
assert.equal(
  qualitySealPresentation({ status: "needs-revision", failures: ["No test", "No evidence"], label: "Seal" }, "file.ts").title,
  "Seal: No test; No evidence",
  "quality failures remain inspectable in the control title",
);

// The quality seal's request lifecycle, rendered rather than read: the
// component is mounted against a stubbed host, so a rejected `qualitySeal`
// request has to leave the loading state and land on the unavailable verdict
// for the assertion to pass. A source pin could not tell a live `.catch` from
// one sitting in a dead branch.
const { createElement: h } = await import("react");
const { render, cleanup, waitFor } = await import("@testing-library/react");
const { StelowQualityDirective } = await import("../components/messages/stelow-quality-directive.tsx");

function mountQuality() {
  return render(h(StelowQualityDirective, {
    attributes: { path: "docs/report.md" },
    source: "::stelow-quality{path: docs/report.md}",
    message: { threadId: "thr_1" },
    openWorkspaceFile: () => true,
  }));
}

const loaded = mountQuality();
await waitFor(() => assert.match(loaded.container.textContent, /verified/, "an answered request shows the verdict"));
cleanup();

sealAnswer = () => Promise.reject(new Error("quality seal unavailable"));
const failed = mountQuality();
assert.match(failed.container.textContent, /quality…/, "quality starts in an honest loading state");
await waitFor(() => assert.match(failed.container.textContent, /unavailable/, "a failed request lands on the unavailable verdict"));
assert.doesNotMatch(failed.container.textContent, /quality…/, "and it no longer reads as loading");
cleanup();


// --- The scope spine -------------------------------------------------------
// Which run belongs to which scope is not a foreign key: a run carries the stage
// it executed, a scope carries no stage, and nothing publishes a scope id. Time is
// the only link the two records share — so these fixtures are the shapes PRODUCTION
// actually holds, and they are literally about boundaries.
//
// The shapes are read off live data, not invented:
//   - a build card's scopes carry `started_at` and NO end (the methodology writes
//     `finished_at` in the scope's record; lib/trackable-evidence.mjs forwards only
//     `completed_at`, which nothing writes) — so a window ends at its hand-over;
//   - a research card's scopes carry no timestamps AT ALL
//     (`card_r1u468bh`: 7 scopes, `started_at: null` on every one).
// The first version of this test built windows out of `completed_at`, a field the
// system never produces, and every real scope therefore attributed nothing. That
// is why the shapes below are the production ones.
const HOUR = 60 * 60 * 1000;
const T0 = Date.parse("2026-09-26T09:00:00Z");
const iso = (offset) => new Date(T0 + offset).toISOString();

// A build card as it is really written: starts, no ends, plus one scope still open.
const sequential = [
  { id: "scope-a", status: "done", startedAt: iso(0) },
  { id: "scope-b", status: "done", startedAt: iso(2 * HOUR) },
  { id: "scope-c", status: "in-progress", startedAt: iso(5 * HOUR) },
  { id: "scope-untouched", status: "pending" },
];
const now = T0 + 6 * HOUR;
const windows = scopeWindows(sequential, now);
assert.deepEqual(
  windows,
  [
    { id: "scope-a", start: T0, end: T0 + 2 * HOUR },
    { id: "scope-b", start: T0 + 2 * HOUR, end: T0 + 5 * HOUR },
    { id: "scope-c", start: T0 + 5 * HOUR, end: now },
  ],
  "with no completion recorded, a scope owns its track up to the next scope's start — not a zero-width window",
);
assert.ok(
  windows.every((window) => window.end > window.start),
  "no window is ever empty: a zero-width window is a silent 'nothing happened here'",
);
assert.deepEqual(
  scopeWindows([{ id: "last", status: "done", startedAt: iso(0) }], now),
  [],
  "a closed scope with no end and no successor has no window at all, rather than an empty one",
);
assert.deepEqual(
  scopeWindows([{ id: "no-times", status: "done" }], now),
  [],
  "a scope with no start owns nothing",
);

// The day the record's own finish reaches the card, it wins — over the hand-over.
const finished = scopeWindows([
  { id: "early", status: "done", startedAt: iso(0), record: { finishedAt: iso(HOUR) } },
  { id: "next", status: "done", startedAt: iso(3 * HOUR) },
], now);
assert.deepEqual(finished[0], { id: "early", start: T0, end: T0 + HOUR }, "a recorded finish ends the window before the hand-over");
assert.equal(
  ownerOf(finished, T0 + 2 * HOUR),
  null,
  "time between a recorded finish and the next scope's start belongs to no scope",
);

assert.equal(ownerOf(windows, T0 - 1), null, "a run started before the first scope belongs to no scope");
assert.equal(ownerOf(windows, T0), "scope-a", "the first millisecond of a window is inside it");
assert.equal(ownerOf(windows, T0 + 2 * HOUR), "scope-b", "a boundary belongs to the scope that starts there, not the one before it");
assert.equal(ownerOf(windows, now - 1), "scope-c", "an open scope owns work up to now");
assert.equal(ownerOf(windows, null), null, "a run with no readable start is never guessed into a scope");

const runs = [
  { id: "run-planning", startedAt: T0 - HOUR },
  { id: "run-a", startedAt: T0 + HOUR },
  { id: "run-b", startedAt: T0 + 3 * HOUR },
  { id: "run-c", startedAt: T0 + 5 * HOUR },
];
const artifacts = [
  { path: "a.md", generatedAt: iso(HOUR) },
  { path: "b.md", generatedAt: iso(3 * HOUR) },
  { path: "receipt.json", generatedAt: "" },
];
const spine = scopeSpine({ scopes: sequential, runs, artifacts, nowMs: now });
assert.deepEqual(spine.byScope.get("scope-a").runs.map((run) => run.id), ["run-a"], "a scope owns the run started while it was open");
assert.deepEqual(spine.byScope.get("scope-b").runs.map((run) => run.id), ["run-b"], "and the next scope owns the next one");
assert.deepEqual(
  spine.byScope.get("scope-a").artifacts.map((file) => file.path),
  ["a.md"],
  "a produced file is read under the scope that was open when it was written",
);
assert.deepEqual(
  spine.cardRuns.map((run) => run.id),
  ["run-planning"],
  "a run started before every scope stays named at card level instead of being dropped",
);
assert.equal(spine.byScope.get("scope-untouched").window, null, "a scope with no start is present, marked as having no window");
assert.equal(
  spine.byScope.get("scope-untouched").runs.length,
  0,
  "and owns no work — the row can say so instead of showing an empty list",
);

// The research card the ticket was written about: seven scopes, none with a time.
const untimed = scopeSpine({
  scopes: [
    { id: "scope-1", status: "done" },
    { id: "scope-6", status: "done", gap: "Let Stelow choose cannot read the draft" },
    { id: "scope-7", status: "done", gap: "Plan line renders raw strategy ids" },
  ],
  runs: [{ id: "exec_setup", startedAt: T0 }, { id: "exec_audit", startedAt: T0 + HOUR }],
  artifacts: [{ path: "audit.md", generatedAt: iso(HOUR) }],
  nowMs: now,
});
assert.deepEqual(untimed.windows, [], "a card whose scopes record no start has no windows, so nothing is attributed by guesswork");
assert.deepEqual(untimed.cardRuns.map((run) => run.id), ["exec_setup", "exec_audit"], "every run stays card-level and named");
assert.equal(untimed.byScope.size, 3, "every scope still has a row to be read in");
assert.ok(
  [...untimed.byScope.values()].every((row) => row.window === null && row.runs.length === 0 && row.artifacts.length === 0),
  "and no scope claims a run or a file it cannot prove",
);

const gapRows = [
  { description: "No retry after a failed fetch", resolution: "escalate", scopeStatus: "in-progress" },
  { description: "Missing index", resolution: "fixed", scopeStatus: null },
  { description: "Trim the unused strategy id", resolution: "escalate", scopeStatus: null },
];
assert.deepEqual(
  scopeGapItems(gapRows, { id: "scope-b", gap: "No retry after a failed fetch" }).map((item) => item.description),
  ["No retry after a failed fetch"],
  "a gap is read inside the rework scope opened for it",
);
assert.deepEqual(scopeGapItems(gapRows, { id: "scope-a", gap: null }), [], "a scope opened for no gap amends no gap");
assert.deepEqual(scopeGapItems(gapRows, null), [], "a null scope has no gaps rather than throwing the card open");
assert.deepEqual(
  gapRows.filter((item) => item.resolution === "escalate" && item.scopeStatus === null).map((item) => item.description),
  ["Trim the unused strategy id"],
  "an escalated gap with no rework scope is the one the card-level line has to name, since no scope row can",
);

console.log("build progress presentation test ok: progress, scope spine, rework, and quality states");
