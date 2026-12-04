import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { codeOf } from "./helpers/source-code.mjs";
import {
  KANBAN_COLUMN_WIDTHS,
  kanbanGridColumns,
  kanbanMobileGridColumns,
} from "../lib/kanban-layout.mjs";

/**
 * The phone board is a second layout, not a narrower first one.
 *
 * The 2026 consensus names the horizontally-scrolling desktop grid on a phone as the
 * failure mode rather than the fallback — "columns overlap or require awkward horizontal
 * scrolling" (kanbn#414), and "horizontal scroll feels clumsy... users don't realize they
 * can swipe to see other columns" (Composio#1391). What shipped instead across Operon,
 * NexPlan and the kanban CSS-grid references is snap-scroll with viewport-sized columns
 * and the next column's edge peeking in as the "more here" affordance, so a thumb moves
 * one column at a time and the reader can see that another exists.
 *
 * This file pins that decision in both halves: the tracks, and the container that makes
 * them behave like pages rather than like a canvas.
 */

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// --- The tracks -------------------------------------------------------------
assert.equal(
  KANBAN_COLUMN_WIDTHS.mobileExpanded,
  "min(85vw, 320px)",
  "the phone track is viewport-relative, so it adapts to the device instead of a fixed 240px",
);

const columns = kanbanGridColumns(["inbox", "doing", "archived"], { archived: true });
const mobile = kanbanMobileGridColumns(["inbox", "doing", "archived"], { archived: true });

assert.equal(
  mobile,
  "min(85vw, 320px) min(85vw, 320px) 56px",
  "on a phone an open column is nearly full width and the next one peeks in",
);
assert.ok(
  !/minmax\(/.test(mobile.replace("56px", "")),
  "and it does not use the desktop bounded tracks, which are what overflow a 375px screen",
);
// Collapsing is how a reader hides a column they are not using, and that intent does not
// change on a smaller screen — so a collapsed column stays collapsed at its narrow track.
assert.ok(mobile.endsWith("56px"), "a collapsed column keeps its narrow track on mobile too");
assert.notEqual(
  mobile,
  columns,
  "the two layouts are genuinely different, not one aliased to the other",
);

// --- The container ----------------------------------------------------------
// Pinned as topology, and read from the CODE rather than the source: the first version of
// these assertions matched the explanatory comment above the className and stayed green
// when the class itself was removed.
const board = codeOf(readFileSync(join(root, "components", "panels", "build-panel-view.tsx"), "utf8"));
const column = codeOf(readFileSync(join(root, "components", "board", "board-column.tsx"), "utf8"));
// The fix lands on TWO boards, spelled twice, independently: the Build board above and the
// generic one the Research and Explore tabs render. A pin that reads one of them leaves the
// other free to drift back to per-column scrolling, so both are read here and asserted in
// the loop below. `tests/research-panel-state.test.mjs` reads the same file.
const trackBoard = codeOf(readFileSync(join(root, "components", "panels", "track-panel-view.tsx"), "utf8"));

assert.match(board, /snap-x snap-mandatory/, "the board is a snap container on a phone, so a swipe lands on a column");
assert.match(board, /md:grid md:snap-none/, "and it hands the layout back to the grid at md, so desktop keeps the bounded tracks");
assert.match(
  board,
  /overscroll-x-contain/,
  "a horizontal flick stays in the board instead of becoming a browser back-navigation",
);
assert.match(
  board,
  /kanbanGridColumns\(\s*BUILD_BOARD_VISIBLE_COLUMNS/,
  "the desktop grid template still matches its rendered columns",
);

// The board is the ONE surface that scrolls, and this is the half of that rule the
// columns' own classes cannot state. The columns now take their natural height (see
// `tests/board-column-alignment.test.mjs`), so a bounded board has to scroll vertically
// or it clips the last cards of its longest column — it used to say `overflow-y-hidden`
// because each column scrolled its own list to fit. `items-start` is the other half:
// without it the grid stretches a short column to a tall neighbour's height, which is
// the compression this layout stopped doing.
//
// Every board that renders `BoardColumn` is checked. The Build board and the generic
// Research/Explore board spell the same rule separately, so pinning one would let the
// other regress with a green suite — the exact hole this loop closes.
const BOARDS = [
  // The Build board splits its chain across two strings (phone flex, then the grid), so the
  // alignment is pinned in its own breakpoint chain.
  { name: "Build", source: board, itemsStart: /md:grid md:snap-none md:items-start/ },
  // The generic board names every class in one string; anchored on `grid` so an
  // `items-start` on some inner header cannot satisfy this pin.
  { name: "Research/Explore", source: trackBoard, itemsStart: /className="grid items-start [^"]*overflow-x-auto/ },
];
for (const { name, source, itemsStart } of BOARDS) {
  assert.match(source, /lg:overflow-y-auto/, `the ${name} board scrolls its own overflow instead of clipping it`);
  assert.doesNotMatch(
    source,
    /lg:overflow-y-hidden/,
    `the ${name} board hides nothing, now that no column scrolls in its place`,
  );
  assert.match(source, itemsStart, `a short ${name} column keeps its own height beside a tall one`);
}
assert.match(column, /\bmin-h-40\b/, "a column has a floor, so an empty one stays readable");
assert.doesNotMatch(column, /\bmd:h-full\b/, "and no ceiling: it grows with its cards");

// Each column takes its own width and is its own snap point. Without the width the flex
// rail shrinks every column to nothing; without `snap-start` a swipe lands mid-gutter,
// which is the "imprecise" complaint the shipped pattern was answering.
assert.match(column, /w-\[min\(85vw,320px\)\]/, "an open column carries the phone track width");
assert.match(column, /shrink-0 snap-start/, "and it is a snap point that does not shrink in the rail");
assert.match(column, /md:w-auto/, "while desktop hands its width back to the grid template");

console.log("kanban mobile layout ok: snap rail with viewport-sized columns and a peeking neighbour");
