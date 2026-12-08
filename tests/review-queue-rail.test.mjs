import assert from "node:assert/strict";
// The host runtime must exist before any component imports the plugin SDK.
import "./helpers/bb-runtime-stub.mjs";
import { createElement as h } from "react";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import {
  REVIEW_QUEUE_RAIL_ID,
  REVIEW_QUEUE_TRIGGER_ID,
  ReviewQueue,
} from "../components/board/review-queue.tsx";
import { REVIEW_QUEUE_TICK_MS } from "../lib/review-queue.mjs";
import { fallbackTitle } from "../lib/card-naming.mjs";
import {
  DESIGN_GATE,
  PRODUCT_GATE,
  TECH_GATE,
  mixedCards,
  mixedLedger,
  openCards,
  openLedger,
  reset,
  stubRpc,
  unsettledCard,
} from "./helpers/review-queue-fixture.mjs";

/**
 * The review queue as a reading: a trigger on the board's chrome, and a rail that
 * says who is waiting and for how long.
 *
 * Read RENDERED, not as source text. What the keyboard does is
 * `tests/review-queue-keys.test.mjs`; the age and attribution rules are
 * `tests/review-queue.test.mjs`.
 *
 * The regression this file guards is the copy that may not come back: `0 cards in
 * gates` over a list it contradicts, a legend under the rows that the reader reads
 * as more rows, `—` standing in for a number, and a sentence (`in gate`,
 * `no owner named`) explaining an absence in the column the eye runs down.
 */

const rail = () => document.getElementById(REVIEW_QUEUE_RAIL_ID);
const trigger = () => document.getElementById(REVIEW_QUEUE_TRIGGER_ID);
const rows = () => Array.from(document.querySelectorAll("[data-review-queue-row]"));
const rowTitle = (index) => rows()[index].querySelector("[data-review-queue-title]").textContent;
// The wait span exists only when there is a number to print, so a missing one is
// an empty string here rather than a glyph a reader has to look up.
const rowWait = (index) => rows()[index].querySelector("[data-review-queue-wait]")?.textContent ?? "";
const rowFacts = (index) => rows()[index].querySelectorAll("span")[2].textContent;

// --- 2. Opening: pointer, and the rail is not a modal ---------------------
{
  const rpc = stubRpc(openLedger);
  render(h(ReviewQueue, { rpc, cards: openCards, onOpenCard: () => {} }));
  await waitFor(() => assert.match(trigger().textContent, /4 · 6d/));
  fireEvent.click(trigger());
  assert.ok(rail(), "a click opens the rail");
  assert.equal(trigger().getAttribute("aria-expanded"), "true", "and the trigger reports it");
  reset();
}

// The rail is a region, not a dialog: no `aria-modal`, no backdrop, and the
// board behind it stays operable. A dialog here would trap focus in a surface
// whose whole point is that you can keep working beside it.
{
  const rpc = stubRpc(openLedger);
  render(h(ReviewQueue, { rpc, cards: openCards, onOpenCard: () => {} }));
  await waitFor(() => assert.match(trigger().textContent, /4 · 6d/));
  fireEvent.click(trigger());
  assert.equal(rail().getAttribute("role"), "region", "the rail is a region");
  assert.equal(rail().getAttribute("aria-label"), "Review queue");
  assert.equal(rail().hasAttribute("aria-modal"), false, "and not a modal: no aria-modal");
  assert.equal(document.querySelector("[data-persistent-drawer-content]"), null, "no drawer shell wraps it");
  assert.equal(
    document.querySelectorAll("[data-review-queue-rail]").length,
    1,
    "one rail, so there is no second copy to disagree with",
  );
  reset();
}

// --- 3. An empty queue is one line, not a legend ---------------------------
//
// The defect: an empty rail printed `0 cards in gates`, then a four-entry legend,
// then `Nothing is waiting on you.` — every legend line explained why some other
// line was absent, and the `—` row read exactly like a queue entry. So the lesson
// is gone and the empty state is the whole reading: one line, no rows, no legend.
{
  const rpc = stubRpc([]);
  render(h(ReviewQueue, { rpc, cards: [], onOpenCard: () => {} }));
  await waitFor(() => assert.equal(trigger().getAttribute("aria-label"), "Review queue: 0 waiting on you"));
  fireEvent.click(trigger());
  assert.equal(rows().length, 0, "an empty queue renders no example row");
  assert.equal(document.querySelector("[data-review-queue-legend]"), null, "and no legend: nothing left to teach");
  assert.equal(document.querySelector("[data-review-queue-count]"), null, "and no count line to contradict the list");
  const empty = document.querySelector("[data-review-queue-empty]");
  assert.equal(empty.textContent.trim(), "Nothing is waiting on you.", "an empty queue says so in one line");
  assert.doesNotMatch(rail().textContent, /in gate|no owner named|\u2014|card in a gate/, "no cell or glyph is explained");
  reset();
}

// --- 4. Row anatomy: card, gate, wait, owner -- oldest first -------------
{
  const rpc = stubRpc(openLedger);
  render(h(ReviewQueue, { rpc, cards: openCards, onOpenCard: () => {} }));
  await waitFor(() => assert.match(trigger().textContent, /4 · 6d/));
  fireEvent.click(trigger());
  assert.equal(rows().length, 4, "every gate card is reported");
  assert.deepEqual(
    rows().map((_, index) => rowTitle(index)),
    ["Card old_card", "Card stalled_card", "Card read_card", "Card new_card"],
    "oldest wait first, unmeasured last",
  );
  assert.deepEqual(rows().map((_, index) => rowWait(index)), ["6d", "3d", "2d", "1h"], "each wait is its own gate entry");
  assert.deepEqual(
    rows().map((_, index) => rowFacts(index)),
    ["Product Review · you", "Technical Review · you", "Design Review · you", "Code Review · you"],
    "under the title: the gate in the catalog's words, and who owes the move",
  );
  assert.deepEqual(
    rows().map((row) => row.querySelectorAll("span").length),
    [4, 4, 4, 4],
    "title, gate-and-owner, wait: the whole row, with no cell explaining a value it lacks",
  );
  assert.deepEqual(rows().map((row) => row.getAttribute("data-waiting-on")), ["human", "human", "human", "human"]);
  assert.deepEqual(
    rows().map((row) => row.getAttribute("data-age-source")),
    ["stage", "stage", "stage", "stage"],
    "the clock is the stage entry, never an inbox event",
  );
  assert.deepEqual(
    rows().map((row) => row.getAttribute("aria-label")),
    [
      "Card old_card, Product Review, 6d in gate, waiting on you",
      "Card stalled_card, Technical Review, 3d in gate, waiting on you",
      "Card read_card, Design Review, 2d in gate, waiting on you",
      "Card new_card, Code Review, 1h in gate, waiting on you",
    ],
    "the same four facts are what a screen reader hears, in the same order",
  );
  reset();
}

// --- 8. A failed read: rows stay, the count becomes a dash, a retry exists --
{
  let fail = true;
  const rpc = stubRpc(openLedger, { fail: () => fail });
  render(h(ReviewQueue, { rpc, cards: openCards, onOpenCard: () => {} }));
  await waitFor(() =>
    assert.equal(trigger().getAttribute("aria-label"), "Review queue, the ledger could not be read"),
  );
  assert.equal(
    document.querySelector("[data-review-queue-badge]").textContent,
    "\u2014",
    "a read that failed is a dash, never 0",
  );
  fireEvent.click(trigger());
  assert.equal(rows().length, 4, "the gate cards are still reported: a failed read is not an empty board");
  assert.equal(document.querySelector("[data-review-queue-empty]"), null, "and nothing claims the queue is empty");
  const failures = Array.from(document.querySelectorAll("[data-review-queue-failure]"));
  assert.deepEqual(failures.map((node) => node.getAttribute("data-review-queue-failure")), ["ledger"],
    "one read was issued, so one line reports it — not one per gate");
  const [failure] = failures;
  assert.equal(failure.textContent.replace("Retry", "").trim(), "Could not check what is waiting", "in words a reader can act on");
  assert.ok(failure.querySelector("button"), "with the retry that re-issues it");
  // The clock is the card's, so a failed read does not blank it; the owner is the
  // one thing it took, and a row says that by having no word there.
  assert.deepEqual(rows().map((_, index) => rowWait(index)), ["6d", "3d", "2d", "1h"], "the waits survive the read");
  assert.deepEqual(rows().map((_, index) => rowFacts(index)), [
    "Product Review",
    "Technical Review",
    "Design Review",
    "Code Review",
  ]);
  const before = rpc.calls.length;
  fail = false;
  fireEvent.click(failure.querySelector("button"));
  await waitFor(() =>
    assert.equal(trigger().getAttribute("aria-label"), "Review queue: 4 waiting on you, oldest 6d"),
  );
  assert.equal(rpc.calls.length, before + 1, "a retry re-issues the one read, once");
  assert.deepEqual(rpc.calls.at(-1), { name: "listNotifications", input: { includeArchived: false } });
  assert.equal(document.querySelectorAll("[data-review-queue-failure]").length, 0, "and the failure clears");
  assert.deepEqual(rows().map((_, index) => rowWait(index)), ["6d", "3d", "2d", "1h"], "the ages come back");
  reset();
}

// --- 9. The ages move on the clock, and the clock is not a fetch -----------
//
// A rail left open for an hour must not have issued 120 reads. This harness has
// no fake-timer seam, so what is asserted is what it can see: the tick constant
// is under a minute, and mounting issues one read rather than one per gate. The
// interval itself only sets `nowMs`.
{
  const rpc = stubRpc(openLedger);
  render(h(ReviewQueue, { rpc, cards: openCards, onOpenCard: () => {} }));
  await waitFor(() => assert.match(trigger().textContent, /4 · 6d/));
  assert.ok(REVIEW_QUEUE_TICK_MS <= 60_000, "the age tick is under a minute");
  assert.equal(rpc.calls.length, 1, "and it is the only read so far");
  reset();
}

// --- 10. It reopens where the reader left it ------------------------------
//
// Open state is a preference, not a navigation fact: somebody who works with the
// queue open all day should not reopen it on every panel switch. The stored
// value is read through a guard, so a browser that blocks storage gets the shut
// default instead of an exception.
{
  reset();
  const rpc = stubRpc(openLedger);
  render(h(ReviewQueue, { rpc, cards: openCards, onOpenCard: () => {} }));
  await waitFor(() => assert.equal(trigger().getAttribute("aria-expanded"), "false"));
  fireEvent.click(trigger());
  assert.ok(rail(), "opened");
  cleanup();
  render(h(ReviewQueue, { rpc, cards: openCards, onOpenCard: () => {} }));
  await waitFor(() => assert.equal(trigger().getAttribute("aria-expanded"), "true"));
  assert.ok(rail(), "and it comes back open, because the reader left it open");
  reset();
}

// --- 11. A browser that blocks storage still gets a working panel ---------
{
  reset();
  const original = Object.getOwnPropertyDescriptor(window, "localStorage");
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    get() {
      throw new Error("storage is blocked");
    },
  });
  const rpc = stubRpc(openLedger);
  render(h(ReviewQueue, { rpc, cards: openCards, onOpenCard: () => {} }));
  await waitFor(() => assert.match(trigger().textContent, /4 · 6d/));
  fireEvent.click(trigger());
  assert.ok(rail(), "the queue opens without its preference being persisted");
  if (original) Object.defineProperty(window, "localStorage", original);
  reset();
}

// --- 12. A read still in flight is `checking`, not four failures ----------
//
// The defect this replaced: `ledgerOk` was false before the first read came
// back, so every board load announced a failed read and offered a retry that
// could not run — a button that lies, on the state a reader sees most often.
{
  reset();
  let calls = 0;
  const stalled = {
    call: () => {
      calls += 1;
      return new Promise(() => {});
    },
  };
  render(h(ReviewQueue, { rpc: stalled, cards: openCards, onOpenCard: () => {} }));
  await waitFor(() => assert.equal(calls, 1, "the panel issues its one read on mount"));
  assert.equal(
    document.querySelector("[data-review-queue-badge]").textContent,
    "\u2014",
    "the count is a dash while the read is in flight: it is unknown, not zero",
  );
  fireEvent.click(trigger());
  assert.ok(document.querySelector("[data-review-queue-checking]"), "the rail says it is checking");
  assert.equal(
    trigger().getAttribute("aria-label"),
    "Review queue, checking what is waiting",
    "and the door says the same: a read in flight is not a read that failed",
  );
  assert.equal(
    document.querySelectorAll("[data-review-queue-failure]").length,
    0,
    "and nothing has failed yet, so nothing claims it has",
  );
  assert.equal(
    Array.from(document.querySelectorAll("button")).filter((node) => /retry/i.test(node.textContent)).length,
    0,
    "no retry is offered for a read that is still running",
  );
  assert.equal(rows().length, 0, "and no row is rendered from a read that has not answered");
  assert.equal(document.querySelector("[data-review-queue-empty]"), null, "least of all an empty-queue claim");
  reset();
}

// --- 14. The door presents the button, and does not claim what it cannot read
//
// C1: the affordance copy presents the button, not the chord. And the phrase
// "waiting on you" was printed beside a dash badge, i.e. beside a reading that
// says nothing is known.
{
  reset();
  const rpc = stubRpc(openLedger);
  render(h(ReviewQueue, { rpc, cards: openCards, onOpenCard: () => {} }));
  await waitFor(() => assert.match(trigger().textContent, /4 · 6d/));
  assert.doesNotMatch(trigger().textContent, /\bq\b/, "the visible copy does not teach the chord");
  assert.match(trigger().textContent, /waiting on you/, "it says what the number means while the read is good");
  fireEvent.click(trigger());
  assert.doesNotMatch(trigger().textContent, /\bq\b/, "nor when the rail is open");
  reset();

  const broken = stubRpc(openLedger, { fail: () => true });
  render(h(ReviewQueue, { rpc: broken, cards: openCards, onOpenCard: () => {} }));
  await waitFor(() =>
    assert.equal(trigger().getAttribute("aria-label"), "Review queue, the ledger could not be read"),
  );
  assert.doesNotMatch(
    trigger().textContent,
    /waiting on you/,
    "and it does not say a card is waiting while the badge is a dash",
  );
  reset();
}
// --- 15. A card nobody owns: listed, named, and not counted --------------
// The ruling on the unattributed cards: the list shows them (hiding a card in a
// gate takes it off the only surface that lists gates) and the badge does not
// count them (counting them makes the number mean "cards in gates"). The row says
// `nobody` beside the gate it is sitting in, so the list and the number cannot
// silently disagree — and nothing restates the arithmetic underneath.
{
  const rpc = stubRpc(mixedLedger);
  render(h(ReviewQueue, { rpc, cards: mixedCards, onOpenCard: () => {} }));
  // F-1: the chip is the only surface visible while the rail is shut, so the
  // orphan travels on it. `2 · 5h +1` cannot be mistaken for a queue of two.
  await waitFor(() => assert.match(trigger().textContent, /2 \u00b7 5h \+1/));
  assert.equal(rows().length, 0, "the rows live in the rail, which is shut");
  assert.match(
    trigger().getAttribute("aria-label"),
    /2 waiting on you, oldest 5h, 1 without an owner/,
    "and the spoken name says all three things rather than reading the chip out loud",
  );
  fireEvent.click(trigger());
  assert.deepEqual(
    rows().map((row) => row.getAttribute("data-waiting-on")),
    ["unattributed", "human", "human"],
    "the orphan is in the list beside the reader's own cards, oldest first",
  );
  assert.deepEqual(
    rows().map((_, index) => rowWait(index)),
    ["9d", "5h", ""],
    "the orphan's own clock prints; the card the ledger never recorded entering has no cell at all",
  );
  assert.deepEqual(
    rows().map((_, index) => rowFacts(index)),
    ["Code Review \u00b7 nobody", "Product Review \u00b7 you", "Design Review \u00b7 you"],
    "and who owes the move is one word in the row, not a sentence under the list",
  );
  // Zero-count correctness, read off the list: the chip's number IS the reader's rows.
  assert.equal(rows().filter((row) => row.getAttribute("data-waiting-on") === "human").length, 2);
  assert.equal(document.querySelector("[data-review-queue-count]"), null, "no list line restates a count it could contradict");
  assert.equal(
    document.querySelector("[data-review-queue-unowned]"),
    null,
    "nor a line counting the cards out: the chip carries the +1 and the row says `nobody`",
  );
  reset();

  // With nothing unowned, every row is the reader's and the chip carries no `+`.
  const tidy = stubRpc(openLedger);
  render(h(ReviewQueue, { rpc: tidy, cards: openCards, onOpenCard: () => {} }));
  await waitFor(() => assert.match(trigger().textContent, /4 · 6d/));
  fireEvent.click(trigger());
  assert.doesNotMatch(trigger().textContent, /\+/, "no unowned cards, no `+`: the absence is the reading");
  reset();
}
// --- 16. A queue of nothing but unowned cards does not read as an empty one
// F-1's probe: three unowned gate cards used to render the same chip as a queue
// with no cards at all, on the one surface that is visible while the rail is
// shut. The chip has to say what is there.
{
  const T = Date.now();
  const orphan = (id, stage) => ({ id, displayName: id, stage, activity: "idle", updatedAt: T, stageEnteredAt: T - 3600e3 });
  const cards = [orphan("a", PRODUCT_GATE), orphan("b", DESIGN_GATE), orphan("c", TECH_GATE)];
  render(h(ReviewQueue, { rpc: stubRpc([]), cards, onOpenCard: () => {} }));
  await waitFor(() => assert.match(trigger().textContent, /0 \+3/));
  assert.match(trigger().getAttribute("aria-label"), /0 waiting on you, 3 without an owner/,
    "the chip and its spoken name both carry the three cards nobody owns");
  fireEvent.click(trigger());
  assert.equal(rows().length, 3, "and the rail behind the chip lists all three");
  assert.equal(document.querySelector("[data-review-queue-empty]"), null, "a queue of three nobodies is not an empty one");
  assert.deepEqual(
    rows().map((_, index) => rowFacts(index)),
    ["Product Review \u00b7 nobody", "Design Review \u00b7 nobody", "Technical Review \u00b7 nobody"],
    "and each row says, in one word, that it is nobody's turn",
  );
  reset();
}

// --- 10. An unsettled title is an absence, printed and announced as one ----
{
  render(h(ReviewQueue, { rpc: stubRpc([]), cards: [unsettledCard], onOpenCard: () => {} }));
  await waitFor(() => assert.match(trigger().textContent, /0 \+1/));
  fireEvent.click(trigger());
  const name = rows()[0].querySelector("[data-review-queue-title]");
  assert.equal(name.textContent, fallbackTitle(unsettledCard.prompt), "the board's cut of the request, not a constant");
  assert.ok(name.className.includes("text-muted-foreground"), "in the muted tone of a value the card lacks");
  const announced = rows()[0].getAttribute("aria-label");
  assert.ok(announced.startsWith(`${fallbackTitle(unsettledCard.prompt)}, `), "and announced as an absence");
  reset();
}

console.log("review queue rail test ok");
