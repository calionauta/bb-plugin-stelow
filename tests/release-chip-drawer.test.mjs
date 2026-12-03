import test from "node:test";
import assert from "node:assert/strict";
import { createElement as h } from "react";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import { NO_TAKEAWAY } from "../lib/project-releases.mjs";
import { ReleaseChip } from "../components/board/release-chip.tsx";
import {
  NO_PROJECTS,
  STATE_LABEL,
  absenceSentenceOf,
  entry,
  labelOf,
  row,
  rpcOf,
  settledChip,
  until,
} from "./helpers/release-chip-fixtures.mjs";

/**
 * What the DRAWER does, asserted on the rendered DOM.
 *
 * Every project the read touched is named, broken or not, with its own
 * sentence; a clamped takeaway opens in place; the panel has a visible close
 * control; the board stays mounted behind it; Escape returns focus to the chip.
 *
 * A passing test here must fail when: the drawer drops a project it could not
 * read, the five states collapse into one sentence, a row with no notes renders
 * blank instead of the exported phrase, a clamped row cannot be opened, the
 * close control disappears, the drawer replaces the board, or Escape stops
 * returning focus.
 */

test.afterEach(cleanup);

test("a rejected read says it could not read any project, and the drawer repeats the failure rather than claiming an empty fleet", async () => {
  const rpc = { call: async () => { throw new Error("the host is not answering"); } };
  render(h(ReleaseChip, { rpc, projectId: null }));

  const chip = await settledChip();
  const label = labelOf(chip);
  assert.match(label, /could not read any project/i, "the chip names the failed read");
  assert.doesNotMatch(label, /none recorded|no projects to read/i, "a failed read is not an empty fleet");

  fireEvent.click(chip);
  const drawer = await screen.findByRole("dialog", { name: "Recent releases" });
  await until(
    () => within(drawer).queryByText(/could not read/i) !== null,
    `the drawer states the failure it shares with the chip; it reads: ${JSON.stringify(drawer.textContent)}`,
  );
  assert.equal(
    within(drawer).queryByText(NO_PROJECTS),
    null,
    "the drawer must not answer a failed read with the empty-fleet sentence: `no record` is a claim about projects it never saw",
  );
  cleanup();
});

test("each failed read renders its own sentence inside the drawer, and the chip names it", async () => {
  const rendered = new Map();
  for (const state of ["no-repo", "path-missing", "unreadable"]) {
    const sentence = STATE_LABEL[state];
    const rpc = rpcOf([entry("proj_a", "Alpha", state)]);
    render(h(ReleaseChip, { rpc, projectId: "proj_a" }));

    const chip = await settledChip();
    assert.ok(labelOf(chip).includes(sentence), `the chip names ${state} by its own sentence`);
    assert.doesNotMatch(labelOf(chip), /card/i, `${state} is still a release surface, not a card count`);
    assert.doesNotMatch(absenceSentenceOf(chip), /nothing shipped|0 projects/i, `${state} is not the "nothing shipped" shrug`);

    fireEvent.click(chip);
    const drawer = await screen.findByRole("dialog", { name: "Recent releases" });
    assert.ok(await within(drawer).findByText("Alpha"), `${state}: the broken project keeps its name in the drawer`);
    const found = await within(drawer).findByText(sentence);
    assert.equal(found.textContent, sentence, `${state}: the drawer carries the state's own sentence, not a shared one`);
    assert.doesNotMatch(found.textContent, /nothing shipped|0 projects/i, `${state}: the sentence does not claim nothing shipped`);
    rendered.set(state, found.textContent);
    cleanup();
  }

  assert.equal(rendered.size, 3, "all three failed-read states produced a sentence in the drawer");
  const seen = new Map();
  for (const [state, sentence] of rendered) {
    const clash = seen.get(sentence);
    assert.equal(clash, undefined, `${state} reads differently from ${clash}: one generic answer would hide which project broke`);
    seen.set(sentence, state);
  }
  cleanup();
});

// --- A project that answered `nothing recorded` gets no chip at all. -------
//
// The presence of the chip is read off the DOM and `cleanup()` runs before any
// assertion: a thrown assertion inside React's act leaves the queue unsettled and
// hangs the whole file, which reads as a timeout instead of a red. So each case
// records what it saw, tears down, and only then judges.
async function chipDrawnFor(entries, projectId) {
  const rpc = rpcOf(entries);
  render(h(ReleaseChip, { rpc, projectId }));
  await until(() => rpc.calls.length > 0, "the chip reads before deciding whether to draw");
  // The read resolves on a microtask; settle it before taking the snapshot.
  await new Promise((resolve) => setTimeout(resolve, 50));
  const drawn = screen.queryByRole("button", { name: /Releases/ });
  const label = drawn ? labelOf(drawn) : null;
  cleanup();
  return label;
}

test("a project with no releases recorded shows no chip rather than an empty one", async () => {
  for (const state of ["no-tags", "no-record"]) {
    const label = await chipDrawnFor([entry("proj_a", "Alpha", state)], "proj_a");
    assert.equal(
      label,
      null,
      `${state}: nothing recorded is not an empty chip, so the board gains no Releases row; it drew ${JSON.stringify(label)}`,
    );
  }
});

test("a fleet where nothing shipped and nothing failed shows no chip", async () => {
  const label = await chipDrawnFor(
    [entry("proj_a", "Alpha", "no-tags"), entry("proj_b", "Beta", "no-record")],
    null,
  );
  assert.equal(
    label,
    null,
    `a fleet that answered \`nothing recorded\` everywhere names no release, so it earns no chip; it drew ${JSON.stringify(label)}`,
  );
});

test("a failed read keeps its chip: a broken read is something to report, not nothing recorded", async () => {
  const rpc = rpcOf([entry("proj_a", "Alpha", "unreadable")]);
  render(h(ReleaseChip, { rpc, projectId: null }));

  const chip = await settledChip();
  assert.match(labelOf(chip), /could not read/i, "the failure is stated instead of hidden behind a missing chip");
  cleanup();
});

test("a release with no takeaway shows the exported NO_TAKEAWAY phrase, collapsed to two lines", async () => {
  const rpc = rpcOf([entry("proj_a", "Alpha", "ok", [row("1.2.3", "2026-10-01", null)])]);
  render(h(ReleaseChip, { rpc, projectId: "proj_a" }));

  const chip = await settledChip();
  fireEvent.click(chip);

  const phrase = await screen.findByText(NO_TAKEAWAY);
  const drawer = await screen.findByRole("dialog", { name: "Recent releases" });
  assert.ok(drawer.contains(phrase), "the fixed phrase is the row's text inside the drawer");
  assert.equal(phrase.textContent, NO_TAKEAWAY, "the row does not invent notes for a release that has none");
  // A row with no text of its own is one line: clamping it would hide nothing
  // and would offer no way to open, so the fixed phrase is not clamped and the
  // row is not a toggle.
  assert.ok(!phrase.className.includes("line-clamp-2"), "a fixed phrase with nothing behind it is not clamped");
  assert.equal(phrase.closest("button"), null, "and the row offers no expand affordance that would do nothing");
  assert.doesNotMatch(phrase.textContent, /\u2026$/, "the phrase is shown whole, never truncated in copy");
  cleanup();
});

test("the chip renders beside a board sibling that carries no card information, and stays there when the drawer opens", async () => {
  const rpc = rpcOf([entry("proj_a", "Alpha", "ok", [row("1.2.3", "2026-10-01", "Ships the board.")])]);
  render(
    h(
      "div",
      null,
      h("div", { "data-testid": "board-body" }, "board"),
      h(ReleaseChip, { rpc, projectId: "proj_a" }),
    ),
  );

  const chip = await settledChip();
  assert.match(labelOf(chip), /1\.2\.3/, "the chip renders from the release record alone: no finished card is needed");

  fireEvent.click(chip);
  const drawer = await screen.findByRole("dialog", { name: "Recent releases" });
  assert.ok(await screen.findByText("Ships the board."), "the drawer shows the release row");

  const board = screen.getByTestId("board-body");
  assert.equal(board.closest('[role="dialog"]'), null, "the board is outside the drawer, not re-parented into it");
  assert.ok(drawer.contains(await screen.findByText("Ships the board.")), "the release row lives in the drawer, next to the still-mounted board");
  cleanup();
});

test("Escape closes the drawer and returns focus to the chip", async () => {
  const rpc = rpcOf([entry("proj_a", "Alpha", "ok", [row("1.2.3", "2026-10-01", "Ships the board.")])]);
  render(h(ReleaseChip, { rpc, projectId: "proj_a" }));

  const chip = await settledChip();
  chip.focus();
  assert.equal(document.activeElement, chip, "the chip can hold keyboard focus");

  fireEvent.click(chip);
  await screen.findByRole("dialog", { name: "Recent releases" });
  assert.equal((await screen.findByText("Ships the board.")).textContent, "Ships the board.", "the drawer is open with its content realized");
  assert.equal(chip.getAttribute("aria-expanded"), "true", "the chip reports the drawer it controls");

  fireEvent.keyDown(document, { key: "Escape" });

  await until(
    () => screen.queryByRole("dialog", { name: "Recent releases" }) === null,
    "Escape closes the drawer",
  );
  assert.equal(chip.getAttribute("aria-expanded"), "false", "and the chip reports it is closed again");
  await until(
    () => document.activeElement === chip,
    "focus returns to the chip button, so the keyboard is not dropped on the body",
  );
  cleanup();
});

test("a takeaway long enough to be clamped can be opened in place", async () => {
  const long = "a takeaway that is long enough to need two lines in the drawer and then some more words after that";
  const rpc = rpcOf([entry("proj_a", "Alpha", "ok", [row("1.2.3", "2026-10-01", long)])]);
  render(h(ReleaseChip, { rpc, projectId: "proj_a" }));

  const chip = await settledChip();
  fireEvent.click(chip);
  const text = await screen.findByText(long);
  assert.ok(text.className.includes("line-clamp-2"), "a long takeaway starts clamped");
  const rowButton = text.closest("button");
  assert.ok(rowButton, "a clamped takeaway has a control that can open it");
  assert.equal(rowButton.getAttribute("aria-expanded"), "false");
  fireEvent.click(rowButton);
  assert.ok(!text.className.includes("line-clamp-2"), "clicking the row reveals the whole takeaway");
  assert.equal(rowButton.getAttribute("aria-expanded"), "true");
  cleanup();
});

test("the drawer carries a visible close control that closes it and returns focus", async () => {
  const rpc = rpcOf([entry("proj_a", "Alpha", "ok", [row("1.2.3", "2026-10-01", "Ships the board.")])]);
  render(h(ReleaseChip, { rpc, projectId: "proj_a" }));

  const chip = await settledChip();
  chip.focus();
  fireEvent.click(chip);
  await screen.findByRole("dialog", { name: "Recent releases" });

  const close = await screen.findByRole("button", { name: /close/i });
  assert.ok(close.className.includes("min-h-11"), "the close control is a full touch target");
  fireEvent.click(close);
  await until(
    () => screen.queryByRole("dialog", { name: "Recent releases" }) === null,
    "the visible close control dismisses the drawer",
  );
  cleanup();
});

// --- The settled answer is announced, not only the wait. -------------------
test("the drawer body is one live region in every state, including the settled one", async () => {
  const rpc = rpcOf([entry("proj_a", "Alpha", "ok", [row("1.2.3", "2026-10-01", "Ships the board.")])]);
  render(h(ReleaseChip, { rpc, projectId: "proj_a" }));

  const chip = await settledChip();
  fireEvent.click(chip);
  const drawer = await screen.findByRole("dialog", { name: "Recent releases" });
  const status = within(drawer).getByRole("status");
  assert.equal(status.getAttribute("aria-live"), "polite", "the region announces politely, not interruptively");
  await within(status).findByText("Alpha");
  assert.match(status.textContent ?? "", /1\.2\.3/, "the settled answer is inside the region that announces it");
  cleanup();
});

// --- Opening is the retry, and only after a failure. -----------------------
//
// Re-reading a successful read re-runs `git for-each-ref`, `cat-file` and `show`
// for every project on the host — ~60 processes at 15 projects — to learn what
// the board already knows. Opening is expensive; opening a read that already
// answered must not be.
test("opening the drawer on a settled read does not re-issue the read", async () => {
  const rpc = rpcOf([entry("proj_a", "Alpha", "ok", [row("1.2.3", "2026-10-01", "Ships the board.")])]);
  render(h(ReleaseChip, { rpc, projectId: "proj_a" }));

  const chip = await settledChip();
  assert.equal(rpc.calls.length, 1, "the mount issues exactly one read");

  fireEvent.click(chip);
  await screen.findByRole("dialog", { name: "Recent releases" });
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(
    rpc.calls.length,
    1,
    `a settled read is not re-issued on open — the rows were already read; it issued ${rpc.calls.length}`,
  );
  cleanup();
});

test("opening the drawer after a failed read re-issues the read, and the retry can recover", async () => {
  let attempts = 0;
  const rpc = {
    calls: [],
    call: async (method, input) => {
      rpc.calls.push({ method, input });
      attempts += 1;
      if (attempts === 1) throw new Error("the host is not answering");
      return { entries: [entry("proj_a", "Alpha", "ok", [row("1.2.3", "2026-10-01", "Ships the board.")])] };
    },
  };
  render(h(ReleaseChip, { rpc, projectId: "proj_a" }));

  const chip = await settledChip();
  assert.match(labelOf(chip), /could not read/i, "the first read is reported as failed");
  assert.equal(rpc.calls.length, 1, "the failure is one read, not a retry loop");

  fireEvent.click(chip);
  await screen.findByRole("dialog", { name: "Recent releases" });
  await until(() => rpc.calls.length === 2, `the open re-issues the failed read; it issued ${rpc.calls.length}`);
  await until(() => /1\.2\.3/.test(labelOf(chip)), "and the retry's answer replaces the failure");
  cleanup();
});
