/**
 * The board's controls sit on the board, and the board can be made to fit.
 *
 * The card asked for two things in one breath: the strip (filters, select mode, view
 * toggle) should come AFTER the usage lines — `Releases · …` and the scroll hint — and
 * directly ABOVE the columns; and one more option should show the whole board at once,
 * offering the way back while it does.
 *
 * Both halves are asked of the rendered tree, not of the source text: a grep for
 * `<BuildControlStrip` cannot tell a strip placed above the usage lines from one placed
 * below them, and a class name that says `fixed` is not a mode anybody can leave.
 *
 * What is deliberately NOT asked: whether the mode is remembered. It must not be. A
 * remembered full-screen board greets the next visit with a layout nobody asked for,
 * which is why the mode lives in component state — pinned in section 4.
 */
import assert from "node:assert/strict";

import { boardBottomPadding } from "../lib/bulk-bar-placement.mjs";
import * as kanban from "../lib/kanban-layout.mjs";
import * as vocabulary from "../lib/workflow-vocabulary.mjs";
import { STORAGE_KEYS } from "../lib/panel-storage.mjs";
import {
  classesOf,
  loadComponent,
  renderTree,
  treeText,
  walk,
} from "./helpers/render-component.mjs";
import { panelHeaderStub } from "./helpers/panel-header-stub.mjs";

/** A stub that keeps its props, so ORDER can be asked of the tree it lands in. */
const asNode = (type) => (props) => ({ type, props: props ?? {}, children: [] });
const marker = (name) => {
  const fn = () => null;
  fn.displayName = name;
  return fn;
};
/** A `<button>` that keeps what the component handed it: the strip is only buttons. */
const Button = (props) => ({ type: "button", props, children: props.children ?? [] });

const buildState = (overrides = {}) => ({
  cards: [],
  grouped: Object.fromEntries(vocabulary.BUILD_BOARD_VISIBLE_COLUMNS.map((column) => [column, []])),
  githubAutomationEnabled: false,
  githubAuthMissing: false,
  loading: false,
  selectMode: false,
  viewMode: "board",
  projectIds: [],
  projects: [],
  stageOptions: [],
  stages: [],
  intents: [],
  statuses: [],
  activities: [],
  collapsedColumns: {},
  collapsedListGroups: {},
  selectedIds: new Set(),
  attention: false,
  rpc: {},
  setAttention() {},
  toggleProject() {},
  toggleStage() {},
  toggleIntent() {},
  toggleStatus() {},
  toggleActivity() {},
  reset() {},
  toggleColumn() {},
  toggleListGroup() {},
  setViewMode() {},
  enterSelectMode() {},
  exitSelectMode() {},
  ...overrides,
});

// --- 1. The strip renders below the usage lines, directly above the columns. ---
// The regression this refuses: the strip drifting back into the header block, where a
// reader looking at the board has to travel up to reach the filters that narrow it.

const OrderPanel = loadComponent("components/panels/build-panel-view.tsx", "BuildPanelView", {
  react: { useState: (initial) => [initial, () => {}], useEffect: () => {}, useMemo: (fn) => fn(), useCallback: (fn) => fn },
  "@get-bb/plugin-sdk/app": { UrlLink: marker("UrlLink") },
  "../detail/card-detail-route": { INTENT_LABEL: {} },
  "../../lib/kanban-layout.mjs": kanban,
  "../../lib/workflow-vocabulary.mjs": vocabulary,
  "../../lib/bulk-bar-placement.mjs": { boardBottomPadding },
  "../board/board-filters": { FiltersBar: marker("FiltersBar") },
  "../board/board-view-toggle": { ViewToggle: marker("ViewToggle") },
  "../board/select-mode-toggle": { SelectModeToggle: marker("SelectModeToggle") },
  "./build-control-strip": { BuildControlStrip: asNode("BuildControlStrip") },
  "./build-header-actions": { BuildHeaderActions: marker("BuildHeaderActions") },
  "../board/track-lists": { BuildList: marker("BuildList") },
  "../board/board-column": { BoardColumn: marker("BoardColumn") },
  "./panel-header": panelHeaderStub(),
  "../board/archived-delete-props": { archivedDeleteProps: () => undefined },
  "../board/use-delete-archived-cards": { useDeleteArchivedCards: () => async () => {} },
  "../board/board-cards": { BoardCard: marker("BoardCard") },
  "../board/flow-strip": { FlowStrip: asNode("FlowStrip") },
  "../board/review-queue": { ReviewQueue: asNode("ReviewQueue") },
  "../board/release-chip": { ReleaseChip: asNode("ReleaseChip") },
  "../board/hill-board": { HillBoard: marker("HillBoard") },
  "../board/card-gallery": { BucketGalleryButton: marker("BucketGalleryButton") },
  "../board/build-bulk-bar": { BulkBarSlot: marker("BulkBarSlot") },
  "../ui/button": { Button: marker("Button") },
  "../ui/icon": { Icon: marker("Icon") },
  "../../lib/utils": { cn: (...values) => values.filter(Boolean).join(" ") },
});

const ordered = renderTree(OrderPanel({
  state: buildState(),
  dialogs: null,
  onNewIssue() {},
  onOpenPresets() {},
  onOpenGithub() {},
  onOpenCard() {},
  onOpenThread() {},
}));

const order = [];
let zone = null;
walk({ type: "root", props: {}, children: [ordered] }, (node) => {
  if (node.type === "ReleaseChip") order.push("usage: releases");
  // The header's hint is the second usage line the card named ("Use Shift + scroll…");
  // the stub renders the phone half of that same sentence.
  if (node.type === "p" && treeText(node).includes("Swipe sideways")) order.push("usage: scroll hint");
  if (node.type === "BuildControlStrip") order.push("strip");
  // The flow line and the review queue describe the whole board, so they stay with the
  // chrome above the strip rather than inside the zone that expands.
  if (node.type === "FlowStrip") order.push("flow");
  if (node.type === "ReviewQueue") order.push("review queue");
  if (node.props?.["data-testid"] === "kanban-board") order.push("columns");
  if (node.props?.["data-testid"] === "build-board-zone") zone = node;
});

assert.deepEqual(
  order,
  ["usage: releases", "usage: scroll hint", "flow", "review queue", "strip", "columns"],
  "the strip renders after every usage line and directly before the columns, once each — "
    + "the order FEATURES.md states, so the sentence and the code cannot drift apart",
);

assert.ok(zone, "the strip and the surface are wrapped in one zone, not left as loose siblings");
assert.equal(zone.children.length, 2, "the zone holds the strip and the surface, and nothing else");
assert.equal(
  zone.children[0].type,
  "BuildControlStrip",
  "the strip is the zone's first row, so nothing sits between it and the board it controls",
);

// --- 2. One control, two labels, next to the view toggle. ---------------------
// The ticket's constraint is a single control that renames itself. A second button
// named `Collapse` would pass a test that only looked for a way back.

const ITEM_COUNT = 2;
let toggled = 0;
const Strip = loadComponent("components/panels/build-control-strip.tsx", "BuildControlStrip", {
  react: { useState: (initial) => [initial, () => {}], useEffect: () => {} },
  "@/components/ui/button": { Button },
  "@/components/ui/icon": { Icon: asNode("icon") },
  "../board/board-filters": { FiltersBar: marker("FiltersBar") },
  "../board/select-mode-toggle": { SelectModeToggle: marker("SelectModeToggle") },
  "../board/board-view-toggle": { ViewToggle: marker("ViewToggle") },
  "../detail/card-detail-route": { INTENT_LABEL: { build: "Build", research: "Research" } },
  "../../lib/workflow-vocabulary.mjs": vocabulary,
});

const renderStrip = (expanded) => {
  const tree = renderTree(Strip({
    state: buildState(),
    onAttention() {},
    expanded,
    onToggleExpanded: () => {
      toggled += 1;
    },
  }));
  const buttons = [];
  walk({ type: "root", props: {}, children: [tree] }, (node) => {
    if (node.type === "button") buttons.push(node);
  });
  return { row: tree, buttons };
};

const collapsed = renderStrip(false);
assert.equal(collapsed.buttons.length, 1, "the strip grows exactly one control, not a pair");
const [expandButton] = collapsed.buttons;
assert.equal(treeText(expandButton).trim(), "Expand", "collapsed, the control is named for what it does next");
assert.equal(expandButton.props["aria-pressed"], false, "and reports itself as off to a screen reader");
expandButton.props.onClick();
assert.equal(toggled, 1, "activating it asks the panel to expand, once per click");
assert.ok(classesOf(expandButton).includes("min-h-11"), "the control keeps the house touch target");
assert.ok(classesOf(expandButton).includes("cursor-pointer"), "and the pointer Tailwind v4 does not imply");

const expandedStrip = renderStrip(true);
assert.equal(expandedStrip.buttons.length, 1, "expanded, it is the same single control");
assert.ok(
  classesOf(expandedStrip.row).includes("sticky"),
  "expanded, the row pins to the top of the zone, so the way back never scrolls away",
);
assert.ok(
  !classesOf(collapsed.row).includes("sticky"),
  "and in the page it stays an ordinary row, scrolling with everything else",
);
const [restoreButton] = expandedStrip.buttons;
assert.equal(treeText(restoreButton).trim(), "Restore", "which by then is named for the way back");
assert.equal(restoreButton.props["aria-pressed"], true, "and reports itself as on");

const rowChildren = collapsed.row.children.filter(Boolean);
assert.equal(
  rowChildren.length,
  ITEM_COUNT,
  "the row's rendered children are the filter group and this control — the two toggles stand in as markers here",
);
assert.equal(
  rowChildren.at(-1),
  expandButton,
  "the expand control closes the row, beside the view toggle — last, where a mode switch belongs",
);

// --- 3. Expand, then Escape, then expand again. ------------------------------
// Real state this time: the panel's first hook is the board's, and the hooks below drive
// it the way React would, so the mode is exercised rather than read off a prop.

const keydown = new Set();
let openDialogs = 0;
globalThis.document = {
  addEventListener(type, handler) {
    if (type === "keydown") keydown.add(handler);
  },
  removeEventListener(type, handler) {
    if (type === "keydown") keydown.delete(handler);
  },
  // The board asks whether an overlay owns Escape before taking the key. The filters
  // popover and a delete-all confirm both mark themselves `role="dialog"`.
  querySelector(selector) {
    return selector === '[role="dialog"]' && openDialogs > 0 ? { role: "dialog" } : null;
  },
};

function pressEscape() {
  const event = {
    key: "Escape",
    preventDefault() {
      event.defaultPrevented = true;
    },
  };
  for (const handler of keydown) handler(event);
  return event;
}

let boardExpanded = false;
let hookIndex = 0;
const effects = [];
const liveHooks = {
  useState: (initial) => {
    const index = hookIndex++;
    // The panel's first and only piece of state is the board's size. Anything else a
    // stubbed child might ask for gets a value it cannot change, on purpose: this test
    // is about the one mode and must not accidentally drive another.
    if (index === 0) {
      return [
        boardExpanded,
        (next) => {
          boardExpanded = typeof next === "function" ? next(boardExpanded) : next;
        },
      ];
    }
    return [typeof initial === "function" ? initial() : initial, () => {}];
  },
  useEffect: (effect) => {
    effects.push(effect);
  },
  useMemo: (fn) => fn(),
  useCallback: (fn) => fn,
};

const LivePanel = loadComponent("components/panels/build-panel-view.tsx", "BuildPanelView", {
  react: liveHooks,
  "@get-bb/plugin-sdk/app": { UrlLink: marker("UrlLink") },
  "../detail/card-detail-route": { INTENT_LABEL: {} },
  "../../lib/kanban-layout.mjs": kanban,
  "../../lib/workflow-vocabulary.mjs": vocabulary,
  "../../lib/bulk-bar-placement.mjs": { boardBottomPadding },
  "../board/board-filters": { FiltersBar: marker("FiltersBar") },
  "../board/board-view-toggle": { ViewToggle: marker("ViewToggle") },
  "../board/select-mode-toggle": { SelectModeToggle: marker("SelectModeToggle") },
  "./build-control-strip": { BuildControlStrip: asNode("BuildControlStrip") },
  "./build-header-actions": { BuildHeaderActions: marker("BuildHeaderActions") },
  "../board/track-lists": { BuildList: marker("BuildList") },
  "../board/board-column": { BoardColumn: marker("BoardColumn") },
  "./panel-header": panelHeaderStub(),
  "../board/archived-delete-props": { archivedDeleteProps: () => undefined },
  "../board/use-delete-archived-cards": { useDeleteArchivedCards: () => async () => {} },
  "../board/board-cards": { BoardCard: marker("BoardCard") },
  "../board/flow-strip": { FlowStrip: marker("FlowStrip") },
  "../board/review-queue": { ReviewQueue: marker("ReviewQueue") },
  "../board/release-chip": { ReleaseChip: asNode("ReleaseChip") },
  "../board/hill-board": { HillBoard: marker("HillBoard") },
  "../board/card-gallery": { BucketGalleryButton: marker("BucketGalleryButton") },
  "../board/build-bulk-bar": { BulkBarSlot: marker("BulkBarSlot") },
  "../ui/button": { Button: marker("Button") },
  "../ui/icon": { Icon: marker("Icon") },
  "../../lib/utils": { cn: (...values) => values.filter(Boolean).join(" ") },
});

let cleanups = [];
/** One render, then the effects that render registered — the commit React would do. */
function mountPanel(overrides = {}) {
  for (const cleanup of cleanups) cleanup?.();
  cleanups = [];
  effects.length = 0;
  hookIndex = 0;
  const tree = renderTree(LivePanel({
    state: buildState(overrides),
    dialogs: null,
    onNewIssue() {},
    onOpenPresets() {},
    onOpenGithub() {},
    onOpenCard() {},
    onOpenThread() {},
  }));
  for (const effect of effects) {
    const cleanup = effect();
    if (typeof cleanup === "function") cleanups.push(cleanup);
  }
  let zoneNode = null;
  let boardNode = null;
  let stripNode = null;
  walk({ type: "root", props: {}, children: [tree] }, (node) => {
    if (node.props?.["data-testid"] === "build-board-zone") zoneNode = node;
    if (node.props?.["data-testid"] === "kanban-board") boardNode = node;
    if (node.type === "BuildControlStrip") stripNode = node;
  });
  return { zone: zoneNode, board: boardNode, strip: stripNode };
}

const normal = mountPanel();
assert.equal(boardExpanded, false, "a fresh mount is NOT expanded: nothing outside the component remembers the mode");
assert.equal(keydown.size, 0, "and a board that is not expanded installs no Escape listener");
assert.ok(!classesOf(normal.zone).includes("fixed"), "the normal zone sits in the page, where the card was asked for it");
assert.ok(classesOf(normal.board).includes("overflow-x-auto"), "the normal board scrolls sideways, so Shift + scroll works");

const expanding = normal;
expanding.strip.props.onToggleExpanded();
const expanded = mountPanel();
assert.ok(classesOf(expanded.zone).includes("fixed"), "expanded, the zone leaves the page flow for the viewport");
assert.ok(classesOf(expanded.zone).includes("inset-0"), "and takes all four edges");
assert.ok(classesOf(expanded.zone).includes("flex-col"), "as a column, so the strip stays a row above the columns");
assert.equal(keydown.size, 1, "expanded, Escape is wired to the way back");
assert.ok(classesOf(expanded.board).includes("overflow-x-auto"), "and the board still scrolls sideways while expanded");
assert.ok(
  !classesOf(expanded.board).some((token) => token.includes("100dvh")),
  "the viewport-minus-header height is dropped while expanded: expanded, the header is not there to subtract",
);
assert.ok(classesOf(expanded.board).includes("flex-1"), "the columns take whatever height the strip leaves");

const escape = pressEscape();
const restored = mountPanel();
assert.equal(boardExpanded, false, "Escape restores the normal size");
assert.equal(escape.defaultPrevented, true, "and claims the key it used");
assert.ok(!classesOf(restored.zone).includes("fixed"), "and the zone returns to the page flow");
assert.equal(keydown.size, 0, "with its listener removed, not merely ignored");
assert.ok(
  classesOf(restored.board).some((token) => token.includes("100dvh")),
  "and the height computed from the header is back",
);

// An armed select mode owns Escape before the board does. Leaving the mode clears a
// selection the reader cannot recover; collapsing a board only changes a size, so the
// size waits. One key, one mode at a time.
boardExpanded = false;
normal.strip.props.onToggleExpanded();
const armed = mountPanel({ selectMode: true });
assert.ok(classesOf(armed.zone).includes("fixed"), "the board expands while the select mode is armed");
assert.equal(keydown.size, 0, "but installs no Escape listener: the armed mode owns the key");

// So does an open overlay: that is what using the filters while expanded looks like, and
// Escape there belongs to the popover. The board must still be expanded afterwards.
boardExpanded = false;
normal.strip.props.onToggleExpanded();
const overDialog = mountPanel();
assert.ok(classesOf(overDialog.zone).includes("fixed"), "the board is expanded over an open dialog");
openDialogs = 1;
const swallowed = pressEscape();
assert.equal(boardExpanded, true, "Escape leaves the expanded board alone: the dialog on top owns it");
assert.equal(swallowed.defaultPrevented, undefined, "and the board does not claim a key it did not use");
openDialogs = 0;
pressEscape();
assert.equal(boardExpanded, false, "once the dialog is gone the same key restores the board");

// --- 4. The mode is component state, not a stored preference. ---------------
// Acceptance criterion 4: a reload opens the board at its normal size. The way to keep
// that true is for the mode to have no storage at all — a persisted flag would come back
// after every visit and the reader would have to fight it. Two behavioural claims: the
// storage module knows no such key, and a fresh mount starts collapsed.

const storedKeys = Object.entries(STORAGE_KEYS).map(([name, key]) => `${name}=${key}`);
assert.ok(storedKeys.length > 0, "the panel's storage keys are imported, not guessed");
assert.ok(
  !storedKeys.some((entry) => /expand/i.test(entry)),
  `no storage key carries the expanded board — found ${storedKeys.filter((entry) => /expand/i.test(entry)).join(", ")}`,
);
assert.ok(
  !Object.keys(STORAGE_KEYS).some((name) => /expand/i.test(name)),
  "and none is named for it either",
);

console.log("board expand mode ok: strip above the columns, one control for expand and restore, Escape restores, nothing persisted");
