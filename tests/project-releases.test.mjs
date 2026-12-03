/**
 * The release record is assembled from two sources that disagree by design:
 * tags say what shipped and when, the changelog says what it meant. Every rule
 * that decides how those two are joined lives in `lib/project-releases.mjs`, so
 * it is exercised here with text and tag lists only — no repository, no clock.
 *
 * The failure this file exists to catch is a row that is confidently wrong:
 * a `[Unreleased]` section presented as a release, a body cut at the inner
 * `## What's Changed` heading so its takeaway is the first bullet of the wrong
 * section, a prerelease borrowing the notes of the release beside it, or a
 * version-ordered list putting six-week-old work above yesterday's.
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  RELEASE_WINDOW,
  buildReleaseRows,
  byRecency,
  extractTakeaway,
  normalizeVersion,
  parseReleaseHeadings,
  releaseTags,
  summarizeFleet,
  summarizeRelease,
} from "../lib/project-releases.mjs";

test("the four changelog dialects parse to their version and day", () => {
  const dialects = [
    "## [0.87.0](https://x/compare/v0.86.0...v0.87.0) (2026-10-20)",
    "## [0.21.0] - 2026-09-17",
    "## 0.57.0 (2026-10-25)",
    "## [v0.1.1] - 2026-08-28",
  ];
  const parsed = dialects.map((heading) =>
    parseReleaseHeadings(`${heading}\n\n- shipped a thing\n`).map(({ version, day }) => ({ version, day })),
  );

  assert.deepEqual(parsed, [
    [{ version: "0.87.0", day: "2026-10-20" }],
    [{ version: "0.21.0", day: "2026-09-17" }],
    [{ version: "0.57.0", day: "2026-10-25" }],
    [{ version: "0.1.1", day: "2026-08-28" }],
  ]);
});

test("[Unreleased] never becomes a release, including mid-file", () => {
  const changelog = [
    "# Changelog",
    "",
    "## [Unreleased]",
    "",
    "- work in progress",
    "",
    "## 0.2.0 (2026-10-20)",
    "",
    "- shipped two",
    "",
    "## [Unreleased]",
    "",
    "- more work in progress",
    "",
    "## 0.1.0 - 2026-09-01",
    "",
    "- shipped one",
    "",
  ].join("\n");

  const entries = parseReleaseHeadings(changelog);
  assert.deepEqual(
    entries.map(({ version, day }) => ({ version, day })),
    [
      { version: "0.2.0", day: "2026-10-20" },
      { version: "0.1.0", day: "2026-09-01" },
    ],
  );
  assert.ok(
    entries.every((entry) => !/unreleased/i.test(entry.version)),
    `an Unreleased heading became a release: ${entries.map((entry) => entry.version).join(", ")}`,
  );
});

test("a release body ends at the next release heading, not at an inner H2", () => {
  const changelog = [
    "## 0.2.0 (2026-10-20)",
    "",
    "### Added",
    "",
    "- a thing",
    "",
    "## What's Changed",
    "",
    "- bullet one",
    "- bullet two",
    "",
    "## 0.1.0 - 2026-09-01",
    "",
    "- the older release",
    "",
  ].join("\n");

  const entries = parseReleaseHeadings(changelog);
  assert.equal(entries.length, 2, "the inner H2 must not start a new release entry");
  assert.ok(
    entries[0].body.includes("bullet two"),
    `the first body was cut at the inner H2: ${JSON.stringify(entries[0].body)}`,
  );
  assert.ok(
    !entries[0].body.includes("the older release"),
    "the first body must still stop at the next release heading",
  );

  const takeaway = extractTakeaway(entries[0].body);
  assert.ok(takeaway && takeaway.length > 0, "a release with bullets must have a takeaway");
  assert.equal(takeaway, "a thing");
});

test("takeaway prefers indented prose, then the first bullet, then nothing", () => {
  const proseAndBullet = "\n- first bullet\n\n  the prose why\n\n- second bullet\n";
  assert.equal(extractTakeaway(proseAndBullet), "the prose why", "prose is the why and wins");

  const bulletOnly = "\n- first bullet\n- second bullet\n";
  assert.equal(extractTakeaway(bulletOnly), "first bullet");

  assert.equal(extractTakeaway("\ntext at column zero is not a takeaway\n"), null);
  assert.equal(extractTakeaway(""), null);
});

test("only the exact version gets its own changelog entry", () => {
  const tags = [
    { version: "0.84.1-alpha", day: "2026-01-01" },
    { version: "0.84.1", day: "2026-01-02" },
  ];

  const partial = buildReleaseRows({
    tags,
    changelog: "## [0.84.1] - 2026-01-02\n\n- only the release notes\n",
  });
  assert.deepEqual(
    partial.rows.map(({ version, documented, takeaway }) => ({ version, documented, takeaway })),
    [
      { version: "0.84.1", documented: true, takeaway: "only the release notes" },
      { version: "0.84.1-alpha", documented: false, takeaway: null },
    ],
    "a prerelease must not borrow the notes of the release beside it",
  );

  const both = buildReleaseRows({
    tags,
    changelog: [
      "## 0.84.1 (2026-01-02)",
      "",
      "- exact notes",
      "",
      "## 0.84.1-alpha (2026-01-01)",
      "",
      "- alpha notes",
      "",
    ].join("\n"),
  });
  assert.deepEqual(
    both.rows.map(({ version, takeaway }) => ({ version, takeaway })),
    [
      { version: "0.84.1", takeaway: "exact notes" },
      { version: "0.84.1-alpha", takeaway: "alpha notes" },
    ],
  );
});

test("rows sort by day descending, then semver precedence — never by version text", () => {
  const tags = [
    { version: "0.9.0", day: "2026-10-20" },
    { version: "0.10.0", day: "2026-10-20" },
    { version: "v0.87.0", day: "2026-10-20" },
    { version: "1.4.0", day: "2026-09-01" },
  ];
  // Same day: precedence, not text. Text order would put 0.9.0 above 0.10.0,
  // and the chip names the first row as the newest release — so a text
  // tie-break reports an older release as the latest one.
  const expected = ["0.87.0", "0.10.0", "0.9.0", "1.4.0"];

  const once = releaseTags(tags);
  assert.deepEqual(once.map((tag) => tag.version), expected);
  assert.deepEqual(once.map((tag) => tag.day), [
    "2026-10-20",
    "2026-10-20",
    "2026-10-20",
    "2026-09-01",
  ]);

  // The pair the day cannot separate: 0.10.0 shipped after 0.9.0 and must lead it.
  const sameDay = releaseTags(tags.filter((tag) => tag.day === "2026-10-20"));
  assert.ok(
    sameDay.findIndex((tag) => tag.version === "0.10.0") <
      sameDay.findIndex((tag) => tag.version === "0.9.0"),
    `0.10.0 must outrank 0.9.0 on the same day: ${sameDay.map((tag) => tag.version).join(", ")}`,
  );

  // A comparator that is not a total order makes the same input sort two ways.
  assert.deepEqual(releaseTags(tags), once, "sorting the same input twice differs");
  assert.deepEqual(
    releaseTags([...tags].reverse()).map((tag) => tag.version),
    expected,
    "input order must not leak into the row order",
  );
  assert.deepEqual(
    [...tags]
      .map(({ version, day }) => ({ version: normalizeVersion(version), day }))
      .sort(byRecency)
      .map((tag) => tag.version),
    expected,
    "byRecency must agree with the order releaseTags produces",
  );
});

test("equal numeric triples keep the text comparison as a stable last resort", () => {
  // The shared parser ignores prerelease text, so it cannot separate these;
  // the order must still be total and repeatable, which is all the last resort
  // promises. (It does not claim prerelease precedence.)
  const tags = [
    { version: "1.0.0-alpha", day: "2026-10-20" },
    { version: "1.0.0-beta", day: "2026-10-20" },
    { version: "1.0.0", day: "2026-10-20" },
  ];
  const first = releaseTags(tags).map((tag) => tag.version);
  assert.deepEqual(
    first,
    ["1.0.0-beta", "1.0.0-alpha", "1.0.0"],
    `the text last resort is descending text order: ${first.join(", ")}`,
  );
  assert.deepEqual(
    releaseTags([...tags].reverse()).map((tag) => tag.version),
    first,
    "the same triple set must sort the same way whatever order it arrives in",
  );
});

test("non-semver tags never become rows", () => {
  const tags = [
    { version: "archive/stash-0", day: "2026-10-20" },
    { version: "pre-main-old", day: "2026-10-19" },
    { version: "v0.2.0", day: "2026-10-18" },
  ];

  assert.deepEqual(releaseTags(tags), [{ version: "0.2.0", day: "2026-10-18" }]);
  assert.deepEqual(
    buildReleaseRows({ tags, changelog: "## 0.2.0 (2026-10-18)\n\n- notes\n" }).rows.map((row) => row.version),
    ["0.2.0"],
  );
});

test("undocumentedCount covers the visible window only", () => {
  const tags = [
    { version: "0.7.0", day: "2026-10-07" },
    { version: "0.6.0", day: "2026-10-06" },
    { version: "0.5.0", day: "2026-10-05" },
    { version: "0.4.0", day: "2026-10-04" },
    { version: "0.3.0", day: "2026-10-03" },
    { version: "0.2.0", day: "2026-10-02" },
    { version: "0.1.0", day: "2026-10-01" },
  ];
  const summary = buildReleaseRows({
    tags,
    changelog: "## 0.7.0 (2026-10-07)\n\n- newest notes\n",
  });

  assert.equal(summary.rows.length, RELEASE_WINDOW, "the surface shows one window, not the history");
  assert.equal(summary.rows[0].version, "0.7.0");
  assert.equal(
    summary.undocumentedCount,
    RELEASE_WINDOW - 1,
    "undocumentedCount must count the window, not every tag ever made",
  );
});

test("notesAhead is true only when the changelog documents something newer", () => {
  const tags = [{ version: "0.86.0", day: "2026-10-01" }];

  assert.equal(
    buildReleaseRows({ tags, changelog: "## 0.87.0 (2026-10-20)\n\n- ahead of the tag\n" }).notesAhead,
    true,
  );
  assert.equal(
    buildReleaseRows({ tags, changelog: "## 0.86.0 (2026-10-01)\n\n- the tagged release\n" }).notesAhead,
    false,
    "the newest tag's own entry is not a changelog that ran ahead",
  );
  assert.equal(buildReleaseRows({ tags, changelog: null }).notesAhead, false);
  assert.equal(
    buildReleaseRows({ tags: [], changelog: "## 1.0.0 (2026-10-20)\n" }).notesAhead,
    false,
    "with no tag there is nothing for the changelog to be ahead of",
  );
});

test("summarizeRelease and summarizeFleet state one line each", () => {
  assert.equal(summarizeRelease([]), "No releases yet");
  assert.equal(summarizeRelease([{ version: "0.2.0", day: "2026-10-20" }]), "0.2.0 · 2026-10-20");

  const fleet = [
    { state: "ok", newest: { version: "0.2.0", day: "2026-10-20" } },
    { state: "ok", newest: { version: "1.0.0", day: "2026-10-25" } },
    { state: "no-tags", newest: null },
    { state: "unreadable", newest: { version: "9.9.9", day: "2027-01-01" } },
    { state: "ok", newest: null },
  ];
  assert.equal(summarizeFleet(fleet), "1.0.0 · 2 projects shipped");
  assert.equal(
    summarizeFleet([{ state: "ok", newest: { version: "0.2.0", day: "2026-10-20" } }]),
    "0.2.0 · 1 project shipped",
  );
  assert.equal(summarizeFleet([{ state: "no-tags", newest: null }]), "No releases recorded");
});

test("an Unreleased section does not donate its prose to the release above", () => {
  const text = [
    "## 0.2.0 (2026-10-20)",
    "- shipped two",
    "",
    "## [Unreleased]",
    "",
    "  work in progress paragraph that is not a release",
    "",
    "## 0.1.0 - 2026-09-01",
    "- shipped one",
  ].join("\n");
  const entries = parseReleaseHeadings(text);
  assert.deepEqual(
    entries.map((entry) => entry.version),
    ["0.2.0", "0.1.0"],
  );
  assert.equal(extractTakeaway(entries[0].body), "shipped two");
});
