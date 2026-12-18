import assert from "node:assert/strict";
import { validateArtifact, validateExplore } from "../lib/artifact-validation.mjs";
import { contractForExplore } from "../lib/artifact-contracts.mjs";

// Option sketches: every option heading present must carry its own wireframe,
// while breadth 1 (one genuine proposal, no hybrid) remains a valid Explore
// alternative shape.
const contract = { checks: [{ kind: "option-sketches", min: 1, stems: ["Option", "Proposal"] }] };
const singleOption = ["## Option A — Stack", "```", "[ board ]", "```"].join("\n");
assert.equal(validateArtifact(singleOption, contract).pass, true, "a single sketched option passes");
const mixedSketches = [
  "## Option A — Stack", "```", "[ board ]", "```",
  "## Option B — Prose", "no sketch",
].join("\n");
assert.ok(
  validateArtifact(mixedSketches, contract).failures.some((failure) => failure.code === "missing-sketches"),
  "an unsketched sibling fails even when min is one",
);
assert.ok(
  validateArtifact("## Option A — Prose\nno sketch", contract).failures.some((failure) => failure.code === "missing-sketches"),
  "zero sketches cannot satisfy the contract",
);

const pad = (n) => Array.from({ length: n }, (_, index) => `word${index}`).join(" ");
const singleAlternativeDoc = [
  "## Proposal A — Stack",
  "### Work Pattern Declaration",
  "Single review flow.",
  "### Philosophy and Design Guidelines",
  "One direction with explicit trade-offs.",
  "### Main Interface Sketch",
  "```",
  "[ board ]",
  "```",
  "### Trade-Off",
  "When this direction wins and what it sacrifices.",
  "### State Coverage",
  "| State | Coverage |",
  "|---|---|",
  "| empty | shown |",
  "| error | shown |",
  pad(900),
].join("\n");
assert.equal(validateExplore("interface-alternatives", singleAlternativeDoc).pass, true, "breadth 1 passes the real Explore contract");
assert.ok(
  contractForExplore("interface-alternatives").checks.some((check) => check.kind === "option-sketches" && check.min === 1),
  "the actual alternatives contract permits breadth 1",
);

console.log("option sketches test ok: per-option wireframe enforcement and breadth-1 contract");
