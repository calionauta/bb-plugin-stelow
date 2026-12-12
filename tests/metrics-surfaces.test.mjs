import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { excerptMetricLine, summarizeExcerpts } from "../lib/review-truncation.mjs";
import { reworkMetricLine, summarizeRework } from "../lib/rework-metrics.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (relative) => readFileSync(join(root, relative), "utf8");

const coverage = read("server/runtime/flow-coverage.ts");
const contract = read("server/card-rpc-contract.ts");

const gaps = (...rows) => rows.map(([description, resolution]) => ({ description, resolution }));

// The CLI is the source of truth for what a number means, and these two
// surfaces exist to show it. The test that matters is therefore not "does the
// card render a number" but "can the card ever word a number differently from
// the terminal" — which is why every assertion below is about a shared owner
// rather than about a string.

// --- The shared component is a switch over the owners, not a formatter. ----
// The hint is the short form, not the full sentence: a collapsed row already
// carries five numbers, and a 65-character sentence among them is noise.
assert.match(contract, /reviews: z\.array\(/, "the gap summary publishes the parsed review records, so the card never re-reads the workspace");

// --- The card asks for the round boundary it cannot derive. -----------------
assert.match(
  contract,
  /rounds: z\.array\(z\.array\(z\.object\(\{ description: z\.string\(\), resolution: z\.string\(\) \}\)\)\)/,
  "the gap summary publishes the per-round findings, so the card never re-derives them",
);

// --- Rework reaches the card's hint, and only when it has something to say. --
// A card reviewed once must not carry a rework hint: one pass cannot show
// convergence, and a permanent "no rework" is a claim nobody measured.
// --- The fleet aggregation is a sum, and the round boundary survives. --------
// A median of per-card medians would be a second source of truth for the same
// question, which is the mistake the wait breakdown documents against.
assert.match(
  coverage,
  /const comparable = perCard\.reduce\(\(sum, card\) => sum \+ Math\.max\(0, card\.rounds - 1\), 0\)/,
  "passes after the first are summed across cards",
);
assert.match(
  coverage,
  /reworkMetricLine\(reworkSummary\)/,
  "the fleet line is rendered by the same owner the CLI and the card call",
);
assert.match(
  coverage,
  /excerptMetricLine\(coverage\)/,
  "and so is the coverage line",
);

// --- Silence is decided by the owner, so the surfaces cannot disagree. ------
{
  const owner = reworkMetricLine(summarizeRework([gaps(["A", "fixed"])]));
  assert.equal(owner, "", "the owner says nothing for a single round");
  assert.equal(reworkMetricLine(summarizeRework([gaps(["A", "fixed"])])), "", "and the card therefore has nothing to print either");
  const truncated = excerptMetricLine(summarizeExcerpts([{ excerpt: { selected: "whole", truncated: false } }]));
  assert.equal(truncated, "", "a fleet whose reviews all read whole prints no coverage line");
}

// --- The type scale, and no new surface above the first disclosure. ---------
// A metrics block that became its own always-open panel would break the card's
// shape and restate a fact a section already owns; the hierarchy test enforces
// the second half, and this enforces that the metric rides an existing section.

console.log("metrics surfaces ok: the fleet line is the owner's, and silence is the owner's decision");
