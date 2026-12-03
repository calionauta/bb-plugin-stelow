/**
 * The Settled decisions panel contract: the wiring that makes the section
 * reachable and the copy/token rules that describe it.
 *
 * Split from `settled-decisions-section.test.mjs` on purpose. That file renders
 * the section and asserts what a reader sees; this one asserts the four anchors
 * the RPC has to register at, the X-ray label that disambiguates the second
 * counter on the same card, the FEATURES entry a record template lives in, and
 * the touch-target/type-scale rules the rendered controls obey.
 *
 * It shares the host stub and fixtures through `helpers/settled-section-harness.mjs`,
 * so the control assertions below run against the REAL rendered section rather
 * than a class string grep.
 */
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { cleanup, screen } from "@testing-library/react";
import {
  codeSource,
  mount,
  newest,
  older,
  populated,
  readRaw,
  resetHarness,
} from "./helpers/settled-section-harness.mjs";

beforeEach(resetHarness);
afterEach(cleanup);

/* ---------------------------------------------------------------- wiring --- */

test("the RPC registers at all four anchors", () => {
  const anchors = [
    ["server/settled-decisions-contract.ts", /export const settledDecisionsRpcContract/, "fragment exported"],
    ["server/settled-decisions-contract.ts", /settledDecisions:\s*\{/, "method declared"],
    ["server/rpc-contract.ts", /import \{ settledDecisionsRpcContract \}/, "fragment imported"],
    ["server/rpc-contract.ts", /RPC_FRAGMENTS\s*=\s*\[[\s\S]*?settledDecisionsRpcContract,/, "listed in RPC_FRAGMENTS"],
    ["server/runtime/settled-decisions-surface.ts", /export function createSettledDecisionsRead/, "factory"],
    ["server/runtime/settled-decisions-surface.ts", /settledDecisions:\s*readCard/, "factory returns the method"],
    ["server/runtime/wiring/gate-surfaces.ts", /settledDecisions:\s*buildSettledDecisions\(core\)/, "gate wiring"],
    ["server/runtime/wiring/rpc-surfaces.ts", /settledDecisions:\s*gates\.settledDecisions/, "RPC surface"],
  ];
  for (const [file, pattern, label] of anchors) {
    assert.match(codeSource(file), pattern,
      `${file}: ${label} — an anchor missing here is an RPC the component calls that has no handler behind it`);
  }
});

test("the X-ray meta line reads Decision receipts, not Decisions", () => {
  const xray = codeSource("components/detail/scope-xray.tsx");
  assert.match(xray, /Decision receipts:/, "the X-ray header names the receipt counter it actually counts");
  assert.doesNotMatch(xray, /\bDecisions:/,
    "the second counter on the same card is a different set, so a bare label would read as the settled count");
});

test("FEATURES.md carries the six-field template and the when-to-write paragraph", () => {
  const features = readRaw("FEATURES.md");
  const start = features.indexOf("**Settled decisions on a build card.**");
  assert.ok(start >= 0, "FEATURES.md documents the settled decisions section at all");
  const section = features.slice(start, start + 4000);
  const template = section.slice(section.indexOf("```markdown"), section.indexOf("```markdown") + 600);

  for (const field of ["id", "title", "status", "author", "date", "supersedes"]) {
    assert.match(template, new RegExp(`^\\s*${field}:`, "m"),
      `the copy-paste template carries the six fields a record needs; "${field}:" is missing`);
  }
  assert.match(section, /re-litigat/i,
    "the prose says when a record is worth writing: a decision someone would otherwise re-litigate");
  assert.match(section, /Do not write one for/i,
    "and the other half — when it is not: a corpus of chores stops answering 'what is settled'");
});

/* --------------------------------------------------------------- controls --- */

test("every control is a min-h-11 cursor-pointer target and every type size is a named step", async () => {
  await mount(populated([newest, older]));

  const buttons = screen.getAllByRole("button");
  assert.equal(buttons.length, 2, "one Source control per rendered row");
  for (const button of buttons) {
    assert.match(button.className, /min-h-11/, `touch target is min-h-11; actual class: "${button.className}"`);
    assert.match(button.className, /cursor-pointer/,
      `Tailwind v4 does not imply a pointer cursor; actual class: "${button.className}"`);
  }

  const source = codeSource("components/detail/settled-decisions-section.tsx");
  assert.doesNotMatch(source, /text-\[\d+(?:\.\d+)?px\]/,
    "no anonymous pixel type size: sizes are named steps of lib/design-tokens.ts");
  assert.doesNotMatch(source, /\btext-(xs|sm|base|lg|xl|2xl)\b/,
    "and no bare Tailwind size either — a raw class bypasses the scale just as effectively");
  assert.match(source, /TEXT_BODY/, "body copy uses the named body step");
  assert.match(source, /TEXT_META/, "and metadata uses the named meta step");
});

test("the row's source control uses a text colour that clears AA, not the primary token", async () => {
  // components/disclosure.tsx records --primary at 4.33:1 on the card, below
  // AA 4.5:1 for 12-14px text. The row control is 12px, so it must not wear the
  // primary token; `text-foreground` is what SUMMARY_LINK exists to provide.
  const source = codeSource("components/detail/settled-decisions-section.tsx");
  const control = source.slice(source.indexOf("variant=\"link\""), source.indexOf("</Button>"));
  assert.match(control, /text-foreground/, "the control sets the readable text colour");
  assert.doesNotMatch(control, /text-primary/, "and never the primary token at this size");
});

test("the wrapping summary may shrink its hint instead of overflowing", async () => {
  // Geometry is measured in the UI review, not here; what a test can hold is the
  // shape that makes the measurement possible — the wrap branch must allow the
  // hint to shrink, and the shared non-wrapping branch must keep its old one.
  const disclosure = codeSource("components/disclosure.tsx");
  assert.match(disclosure, /wrap \? "min-w-0 max-w-full pl-0" : "shrink-0 pl-2"/,
    "the two branches are distinct, and only the wrapping one may shrink");
});
