/**
 * The reader's BOUNDS, through the seams that make them observable.
 *
 * The deadline and the concurrency cap are promises about work the board never
 * sees: a hung git, too many repositories at once. A timing test would be flaky,
 * so the reader takes an injected read function and an injected git runner, and
 * these cases assert the shape of the work — how many reads are inside at once,
 * whether the signal is aborted, and how many commands one project spawns.
 *
 * Split out of `project-releases-reader.test.mjs` when that file crossed the
 * repository's 400-line budget: this is a different subject (bounds, not
 * silences), so the seam is the one the file already had.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after } from "node:test";

import {
  readFleetReleases,
  readOneRelease,
  readProjectReleases,
} from "../server/runtime/project-releases.ts";

const TEMP_ROOT = realpathSync(mkdtempSync(join(tmpdir(), "stelow-release-bounds-")));
after(() => rmSync(TEMP_ROOT, { recursive: true, force: true }));

let counter = 0;

/** A real directory per case, because the reader stats the path before reading. */
function dirFor(label) {
  const dir = join(TEMP_ROOT, `${label}-${counter++}`);
  mkdirSync(dir, { recursive: true });
  return dir;
}

// --- The fleet's bound and its deadline, through the injected reader. ------

/** A project read cleanly and found with nothing to report. */
const okEntry = ({ projectId, name }) => ({
  projectId, name, state: "ok", newest: null, releases: [], undocumentedCount: 0, notesAhead: false,
});

/** Fixture projects for the injected reader, which never touches the path. */
const projectsOf = (count) =>
  Array.from({ length: count }, (_, index) => ({ projectId: `proj_${index}`, name: `Project ${index}`, path: `/f${index}` }));

/** A reader that records how many reads are inside it at once. */
function countingReader() {
  const seen = [];
  const stats = { inFlight: 0, max: 0 };
  const read = async (project) => {
    seen.push(project.projectId);
    stats.inFlight += 1;
    stats.max = Math.max(stats.max, stats.inFlight);
    await new Promise((resolve) => setTimeout(resolve, 5));
    stats.inFlight -= 1;
    return okEntry(project);
  };
  return { read, seen, stats };
}

/**
 * A reader that hangs until its signal aborts, then settles as git does when
 * its child is killed. A deadline that only raced would leave the signal
 * un-aborted, so `aborted` is the flag that proves the work was killed.
 */
function hangingReader(seen) {
  return (target, signal) =>
    new Promise((resolve) => {
      seen.signal = signal instanceof AbortSignal;
      signal?.addEventListener("abort", () => {
        seen.aborted = true;
        resolve({ ...okEntry(target), state: "unreadable" });
      });
    });
}

/** A rejection the suite can read, instead of a hang node has to kill. */
function withTimeout(promise, ms, message) {
  let timer;
  const guard = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([promise, guard]).finally(() => clearTimeout(timer));
}

test("a fleet reads four projects at a time and reads each of them exactly once", async () => {
  const projects = projectsOf(12);
  const reader = countingReader();
  const result = await readFleetReleases(projects, { read: reader.read });

  assert.equal(reader.stats.max, 4, `the bound is 4 reads in flight, saw ${reader.stats.max}`);
  assert.equal(result.length, 12, "no project is dropped when the workers finish");
  assert.deepEqual(
    result.map((entry) => entry.projectId),
    projects.map((project) => project.projectId),
    "every answer keeps its project's place in the input",
  );
  assert.deepEqual([...reader.seen].sort(), projects.map((p) => p.projectId).sort(), "each project is read exactly once");
  assert.ok(result.every((entry) => entry.state === "ok"), "an injected reader's answer is the answer");
});

test("the fleet's concurrency is configurable, and one means one", async () => {
  const reader = countingReader();
  const result = await readFleetReleases(projectsOf(6), { read: reader.read, concurrency: 1 });
  assert.equal(reader.stats.max, 1, "concurrency 1 must never have two reads inside the reader");
  assert.equal(result.length, 6, "serialising the reads must not lose a project");
});

test("the deadline aborts the read it cannot wait for instead of merely racing it", async () => {
  const project = projectsOf(1)[0];
  const paths = [
    ["fleet", (read) => readFleetReleases([project], { read, deadlineMs: 50 })],
    ["single", (read) => readOneRelease(project, { read, deadlineMs: 50 })],
  ];
  for (const [label, run] of paths) {
    const seen = { signal: false, aborted: false };
    const answer = await withTimeout(run(hangingReader(seen)), 2_000, `${label}: the deadline never fired`);
    const entry = Array.isArray(answer) ? answer[0] : answer;
    assert.equal(seen.signal, true, `${label}: the reader is handed the deadline's signal`);
    assert.equal(seen.aborted, true, `${label}: the deadline aborts the signal, so a hung git is killed, not left running`);
    assert.equal(entry.state, "unreadable", `${label}: a read that never answered is a failure, not an empty record`);
  }
});

// --- The spawned-command budget, counted rather than trusted. --------------
// The scope names a measurement — how many git commands one project read runs —
// and a criterion that names a measurement needs a test, or a regression that
// reads the changelog per row passes the suite.

test("one project read spawns one command per job, never one per row", async () => {
  const dir = dirFor("command-budget");
  const calls = [];
  const exec = async (cwd, args) => {
    calls.push(`${cwd === dir ? "." : cwd} git ${args.join(" ")}`);
    const verb = args[0];
    if (verb === "rev-parse") return { ok: true, stdout: `${dir}\n`, code: 0, aborted: false };
    if (verb === "for-each-ref") {
      return {
        ok: true,
        stdout: "v1.2.0 1767225600\nv1.1.0 1767139200\nv1.0.0 1767052800\n",
        code: 0,
        aborted: false,
      };
    }
    if (verb === "cat-file") return { ok: true, stdout: "", code: 0, aborted: false };
    if (verb === "show") {
      return {
        ok: true,
        stdout: "## 1.2.0 (2026-01-01)\n\n- newest\n\n## 1.1.0 (2025-12-31)\n\n- older\n\n## 1.0.0 (2025-12-30)\n\n- oldest\n",
        code: 0,
        aborted: false,
      };
    }
    return { ok: false, stdout: "", code: 1, aborted: false };
  };

  const result = await readProjectReleases({ projectId: "p", name: "P", path: dir }, { exec });

  assert.equal(result.state, "ok");
  assert.equal(result.releases.length, 3, "the fixture really produced three rows");
  assert.deepEqual(
    calls.map((line) => line.replace(/^.*git /, "").split(" ")[0]),
    ["rev-parse", "for-each-ref", "cat-file", "show"],
    "the reader spawns exactly the repo-root check, the spine, and one changelog pair",
  );
  assert.equal(calls.length, 4, "three rows must not mean four commands: the read is per project, not per row");
});
