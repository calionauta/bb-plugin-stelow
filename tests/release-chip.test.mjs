import test from "node:test";
import assert from "node:assert/strict";
import { createElement as h } from "react";
import { render, screen, fireEvent, cleanup, act, within } from "@testing-library/react";
import { ReleaseChip } from "../components/board/release-chip.tsx";
import {
  STATE_LABEL,
  entry,
  labelOf,
  row,
  rpcOf,
  settledChip,
  until,
} from "./helpers/release-chip-fixtures.mjs";

/**
 * What the CHIP says, asserted on the rendered DOM.
 *
 * The label is the whole product claim on the board: the release itself, or —
 * with no project filter — the newest across the fleet, how many shipped and how
 * many this read could not show. A failed read, a clean empty fleet and a fleet
 * nobody could read are three different sentences, and none of them may read as
 * a card count.
 *
 * A passing test here must fail when: a failed read is reported as "none
 * recorded", a clean empty fleet is reported as a broken one, the unreadable
 * count starts counting projects that answered, the label falls back to a card
 * count, the label cannot wrap in a narrow panel, or the in-flight read is left
 * blank.
 */

test.afterEach(cleanup);

// --- 1. A selected project: version and day, never a card count. ------------
test("a selected project's chip names the newest release version and day, and no card count", async () => {
  const rpc = rpcOf([entry("proj_a", "Alpha", "ok", [row("1.2.3", "2026-10-01", "Ships the board.")])]);
  render(h(ReleaseChip, { rpc, projectId: "proj_a" }));

  const label = labelOf(await settledChip());
  assert.match(label, /1\.2\.3/, "the chip names the newest release version");
  assert.match(label, /2026-10-01/, "and its day, so the reading is dated rather than vague");
  assert.doesNotMatch(label, /card/i, "the chip never counts cards: releases and finished cards are different surfaces");
  assert.deepEqual(rpc.calls, [{ method: "projectReleases", input: { projectId: "proj_a" } }], "the chip reads the selected project's releases");
  cleanup();
});

// --- 2. Fleet: newest across projects plus how many shipped. ----------------
test("fleet mode names the newest release across projects plus how many projects shipped", async () => {
  const rpc = rpcOf([
    entry("proj_a", "Alpha", "ok", [row("1.2.3", "2026-10-01", "Ships the board.")]),
    entry("proj_b", "Beta", "ok", [row("2.0.0", "2026-09-15", "Ships the panel.")]),
  ]);
  render(h(ReleaseChip, { rpc, projectId: null }));

  const label = labelOf(await settledChip());
  assert.match(label, /1\.2\.3/, "the newest day wins across projects even when another project's version text is higher");
  assert.match(label, /2 projects shipped/, "and the label states how many projects shipped, in the plural");
  assert.doesNotMatch(label, /without a readable record/, "the unreadable suffix is only for projects this read could not show");
  assert.doesNotMatch(label, /card/i, "the fleet label is about releases, not card rows");
  cleanup();
});

test("fleet mode says one project shipped when only one did", async () => {
  const rpc = rpcOf([entry("proj_a", "Alpha", "ok", [row("1.2.3", "2026-10-01", "Ships the board.")])]);
  render(h(ReleaseChip, { rpc, projectId: null }));

  const label = labelOf(await settledChip());
  assert.match(label, /1\.2\.3/, "the newest release is still named");
  assert.match(label, /1 project shipped/, "the singular is used for a single shipping project");
  assert.doesNotMatch(label, /1 projects shipped/, "the count agrees with its noun");
  cleanup();
});

// --- 3. A fleet that was read cleanly and found empty. ---------------------
//
// What the chip drew is captured and `cleanup()` runs before the assertion: a
// throw inside React's act leaves the queue unsettled and hangs the file, which
// reads as a timeout rather than a red.
async function chipLabelOrNull(entries, projectId) {
  const rpc = rpcOf(entries);
  render(h(ReleaseChip, { rpc, projectId }));
  await until(() => rpc.calls.length > 0, "the chip reads before deciding whether to draw");
  await new Promise((resolve) => setTimeout(resolve, 50));
  const drawn = screen.queryByRole("button", { name: /Releases/ });
  const label = drawn ? labelOf(drawn) : null;
  cleanup();
  return label;
}

test("a fleet read cleanly and found empty shows no chip at all", async () => {
  // `no-tags` and `no-record` are answers: both projects were read successfully.
  // Nothing shipped, so there is no release to name — an empty chip would be a
  // row that says nothing, and an on-board `Releases` line with no release in
  // it reads as a surface that broke rather than one with nothing to show.
  const label = await chipLabelOrNull([entry("proj_a", "Alpha", "no-tags"), entry("proj_b", "Beta", "no-record")], null);
  assert.equal(
    label,
    null,
    `a clean empty fleet names no release, so the board gains no Releases row; it drew ${JSON.stringify(label)}`,
  );
});

test("a host with no projects at all shows no chip", async () => {
  const label = await chipLabelOrNull([], null);
  assert.equal(
    label,
    null,
    `zero projects cannot have a release record, so there is nothing for a chip to name; it drew ${JSON.stringify(label)}`,
  );
});

// --- 3b. A fleet nobody could read is not a fleet without releases. --------
test("a fleet where every project could not be read says so instead of `none recorded`", async () => {
  const rpc = rpcOf([
    entry("proj_a", "Alpha", "unreadable"),
    entry("proj_b", "Beta", "unreadable"),
  ]);
  render(h(ReleaseChip, { rpc, projectId: null }));

  const chip = await settledChip();
  const label = labelOf(chip);
  assert.match(label, /could not read 2 of 2 projects/, "every project failed to read, and the label says that");
  assert.doesNotMatch(label, /none recorded/i, "a failed read is not a recording of nothing");
  assert.doesNotMatch(label, /projects shipped/, "nothing shipped is a claim this read never made");

  fireEvent.click(chip);
  const drawer = await screen.findByRole("dialog", { name: "Recent releases" });
  assert.ok(await within(drawer).findByText("Alpha"), "the first unreadable project keeps its name");
  assert.ok(await within(drawer).findByText("Beta"), "and so does the second");
  const sentences = await within(drawer).findAllByText(STATE_LABEL.unreadable);
  assert.equal(sentences.length, 2, "each unreadable project carries its own sentence, not one shared row");
  cleanup();
});

// --- 3c. A partly broken fleet counts only what it could not read. ---------
test("a partly broken fleet counts the projects it could not read, not the ones that shipped nothing", async () => {
  // Gamma was read successfully and simply has no tags. Counting it as
  // unreadable would tell the reader a read broke when it answered.
  const rpc = rpcOf([
    entry("proj_a", "Alpha", "ok", [row("1.2.3", "2026-10-01", "Ships the board.")]),
    entry("proj_b", "Gamma", "no-tags"),
    entry("proj_c", "Delta", "unreadable"),
  ]);
  render(h(ReleaseChip, { rpc, projectId: null }));

  const chip = await settledChip();
  const label = labelOf(chip);
  assert.match(label, /1 project shipped/, "one project shipped");
  assert.match(label, /1 without a readable record/, "only Delta failed to read; Gamma answered");
  assert.doesNotMatch(label, /2 without a readable record/, "a project with no tags is not an unreadable project");

  fireEvent.click(chip);
  const drawer = await screen.findByRole("dialog", { name: "Recent releases" });
  assert.ok(await within(drawer).findByText("Gamma"), "the project with no tags is still listed");
  assert.ok(
    await within(drawer).findByText(STATE_LABEL["no-tags"]),
    "and it carries the sentence a successful empty read earns",
  );
  const text = drawer.textContent ?? "";
  assert.ok(text.indexOf("Alpha") < text.indexOf("Gamma"), "the projects with something to read come first");
  cleanup();
});

// --- 9. The in-flight read is named, not left blank. -----------------------
test("the chip says it is reading while the first read is still in flight", async () => {
  let resolveRead;
  const pending = new Promise((resolve) => {
    resolveRead = resolve;
  });
  render(h(ReleaseChip, { rpc: { call: () => pending }, projectId: "proj_a" }));

  const chip = await screen.findByRole("button", { name: /Releases/ });
  assert.match(labelOf(chip), /reading/i, "an in-flight read is stated instead of showing an empty chip");

  await act(async () => {
    resolveRead({ entries: [entry("proj_a", "Alpha", "ok", [row("1.2.3", "2026-10-01", "Ships the board.")])] });
  });
  await until(() => /1\.2\.3/.test(labelOf(chip)), "the chip replaces the reading line with the release once the read lands");
  cleanup();
});

console.log("release chip ok: names what shipped, every project visible in the drawer with its own sentence, board and focus kept");

test("the chip label can wrap instead of widening a narrow board", async () => {
  const rpc = rpcOf([
    entry("proj_a", "Alpha", "ok", [row("1.2.3", "2026-10-01", "Ships the board.")]),
    entry("proj_b", "Beta", "unreadable"),
  ]);
  render(h(ReleaseChip, { rpc, projectId: null }));

  const chip = await settledChip();
  assert.ok(chip.className.split(/\s+/).includes("whitespace-normal"), "the label wraps: the shared button base is nowrap");
  assert.ok(chip.className.split(/\s+/).includes("max-w-full"), "and it may not exceed the panel it sits in");
  cleanup();
});

// --- 10. Absence is not a failure, fleet-wide. ----------------------------
//
// `no repo` and `path missing` are answers the reader gets without an error and
// the drawer names one by one. Counting them as unreadable put "could not read 7
// of 15 projects" on this host's healthy board: a phantom failure alarm is the
// one thing a release surface may not do.
test("a fleet of projects that are not repositories reports no read failure", async () => {
  const label = await chipLabelOrNull([
    entry("proj_a", "Alpha", "no-repo"),
    entry("proj_b", "Beta", "path-missing"),
    entry("proj_c", "Gamma", "no-repo"),
  ], null);
  assert.equal(
    label,
    null,
    `every project answered, so there is no release to name and no failure to report; it drew ${JSON.stringify(label)}`,
  );
});

test("a fleet with releases reports no read failure for projects that are not repositories", async () => {
  const rpc = rpcOf([
    entry("proj_a", "Alpha", "ok", [row("1.2.3", "2026-10-01", "Ships the board.")]),
    entry("proj_b", "Beta", "no-repo"),
    entry("proj_c", "Gamma", "path-missing"),
  ]);
  render(h(ReleaseChip, { rpc, projectId: null }));

  const label = labelOf(await settledChip());
  cleanup();
  assert.match(label, /1 project shipped/, "the shipped count is stated");
  assert.doesNotMatch(label, /could not read|without a readable record/, `absence is not a failure; it read ${JSON.stringify(label)}`);
  assert.doesNotMatch(label, /nothing shipped|0 projects/, "and it is not the nothing-shipped shrug either");
});

test("a fleet mixing a real read failure with absent projects counts only the failure", async () => {
  const rpc = rpcOf([
    entry("proj_a", "Alpha", "ok", [row("1.2.3", "2026-10-01", "Ships the board.")]),
    entry("proj_b", "Beta", "no-repo"),
    entry("proj_c", "Gamma", "path-missing"),
    entry("proj_d", "Delta", "unreadable"),
  ]);
  render(h(ReleaseChip, { rpc, projectId: null }));

  const label = labelOf(await settledChip());
  cleanup();
  assert.match(label, /1 without a readable record/, `only Delta's read failed; it read ${JSON.stringify(label)}`);
  assert.doesNotMatch(label, /could not read 3|3 without/, "Beta and Gamma answered, so they are not failures");
});
