/**
 * One call answers both board states, and its wire shape is the product claim.
 *
 * Two facts this file exists to keep: an unreadable project and a project with
 * no tags may never arrive as the same string (they read as the same silence on
 * a board), and a project id nothing answers to refuses rather than answering
 * "not a repository" about a project that does not exist.
 *
 * The handler is exercised through a fake host, so the assertions are about the
 * wire the app receives, not about git — the dialect and spine rules have their
 * own files next door.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after } from "node:test";

import { projectReleasesContract } from "../server/project-releases-contract.ts";
import { buildProjectReleases } from "../server/runtime/release-surfaces.ts";

const CONTRACT = projectReleasesContract.projectReleases;
const TEMP_ROOT = realpathSync(mkdtempSync(join(tmpdir(), "stelow-release-contract-")));
after(() => rmSync(TEMP_ROOT, { recursive: true, force: true }));

/** A host whose project list and per-project source are the fixture's. */
function fakeBb(projects) {
  return {
    sdk: {
      projects: {
        list: async () => projects.map(({ id, name }) => ({ id, name })),
        get: async ({ projectId }) => {
          const found = projects.find((project) => project.id === projectId);
          if (!found) throw new Error(`no project ${projectId}`);
          return { sources: [{ path: found.path, isDefault: true }] };
        },
      },
    },
  };
}

function repositoryWithTag(label, version) {
  const dir = join(TEMP_ROOT, label);
  const git = (args) =>
    execFileSync("git", ["-c", "user.email=c@example.com", "-c", "user.name=Contract", ...args], {
      cwd: dir,
      encoding: "utf8",
    });
  execFileSync("mkdir", ["-p", dir]);
  git(["init", "-q"]);
  writeFileSync(join(dir, "CHANGELOG.md"), `# Changelog\n\n## ${version} - 2026-10-01\n\n- shipped it\n`);
  git(["add", "-A"]);
  git(["commit", "-q", "-m", "work"]);
  git(["tag", version]);
  return dir;
}

/** Every scalar the contract promises, including the ones that are null. */
const ROW = { version: "1.0.0", day: "2026-10-01", documented: true, takeaway: "shipped it" };

test("input accepts no argument, null, an empty object and a real id", () => {
  for (const input of [undefined, null, {}, { projectId: null }, { projectId: "proj_1" }]) {
    assert.doesNotThrow(() => CONTRACT.input.parse(input), `refused ${JSON.stringify(input)}`);
  }
  assert.throws(() => CONTRACT.input.parse({ projectId: "p", extra: true }), /unrecognized|Unrecognized/);
});

test("output refuses a field that arrives undefined and accepts null", () => {
  const entry = {
    projectId: "proj_1",
    name: "One",
    state: "ok",
    newest: ROW,
    releases: [ROW],
    undocumentedCount: 0,
    notesAhead: false,
  };
  const parsed = CONTRACT.output.parse({ entries: [entry] });
  assert.deepEqual(parsed.entries[0], entry, "a complete entry survives the wire unchanged");

  for (const key of Object.keys(entry)) {
    const broken = { ...entry, [key]: undefined };
    assert.throws(
      () => CONTRACT.output.parse({ entries: [broken] }),
      () => true,
      `an undefined ${key} must be refused, never omitted`,
    );
  }

  const absentTakeaway = { ...ROW, takeaway: null };
  assert.equal(
    CONTRACT.output.parse({ entries: [{ ...entry, newest: absentTakeaway, releases: [absentTakeaway] }] })
      .entries[0].releases[0].takeaway,
    null,
    "an absent takeaway crosses as null",
  );
});

test("a project id nothing answers to refuses and names the door", async () => {
  const bb = fakeBb([{ id: "proj_1", name: "One", path: null }]);
  await assert.rejects(
    () => buildProjectReleases(bb, { projectId: "proj_missing" }),
    (error) => {
      assert.match(error.message, /proj_missing/, "the refusal names the id it refused");
      assert.match(error.message, /Pick an existing project/, "the refusal names a valid redirect");
      return true;
    },
  );
});

test("unreadable and no-tags stay two different strings on one successful call", async () => {
  const withTag = repositoryWithTag("shipped", "v1.0.0");
  const missing = join(TEMP_ROOT, "not-there");
  const bb = fakeBb([
    { id: "proj_shipped", name: "Shipped", path: withTag },
    { id: "proj_missing", name: "Missing", path: missing },
    { id: "proj_no_source", name: "Sourceless", path: null },
  ]);

  const result = await buildProjectReleases(bb, {});
  const states = result.entries.map((entry) => entry.state);

  assert.equal(result.entries.length, 3, "every project answers, including the broken ones");
  assert.ok(states.includes("ok"), `no project read as shippable: ${states.join(", ")}`);
  assert.ok(states.includes("path-missing"), `a vanished path did not say so: ${states.join(", ")}`);
  assert.ok(states.includes("no-repo"), `a sourceless project did not say so: ${states.join(", ")}`);
  assert.notEqual(
    new Set(states.filter((state) => state !== "ok")).size,
    1,
    "two different silences collapsed into one sentence",
  );

  for (const entry of result.entries) {
    for (const key of ["projectId", "name", "state", "newest", "releases", "undocumentedCount", "notesAhead"]) {
      assert.notEqual(entry[key], undefined, `${entry.projectId} arrived without ${key}`);
    }
    for (const row of entry.releases) {
      assert.equal(typeof row.day, "string", "a day crosses as text, never a Date");
    }
  }
  // Passing the schema is not the whole claim: the answer must still say what
  // the fixture shipped, or a handler that answered `no-tags` about everything
  // would satisfy it. So the parse is checked against the answer it carried.
  const parsed = CONTRACT.output.parse(result);
  assert.deepEqual(
    parsed.entries.map((entry) => entry.projectId),
    result.entries.map((entry) => entry.projectId),
    "the parse keeps every project, in the order the handler answered",
  );
  const shipped = parsed.entries.find((entry) => entry.projectId === "proj_shipped");
  assert.equal(shipped.state, "ok", "the documented repository still reads ok through the wire");
  assert.equal(shipped.newest?.version, "1.0.0", "and its newest release survives the wire");
  assert.equal(shipped.newest?.takeaway, "shipped it", "with the notes it was read from");
});

test("the wire refuses extra fields and counts that are not whole non-negative numbers", () => {
  const entry = {
    projectId: "proj_1",
    name: "One",
    state: "ok",
    newest: ROW,
    releases: [ROW],
    undocumentedCount: 0,
    notesAhead: false,
  };
  // Strict on both levels: a handler bug that adds a field is a refusal, not a
  // silently stripped key the component would never see.
  assert.throws(
    () => CONTRACT.output.parse({ entries: [{ ...entry, invented: true }] }),
    /unrecognized|Unrecognized/,
    "an extra field on an entry must be refused",
  );
  assert.throws(
    () => CONTRACT.output.parse({ entries: [entry], invented: true }),
    /unrecognized|Unrecognized/,
    "an extra field on the answer must be refused",
  );
  assert.throws(
    () => CONTRACT.output.parse({ entries: [{ ...entry, undocumentedCount: -1 }] }),
    /too_small|greater than or equal|nonnegative|non-negative/i,
    "a negative count must be refused",
  );
  assert.throws(
    () => CONTRACT.output.parse({ entries: [{ ...entry, undocumentedCount: 0.5 }] }),
    /int|integer/i,
    "a fractional count must be refused",
  );
});

test("an empty fleet is a successful call with zero rows", async () => {
  const result = await buildProjectReleases(fakeBb([]), {});
  assert.deepEqual(result.entries, []);
  assert.deepEqual(
    CONTRACT.output.parse(result).entries,
    [],
    "zero entries is a valid answer, and the parse keeps it zero rather than inventing a project",
  );
});

test("one project answers alone without reading the fleet", async () => {
  const dir = repositoryWithTag("single", "v2.3.4");
  const bb = fakeBb([
    { id: "proj_single", name: "Single", path: dir },
    { id: "proj_broken", name: "Broken", path: join(TEMP_ROOT, "gone") },
  ]);
  const result = await buildProjectReleases(bb, { projectId: "proj_single" });
  assert.equal(result.entries.length, 1);
  assert.equal(result.entries[0].projectId, "proj_single");
  assert.equal(result.entries[0].state, "ok");
  assert.equal(result.entries[0].newest?.version, "2.3.4", "the leading v is stripped on the wire");
});
