// One settled-decision file's text becomes exactly one record, or one refusal.
//
// A settled decision is a committed Markdown file under `docs/settled/`. The
// filename is free form; identity is the declared `id`. This module validates
// SHAPE only. Corpus rules — resolving `supersedes`, dropping non-active
// records, duplicate ids, ordering, the row cap — live in
// `settled-decisions-corpus.mjs`, so one parse can never produce two verdicts.
//
// The grammar is deliberately narrower than YAML. The repository already reads
// frontmatter through `frontmatterBlock` (gap registry, this app's own gap
// reports), so one grammar serves both and no parser package is earned. What
// makes a record is six fields and nothing else; an unknown key is tolerated and
// ignored, because a record is written by a person and a person types notes.

import { frontmatterBlock } from "./gap-registry.mjs";
import { isDecisionId } from "./decision-receipts.mjs";

export const SETTLED_DECISION_STATUSES = Object.freeze([
  "active",
  "superseded",
  "withdrawn",
]);

export const SETTLED_DECISION_FIELDS = Object.freeze([
  "id",
  "title",
  "status",
  "author",
  "date",
  "supersedes",
]);

const MAX_TITLE_LENGTH = 140;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

// Every refusal names the action that clears it. A refusal with no door is a
// dead end with a good error message, which is the failure this file refuses to
// ship.
const DOORS = {
  frontmatter: "add a `---` frontmatter block with id, title, status, author and date, then commit the file",
  id: "give the record an id matching ^[A-Za-z0-9_.-]{1,80}$, then commit the file",
  title: "shorten the title to 140 characters or fewer, then commit the file",
  status: `set status to one of ${SETTLED_DECISION_STATUSES.join(", ")}, then commit the file`,
  author: "add the author field, then commit the file",
  date: "write the date as a real YYYY-MM-DD calendar date, then commit the file",
  supersedes: "write each supersedes item on its own line at one indent, then commit the file",
};

function stripOneQuotePair(value) {
  const text = String(value ?? "").trim();
  if (text.length < 2) return text;
  const first = text[0];
  const last = text[text.length - 1];
  if ((first === '"' || first === "'") && last === first) return text.slice(1, -1).trim();
  return text;
}

// Blank is absent, not an empty string: `author:` (no value) is a missing
// author, and a record without an author is refused rather than trusted.
function normaliseScalar(value) {
  const text = stripOneQuotePair(value);
  return text === "" ? null : text;
}

/**
 * Split a frontmatter block into scalar values and list values.
 *
 * A list item is a line whose first non-space character is `-`. Items may sit
 * at column 0 or be indented, but one list may not mix indents: mixed
 * indentation means the person and the reader disagree about where the list is,
 * and guessing would silently drop an item.
 */
function applyListItem({ item, listKey, listIndent, lists, problems }) {
  if (!listKey) {
    problems.push({ field: "supersedes", value: item[0], reason: "a list item appears before any key" });
    return listIndent;
  }
  const indent = item[1].length;
  if (listIndent !== null && indent !== listIndent) {
    problems.push({
      field: listKey,
      value: item[0],
      reason: "this list mixes indentation, so its items cannot be read with certainty",
    });
    return listIndent;
  }
  const value = stripOneQuotePair(item[2]);
  if (value !== "") lists.get(listKey).push(value);
  return listIndent === null ? indent : listIndent;
}

function applyPair({ pair, scalars, lists, problems }) {
  const key = pair[1];
  const value = normaliseScalar(pair[2]);
  if (value !== null) {
    // A list field written as a scalar is the one shape the parser used to
    // reshape silently, which left two contradictory records live with no
    // refusal. Refusing is the whole point of the grammar.
    if (key === "supersedes") {
      problems.push({ field: key, value, reason: "supersedes must be a list of ids, not a single value" });
      return null;
    }
    scalars.set(key, value);
    return null;
  }
  // `key:` with no value opens a list. A second `supersedes:` line would
  // otherwise overwrite the first and drop its items silently.
  if (lists.has(key)) {
    problems.push({ field: key, value: key, reason: "this list key appears twice, so one set of items would be lost" });
    return null;
  }
  lists.set(key, []);
  return key;
}

function readFrontmatterFields(block) {
  const scalars = new Map();
  const lists = new Map();
  const problems = [];
  let listKey = null;
  let listIndent = null;

  for (const rawLine of block.split("\n")) {
    const line = rawLine.replace(/\s+$/, "");
    if (line.trim() === "" || line.trim().startsWith("#")) continue;

    const item = /^(\s*)-\s*(.*)$/.exec(line);
    if (item) {
      listIndent = applyListItem({ item, listKey, listIndent, lists, problems });
      continue;
    }

    const pair = /^([A-Za-z0-9_-]+)\s*:\s*(.*)$/.exec(line);
    if (!pair) continue;
    listIndent = null;
    listKey = applyPair({ pair, scalars, lists, problems });
  }

  return { scalars, lists, problems };
}

function isCalendarDate(value) {
  const match = DATE_PATTERN.exec(value ?? "");
  if (!match) return false;
  const [, year, month, day] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  return (
    date.getUTCFullYear() === Number(year) &&
    date.getUTCMonth() === Number(month) - 1 &&
    date.getUTCDate() === Number(day)
  );
}

function refusal(field, value, reason, path) {
  return {
    kind: "file",
    files: [path],
    field,
    value: value === undefined ? null : value,
    reason,
    door: DOORS[field] ?? "edit this file and commit it",
  };
}

function validateRequired(scalars, lists, file) {
  const id = scalars.get("id");
  if (!id) return { refusal: refusal("id", null, "the id field is missing", file) };
  if (!isDecisionId(id)) {
    return { refusal: refusal("id", id, "the id contains characters a record id may not contain", file) };
  }

  const title = scalars.get("title");
  if (!title) return { refusal: refusal("title", null, "the title field is missing", file) };
  if (title.length > MAX_TITLE_LENGTH) {
    return {
      refusal: refusal(
        "title",
        title,
        `the title is ${title.length} characters, one line may not exceed ${MAX_TITLE_LENGTH}`,
        file,
      ),
    };
  }

  const status = scalars.get("status");
  if (!status) return { refusal: refusal("status", null, "the status field is missing", file) };
  if (!SETTLED_DECISION_STATUSES.includes(status)) {
    return {
      refusal: refusal("status", status, "this status is not one of the three the grammar allows", file),
    };
  }

  const author = scalars.get("author");
  if (!author) return { refusal: refusal("author", null, "the author field is missing", file) };

  const date = scalars.get("date");
  if (!date) return { refusal: refusal("date", null, "the date field is missing", file) };
  if (!isCalendarDate(date)) {
    return { refusal: refusal("date", date, "this date is not a real calendar date", file) };
  }

  return {
    record: {
      id,
      title,
      status,
      author,
      date,
      supersedes: lists.get("supersedes") ?? [],
      path: file,
    },
  };
}

/**
 * Parse one committed record file.
 *
 * @param {unknown} text the file's full text
 * @param {string} path the file's path, used only to name it in a refusal
 * @returns {{ record: object } | { refusal: object }}
 */
export function parseSettledDecision(text, path) {
  const file = typeof path === "string" && path ? path : "docs/settled/unknown";
  const block = frontmatterBlock(text);
  if (block === null) {
    return {
      refusal: refusal(
        "frontmatter",
        null,
        "this file has no closing frontmatter block, so no record can be read from it",
        file,
      ),
    };
  }

  const { scalars, lists, problems } = readFrontmatterFields(block);
  if (problems.length > 0) {
    return { refusal: refusal(problems[0].field, problems[0].value, problems[0].reason, file) };
  }

  return validateRequired(scalars, lists, file);
}
