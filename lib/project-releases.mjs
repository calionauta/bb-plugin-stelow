/**
 * The release record of one project, read from its tags and its changelog.
 *
 * Pure by construction: tags and text arrive as arguments, the answer leaves as
 * data. Nothing here touches a file, a process or a clock, because the two
 * decisions that matter — which tag is the newest, and which changelog entry
 * belongs to it — are the ones a test must be able to state without a
 * repository on disk.
 *
 * The order is by calendar day, never by version. A project can carry two
 * version lines (`v1.4.5-alpha` from September beside `v0.86.0-alpha` from
 * October), and version order puts six-week-old work at the top of a list whose
 * newest release shipped yesterday. The version is the tie-break, because a
 * single day can carry dozens of releases.
 */
import { compareReleaseTags, parseReleaseTag } from "./github-release.mjs";

/** How many releases the surface shows at once. */
export const RELEASE_WINDOW = 5;

/** The phrase a row shows when a release has no text of its own. */
export const NO_TAKEAWAY = "No release notes were written for this version.";

const HEADING = /^##\s+\[?v?(\d+\.\d+\.\d+(?:-[\w.]+)?)\]?(?:\([^)]*\))?\s*(?:[-–—]\s*)?\(?(\d{4}-\d{2}-\d{2})?\)?\s*$/;
// An `[Unreleased]` section is a release heading's peer, not part of the
// previous release. Closing the open entry here is what keeps its
// work-in-progress prose from being quoted as the last release's takeaway,
// while `## What's Changed` inside a body stays inside (it is not this).
const UNRELEASED = /^##\s+\[?unreleased\]?\s*$/i;
const BULLET = /^\s*[*-]\s+(.*)$/;
const INDENTED = /^\s{2,}(\S.*)$/;
const LINK = /\[([^\]]+)\]\([^)]*\)/g;

/** Strip markdown noise a takeaway should not carry onto one line. */
export function plainText(value) {
  return String(value ?? "")
    .replace(LINK, "$1")
    .replace(/\(([0-9a-f]{7,40})\)/gi, "")
    .replace(/`/g, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([.,;:])/g, "$1")
    .trim();
}

/** The version text of a tag or heading with one leading `v` removed. */
export function normalizeVersion(value) {
  return String(value ?? "").trim().replace(/^v/i, "");
}

/**
 * Every release heading in a changelog, with its body.
 *
 * The body ends at the next heading that PARSES as a release, never at the next
 * `## `. One dialect reuses the second level for body sections (`## What's
 * Changed`), and splitting there yields entries whose bodies are one bullet.
 */
export function parseReleaseHeadings(text) {
  const lines = String(text ?? "").split(/\r?\n/);
  const entries = [];
  let current = null;
  for (const line of lines) {
    const match = line.match(HEADING);
    if (match) {
      if (current) entries.push(current);
      current = {
        version: match[1],
        day: match[2] ?? null,
        body: [],
      };
      continue;
    }
    if (UNRELEASED.test(line)) {
      if (current) entries.push(current);
      current = null;
      continue;
    }
    if (current) current.body.push(line);
  }
  if (current) entries.push(current);
  return entries.map((entry) => ({ ...entry, body: entry.body.join("\n") }));
}

/**
 * The one line a release row shows.
 *
 * Preference order is the release's own prose (an indented paragraph, the why),
 * then the first bullet (the what), then nothing. A model never writes this:
 * the text is quoted from the release or the row says it has none.
 */
export function extractTakeaway(body) {
  const lines = String(body ?? "").split(/\r?\n/);
  const prose = [];
  for (const line of lines) {
    const indented = line.match(INDENTED);
    if (indented && !BULLET.test(line)) {
      prose.push(plainText(indented[1]));
      continue;
    }
    if (prose.length > 0 && line.trim() === "") break;
  }
  const paragraph = plainText(prose.join(" "));
  if (paragraph.length > 0) return paragraph;
  for (const line of lines) {
    const bullet = line.match(BULLET);
    if (bullet) {
      const text = plainText(bullet[1]);
      if (text.length > 0) return text;
    }
  }
  return null;
}

/**
 * Version descending by semver precedence, not by text.
 *
 * Text order puts `0.9.0` above `0.10.0` on a day that carried both, and the
 * chip names the first row as the newest release — so a text tie-break reports
 * an older release as the latest one. Precedence comes from the shared parser;
 * the text comparison stays as a stable last resort so the order is total.
 */
function byVersionDesc(a, b) {
  const bySemver = compareReleaseTags(b.version, a.version);
  if (bySemver !== 0) return bySemver;
  if (a.version === b.version) return 0;
  return a.version < b.version ? 1 : -1;
}

/** Day descending, then semver precedence descending, text as the stable last resort. */
export function byRecency(a, b) {
  if (a.day !== b.day) return a.day < b.day ? 1 : -1;
  return byVersionDesc(a, b);
}

/** The tags that are releases, newest first. Non-version tags never enter. */
export function releaseTags(tags) {
  return (Array.isArray(tags) ? tags : [])
    .map((tag) => ({
      version: normalizeVersion(tag?.version),
      day: typeof tag?.day === "string" ? tag.day : "",
    }))
    .filter((tag) => tag.version.length > 0 && tag.day.length > 0 && parseReleaseTag(tag.version) !== null)
    .sort(byRecency);
}

/** Documented versions, keyed by normalized text, for an exact match. */
function documentedByVersion(changelog) {
  const index = new Map();
  for (const entry of parseReleaseHeadings(changelog)) {
    const version = normalizeVersion(entry.version);
    if (!index.has(version)) index.set(version, entry);
  }
  return index;
}

/** Whether the changelog documents a release newer than the newest tag. */
function notesRunAhead(documented, newestTag) {
  if (!newestTag || documented.size === 0) return false;
  for (const version of documented.keys()) {
    if (compareReleaseTags(version, newestTag.version) > 0) return true;
  }
  return false;
}

/**
 * The rows a surface renders, plus what it must state rather than guess.
 *
 * `undocumentedCount` counts only the window the surface can see: a claim over
 * the whole history would need a read this feature deliberately does not make.
 */
export function buildReleaseRows({ tags, changelog, window = RELEASE_WINDOW }) {
  const documented = documentedByVersion(changelog);
  const spine = releaseTags(tags);
  const newestTag = spine[0] ?? null;
  const rows = spine.slice(0, Math.max(1, window)).map((tag) => {
    const entry = documented.get(tag.version);
    return {
      version: tag.version,
      day: tag.day,
      documented: Boolean(entry),
      takeaway: entry ? extractTakeaway(entry.body) : null,
    };
  });
  return {
    rows,
    undocumentedCount: rows.filter((row) => !row.documented).length,
    notesAhead: notesRunAhead(documented, newestTag),
    newest: rows[0] ?? null,
  };
}

/** The one line the chip shows for a project that has a release record. */
export function summarizeRelease(rows) {
  const newest = Array.isArray(rows) ? rows[0] : null;
  if (!newest) return "No releases yet";
  return `${newest.version} · ${newest.day}`;
}

/** The one line the chip shows for the whole fleet. */
export function summarizeFleet(projects) {
  const shipped = (Array.isArray(projects) ? projects : []).filter(
    (project) => project?.state === "ok" && project?.newest,
  );
  if (shipped.length === 0) return "No releases recorded";
  const newest = shipped
    .map((project) => project.newest)
    .sort(byRecency)[0];
  const noun = shipped.length === 1 ? "project" : "projects";
  return `${newest.version} · ${shipped.length} ${noun} shipped`;
}
