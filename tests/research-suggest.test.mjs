import test from "node:test";
import assert from "node:assert/strict";
import { RESEARCH_STRATEGIES } from "../lib/research-strategies.mjs";
import {
  SUGGEST_MIN_SHORTLIST,
  SUGGEST_SHORTLIST_SIZE,
  resolveSuggestion,
  shortlistStrategies,
} from "../lib/research-suggest.mjs";

// "Let Stelow choose" is a suggestion over a deterministic shortlist. The two
// halves are asserted separately because they fail independently: a shortlist
// that misses the obvious playbook is useless, and a resolver that turns a
// timeout into an empty selection is a broken button.

test("a pricing request shortlists the pricing playbook first", () => {
  const picks = shortlistStrategies("how should we price subscription tiers and consumption?");
  assert.ok(picks.length > 0, "a request with catalog words must shortlist something");
  assert.ok(picks.length <= SUGGEST_SHORTLIST_SIZE);
  assert.equal(picks[0], "pricing", "the most-specific keyword match ranks first");
});

test("a launch-and-discount request also reaches promotions", () => {
  const picks = shortlistStrategies("discount the launch offer and run a promo for the freebie");
  assert.ok(picks.includes("promotions"), "the launch/promo vocabulary must reach promotions");
});

test("the shortlist is deterministic across calls and catalog order", () => {
  const prompt = "we need a jobs-to-be-done study of churned accounts";
  const first = shortlistStrategies(prompt);
  const second = shortlistStrategies(prompt);
  assert.deepEqual(first, second, "the same prompt must not reorder between calls");
  assert.equal(first[0], "job-to-be-done");
});

test("an off-topic prompt still yields a usable shortlist", () => {
  const picks = shortlistStrategies("rewrite the changelog entry for the release");
  assert.equal(picks.length, Math.min(SUGGEST_MIN_SHORTLIST, RESEARCH_STRATEGIES.length),
    "no keyword hits falls back to the first catalog entries, never an empty list");
});

test("the resolver picks only confident candidates, truncated to the cap", () => {
  const resolved = resolveSuggestion({
    answers: { pricing: 0.9, promotions: 0.2, ads: 0.7 },
    shortlist: ["pricing", "promotions", "ads"],
    routeAt: 0.6,
    cap: 3,
  });
  assert.equal(resolved.source, "api");
  assert.deepEqual(resolved.picks, ["pricing", "ads"]);
  // Order follows the shortlist rank, never the answer map's key order.
  const capped = resolveSuggestion({
    answers: { a: 0.9, b: 0.9, c: 0.9, d: 0.9 },
    shortlist: ["a", "b", "c", "d"],
    routeAt: 0.6,
    cap: 3,
  });
  assert.deepEqual(capped.picks, ["a", "b", "c"]);
});

test("a wrapped noul answer reads the same as a bare number", () => {
  const resolved = resolveSuggestion({
    answers: { pricing: { type: "noul", noul: 0.8 }, ads: { type: "noul", noul: 0.1 } },
    shortlist: ["pricing", "ads"],
  });
  assert.deepEqual(resolved.picks, ["pricing"]);
});

test("no confident candidate falls back to the shortlist and says why", () => {
  const resolved = resolveSuggestion({
    answers: { pricing: 0.1, ads: null },
    shortlist: ["pricing", "ads"],
    routeAt: 0.6,
  });
  assert.equal(resolved.source, "rules");
  assert.deepEqual(resolved.picks, ["pricing", "ads"], "an empty result would read as a broken button");
  assert.match(resolved.reason, /confidence threshold/);
});

test("an unavailable route falls back with a reason that names the route", () => {
  const resolved = resolveSuggestion({ answers: null, shortlist: ["pricing", "ads"] });
  assert.equal(resolved.source, "rules");
  assert.deepEqual(resolved.picks, ["pricing", "ads"]);
  assert.match(resolved.reason, /unavailable/);
});

test("the cap is never exceeded, even by a shortlist longer than it", () => {
  const resolved = resolveSuggestion({
    answers: { a: 0.9, b: 0.9, c: 0.9, d: 0.9 },
    shortlist: ["a", "b", "c", "d", "e"],
    cap: 3,
  });
  assert.equal(resolved.picks.length, 3);
});

// The two survivors the verification mutation pass found: a sort inversion and
// an answer-map key iteration both left the suite green. Each case below fails
// on exactly one of them, which is the point — a rank the user sees is a rank
// something has to prove.

const RANKED_CATALOG = [
  { id: "market-analysis", label: "Market analysis", keywords: ["market"] },
  { id: "pricing", label: "Pricing", keywords: ["pricing"] },
];

test("the shortlist ranks by score, not by catalog position", () => {
  const picks = shortlistStrategies("pricing pricing market", RANKED_CATALOG);
  assert.deepEqual(
    picks,
    ["pricing", "market-analysis"],
    "inverting the score sort moves market-analysis first, so this case is what makes order provable",
  );
});

test("picks follow the shortlist rank, never the answer map's key order", () => {
  const resolved = resolveSuggestion({
    answers: { ads: 0.9, pricing: 0.9 },
    shortlist: ["pricing", "ads"],
  });
  assert.deepEqual(
    resolved.picks,
    ["pricing", "ads"],
    "iterating the answer map hands back ['ads','pricing'], so the shortlist is what must decide",
  );
});
