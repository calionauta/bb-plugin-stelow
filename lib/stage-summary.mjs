/**
 * The scope spine: which run and which produced file were placed in which scope,
 * and which gap a scope amends.
 *
 * Neither record names the other. A run carries the STAGE it executed, a scope
 * carries no stage at all, and the server publishes no scope id on either — so
 * "the runs that executed this scope" cannot be read off a foreign key. The one
 * thing the card does hold is *when*: a scope is opened at `started_at`, work is
 * stamped with when it happened, and scopes are worked one after another.
 *
 * So the rule is stated for what it can prove and no more: a scope owns the
 * events that happened between its start and its hand-over to the next scope.
 * That is "while this scope was open", which is a fact, and never "the run that
 * executed it", which the data does not contain — on the reference card the
 * scopes were executed by the coordinator and no execution run exists at all.
 *
 * A scope's own finish time is NOT among the fields the card receives today.
 * The methodology writes `finished_at` in the scope's record
 * (skills/stelow-workflow-scope-executor/references/records-and-tasks.md) but
 * `sanitizeEvidenceRecord` in lib/trackable-evidence.mjs forwards only
 * `completed_at`, which nothing writes, so a finished scope arrives with a start
 * and no end. That is why the end of a window is its hand-over, why a scope with
 * NO provable end gets no window at all (rather than a zero-width one no event
 * could ever fall into), and why the scope row says so instead of showing an
 * empty list.
 */

/**
 * Same reading of "this scope is still running" as lib/scope-elapsed.mjs. The
 * timestamp parser is repeated here rather than imported because that module
 * measures one scope's elapsed time, not attribution across scopes; a shared
 * export would be the honest fix and is a change to a module this ticket does
 * not otherwise touch.
 */
const OPEN_STATUSES = new Set(["in-progress", "blocked", "failed", "escalated"]);

function timestampMs(value) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const parsed = typeof value === "number" ? value : Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * A scope's own record, when one closed it.
 *
 * INERT TODAY, on purpose: no scope record reaches the card with either field.
 * `sanitizeEvidenceRecord` (lib/trackable-evidence.mjs) forwards `completed_at`,
 * which nothing writes — 0 of the 72 scope records in the live `stelow.json`,
 * against the 7 that do carry `record.finished_at`, never forwarded either, nor
 * carried by the detail contract:
 *
 *   jq -c '[.workflows[].scopes[]?] | length,
 *     (map(select(.record.finished_at)) | length)' stelow.json   # 72, 7
 *
 * So every window ends at its hand-over in practice, and this function is the
 * rule the day one string is forwarded: `finishedAt` first, so publishing it is
 * additive rather than a second rewrite of this file.
 */
function recordedEnd(scope) {
  return timestampMs(scope?.record?.finishedAt) ?? timestampMs(scope?.record?.completedAt);
}

function isOpen(scope) {
  return OPEN_STATUSES.has(typeof scope?.status === "string" ? scope.status : "");
}

/**
 * Each scope's working window, ordered and non-overlapping: from its start to
 * the first of its own recorded finish, the next scope's start, or — for a scope
 * still being worked — now.
 *
 * A scope with no provable end and no successor gets NO window. The alternative,
 * ending it at its own start, is the bug this replaced: a zero-width window that
 * no event can fall into, which is why 44 of 44 real scopes attributed nothing.
 * No window is honest ("nothing can be placed here"); a zero-width one is a
 * silent wrong answer.
 */
export function scopeWindows(scopes, nowMs = Date.now()) {
  const windows = [];
  for (const scope of scopes ?? []) {
    const start = timestampMs(scope?.startedAt);
    if (start === null) continue;
    const end = recordedEnd(scope) ?? (isOpen(scope) ? nowMs : null);
    windows.push({ id: String(scope?.id ?? ""), start, end });
  }
  windows.sort((left, right) => left.start - right.start);
  windows.forEach((window, index) => {
    const next = windows[index + 1];
    if (next && (window.end === null || window.end > next.start)) window.end = next.start;
  });
  return windows.filter((window) => window.id !== "" && window.end !== null && window.end > window.start);
}

/** The scope that was open at `at`, or null for card-level work. Windows can
 * overlap on real cards (a scope reopened after a later one started); the latest
 * start wins, so every event still has exactly one home. */
export function ownerOf(windows, at) {
  if (at === null) return null;
  let owner = null;
  for (const window of windows ?? []) {
    if (at >= window.start && at < window.end) owner = window.id;
  }
  return owner;
}

/**
 * Runs and produced files split by the scope that was open when each happened.
 * Every event has exactly one home: a scope's row, or the card-level fallback
 * the stage section and the artifact inventory render. A scope with no window is
 * present in the map with `window: null`, so its row can say that nothing can be
 * placed in it instead of showing an empty list.
 */
export function scopeSpine({ scopes, runs, artifacts, nowMs = Date.now() }) {
  const windows = scopeWindows(scopes, nowMs);
  const byScope = new Map();
  for (const scope of scopes ?? []) {
    const id = String(scope?.id ?? "");
    if (id !== "") byScope.set(id, { window: null, runs: [], artifacts: [] });
  }
  for (const window of windows) byScope.set(window.id, { window, runs: [], artifacts: [] });
  const cardRuns = [];
  for (const run of runs ?? []) {
    const owner = ownerOf(windows, timestampMs(run?.startedAt));
    if (owner === null) cardRuns.push(run);
    else byScope.get(owner)?.runs.push(run);
  }
  for (const artifact of artifacts ?? []) {
    const owner = ownerOf(windows, timestampMs(artifact?.generatedAt));
    if (owner !== null) byScope.get(owner)?.artifacts.push(artifact);
  }
  return { windows, byScope, cardRuns };
}

/**
 * The gaps one scope amends. The server already makes this join — a gap is the
 * rework scope whose `gap` is that description (`gapItems` in
 * server/runtime/gap-summary.ts) — and publishes the scope's `gap` for exactly
 * this reason. Repeating the one rule on the data the card already holds is what
 * keeps a gap and its scope in the same row; asking for the join again would be
 * a second projection of the same fact.
 */
export function scopeGapItems(items, scope) {
  const gap = typeof scope?.gap === "string" ? scope.gap : "";
  if (gap.length === 0) return [];
  return (items ?? []).filter((item) => item?.description === gap);
}
