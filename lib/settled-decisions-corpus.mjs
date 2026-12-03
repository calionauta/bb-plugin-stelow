// The corpus rules: given parsed files and the commit they were read at, decide
// exactly one state and which records survive it.
//
// One parse, one verdict. The parser (`settled-decisions.mjs`) answers "is this
// file a record?"; this module answers "what does the corpus say", and nothing
// in here re-validates a field. That split is the reason a record-level defect
// and a file-level defect can never be reported by the same function.
//
// Status decides which records are in force. `supersedes` is evidence, not
// mechanism: a record marked `superseded` disappears even when no edge names
// it, and a record marked `active` that some edge names stays visible while the
// disagreement is refused. This is a deliberate divergence from the edge-driven
// receipt store, whose guarantees do not travel with a committed file.

export const SETTLED_ROW_CAP = 25;

const ACTIVE = "active";

function refusalOf(kind, files, field, value, reason, door) {
  return { kind, files, field, value, reason, door };
}

/**
 * Which ids the corpus declares, at any status: a dangling edge is measured
 * against what was written, not against what survived the status filter.
 */
function declaredIds(records) {
  const ids = new Set();
  for (const record of records) ids.add(record.id);
  return ids;
}

/**
 * A supersedes item that resolves to nothing is a record-level defect: the
 * record is kept, because an evidence-only field cannot retire a decision.
 */
function danglingEdgeRefusals(records, declared) {
  const refusals = [];
  for (const record of records) {
    for (const item of record.supersedes) {
      if (declared.has(item)) continue;
      refusals.push(
        refusalOf(
          "record",
          [record.path],
          "supersedes",
          item,
          `supersedes names "${item}", which no committed record declares`,
          "edit this file and commit it",
        ),
      );
    }
  }
  return refusals;
}

/**
 * An `active` record that another record's edge names is a disagreement: the
 * record stays visible and the disagreement is refused at record level, so the
 * reader is told instead of being quietly handed a row the corpus contradicts.
 */
function standingConflictRefusals(records) {
  const named = new Map();
  for (const record of records) {
    for (const item of record.supersedes) {
      if (!named.has(item)) named.set(item, []);
      named.get(item).push(record.path);
    }
  }
  const refusals = [];
  for (const record of records) {
    if (record.status !== ACTIVE) continue;
    const sources = named.get(record.id);
    if (!sources) continue;
    refusals.push(
      refusalOf(
        "record",
        [record.path, ...sources],
        "status",
        record.id,
        `this record says it is active, but ${sources.join(", ")} declares it superseded`,
        "edit the record or the edge and commit the change",
      ),
    );
  }
  return refusals;
}

// Two records may carry one id. The winner is active first, then newest date,
// then path order, so a filename can never retire a live decision.
function preferred(a, b) {
  const aActive = a.status === ACTIVE ? 0 : 1;
  const bActive = b.status === ACTIVE ? 0 : 1;
  if (aActive !== bActive) return aActive - bActive;
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  return a.path < b.path ? -1 : 1;
}

// Byte-equal copies are one decision written twice; anything else is a
// disagreement the reader must see.
function sameContents(a, b) {
  return (
    a.title === b.title &&
    a.author === b.author &&
    a.date === b.date &&
    a.status === b.status &&
    a.supersedes.join("\u0000") === b.supersedes.join("\u0000")
  );
}

function resolveDuplicateIds(records) {
  const groups = new Map();
  for (const record of records) {
    if (!groups.has(record.id)) groups.set(record.id, []);
    groups.get(record.id).push(record);
  }

  const kept = [];
  const refusals = [];
  for (const [id, group] of groups) {
    const sorted = [...group].sort(preferred);
    const winner = sorted[0];
    kept.push(winner);
    const others = sorted.slice(1);
    const disagreeing = others.filter((record) => !sameContents(winner, record));
    if (disagreeing.length === 0) continue;
    refusals.push(
      refusalOf(
        "corpus",
        [winner.path, ...disagreeing.map((record) => record.path)],
        "id",
        id,
        `more than one committed record declares the id "${id}" and their fields disagree`,
        "delete or rename the copy that is not the decision, then commit the change",
      ),
    );
  }
  return { kept, refusals };
}

function newestFirst(a, b) {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/**
 * Fold parsed files into exactly one of the four states.
 *
 * Precedence, stated so the members are disjoint: `populated` is at least one
 * usable (active) record, refusals may sit above it; `refused` is no usable
 * record and at least one refusal; `empty` is nothing usable and nothing
 * refused (including a corpus whose records are all retired); `unreadable` is
 * decided by the reader, not here, because it is a fact about the repository.
 *
 * `retired` travels on `populated` and `empty` because it is the one number that
 * tells those two apart. Without it, a corpus whose every record is superseded
 * and a repository with no record at all are the same object, and the section
 * must call one of them "no decision is committed" — a false statement about
 * the first. It counts the records that survived duplicate resolution (so it is
 * a count of decisions, not of files) and were then dropped by their own
 * `status`: `superseded` or `withdrawn`, the two retirement statuses.
 *
 * @param {{ entries: Array<{path: string, record?: object, refusal?: object}>,
 *           commit: string, recordedCommit?: string | null,
 *           cap?: number }} input
 */
function collectRefusals(records) {
  const declared = declaredIds(records);
  return [
    ...danglingEdgeRefusals(records, declared),
    ...standingConflictRefusals(records),
  ];
}

function pageOf(records, cap, unread) {
  const ordered = records.sort(newestFirst);
  const rows = ordered.slice(0, cap).map((record) => ({
    id: record.id,
    title: record.title,
    author: record.author,
    date: record.date,
    path: record.path,
    head: record.head,
    supersedes: record.supersedes,
  }));
  return { ordered, rows, remaining: ordered.length - rows.length + unread };
}

export function foldSettledDecisions({
  entries,
  commit,
  recordedCommit = null,
  cap = SETTLED_ROW_CAP,
  listedPaths = null,
}) {
  const refusals = [];
  const records = [];
  for (const entry of entries) {
    if (entry.refusal) refusals.push(entry.refusal);
    else if (entry.record) records.push({ ...entry.record, head: commit });
  }

  // Duplicates are judged across every record, not just the active ones: an
  // active record and a retired copy that disagree is exactly the corpus
  // disagreement AC-5 asks the reader to name, and filtering first would hide it.
  refusals.push(...collectRefusals(records));
  const duplicates = resolveDuplicateIds(records);
  refusals.push(...duplicates.refusals);

  // A read that stopped at a path cap knows only a prefix of the corpus. Saying
  // "the newest 25" over that prefix is a claim about files never opened, so the
  // truncation travels as data: how many paths were listed and how many read.
  const truncated = typeof listedPaths === "number" && listedPaths > entries.length;
  const unread = truncated ? listedPaths - entries.length : 0;
  const active = duplicates.kept.filter((record) => record.status === ACTIVE);
  const retired = duplicates.kept.length - active.length;
  const { ordered, rows, remaining } = pageOf(active, cap, unread);

  if (rows.length > 0) {
    return {
      state: "populated",
      head: commit,
      recordedHead: recordedCommit,
      records: rows,
      refusals,
      remaining,
      retired,
      oldestDate: ordered[ordered.length - 1].date,
      ...(truncated ? { truncated: true, listedPaths } : {}),
    };
  }
  if (refusals.length > 0) {
    return { state: "refused", head: commit, recordedHead: recordedCommit, refusals, retired };
  }
  return { state: "empty", head: commit, recordedHead: recordedCommit, retired };
}
