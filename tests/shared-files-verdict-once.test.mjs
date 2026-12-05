import assert from "node:assert/strict";
import {
  loadComponent,
  renderTree,
  treeText,
} from "./helpers/render-component.mjs";
import { sharedCheckoutVerdict } from "../lib/shared-checkout-exposure.mjs";

// "Check for other agents" on a card nobody else touches printed the same
// answer twice, in two vocabularies: the section's own empty-list line ("No
// other card holds these files.") and the verdict's sentence for the
// `no-threads` reason ("No other agent is working in this checkout."). One
// reader, one answer — the verdict keeps the sentence because it lives next to
// the reasons it maps, and the other line only speaks BEFORE the check runs.
//
// Rendered, not grepped: this is a claim about what a reader sees, and both
// sentences are still in the source after the fix. Only the tree can tell them
// apart, which is the mutation a ten-second edit could make in either
// direction.
const normalize = (text) => text.replace(/\s+/g, " ").trim();

/** Render FileOccupancy with the cross-thread report already in hand. */
function render({ report, lines = [], shared = 0 }) {
  let hook = 0;
  const states = [[report, () => {}], [false, () => {}]];
  const react = {
    useCallback: (fn) => fn,
    useState: (initial) => states[hook++] ?? [initial, () => {}],
    useRef: (initial) => ({ current: initial }),
    useEffect: () => {},
  };
  const FileOccupancy = loadComponent("components/detail/file-occupancy.tsx", "FileOccupancy", {
    react,
    "@get-bb/plugin-sdk/app": { useRpc: () => ({ call: async () => report }) },
    "../../lib/shared-checkout-exposure.mjs": { sharedCheckoutVerdict },
    // The real section would add a disclosure chrome that says nothing about
    // this defect; its children are what the reader reads.
    "../disclosure": {
      DisclosureSection: ({ children }) => ({ type: "section", props: {}, children: [children] }),
    },
  });
  return normalize(treeText(renderTree(
    FileOccupancy({ occupancy: { isolated: false, lines, shared }, cardId: "card_1" }),
  )));
}

const nobodyElse = { isolated: false, threads: [], files: [], lines: [], reason: "no-threads" };
const verdict = sharedCheckoutVerdict(nobodyElse);
assert.equal(verdict, "No other agent is working in this checkout.", "the fixture reason still maps to a sentence");

// The defect: both sentences on one card. Exactly one must survive.
{
  const text = render({ report: nobodyElse });
  assert.ok(text.includes(verdict), "the verdict's sentence is the answer the check produced");
  assert.equal(
    /No other card holds these files/.test(text),
    false,
    "the empty-list line must not repeat it once a report exists",
  );
}

// The other direction, so the fix is not "delete the line": before the check
// runs there is no verdict, and the section still answers the card half.
{
  const text = render({ report: null });
  assert.ok(text.includes("No other card holds these files."), "before the check the card half is the whole answer");
  assert.equal(/No other agent is working/.test(text), false, "nothing claims to have measured anything yet");
}

// A report with lines is a list, and the verdict stays silent there — so the
// line above must not reappear to fill the gap either.
{
  const shared = {
    isolated: false,
    threads: [{ id: "t2" }],
    files: ["src/a.ts"],
    lines: ["This card shares its checkout with 1 other thread."],
    reason: "shared",
  };
  const text = render({ report: shared, lines: [] });
  assert.ok(text.includes("shares its checkout"), "the report's lines are shown");
  assert.equal(/No other card holds these files/.test(text), false, "a list is not an empty list");
}
