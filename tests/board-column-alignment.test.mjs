import assert from "node:assert/strict";
import {
  classesOf,
  loadComponent,
  renderTree,
  walk,
} from "./helpers/render-component.mjs";

/**
 * A control in a column header must not change that column's height.
 *
 * Reported from the live board: "the delete all da coluna archive ta deixando os cards
 * desalinhados horizontalmente com os cards das outras colunas". Two causes, both real,
 * both invisible in a screenshot of the Archived column alone:
 *
 *   1. The delete control rendered its own `div.mb-1.flex.justify-end` BETWEEN the header
 *      and the cards, so it took a line in the flow and pushed the card stack down.
 *   2. It also could not have lived inside the header as it was, because the header WAS
 *      one `<button>` spanning the row, and a button cannot contain a button.
 *
 * Fixed by making the header a row of siblings — the collapse toggle, the count, and the
 * destructive control each with its own hit target — so the control takes the trailing
 * slot instead of a line. The remaining drift was 4px: the delete button carries the
 * repository's `min-h-11` touch-target floor and the toggle carried `min-h-10`, so a
 * header with the control stood taller than one without.
 *
 * The guard asks the rendered TREE, not the source text: a regex can be satisfied by a
 * comment or by an edit that changes what the component does. The tree is what a reader
 * gets, and a wrapper block between the header and the cards is a node in the tree.
 *
 * Section 6 guards the other half of the column's geometry: it is where the board's
 * scroll lives now, not the column's own.
 */

const disclosure = {
  DisclosureChevron: (props) => ({ type: "DisclosureChevron", props: props ?? {}, children: [] }),
};

// The board column is loaded without the delete control's real internals: the alignment
// property is a property of the column's flow, so a single opaque node proves the control
// occupies its slot rather than taking a line of its own.
const ArchivedColumnDeleteStub = (props) => ({ type: "ArchivedColumnDelete", props: props ?? {}, children: [] });

const BoardColumn = loadComponent("components/board/board-column.tsx", "BoardColumn", {
  "@/components/disclosure": disclosure,
  "./archived-column-delete": { ArchivedColumnDelete: ArchivedColumnDeleteStub },
});

const cards = [{ id: "c1" }, { id: "c2" }];
const renderCard = (card) => ({ type: "span", props: {}, children: [card.id] });

function boardColumn(overrides = {}) {
  return renderTree(BoardColumn({
    column: "archived",
    cards,
    collapsed: false,
    onToggleCollapsed: () => {},
    labels: { archived: "Archived" },
    renderCard,
    deleteAll: { filterLabel: "Archived", cardIds: cards.map((card) => card.id), onConfirm: async () => {} },
    ...overrides,
  }));
}

const rendered = boardColumn();
assert.equal(rendered.type, "section", "the column renders its box");

// --- 1. The control adds no line to the column's flow. ----------------------
// The section's children are the header row and the card list and NOTHING in
// between. The reported defect was a third child — the delete control's own
// block — sitting between them.
const [header, cardList] = rendered.children;
assert.equal(rendered.children.length, 2, "the column's box holds only the header and the cards");
assert.equal(rendered.children.filter((child) => child?.type === "ArchivedColumnDelete").length, 0,
  "the control is never a child of the column's box, where it would be a line in the flow");
assert.equal(header.type, "div", "the first child is the header row");
assert.equal(cardList.type, "div", "the second child is the card list");
assert.deepEqual(cardList.props.role, "list", "the card list is the one the reader scrolls");

// --- 2. The header is a row, not one button. --------------------------------
// A button cannot nest a button, so a header that IS a button can never hold this control
// in its trailing slot — the layout constraint that produced the block in the first place.
const headerClasses = classesOf(header);
for (const name of ["flex", "items-center"]) {
  assert.ok(headerClasses.includes(name), `the header row lays its controls out in a row (${name})`);
}
const toggle = header.children.find((child) => child?.type === "button");
assert.ok(toggle, "the collapse toggle is a button inside that row");
const control = header.children.find((child) => child?.type === "ArchivedColumnDelete");
assert.ok(control, "the control renders in the row's trailing slot, not below it");
for (const name of ["flex-1", "items-center", "justify-between"]) {
  assert.ok(classesOf(toggle).includes(name), `the toggle fills and spaces the row (${name})`);
}

// --- 3. Every column's header row is the same height. -----------------------
// The measured 4px: 44px where the control exists and 40px where it does not. Pinned as a
// property of the TOGGLE that spans the row, because a control added later with a taller
// floor would reintroduce the drift without touching this one.
assert.ok(classesOf(toggle).includes("min-h-11"), "the toggle carries the touch-target floor itself");
const withoutControl = boardColumn({ deleteAll: undefined });
const toggleWithout = withoutControl.children[0].children.find((child) => child?.type === "button");
assert.ok(classesOf(toggleWithout).includes("min-h-11"),
  "and the same row height holds on a column with no control");
assert.equal(withoutControl.children.some((child) => child?.type === "ArchivedColumnDelete"), false,
  "a column with no delete-all renders no control");

// --- 4. The whole point: the cards start at the same y in every column. -----
// The only component the column renders between its box and its cards is the header.
// Anything else is a line in the flow and pushes this column's stack out of line with
// every other column. Stated over the RENDERED tree, so a wrapper block inserted between
// the header and the cards is a node this refuses — the exact shape of the defect.
const componentKinds = [...new Set(rendered.children.flatMap((child) => [child.type]))];
assert.deepEqual(
  componentKinds,
  ["div"],
  "the column's box holds no component between the header and the cards — any other sits "
    + `in the flow and misaligns this column's cards. Found: ${componentKinds.join(", ")}`,
);

// --- 5. The control itself renders no wrapper block. ------------------------
// Loaded with its real internals, minus React's state hook and the host surfaces, so the
// claim is about the markup the component produces. It used to render a
// `div.mb-1.flex.justify-end` between the header and the cards.
const ArchivedColumnDelete = loadComponent(
  "components/board/archived-column-delete.tsx",
  "ArchivedColumnDelete",
  {
    react: { useState: () => [false, () => {}] },
    "@/components/ui/button": { Button: (props) => ({ type: "button", props: props ?? {}, children: props?.children ?? [] }) },
    "@/components/confirm-action-dialog": { ConfirmActionDialog: () => null },
    "@/components/ui/icon": { Icon: (props) => ({ type: "Icon", props: props ?? {}, children: [] }) },
  },
);
const controlTree = renderTree(ArchivedColumnDelete({
  count: 2,
  filterLabel: "Archived",
  cardIds: cards.map((card) => card.id),
  onConfirm: async () => {},
}));
assert.notEqual(controlTree.type, "div", "the control owns no wrapper block of its own");
let controlButton = null;
walk(controlTree, (node) => {
  if (!controlButton && node.type === "button") controlButton = node;
});
assert.ok(controlButton, "and it renders its own hit target");
assert.ok(classesOf(controlButton).includes("min-h-11"), "the control meets the same touch-target floor");
assert.ok(!classesOf(controlButton).includes("mb-1"), "and carries no block spacing that would take a line");

// --- 6. The column does not scroll; the board does. -------------------------
// Reported from the live board: a column holding more cards than the viewport scrolled
// inside itself, so the last card sat behind a scrollbar nobody could see move, and because
// every column shared the board's row a tall phase squeezed its neighbours' cards. The
// column now has a floor (`min-h-40`) and no ceiling, and the board is the one surface that
// scrolls. Asserted over the rendered tree as a REFUSAL: `flex-1` (basis 0), `min-h-0` and
// `overflow-y-auto` are exactly what recreate the inner scroller on the list, and
// `md:h-full`/`md:min-h-0` on the section are what recreate the compression.
const INNER_SCROLL_CLASSES = ["overflow-y-auto", "overscroll-y-contain", "flex-1", "min-h-0"];
for (const node of [cardList, rendered]) {
  const held = classesOf(node);
  for (const name of INNER_SCROLL_CLASSES) {
    // Every breakpoint prefix counts: the defect was spelled `md:min-h-0 md:flex-1
    // md:overflow-y-auto`, so a bare-name check would have passed over it.
    const offenders = held.filter((token) => token === name || token.endsWith(`:${name}`));
    assert.deepEqual(
      offenders,
      [],
      `no inner scroll container on the ${node === cardList ? "card list" : "column"} `
        + `(${offenders.join(" ")} sizes the list to the board and scrolls it there)`,
    );
  }
}
assert.ok(classesOf(rendered).includes("min-h-40"), "the column keeps a floor, so an empty one stays readable");
assert.ok(classesOf(rendered).includes("flex-col"), "and it stacks its header and its cards");
assert.ok(
  !classesOf(rendered).some((token) => /^(\w+:)?h-/.test(token)),
  "no height class caps it (`md:h-full` was the cap): a column grows with its cards",
);

// --- 7. A collapsed column is still a RAIL, not a stub. ---------------------
// Archived starts collapsed on every board, and it used to be stretched to the board's
// height by the grid plus `md:h-full`. Removing the cap shrinks it to `min-h-40` unless the
// collapsed case opts back into the grid's stretch — a visible downgrade of a default
// state, and one no acceptance criterion would have caught.
const collapsedColumn = boardColumn({ collapsed: true });
assert.ok(
  classesOf(collapsedColumn).includes("md:self-stretch"),
  "a collapsed column stretches to the board's height, so its rail stays a rail",
);
assert.ok(
  !classesOf(rendered).includes("md:self-stretch"),
  "and an OPEN column does not: it keeps its own height beside a tall neighbour",
);

console.log("column header alignment ok: one row height, no control in the flow between header and cards");
