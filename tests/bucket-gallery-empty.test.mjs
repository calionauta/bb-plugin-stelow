import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadComponent, renderTree, treeText, walk } from "./helpers/render-component.mjs";
import { codeOf } from "./helpers/source-code.mjs";
import * as bucketOrder from "../lib/bucket-order.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");

const GALLERY = "components/board/card-gallery.tsx";

/**
 * The empty Bucket is an offer, and an offer is only made where it can be kept.
 *
 * One dialog serves three hosts: the Bucket (which can open a composer), the hill
 * piles and the copy mounted inside the composer itself (neither of which can ask
 * for a card where it stands). So `action` is optional, and optional has to mean
 * *no button at all* — a disabled button would be a promise the dialog cannot
 * keep, and a rendered-but-dead one is the same lie with no styling.
 *
 * Both halves are asked of the rendered tree rather than of the source text,
 * because neither mutation this pins is visible in a grep: a button behind
 * `action ? … : null` and a button rendered always are the same element, and the
 * prop carried from `BucketGalleryButton` through the hook to the dialog keeps
 * the same name at every hop. Only the opened dialog shows the second one
 * dropped.
 */
function createHooks() {
  const slots = [];
  let cursor = 0;
  let rerender = () => {};
  return {
    begin() {
      cursor = 0;
    },
    onRerender(handler) {
      rerender = handler;
    },
    useState(initial) {
      const slot = cursor++;
      if (!(slot in slots)) {
        slots[slot] = typeof initial === "function" ? initial() : initial;
      }
      return [
        slots[slot],
        (next) => {
          slots[slot] = typeof next === "function" ? next(slots[slot]) : next;
          rerender();
        },
      ];
    },
  };
}

function stubs(hooks) {
  return {
    // The shared Button becomes a `button` node that can be found and pressed.
    "@/components/ui/button": {
      Button: ({ children, ...props }) => ({ type: "button", props, children }),
    },
    "@/components/ui/icon": { Icon: () => null },
    // Closed means no children, so "the dialog opened" is something the tree can
    // show. The header and content stay nodes: "in the dialog body" needs a body
    // to be asked about, and collapsing the content would make the empty state
    // indistinguishable from anything else the dialog renders.
    "@/components/ui/dialog": {
      Dialog: ({ open, children }) => (open ? children : null),
      DialogContent: ({ children }) => ({ type: "dialog-content", props: {}, children }),
      DialogHeader: ({ children }) => ({ type: "dialog-header", props: {}, children }),
      DialogTitle: ({ children }) => children,
      DialogDescription: ({ children }) => children,
    },
    "../../lib/design-tokens": { TEXT_META: "text-muted-foreground" },
    "../../lib/panel-storage.mjs": { STORAGE_KEYS: { bucketSort: "stelow-bucket-sort-v1" } },
    "../../lib/bucket-order.mjs": bucketOrder,
    "./board-cards": { BoardCard: ({ card: entry }) => entry.id },
    // The header moved out of the dialog module on master; these tests are about
    // the empty block, so the header renders as its own two fields.
    "./bucket-gallery-header": {
      BucketGalleryHeader: ({ title, description, empty }) => ({
        type: "dialog-header",
        props: {},
        children: empty ? [title] : [title, description],
      }),
    },
    "./bucket-check-control": {
      BucketCheckControl: () => ({ type: "bucket-check", props: {}, children: [] }),
      useBucketTriage: () => ({ run: { state: "never" }, verdicts: {}, runCheck: () => {} }),
    },
    react: { useMemo: (factory) => factory(), useState: hooks.useState },
  };
}

function collect(node, predicate) {
  const found = [];
  walk(node, (current) => {
    if (predicate(current)) found.push(current);
  });
  return found;
}

function buttons(node) {
  return collect(node, (current) => current.type === "button");
}

function labels(nodes) {
  return nodes.map((node) => treeText(node).trim()).join(", ");
}

function renderDialog({ action } = {}) {
  const hooks = createHooks();
  const CardGalleryDialog = loadComponent(GALLERY, "CardGalleryDialog", stubs(hooks));
  return renderTree(
    CardGalleryDialog({
      open: true,
      title: "Bucket",
      description: "Captured, nothing running yet.",
      cards: [],
      emptyText: "Bucket's empty — new cards land here until their worker starts.",
      onOpenCard: () => {},
      onClose: () => {},
      action,
    }),
  );
}

// The composed block itself, which is what the action belongs to. Scoped to the
// block rather than to the dialog body because the real `DialogContent` always
// renders its own close button — a body-wide count would measure that instead.
function emptyBlock(tree) {
  const [block] = collect(tree, (node) => Boolean(node.props?.["data-gallery-empty"]));
  assert.ok(block, "the composed empty state did not render");
  return block;
}

test("the empty gallery renders no button when the host supplies no action", () => {
  const block = emptyBlock(renderDialog());
  const found = buttons(block);
  assert.deepEqual(found.map((node) => treeText(node).trim()), [], `unexpected buttons: ${labels(found)}`);
});

test("a supplied action renders exactly one button, which runs that action once", () => {
  let runs = 0;
  const action = { label: "New card", run: () => { runs += 1; } };
  const tree = renderDialog({ action });
  const found = buttons(emptyBlock(tree));
  assert.equal(found.length, 1, `expected one button, got ${labels(found)}`);
  assert.equal(treeText(found[0]).trim(), action.label);
  found[0].props.onClick();
  assert.equal(runs, 1, "one press must run the action exactly once");
});

test("BucketGalleryButton opens its gallery carrying the createAction it was given", () => {
  const hooks = createHooks();
  let runs = 0;
  const createAction = { label: "New card", run: () => { runs += 1; } };
  const BucketGalleryButton = loadComponent(GALLERY, "BucketGalleryButton", stubs(hooks));
  let tree = null;
  const render = () => {
    hooks.begin();
    tree = renderTree(BucketGalleryButton({ cards: [], onOpenCard: () => {}, createAction }));
  };
  hooks.onRerender(render);
  render();

  const trigger = collect(tree, (node) => node.type === "button" && treeText(node).trim() === "Bucket");
  assert.equal(trigger.length, 1, `the bucket trigger did not render: ${labels(buttons(tree))}`);
  assert.equal(
    collect(tree, (node) => node.type === "dialog-content").length,
    0,
    "the gallery rendered open before it was asked for",
  );

  trigger[0].props.onClick();

  const offered = buttons(emptyBlock(tree));
  assert.equal(offered.length, 1, `expected the empty state's action, got ${labels(offered)}`);
  assert.equal(treeText(offered[0]).trim(), createAction.label);
  offered[0].props.onClick();
  assert.equal(runs, 1, "the action reaching the dialog must be the one the host passed");
});

// Why this is a source pin: the parked default lives in the open-reset of a hook
// inside a .tsx module, and the regression is invisible in any render of the
// dialog — `resetOnOpen` runs on every open and silently puts "started" back, so
// the empty Bucket's own action would create a card that leaves the Bucket. Only
// the reset's own text catches that; the render pins above cannot.
test("the composer's open reset keeps the parked default the empty Bucket asks for", () => {
  const source = codeOf(read("components/creation/create-build-dialog.tsx"));
  assert.match(
    source,
    /useState\(defaultStartImmediately\)/,
    "the composer's first render must start from the host's default",
  );
  assert.match(
    source,
    /function resetOnOpen\(\) \{\s*setStartImmediately\(defaultStartImmediately\)/,
    "and its every-open reset must restore that same default, never `true`",
  );
});
