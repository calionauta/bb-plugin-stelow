import { loadComponent, renderTree, treeText, walk } from "./render-component.mjs";
import * as bucketOrder from "../../lib/bucket-order.mjs";

/**
 * The rendered Bucket gallery, with no DOM: one fixture, one stub map.
 *
 * Extracted so the two claims about the header — "the control is IN the header"
 * (`bucket-order-modal`) and "the check shares ONE band with it"
 * (`bucket-gallery-toolbar`) — read the same tree instead of each spelling its
 * own stubs. A second copy of the stub map is how the two tests would stop
 * describing the same component.
 *
 * The tile's reason line is measured against the real clock by the component, so
 * the fixture's ages are relative to it rather than to a pinned date: a pinned
 * date would turn "parked 40 days" into "parked 4,000 days" the month this test
 * is next read.
 */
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
// source cannot pass both assertions in the modal test.
export const parkedBugFix = card({
  id: "card_aaaa0001",
  displayName: "Fix the header",
  intent: "bugfix",
  prompt: "fix the shared header",
  createdAt: NOW - 40 * DAY,
  updatedAt: NOW - 40 * DAY,
});
export const freshRequest = card({ id: "card_bbbb0002", displayName: "Add a footer", updatedAt: NOW - DAY });
export const dependents = [
  card({ id: "card_cccc0003", displayName: "Needs the header", prompt: "waiting on card_aaaa0001" }),
  card({ id: "card_dddd0004", displayName: "Also needs it", prompt: "waiting on card_aaaa0001" }),
];

export const stubs = () => ({
  "@/components/ui/button": { Button: () => null, CONTROL_PERIMETER: "border border-input bg-transparent" },
  "@/components/ui/icon": { Icon: () => null },
  // The header keeps its own element rather than collapsing into its children:
  // "the control is IN the header" is the claim, so the header has to be a node
  // the tree can be asked about. Collapsing it would make every position inside
  // the dialog indistinguishable from every other.
  "@/components/ui/dialog": {
    Dialog: ({ children }) => children,
    DialogContent: ({ children }) => children,
    DialogHeader: ({ children }) => ({ type: "dialog-header", props: {}, children }),
    DialogTitle: ({ children }) => children,
    DialogDescription: ({ children }) => children,
  },
  "../../lib/design-tokens": { TEXT_META: "text-muted-foreground" },
  // The band wears the card's section surface, and the shape of that token is not
  // these tests' subject: stub it so the stub is a name, not a second token.
  "../disclosure": { SECTION_SURFACE: "rounded-lg border bg-muted/20" },
  "../../lib/panel-storage.mjs": { STORAGE_KEYS: { bucketSort: "stelow-bucket-sort-v1" } },
  "../../lib/bucket-order.mjs": bucketOrder,
  "./board-cards": { BoardCard: ({ card: entry }) => entry.id },
  // Stubbed to a marker so the tree still shows the check occupies a slot in the
  // header without running its sweep.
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
// order, and leaves "the choice survives a click" to its own stateful check.
export function renderGallery({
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

export function descendants(node, predicate) {
  const found = [];
  walk(node, (current) => {
    if (predicate(current)) found.push(current);
  });
  return found;
}

export function descendantTiles(tree) {
  return descendants(tree, (node) => node.type === "li");
}

export function tileTexts(tree) {
  return descendantTiles(tree).map(treeText);
}

export function descendantSelects(node) {
  return descendants(node, (current) => current.type === "select");
}
