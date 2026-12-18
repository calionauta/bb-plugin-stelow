/**
 * Explore technique contracts, keyed by technique id.
 * Interpreted by lib/artifact-validation.mjs.
 */
import { findByKey } from "./artifact-contract-lookup.mjs";

const SHAPE_UP_SECTIONS = [
  "unanswered questions",
  "alternatives",
  "problem",
  "solution",
  "dangers",
  "out of scope",
  "Scope Table",
];

const INTERFACE_SECTIONS = ["Work Pattern", "Philosophy", "Trade-Off", "State Coverage"];

const ARCHITECTURE_SECTIONS = ["Construction Pattern", "Trade-Off", "Scope Compatibility"];

// Interface Contrast is a bounded comparison, not a wireframe library, so its
// rendering is short and table-free: the real one is 380 words with no tables.
// Copying interface-alternatives' 800 words and 2 table rows would fail a
// faithful contrast and stamp "missing or thin" on a document that is neither.
// The sections below are the ones the method requires by name -- fixed
// constraints, provenance, and a named exit -- plus the per-option headings
// that make a comparison readable at all.
const CONTRAST_SECTIONS = ["Fixed constraints", "Evidence", "Next action"];

// Option headings a reader recognises in either product language: the worker
// writes the artifact in the user's language, so a Portuguese card headed
// "Proposta A" is an option, not a missing section.
export const OPTION_STEMS = [
  "Option", "Proposal", "Alternative", "Direction", "Variant",
  "Opção", "Proposta", "Alternativa", "Direção", "Variante",
];

const DIVERGE_GUIDE = [
  "This is divergence, not a decision.",
  "Generate each requested direction as an independent proposal from its own archetype, with a distinct work pattern,",
  "its own wireframe and explicit trade-offs.",
  "Never palette, copy, naming or sibling-implementation variants of one idea.",
  "Write no ranking, recommendation between proposals, or pick; add a requested hybrid only after every independent proposal is complete.",
].join(" ");

const CONTRAST_GUIDE = [
  "This must help a hard decision through genuinely different angles, not just compare what happens to exist.",
  "If the input carries proposals, keep them and add at least one deliberately different direction when the set collapses into variants of one idea.",
  "If it carries no proposals, generate 2 to 4 contrasting directions yourself.",
  "Every direction carries its own wireframe, core bet, explicit sacrifice, strongest argument against it, and what evidence would change the choice.",
  "Never present palette, copy, naming or sibling-implementation variants as contrasts.",
  "Preserve human authority: ask for the decision-maker's reaction before recommending or recording a pick, and never auto-pick.",
  "Deciding to gather more evidence is a valid answer.",
].join(" ");

export const EXPLORE_CONTRACTS = [
  {
    id: "shape-up",
    ref: "skills/stelow-workflow-shape-up/SKILL.md",
    minWords: 800,
    checks: [
      { kind: "named-headings", level: null, names: SHAPE_UP_SECTIONS, match: "contains" },
      { kind: "table-rows", min: 2 },
      { kind: "contains", needles: ["quality:", "product_type:"] },
    ],
  },
  {
    id: "interface-alternatives",
    ref: "skills/stelow-workflow-interface-alternatives/SKILL.md",
    guide: DIVERGE_GUIDE,
    minWords: 800,
    checks: [
      { kind: "named-headings", level: null, names: INTERFACE_SECTIONS, match: "contains" },
      { kind: "table-rows", min: 2 },
      { kind: "option-sketches", min: 2, stems: OPTION_STEMS },
    ],
  },
  {
    id: "interface-contrast",
    ref: "skills/stelow-workflow-interface-contrast/SKILL.md",
    guide: CONTRAST_GUIDE,
    // Below the real rendering's 380 words, and far above a stub: the method
    // caps the comparison at a handful of options, so a high floor would
    // reject correct work.
    minWords: 250,
    checks: [
      { kind: "named-headings", level: null, names: CONTRAST_SECTIONS, match: "contains" },
      // A comparison with no options is not a comparison. The stems are the
      // names real briefs give them -- "Option A" and "Proposal A" both occur,
      // in the same document set. Requiring one spelling failed a faithful
      // contrast that used the other.
      { kind: "headings", level: 2, min: 2, startsWithAny: OPTION_STEMS },
      // The skill's own rule: an option without its wireframe cannot be reviewed
      // at the visual gate, and prose options are what that looks like.
      { kind: "option-sketches", min: 2, stems: OPTION_STEMS },
    ],
  },
  {
    id: "architecture-alternatives",
    ref: "skills/stelow-workflow-architecture-alternatives/SKILL.md",
    guide: DIVERGE_GUIDE.replace("its own wireframe", "its own structural sketch"),
    minWords: 600,
    checks: [
      { kind: "named-headings", level: null, names: ARCHITECTURE_SECTIONS, match: "contains" },
      { kind: "table-rows", min: 2 },
      { kind: "contains", needles: ["Trade-Off"] },
    ],
  },
  {
    id: "architecture-contrast",
    ref: "skills/stelow-workflow-architecture-contrast/SKILL.md",
    guide: CONTRAST_GUIDE.replace("Every direction carries its own wireframe", "Every direction carries its own structural sketch"),
    minWords: 250,
    checks: [
      { kind: "named-headings", level: null, names: CONTRAST_SECTIONS, match: "contains" },
      // Same rule as interaction contrast: a comparison with no options is
      // not a comparison. Direction stems included for construction briefs.
      { kind: "headings", level: 2, min: 2, startsWithAny: OPTION_STEMS },
    ],
  },
  {
    id: "plan-critique",
    ref: "skills/stelow-workflow-plan-critique/SKILL.md",
    minWords: 600,
    checks: [
      { kind: "contains", needles: ["gaps:", "Executive Summary", "Strengths", "verdict"] },
    ],
  },
];

/** Explore contract by technique id, or null when unmigrated. */
export function contractForExplore(stageId) {
  return findByKey(EXPLORE_CONTRACTS, "id", stageId);
}
