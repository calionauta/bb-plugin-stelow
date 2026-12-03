/**
 * AC-2, alone: a retired record is COUNTED, and the empty state tells the truth
 * about which empty it is.
 *
 * Split from `settled-decisions-section.test.mjs` when that file crossed the
 * 400-line budget, not because the behaviour is unrelated. Both tests here guard
 * the same regression from the two sides it can appear on: a corpus whose
 * decisions were all retired must never read as a project that wrote none.
 *
 * The counts are driven through the real component so the assertion is about
 * what a reader sees. Both were verified red by removing the behaviour they
 * guard (`settledHintText`'s retired suffix, and `settledEmptyCopy`'s branch).
 */
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { cleanup } from "@testing-library/react";
import {
  details,
  empty,
  mount,
  newest,
  populated,
  refusal,
  refused,
  resetHarness,
  summaryText,
  textOf,
} from "./helpers/settled-section-harness.mjs";

beforeEach(resetHarness);
afterEach(cleanup);

test("AC-2: a retired record is COUNTED as superseded, not just omitted", async () => {
  await mount(populated([newest], { retired: 2 }));
  assert.match(summaryText(), /1 settled/, `the active count is unchanged. Actual: "${summaryText()}"`);
  assert.match(summaryText(), /2 retired/,
    `AC-2 asks for the retirement to be counted, so the summary states it beside the active count rather than `
    + `leaving the omission silent. Actual: "${summaryText()}"`);
  assert.ok(summaryText().indexOf("1 settled") < summaryText().indexOf("2 retired"),
    "active first, retired after it — the retired count annotates the set, it is not the headline");

  cleanup();
  await mount(populated([newest]));
  assert.doesNotMatch(summaryText(), /retired/,
    `a corpus with nothing retired says nothing about retirement, or every fresh project reads as a graveyard. `
    + `Actual: "${summaryText()}"`);
});

test("AC-2: an all-retired corpus does NOT claim nothing is committed", async () => {
  // The false-absence bug: state `empty` used to print "No settled decision is
  // committed for this project" over a repository that does contain a committed
  // record — only its own status took it out of force.
  await mount(empty(1));
  const body = textOf(details());
  assert.match(body, /1 committed decision is retired/, `the copy states what is actually there. Actual: "${body}"`);
  assert.doesNotMatch(body, /No settled decision is committed/,
    "the 'nothing is committed' sentence is FALSE over a retired corpus and must not render");
  assert.match(summaryText(), /0 settled · 1 retired/,
    `the closed hint carries both counts, so the closed state is not the false one. Actual: "${summaryText()}"`);

  cleanup();
  await mount(empty(3));
  assert.match(textOf(details()), /3 committed decisions are retired/, "the plural reads as plural");

  // The guard is the contrast: with nothing committed the original copy is true
  // and must survive, or the fix would trade one false statement for another.
  cleanup();
  await mount(empty());
  const trulyEmpty = textOf(details());
  assert.match(trulyEmpty, /No settled decision is committed for this project\./);
  assert.doesNotMatch(trulyEmpty, /retired/, "an empty repository says nothing about a retirement that never happened");
  assert.match(trulyEmpty, /docs\/settled\//, "and still names the folder a record would live in");
});

test("AC-2: a refused corpus does not claim its retired records were refused", async () => {
  // Same false statement in the third state: a retired record was never refused,
  // so counting only the refusals and saying "every record" misdescribes it.
  await mount(refused([refusal], 2));
  const body = textOf(details());
  assert.match(body, /2 more are retired/, `the retired records are named beside the refusals. Actual: "${body}"`);
  assert.doesNotMatch(body, /Every committed record was refused/, "a retired record was not refused");

  cleanup();
  await mount(refused([refusal]));
  assert.doesNotMatch(textOf(details()), /retired/, "with nothing retired the sentence says nothing about retirement");
});
