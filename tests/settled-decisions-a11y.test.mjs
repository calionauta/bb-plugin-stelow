/**
 * The accessibility gate the plan made blocking, committed as a test.
 *
 * `plans/testing-strategy.md` scope 9 / gate 10 make "axe reports any WCAG A/AA
 * violation on the section" a BLOCK. Before this file the only evidence was a
 * throwaway probe and a class-string pin, which is exactly the presence-style
 * assertion the same plan bans: a class can exist while the tree is unusable.
 *
 * What this file can and cannot claim, stated so nobody reads more into green:
 * axe runs over the rendered DOM in happy-dom, which loads no stylesheet, so the
 * `color-contrast` rule never fires. Structural rules (names, roles, ARIA,
 * landmark nesting, list structure) do run. Contrast is a browser measurement
 * and belongs to the live-site lane, not here.
 */
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import axe from "axe-core";

import { cleanup, render } from "@testing-library/react";
import { createElement as h } from "react";
import {
  clickSummary,
  setRead,
  SettledDecisionsSection,
  empty,
  mount,
  older,
  populated,
  refused,
  refusal,
  summaryEl,
  textOf,
  unreadable,
} from "./helpers/settled-section-harness.mjs";

const WCAG = {
  resultTypes: ["violations"],
  runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] },
};

afterEach(() => cleanup());

async function audit(label) {
  const tree = document.querySelector("details");
  assert.ok(tree, `${label}: the section rendered something to audit`);
  const result = await axe.run(tree, WCAG);
  assert.equal(
    result.violations.length,
    0,
    `${label}: ${result.violations.map((violation) => `${violation.id} (${violation.nodes.length})`).join(", ")}`,
  );
}

test("the closed section is clean in every state", async () => {
  for (const [label, read] of [
    ["all-retired", empty(1)],
    ["populated", populated([older])],
    ["unreadable", unreadable("unborn-head")],
    ["refused", refused([refusal])],
  ]) {
    await mount(read);
    await audit(`closed/${label}`);
    cleanup();
  }
});

test("the open section is clean, refusals included", async () => {
  await mount(populated([older], { refusals: [refusal] }));
  await clickSummary();
  await audit("open/populated+refusal");
});

test("each row's source control has a name that tells its row apart", async () => {
  // WCAG 2.4.6: 25 controls all called "Source" are 25 indistinguishable
  // controls to a screen reader, and axe cannot see the ambiguity — it only
  // checks that a name exists. So the assertion is on the rendered names.
  await mount(populated([older]));
  const controls = [...document.querySelectorAll("details button")];
  assert.equal(controls.length, 1);
  const name = controls[0].getAttribute("aria-label") ?? textOf(controls[0]);
  assert.match(name, new RegExp(older.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
    `the control names its own row; actual name: "${name}"`);
});

test("the count is announced after it arrives, not silently re-rendered", async () => {
  // The summary is closed and its count comes from a post-mount read; without a
  // live region a screen reader that is already on the summary never hears it.
  await mount(populated([older]));
  const live = summaryEl()?.querySelector("[aria-live]");
  assert.ok(live, "the count lives in a live region");
  assert.equal(live.getAttribute("aria-live"), "polite");
  assert.match(textOf(live), /\d+ settled/, "and it carries the count, not an empty shell");
});

test("the live region exists before its text arrives", async () => {
  // A region created together with its text is not announced: the empty region
  // has to be in the tree at first paint. This test holds the read open and
  // looks, which is the only way to tell the two implementations apart.
  setRead(new Promise(() => {}));
  render(h(SettledDecisionsSection, { cardId: "card_pending" }));
  const live = summaryEl()?.querySelector("[aria-live]");
  assert.ok(live, "the region is rendered before any read resolves");
  assert.equal(textOf(live), "", "and it is empty until the count arrives");
  cleanup();
  setRead(null);
});
