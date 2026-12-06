import assert from "node:assert/strict";
import test from "node:test";
import { loadComponent, renderTree, treeText, walk } from "./helpers/render-component.mjs";
import {
  BUCKET_SORT_LAST_CHANGED,
  bucketSortOption,
  BUCKET_SORT_OLDEST,
  BUCKET_SORT_OPTIONS,
  BUCKET_SORT_VALUE,
} from "../lib/bucket-order.mjs";
import * as bucketOrder from "../lib/bucket-order.mjs";

/**
 * The Bucket's sort control is in the modal's header, and the tiles obey it.
 *
 * Asked of the rendered tree, not of the source text, for two reasons this ticket
 * specifically risks. A control placed in the header and a control placed above
 * the list read identically in a grep; a tile ordered by the shared function and a
 * tile ordered by `cards` read identically in a grep unless the fixture is chosen
 * so the two orders differ. So the fixture below is one where the value order and
 * last-changed disagree, the "sortable" prop is exercised both ways, and the
 * elements are found by what they are (`select`, `option`, `li`), not by a class.
 */

// The tile's reason line is measured against the real clock by the component, so the
// fixture's ages are relative to it rather than to a pinned date: a pinned date would
// turn "parked 40 days" into "parked 4,000 days" the month this test is next read.
const NOW = Date.now();
const DAY = 24 * 60 * 60 * 1000;

function card(overrides) {
  return {
    id: "card_aaaa0001",
    displayName: "A request",
    intent: "feature",
    prompt: "",
    status: "draft",
    stage: "",
    activity: "idle",
    createdAt: NOW - DAY,
    updatedAt: NOW - DAY,
    ...overrides,
  };
}

// A parked bug fix that two other cards name, written to last month; and a fresh
// request nobody has touched since yesterday. Under the value order the bug fix
// leads, under last-changed the fresh one does — so an order taken from the wrong
// source cannot pass both assertions below.
const parkedBugFix = card({
  id: "card_aaaa0001",
  displayName: "Fix the header",
  intent: "bugfix",
  prompt: "fix the shared header",
  createdAt: NOW - 40 * DAY,
  updatedAt: NOW - 40 * DAY,
});
const freshRequest = card({ id: "card_bbbb0002", displayName: "Add a footer", updatedAt: NOW - DAY });
const dependents = [
  card({ id: "card_cccc0003", displayName: "Needs the header", prompt: "waiting on card_aaaa0001" }),
  card({ id: "card_dddd0004", displayName: "Also needs it", prompt: "waiting on card_aaaa0001" }),
];

const stubs = () => ({
  "@/components/ui/button": { Button: () => null },
  "@/components/ui/icon": { Icon: () => null },
  // The header keeps its own element rather than collapsing into its children:
  // "the control is IN the header" is the claim, so the header has to be a node
  // the tree can be asked about. Collapsing it would make every position inside
  // the dialog indistinguishable from every other, which is exactly the hole this
  // stub used to leave.
  "@/components/ui/dialog": {
    Dialog: ({ children }) => children,
    DialogContent: ({ children }) => children,
    DialogHeader: ({ children }) => ({ type: "dialog-header", props: {}, children }),
    DialogTitle: ({ children }) => children,
    DialogDescription: ({ children }) => children,
  },
  "../../lib/design-tokens": { TEXT_META: "text-muted-foreground" },
  "../../lib/panel-storage.mjs": { STORAGE_KEYS: { bucketSort: "stelow-bucket-sort-v1" } },
  "../../lib/bucket-order.mjs": bucketOrder,
  "./board-cards": { BoardCard: ({ card: entry }) => entry.id },
  // The bucket check is not what these tests are about — they ask where the
  // order control sits and what the tiles say. Stubbed to a marker so the tree
  // still shows the check occupies a slot in the header without running it.
  "./bucket-check-control": {
    BucketCheckControl: () => ({ type: "bucket-check", props: {}, children: [] }),
    useBucketTriage: () => ({ run: { state: "never" }, verdicts: {}, runCheck: () => {} }),
  },
  react: {
    useMemo: (factory) => factory(),
    useState: (initial) => [typeof initial === "function" ? initial() : initial, () => {}],
  },
});

// `useState` is stubbed to ignore writes, so a chosen sort is injected by seeding
// storage instead of by clicking. That keeps the tree test about placement and
// order and leaves "the choice survives a click" to criterion 3's own check below.
function renderGallery({
  sortable = true,
  storedSort = null,
  cards = [freshRequest, parkedBugFix, ...dependents],
} = {}) {
  globalThis.window = {
    localStorage: {
      getItem: (key) => (key === "stelow-bucket-sort-v1" ? storedSort : null),
      setItem: () => {},
    },
  };
  const CardGalleryDialog = loadComponent("components/board/card-gallery.tsx", "CardGalleryDialog", stubs());
  try {
    return renderTree(
      CardGalleryDialog({
        open: true,
        title: "Bucket",
        description: "Captured, nothing running yet.",
        cards,
        emptyText: "Bucket's empty.",
        onOpenCard: () => {},
        onClose: () => {},
        sortable,
      }),
    );
  } finally {
    delete globalThis.window;
  }
}

function descendants(node, predicate) {
  const found = [];
  walk(node, (current) => {
    if (predicate(current)) found.push(current);
  });
  return found;
}

function tileTexts(tree) {
  return descendantTiles(tree).map(treeText);
}

function descendantTiles(tree) {
  return descendants(tree, (node) => node.type === "li");
}

function descendantSelects(node) {
  return descendants(node, (current) => current.type === "select");
}

test("the sort control lives in the modal's header, not merely somewhere in the modal", () => {
  const tree = renderGallery();
  // Placement, asked of the header's own subtree. Finding the `select` anywhere in
  // the dialog (which is what this test used to do) is satisfied by a control
  // rendered under the whole list: the ticket asks for a control in the HEADER,
  // and before this assertion existed that requirement had no test at all.
  const headers = descendants(tree, (node) => node.type === "dialog-header");
  assert.equal(headers.length, 1, "the modal renders exactly one header");
  const [header] = headers;
  const controls = descendantSelects(header);
  assert.equal(
    controls.length,
    1,
    "the header carries exactly one order control — a control below the tiles is not in the header",
  );
  assert.equal(
    descendantSelects(tree).length,
    1,
    "and it is the modal's only select, so the one in the header is the one the reader gets",
  );
  const [control] = controls;
  assert.equal(
    control.props.value,
    BUCKET_SORT_LAST_CHANGED,
    "and it starts on last changed, which is the order the board already shows",
  );
  assert.deepEqual(
    descendants(header, (node) => node.type === "option").map((node) => node.props.value),
    BUCKET_SORT_OPTIONS.map((option) => option.id),
    "the four orders the ticket names, and nothing else",
  );
  assert.ok(
    descendants(header, (node) => node.type === "label").some((node) => treeText(node).includes("Sort")),
    "the control is labelled in words, not just placed",
  );
});

test("the chosen order is described in the header, so a reader can see what it weighs", () => {
  // The value order's whole argument is that the reader can see what "worth doing
  // first" means BEFORE trusting the order it produced, and the hint is the only
  // place that is said. The assertion asks the header's text for the exact hint the
  // library defines for the chosen order, so deleting the <p> fails it.
  const tree = renderGallery({ storedSort: BUCKET_SORT_VALUE });
  const [header] = descendants(tree, (node) => node.type === "dialog-header");
  const intended = bucketSortOption(BUCKET_SORT_VALUE).hint;
  assert.ok(intended.length > 0, "the library defines a hint for the value order");
  assert.ok(
    treeText(header).includes(intended),
    `the header explains the order in the library's own words, got: ${treeText(header)}`,
  );
  // A different order must not still be wearing the value order's explanation, or
  // the hint would be a constant rather than a description of the choice.
  const byDate = renderGallery({ storedSort: BUCKET_SORT_OLDEST });
  const [dateHeader] = descendants(byDate, (node) => node.type === "dialog-header");
  assert.ok(
    treeText(dateHeader).includes(bucketSortOption(BUCKET_SORT_OLDEST).hint),
    "and it changes with the choice, rather than being pasted once",
  );
  assert.doesNotMatch(
    treeText(dateHeader),
    new RegExp(intended.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
    "the value order's explanation is gone once another order is chosen",
  );
});

test("a hill pile has no order control and carries no order's reasons", () => {
  const tree = renderGallery({ sortable: false });
  assert.deepEqual(
    descendantSelects(tree),
    [],
    "the same modal serves hill piles, and a pile is one position rather than four orders",
  );
  // With `sortable` false the tiles stay exactly as the caller passed them, in the
  // caller's order, and no tile wears a reason line: a pile has not been ordered by
  // anything, so a justification printed under it would describe an order nobody
  // applied. The stored sort is a real one here, so only honouring `sortable` keeps
  // this quiet.
  assert.deepEqual(
    tileTexts(tree).map((text) => text.trim()),
    [freshRequest, parkedBugFix, ...dependents].map((entry) => entry.id),
    "the pile renders in the order it was given, not the order the stored sort asks for",
  );
  assert.deepEqual(
    descendants(tree, (node) => node.type === "p"),
    [],
    "and nothing under a pile tile claims a reason for its position",
  );
});

test("a reason under a tile says it is the reason for the position, not more metadata", () => {
  // The tile already shows the card's own facts, including its intent as a chip.
  // The line underneath exists to explain the PLACE, so it has to say so: the
  // title carries the question on hover, and the intent is named as a factor
  // (`intent: …`) rather than printed as a second copy of the chip.
  const tree = renderGallery({ storedSort: BUCKET_SORT_VALUE });
  const lines = descendants(tree, (node) => (
    node.type === "p"
    && typeof node.props?.title === "string"
    && node.props.title.startsWith("Why this card sits here:")
  ));
  assert.ok(lines.length > 0, "a value-ordered tile names the question its line answers");
  assert.match(
    treeText(lines[0]),
    /intent: /,
    "and names the card's type as a factor in the position, not as a copy of its chip",
  );
});

test("the tiles render in the chosen order, not in the order they arrived", () => {
  const byValue = tileTexts(renderGallery({ storedSort: BUCKET_SORT_VALUE }));
  assert.equal(
    byValue[0].includes("card_aaaa0001"),
    true,
    `the value order leads with the parked bug fix two cards point at, got: ${byValue[0]}`,
  );
  assert.equal(
    byValue.at(-1).includes("card_bbbb0002"),
    true,
    "and puts the fresh request nobody references last",
  );
  const byLastChanged = tileTexts(renderGallery({ storedSort: BUCKET_SORT_LAST_CHANGED }));
  assert.equal(
    byLastChanged[0].includes("card_bbbb0002"),
    true,
    "while last changed leads with the most recent write, which is a different card",
  );
  assert.notDeepEqual(byValue, byLastChanged, "so the control demonstrably changes the order");
});

test("a tile says why it was placed there, in words", () => {
  const texts = tileTexts(renderGallery({ storedSort: BUCKET_SORT_VALUE }));
  const leading = texts[0];
  assert.match(
    leading,
    /bug fix/,
    "the leading tile names the intent that scored",
  );
  assert.match(
    leading,
    /named by 2 cards/,
    "and how many cards point at it — the count, not a bare score",
  );
  assert.match(leading, /parked 40 days/, "and how long it has been waiting");
  assert.doesNotMatch(leading, /\b\d{1,2}\s*points?\b/, "never a number with no explanation");
});

test("a date order does not repeat what the tile already says", () => {
  const texts = tileTexts(renderGallery({ storedSort: BUCKET_SORT_OLDEST }));
  assert.equal(
    texts.some((text) => /parked \d+ days|named by/.test(text)),
    false,
    "under a date order those facts did not place the card, and saying them would imply they did",
  );
});

// A stateful `useState` is enough to prove criterion 3 without a DOM: choosing an
// order must render the bucket again in that order, in place, with no reload and
// with the choice held by the component rather than by the storage read.
//
// Hooks are keyed by the order they are called in, the way React keys them per
// component, so a fresh invocation reads the cell the previous render left behind.
function statefulRenderer() {
  const cells = [];
  let renderIndex = 0;
  const react = {
    useMemo: (factory) => factory(),
    useState: (initial) => {
      const slot = renderIndex++;
      cells[slot] ??= { value: typeof initial === "function" ? initial() : initial };
      return [cells[slot].value, (next) => { cells[slot].value = next; }];
    },
  };
  const Component = loadComponent("components/board/card-gallery.tsx", "CardGalleryDialog", {
    ...stubs(),
    react,
  });
  const render = (props) => {
    renderIndex = 0;
    return renderTree(Component(props));
  };
  return { cells, render };
}

const bucketProps = {
  open: true,
  title: "Bucket",
  description: "Captured, nothing running yet.",
  cards: [freshRequest, parkedBugFix, ...dependents],
  emptyText: "Bucket's empty.",
  onOpenCard: () => {},
  onClose: () => {},
  sortable: true,
};

const firstTile = (tree) => descendantTiles(tree)[0];

test("choosing an order reorders the open bucket immediately, and is remembered", () => {
  // `setItem` records rather than ignoring: the documented persistence ("a reader
  // who ordered by value once does not choose again on every open") is a promise
  // the UI makes, so it needs an assertion that fails when the write is removed.
  const written = new Map();
  globalThis.window = {
    localStorage: {
      getItem: () => null,
      setItem: (key, value) => { written.set(key, value); },
    },
  };
  try {
    const { cells, render } = statefulRenderer();
    assert.equal(
      treeText(firstTile(render(bucketProps))).includes("card_bbbb0002"),
      true,
      "last changed leads, by default",
    );
    const control = descendantSelects(render(bucketProps))[0];
    control.props.onChange({ target: { value: BUCKET_SORT_VALUE } });
    const after = firstTile(render(bucketProps));
    assert.equal(
      treeText(after).includes("card_aaaa0001"),
      true,
      "the same modal, rendered again from the held choice, now leads with the value order",
    );
    assert.equal(
      cells[0].value,
      BUCKET_SORT_VALUE,
      "and the choice is component state, so it survives while the modal stays open",
    );
    assert.equal(
      written.get("stelow-bucket-sort-v1"),
      BUCKET_SORT_VALUE,
      "and it was written to the board's own storage key, so the next open starts there",
    );
  } finally {
    delete globalThis.window;
  }
});
