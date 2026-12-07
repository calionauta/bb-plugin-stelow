/**
 * Host-side reader for spec-tech scope blocks (pure, no I/O).
 *
 * The vendored `sync-scopes` parser is the single canonical *writer* of
 * `stelow.json` tracking and only understands literal `^[SCOPE-N]` blocks.
 * LLMs following the tech-planning output template instead write human
 * headings (`### SCOPE-1: Title`), which sync silently skips (warn + exit 0)
 * — the exact shape of the invisible-scopes incident. This module is the
 * host's defensive *reader*: it recognizes both dialects for diagnosis,
 * extracts the contractually-required task tables (Task + Done Criterion
 * columns, enforced by the tech-planning artifact contract) into planned
 * tasks, and builds loud advance/done refusals that name the fix.
 *
 * It never writes tracking. Every refusal names a valid redirect — a
 * refusal without an exit is a deadlock with a good error message.
 */

const MACHINE_OPEN_RE = /^\[SCOPE-(\d+)\]\s*(.*)$/;
const HUMAN_OPEN_RE = /^#{1,6}\s*SCOPE-(\d+)\s*:?\s*(.*)$/;

function openBlock(line) {
  const machine = MACHINE_OPEN_RE.exec(line);
  if (machine) return { n: machine[1], title: machine[2].trim(), dialect: "machine" };
  const human = HUMAN_OPEN_RE.exec(line);
  if (human) return { n: human[1], title: human[2].trim(), dialect: "human" };
  return null;
}

/**
 * Split spec content into scope blocks. Accepts the machine dialect
 * (`[SCOPE-N] Title`) and the human dialect (`### SCOPE-N: Title`) the
 * planning template invites. Returns [{ n, title, body, dialect, line }]
 * with the 1-based opener line for fix-it refusals.
 */
export function splitScopeBlocks(content) {
  const blocks = [];
  let current = null;
  let lineNo = 0;
  for (const line of String(content ?? "").split("\n")) {
    lineNo += 1;
    const open = openBlock(line.trim());
    if (open) {
      if (current) blocks.push(current);
      current = { n: open.n, title: open.title, dialect: open.dialect, body: "", line: lineNo };
      continue;
    }
    if (current) current.body += `${line}\n`;
  }
  if (current) blocks.push(current);
  return blocks;
}

/** 1-based lines opening human-dialect scopes (capped, for refusals). */
export function humanScopeLines(content, limit = 5) {
  const lines = [];
  for (const block of splitScopeBlocks(content)) {
    if (block.dialect !== "human") continue;
    if (lines.length >= limit) break;
    lines.push(block.line);
  }
  return lines;
}

/** Count machine vs human scope blocks ({ machine, human }). */
export function countScopeDialects(content) {
  const counts = { machine: 0, human: 0 };
  for (const block of splitScopeBlocks(content)) {
    if (block.dialect === "machine") counts.machine += 1;
    else counts.human += 1;
  }
  return counts;
}

function headerCells(line) {
  return line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim().toLowerCase());
}

function isSeparator(line) {
  const cells = line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());
  return cells.length > 0 && cells.every((cell) => /^:?-+:?$/.test(cell));
}

function rowCells(line) {
  return line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());
}

/**
 * Extract planned tasks from a scope block body. Only tables carrying both
 * a Task column and a Done Criterion column qualify — the same columns the
 * tech-planning artifact contract requires, so a passing spec is parseable
 * by construction. Returns [{ id, name, kind, note?, status, source }]; Done
 * Criterion becomes the task note the ScopesList already renders. Planned tasks
 * carry the same explicit kind as tracked tasks so the card-detail contract
 * never has to repair them at the edge.
 */
export function parseScopeTasks(blockBody, scopeId) {
  const tasks = [];
  const lines = String(blockBody ?? "").split("\n");
  for (let i = 0; i < lines.length - 1; i++) {
    if (!lines[i].trim().startsWith("|") || !isSeparator(lines[i + 1])) continue;
    const headers = headerCells(lines[i]);
    const taskIdx = headers.findIndex((cell) => cell.includes("task"));
    const doneIdx = headers.findIndex((cell) => cell.includes("done") && cell.includes("criter"));
    if (taskIdx < 0 || doneIdx < 0) continue;
    // A leading "#" column carries the AUTHOR's own task ids (`3.1`). Those are
    // the ids a worker will seed with, so reading them is what makes the merge
    // below a no-op instead of a duplication.
    //
    // It used to be ignored and every id invented as `scope-N-tM`. A worker that
    // seeded `3.1` therefore matched on neither id nor name, and the card showed
    // every spec task twice: 33 done beside 19 phantom pendings, under a
    // "12/12 scopes complete" heading that was true about scopes and silent about
    // the tasks. The number that disagreed with its own scope count was the only
    // tell, and no gate caught it — only a reader looking at the card did.
    const idIdx = headers.findIndex((cell) => cell === "#" || cell === "id" || cell === "task id");
    let row = 0;
    for (let j = i + 2; j < lines.length && tasks.length < 100; j++) {
      const text = lines[j].trim();
      if (!text.startsWith("|") || isSeparator(lines[j])) break;
      const cells = rowCells(lines[j]);
      const name = (cells[taskIdx] ?? "").trim();
      if (!name) continue;
      row += 1;
      const declared = idIdx >= 0 ? (cells[idIdx] ?? "").trim() : "";
      const id = declared || `${scopeId}-t${row}`;
      const criterion = (cells[doneIdx] ?? "").trim();
      const task = { id, name, kind: "task", status: "pending", source: "planned" };
      if (criterion) task.note = `Done: ${criterion}`;
      tasks.push(task);
    }
  }
  return tasks;
}

/**
 * Diagnose the sync shape: machine blocks the writer understands vs human
 * headings it silently skips, against how many scopes actually synced.
 * States: ok | no-spec | no-blocks | human-dialect | unsynced.
 */
export function diagnoseScopeSync({ specContent, syncedCount } = {}) {
  const synced = typeof syncedCount === "number" ? syncedCount : 0;
  if (typeof specContent !== "string" || !specContent.trim()) {
    return { state: "no-spec", machine: 0, human: 0, synced };
  }
  const { machine, human } = countScopeDialects(specContent);
  if (machine > 0 && synced > 0) return { state: "ok", machine, human, synced };
  if (machine > 0) return { state: "unsynced", machine, human, synced };
  if (human > 0) return { state: "human-dialect", machine, human, synced };
  return { state: "no-blocks", machine, human, synced };
}

function taskId(task) {
  return String(task?.id ?? "").trim();
}

function taskName(task) {
  return String(task?.name ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Merge spec-table planned tasks into already-synced tracked scopes,
 * keyed by scope id (`scope-N`). Tracked tasks win on id conflict;
 * blocks without a synced scope invent nothing — the host never creates
 * tracking, it only enriches what the canonical parser wrote.
 *
 * Union is by id AND normalized name. Both keys are needed because a worker
 * seeds tasks with whatever id the spec declared (`3.1`) while an older spec
 * carries no id column at all and this reader falls back to `scope-N-tM`.
 *
 * Id comparison NORMALISES both schemes first. Reading the declared `#` column
 * fixed the case that reached a live card, but it only moved the
 * incompatibility: a worker seeding `scope-1-t1` against a spec that declares
 * `1.1` still matched neither id nor name, and the rows came back as phantoms
 * in the other direction. Two schemes for one concept is the defect, so the
 * merge maps both onto `scope-N-tM` before comparing. A card cannot tell which
 * spelling a worker used, and it should not have to.
 *
 * Rows nobody claimed do NOT join `tasks`. A task is a claim by a worker; a
 * spec row is a projection of a document, and the two were stored as one list,
 * so every count downstream (`scope.tasks.length`, the detail tally, the hill
 * fraction) added a document to the work. That is how a card read "12/12
 * scopes complete" beside a task total nobody could account for. The unclaimed
 * rows keep their own field, `unclaimedTasks`, which the card reads and the
 * counters ignore: excluding them from a denominator is a display decision. It
 * is never a way to finish — `taskReconciliationRefusal`
 * (`server/scope-batch-gates.ts`) is what stops a scope, a stage or a card
 * completing while those rows stand unaccounted for.
 */
export function mergePlannedTasks(trackedScopes, specContent) {
  const tracked = Array.isArray(trackedScopes) ? trackedScopes : [];
  if (typeof specContent !== "string" || !specContent.trim()) return tracked;
  return tracked.map((scope) => {
    if (!scope || typeof scope !== "object") return scope;
    const unclaimed = unclaimedForScope(scope, specContent).map(plannedRow);
    if (unclaimed.length === 0) return scope;
    return { ...scope, tasks: Array.isArray(scope.tasks) ? scope.tasks : [], unclaimedTasks: unclaimed };
  });
}

/** A spec row as the card shows it: no status, because nobody claimed it — a
 * `pending` label would be the same lie as counting it. */
function plannedRow(task) {
  const row = { id: taskId(task), name: String(task?.name ?? ""), source: "planned" };
  return task?.note ? { ...row, note: task.note } : row;
}

/**
 * Both id schemes for one concept, reduced to one.
 *
 * `1.1` and `scope-1-t1` name the same task, and a worker may have written
 * either — the spec's declared column, or the reader's fallback for a spec that
 * declares none. Comparing them raw is what let the same task render twice, and
 * it failed in whichever direction the mismatch happened to fall.
 */
function canonicalTaskId(raw) {
  const id = String(raw ?? "").trim();
  if (!id) return "";
  const generated = id.match(/^(scope-\d+)-t(\d+)$/i);
  if (generated) return `${generated[1]}-t${generated[2]}`;
  const table = id.match(/^(\d+)\.(\d+)$/);
  if (table) return `scope-${table[1]}-t${table[2]}`;
  return id;
}

/**
 * Planned rows the worker never claimed: work nobody did, wearing a task's
 * name.
 *
 * A card that counts these as ordinary pending work cannot tell a projection of
 * a document from a task in progress, so the total is unreadable — the symptom
 * that reached a live card. Returning them lets the card say which is which
 * instead of quietly adding them to a fraction.
 */
export function plannedTaskGhosts(trackedScopes, specContent) {
  const tracked = Array.isArray(trackedScopes) ? trackedScopes : [];
  return tracked.flatMap((scope) =>
    unclaimedForScope(scope, specContent).map((task) => ({ scopeId: scope?.id ?? null, id: taskId(task), name: String(task?.name ?? "") })),
  );
}

/**
 * The spec's rows for one scope that no worker claimed — the single answer both
 * the card (`unclaimedTasks`) and the gate (`plannedTaskGhosts`) read, so the
 * row the card calls unclaimed is exactly the row a refusal names.
 *
 * The claimed set is read from TRACKING, never from a merged list. Reading it
 * from the merge compared each planned row against a list that already
 * contained it, so the answer was always "none" — a check that cannot fail is
 * worse than no check, because it reports safety it does not provide.
 */
function unclaimedForScope(scope, specContent) {
  const planned = plannedForScope(specContent, scope?.id);
  if (planned.length === 0) return [];
  const claimed = (Array.isArray(scope?.tasks) ? scope.tasks : []).filter((task) => task && typeof task === "object");
  const haveIds = new Set(claimed.map((task) => canonicalTaskId(taskId(task))));
  const haveNames = new Set(claimed.map(taskName));
  return planned.filter(
    (task) => !haveIds.has(canonicalTaskId(taskId(task))) && !haveNames.has(taskName(task)),
  );
}

/** The spec's own rows for one scope, parsed on demand. */
function plannedForScope(specContent, scopeId) {
  if (typeof specContent !== "string" || !specContent.trim() || !scopeId) return [];
  const n = String(scopeId).match(/^scope-(\d+)$/)?.[1];
  if (!n) return [];
  const block = splitScopeBlocks(specContent).find((candidate) => String(candidate.n) === n);
  return block ? parseScopeTasks(block.body, `scope-${n}`) : [];
}
