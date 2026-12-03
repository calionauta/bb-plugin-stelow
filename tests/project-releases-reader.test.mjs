/**
 * The reader's job is to tell four silences apart: no path, no repository, no
 * tags, and a repository it could not read. Collapsing any two is how a card
 * says "no releases" about a project that shipped yesterday.
 *
 * Repository cases run against a real one in a temp directory, because the
 * question is what git answers. The fleet's bound and deadline go through the
 * injected reader, the seam that makes them observable without a hung git.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after } from "node:test";

import {
  dayOfUnix,
  readChangelogAt,
  readFleetReleases,
  readProjectReleases,
} from "../server/runtime/project-releases.ts";

const TEMP_ROOT = realpathSync(mkdtempSync(join(tmpdir(), "stelow-release-reader-")));
after(() => rmSync(TEMP_ROOT, { recursive: true, force: true }));

let counter = 0;

/** A fresh directory per case; no case may observe another case's files. */
function dirFor(label) {
  const dir = join(TEMP_ROOT, `${label}-${counter++}`);
  mkdirSync(dir, { recursive: true });
  return dir;
}

function git(cwd, args, env = {}) {
  return execFileSync(
    "git",
    ["-c", "user.email=reader@example.com", "-c", "user.name=Release Reader", ...args],
    { cwd, encoding: "utf8", env: { ...process.env, ...env } },
  );
}

function initRepo(label) {
  const dir = dirFor(label);
  git(dir, ["init", "-q"]);
  return dir;
}

/** Commit with a pinned date so a tag's day is the fixture's, never today's. */
function commit(dir, day, files = {}) {
  for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "--allow-empty", "-m", `work ${day}`], {
    GIT_AUTHOR_DATE: `${day}T12:00:00Z`,
    GIT_COMMITTER_DATE: `${day}T12:00:00Z`,
  });
}

function tag(dir, name) {
  git(dir, ["tag", name]);
}

function read(path) {
  return readProjectReleases({ projectId: `project-${counter}`, name: "Probe", path });
}

test("dayOfUnix formats a stamp as a calendar day and rejects non-days", () => {
  assert.equal(dayOfUnix(1667260800), "2022-11-01");
  assert.equal(dayOfUnix(0), "");
  assert.equal(dayOfUnix(-1), "");
  assert.equal(dayOfUnix(Number.NaN), "");
});

test("a missing path, a file, and a plain directory are three named silences", async () => {
  const missing = await read(join(TEMP_ROOT, "never-created"));
  assert.equal(missing.state, "path-missing");
  assert.deepEqual(missing.releases, []);
  assert.equal(missing.newest, null);

  // A file is not a project directory either, and must not read as no-repo.
  const file = join(dirFor("file"), "not-a-project");
  writeFileSync(file, "hello\n");
  assert.equal((await read(file)).state, "path-missing");

  const plain = dirFor("plain");
  writeFileSync(join(plain, "README.md"), "# not a repo\n");
  const result = await read(plain);
  assert.equal(result.state, "no-repo");
  assert.deepEqual(result.releases, []);
});

test("a repository with no tags reads no-tags", async () => {
  const repo = initRepo("untagged");
  commit(repo, "2026-10-01", { "README.md": "# untagged\n" });

  const result = await read(repo);
  assert.equal(result.state, "no-tags");
  assert.deepEqual(result.releases, []);
  assert.equal(result.newest, null);
});

test("a nested repository does not inherit the parent repository's tags", async () => {
  const parent = initRepo("parent");
  commit(parent, "2026-09-01", { "README.md": "# parent\n" });
  tag(parent, "v0.5.0");

  const plainChild = join(parent, "plainchild");
  mkdirSync(plainChild);
  const repoChild = join(parent, "repoch");
  mkdirSync(repoChild);
  git(repoChild, ["init", "-q"]);

  const parentRead = await read(parent);
  assert.equal(parentRead.state, "ok");
  assert.equal(parentRead.releases.length, 1, "the parent is the control: it has a row to inherit");

  const plainChildState = (await read(plainChild)).state;
  assert.equal(plainChildState, "no-repo", "a plain subdirectory is not a repository of its own");

  const child = await read(repoChild);
  assert.equal(child.state, "no-tags", "git discovers upward; the child is its own root");
  assert.deepEqual(child.releases, [], "the child must not show the parent's release");
});

test("a repository with tags and a changelog at the tag reads ok, newest first", async () => {
  const repo = initRepo("documented");
  const prose = (version, day, text) => `## ${version} (${day})\n\n  ${text}\n`;
  const v1Changelog = `# Changelog\n\n${prose("0.1.0", "2026-09-01", "First release prose.")}`;
  const v2Changelog = `# Changelog\n\n${prose("0.2.0", "2026-10-01", "Second release prose.")}\n${prose("0.1.0", "2026-09-01", "First release prose.")}`;

  commit(repo, "2026-09-01", { "CHANGELOG.md": v1Changelog });
  tag(repo, "v0.1.0");
  commit(repo, "2026-10-01", { "CHANGELOG.md": v2Changelog });
  tag(repo, "v0.2.0");

  // The working tree lies about the past; the tag's copy is what shipped.
  writeFileSync(join(repo, "CHANGELOG.md"), "## 9.9.9 (2027-01-01)\n\n  unreleased speculation\n");

  const result = await read(repo);
  assert.equal(result.state, "ok");
  assert.deepEqual(result.releases.map((row) => row.version), ["0.2.0", "0.1.0"]);
  assert.deepEqual(result.releases.map((row) => row.day), ["2026-10-01", "2026-09-01"]);
  assert.deepEqual(result.releases.map((row) => row.documented), [true, true]);
  assert.deepEqual(result.releases.map((row) => row.takeaway), [
    "Second release prose.",
    "First release prose.",
  ]);
  assert.equal(result.newest.version, "0.2.0");
  assert.equal(result.undocumentedCount, 0);
  assert.equal(result.notesAhead, false);
});

test("a tag without a changelog entry is a row, and flags reach the caller", async () => {
  const repo = initRepo("undocumented");
  const changelog = [
    "# Changelog",
    "",
    "## 0.3.0 (2026-10-05)",
    "- written but not tagged",
    "",
    "## 0.1.0 (2026-09-01)",
    "- the first release",
  ].join("\n");

  commit(repo, "2026-09-01", { "CHANGELOG.md": changelog });
  tag(repo, "v0.1.0");
  commit(repo, "2026-10-01", { "README.md": "# still 0.2.0\n" });
  tag(repo, "v0.2.0");

  const result = await read(repo);
  assert.equal(result.state, "ok", "a tag with no notes is a release with no takeaway, not silence");
  assert.deepEqual(result.releases.map((row) => row.version), ["0.2.0", "0.1.0"]);
  assert.equal(result.releases[0].documented, false);
  assert.equal(result.releases[0].takeaway, null);
  assert.equal(result.releases[1].documented, true);
  assert.equal(result.undocumentedCount, 1);
  assert.equal(result.notesAhead, true, "the changelog documents 0.3.0 while the newest tag is 0.2.0");
});

test("a repository git cannot read reads unreadable, never no-tags", async () => {
  const repo = initRepo("corrupt");
  commit(repo, "2026-10-01", { "CHANGELOG.md": "# Changelog\n\n## 0.1.0 (2026-10-01)\n\n- notes\n" });
  tag(repo, "v0.1.0");

  // A packed ref naming an object this repository does not have: git itself
  // fails the tag walk, which is the corruption this state exists to name.
  writeFileSync(
    join(repo, ".git", "packed-refs"),
    "deadbeefdeadbeefdeadbeefdeadbeefdeadbeef refs/tags/v9.9.9\n",
  );

  const broken = await read(repo);
  assert.equal(broken.state, "unreadable");
  assert.deepEqual(broken.releases, []);

  // Same path, readable again: the failure was the read, not the directory.
  rmSync(join(repo, ".git", "packed-refs"), { force: true });
  assert.equal((await read(repo)).state, "ok");
});

test("tags that are not versions never become records, however many there are", async () => {
  const plain = initRepo("nonversions");
  commit(plain, "2026-10-01", { "README.md": "# bookmarks\n" });
  tag(plain, "archive/stash-0");
  tag(plain, "pre-main-old");
  const nothing = await read(plain);
  assert.equal(nothing.state, "no-record");
  assert.deepEqual(nothing.releases, []);
  assert.equal(nothing.newest, null);

  // A bounded tag walk would have to count these before the version filter and
  // could drop the only release off the end of it, reporting none recorded.
  const flooded = initRepo("tag-flood");
  commit(flooded, "2026-09-01", { "CHANGELOG.md": "# Changelog\n\n## 0.1.0 (2026-09-01)\n\n- notes\n" });
  tag(flooded, "v0.1.0");
  for (let index = 1; index <= 31; index += 1) {
    git(flooded, ["tag", `nightly-2026-10-${String(index).padStart(2, "0")}`]);
  }

  const result = await read(flooded);
  assert.equal(result.state, "ok", "a flood of non-version tags is not an empty release record");
  assert.deepEqual(result.releases.map((row) => row.version), ["0.1.0"]);
  assert.equal(result.releases[0].documented, true);
});

test("the changelog is read at the newest RELEASE tag, not at a newer tag that is not a version", async () => {
  const repo = initRepo("nightly-newer");
  const changelog = "# Changelog\n\n## 0.1.0 (2026-09-01)\n\n  Shipped the first release.\n";
  commit(repo, "2026-09-01", { "CHANGELOG.md": changelog });
  tag(repo, "v0.1.0");

  // A nightly tag newer than every version tag, on a commit with no changelog:
  // reading there would report a documented release as undocumented.
  git(repo, ["rm", "-q", "CHANGELOG.md"]);
  commit(repo, "2026-10-20");
  tag(repo, "nightly-2026-10-20");

  const result = await read(repo);
  assert.equal(result.state, "ok");
  assert.deepEqual(result.releases.map((row) => row.version), ["0.1.0"], "the nightly tag is not a release row");
  assert.equal(result.releases[0].documented, true, "its notes were read at v0.1.0");
  assert.equal(result.releases[0].takeaway, "Shipped the first release.");
  assert.equal(result.undocumentedCount, 0);
  assert.equal(result.newest.version, "0.1.0");
});

test("the changelog read is classified: absent stays ok, an overrun is unreadable", async () => {
  const empty = initRepo("no-changelog");
  commit(empty, "2026-09-01", { "README.md": "# no notes here\n" });
  tag(empty, "v0.1.0");
  // Absent is an answer; turning it into `unreadable` would make every
  // notes-less project look broken.
  assert.equal((await readChangelogAt(empty, "v0.1.0")).kind, "absent");
  const undocumented = await read(empty);
  assert.equal(undocumented.state, "ok");
  assert.equal(undocumented.releases[0].documented, false);
  assert.equal(undocumented.releases[0].takeaway, null);
  assert.equal(undocumented.undocumentedCount, 1);

  const heavy = initRepo("oversized-changelog");
  const padding = "- filler line for the bounded read overrun\n".repeat(120_000);
  assert.ok(padding.length > 4 * 1024 * 1024, "the fixture must exceed the reader's buffer");
  commit(heavy, "2026-09-01", {
    "CHANGELOG.md": `# Changelog\n\n## 0.1.0 (2026-09-01)\n\n- the notes exist\n\n${padding}`,
  });
  tag(heavy, "v0.1.0");
  assert.equal((await readChangelogAt(heavy, "v0.1.0")).kind, "unreadable", "a read that failed is not a file that is absent");
  const broken = await read(heavy);
  assert.equal(broken.state, "unreadable", "a changelog that could not be read is not an undocumented release");
  assert.deepEqual(broken.releases, []);
  assert.equal(broken.undocumentedCount, 0, "no release may be marked undocumented by a read that never happened");
});

test("a symlinked checkout reads ok, not `not a repository`", async () => {
  const repo = initRepo("symlink-target");
  commit(repo, "2026-09-01", { "CHANGELOG.md": "# Changelog\n\n## 0.1.0 (2026-09-01)\n\n- notes\n" });
  tag(repo, "v0.1.0");
  const link = join(TEMP_ROOT, "symlink-project");
  symlinkSync(repo, link, "dir");

  // git reports the resolved toplevel; a project path that names the same place
  // through a link is the same repository, not a directory outside one.
  const result = await read(link);
  assert.equal(result.state, "ok");
  assert.equal(result.newest.version, "0.1.0");
});

test("readFleetReleases settles every project, bad ones included", async () => {
  const good = initRepo("fleet-good");
  commit(good, "2026-10-01", { "CHANGELOG.md": "# Changelog\n\n## 0.1.0 (2026-10-01)\n\n- notes\n" });
  tag(good, "v0.1.0");

  const fleet = await readFleetReleases([
    { projectId: "good", name: "Good", path: good },
    { projectId: "gone", name: "Gone", path: join(TEMP_ROOT, "absent-project") },
    { projectId: "none", name: "None", path: null },
    { projectId: "plain", name: "Plain", path: dirFor("fleet-plain") },
  ]);

  assert.deepEqual(fleet.map((entry) => entry.projectId), ["good", "gone", "none", "plain"]);
  assert.deepEqual(fleet.map((entry) => entry.state), ["ok", "path-missing", "no-repo", "no-repo"]);
  assert.equal(fleet[0].releases.length, 1, "one bad project must not blank a good one");
  assert.equal(fleet[0].newest.version, "0.1.0");
  assert.equal(fleet[1].newest, null);
});
