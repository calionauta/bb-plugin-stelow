import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { codeLinesOf as stripComments } from "./helpers/source-code.mjs";
import { fileURLToPath } from "node:url";

/**
 * Two rules about the open card's surfaces, from the UX critique's consistency
 * and cognitive-load dimensions.
 *
 * ONE SHAPE. The card drew its sections eight different ways — `border p-3`,
 * `border p-4`, `border bg-background/60`, `border bg-muted/20` — each written
 * into whichever component needed it. Eight siblings that do not match do not
 * read as eight sections of one thing; they read as eight unrelated panels, and
 * the reader has to work out which ones matter from the decoration instead of
 * from the content. This is the surface half of a type scale: one shape, and
 * everything that makes a section differ is its TONE — a colour the reader
 * already learned from the hero — never a different border.
 *
 * CLOSED UNLESS EARNED. Progressive disclosure only works when the default is
 * closed and the reader earns the opening. Two exemptions, and only two: a
 * section holding something happening right now, and one the reader is blocked
 * on. The files the request named, the maps this workflow defines, the gaps a
 * past run recorded — all settled before the reader arrived, all of which used
 * to open unconditionally and push the page down before anyone asked.
 *
 * A third rule, cheap to state and easy to break: a section is a
 * `DisclosureSection`. The workflow map hand-rolled its own `<details>` with its
 * own chevron and background, which is the same pattern implemented twice and
 * therefore correct only until one of them changes.
 */
const repoRoot = join(fileURLToPath(import.meta.url), "..", "..");
const read = (relative) => readFileSync(join(repoRoot, relative), "utf8");

/** Source with comments stripped: a comment naming the shape it removed is documentation. */
function codeLinesOf(relative) {
  return stripComments(read(relative));
}

/**
 * The files that draw a section on an open card. Nested content — a comment
 * bubble, a diff file, a run row — is not a section and is deliberately absent.
 */
const SECTION_FILES = [
  "components/detail/build-detail-hero.tsx",
  "components/detail/inbox-event-banner.tsx",
  "components/detail/build-progress.tsx",
  "components/detail/stage-section.tsx",
  "components/detail/research-quality-section.tsx",
  "components/detail/explore-quality-section.tsx",
  "components/detail/explore-detail-content.tsx",
  "components/detail/research-detail-content.tsx",
  "components/worker-history/worker-history.tsx",
  "components/detail/settled-decisions-section.tsx",
];

test("every section surface comes from the one token", () => {
  const token = read("components/disclosure.tsx");
  assert.match(
    token,
    /export const SECTION_SURFACE = "rounded-lg border bg-muted\/20"/,
    "the token must exist, and must be a single named surface rather than a convention",
  );
  for (const file of SECTION_FILES) {
    const source = read(file);
    // Every literal that draws a section's own border. A line that composes
    // SECTION_SURFACE is allowed to add padding or a tone; a line that spells
    // out `rounded-lg border` again is a second surface.
    const offenders = codeLinesOf(file)
      .filter((line) => /rounded-lg border/.test(line) && !line.includes("SECTION_SURFACE"));
    assert.deepEqual(offenders, [], `${file} draws its own section surface instead of SECTION_SURFACE`);
  }
});

test("a SECTION is the shared disclosure, not a second implementation of it", () => {
  // The workflow map had its own <details>, its own summary markup and its own
  // background — the same pattern written twice, correct only until one changed.
  //
  // The test is for a hand-rolled <details> that DRAWS A SURFACE, because that
  // is what makes a second section. A <details> nested inside a section is the
  // same pattern applied one level down — a scope's acceptance criteria, one
  // file in a diff, the worker's own history — and those carry no surface of
  // their own: they are content inside a section, which is progressive
  // disclosure working rather than a competing container. Banning every
  // <details> would ban the thing this file argues for.
  for (const file of SECTION_FILES) {
    const offenders = codeLinesOf(file)
      .filter((line) => /<details/.test(line) && /rounded-lg border/.test(line));
    assert.deepEqual(
      offenders,
      [],
      `${file} hand-rolls a section container. Use DisclosureSection, which carries the shared surface, the `
      + "chevron and the open state. A nested disclosure with no surface of its own is fine",
    );
  }
  assert.ok(
    read("components/detail/stage-section.tsx").includes("<DisclosureSection"),
    "the stage reference must use the shared disclosure",
  );
});

/**
 * Sections that hold something live, or that the reader is blocked on, are
 * allowed to start open. Everything else starts closed.
 */
const EARNED = [
  { file: "components/detail/preview-section.tsx", live: "startsOpen({ live: running })" },
  { file: "components/detail/build-detail-progress.tsx", live: "live: hero?.kind === \"working\"" },
  { file: "components/detail/build-detail-content.tsx", live: "blocking: hero?.kind === \"decision\"" },
];

/** Settled before the reader arrived. History does not get the first screen. */
const UNEARNED = [
  "components/detail/input-files.tsx",
  "components/detail/stage-section.tsx",
  "components/detail/research-quality-section.tsx",
  "components/detail/explore-quality-section.tsx",
  "components/detail/settled-decisions-section.tsx",
];

test("a section starts open only when it is live or blocking", () => {
  for (const { file, live } of EARNED) {
    assert.ok(read(file).includes(live), `${file} must state why it opens: ${live}`);
  }
  for (const file of UNEARNED) {
    const source = read(file);
    const unconditional = source.match(/defaultOpen(\s|)(?!=\{)/g) ?? [];
    assert.deepEqual(
      unconditional,
      [],
      `${file} opens unconditionally. Sections hold history here — a file named in the request, a map of the `
      + "workflow, a past run's gaps — and history does not get the reader's first screen. Put the count in the "
      + "hint so closing costs the number and not the list",
    );
  }
});

test("the rule for opening is one named function, not a condition per component", () => {
  const token = read("components/disclosure.tsx");
  assert.match(
    token,
    /export function startsOpen\(\{ live = false, blocking = false \}/,
    "the two exemptions must be named once, so 'why is this open' has one answer",
  );
  assert.match(token, /return live \|\| blocking;/, "and the rule must be exactly those two, not a third");
});

// ---------------------------------------------------------------------------
// The workflow-progress disclosure used to hold six regions under one heading
// with nothing between them, so a reader could not tell file contention from
// scope progress. Regions now carry headings. Pinned here because the
// regression is invisible — the card still renders, just unreadably.
// ---------------------------------------------------------------------------

const progressSource = read("components/detail/build-progress.tsx");
const regionSource = read("components/detail/progress/progress-region.tsx");

test("every workflow-progress region is named, so the regions can be told apart", () => {
  const titles = [...progressSource.matchAll(/<ProgressRegion\s+title="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(titles.length >= 5, `the disclosure has named regions, found ${titles.length}`);
  // One label covering unrelated things was the defect. Two regions sharing a
  // title is the same defect wearing a heading.
  assert.equal(new Set(titles).size, titles.length, `each region has its own title: ${titles.join(" | ")}`);
});

test("a region is a region, not a section surface", () => {
  // card-surface-consistency reserves SECTION_SURFACE for card-level sections.
  // A nested region that draws its own box is the "eight different shapes"
  // defect coming back one level down.
  assert.doesNotMatch(regionSource, /rounded-lg border bg-muted/, "a region must not draw a section surface");
  assert.match(regionSource, /aria-label=\{title\}/, "a region is labelled for assistive tech");
  assert.match(regionSource, /TEXT_SECTION/, "a region heading uses the named type scale");
  // The heading's second slot is gone, not just empty: every caller filled it
  // with a sentence explaining the name beside it. An unused optional prop is
  // invisible to lint and is exactly how the duplication comes back.
  assert.doesNotMatch(codeLinesOf("components/detail/progress/progress-region.tsx").join("\n"), /hint/,
    "a region's heading is its name, with no second slot for a sentence about the name");
});

// ---------------------------------------------------------------------------
// ONE NAME PER SECTION.
//
// Five items from one conversation with the human, who read a Done card's page
// and wrote down the noise. They are one defect wearing different clothes: the
// page says the same thing twice, in a wrapper and again in the body, or offers
// the same action twice.
//
//   1. Every section was titled twice. `ProgressRegion` rendered a title and a
//      hint sentence, and the component inside it drew its own heading with the
//      same name — `Approved scope map` over `what the card agreed to do` over an
//      inner `Scope map`; `Activity` over `what the plugin recorded doing on this
//      card` over the disclosure's own `Activity / what the plugin recorded doing
//      on this card`. The five sections the human named were the visible
//      instances; the rule is the page's, not the five.
//   2. `Accept result` was mounted twice on one card: inside the hero's own
//      section and again in the sibling below, so a Done card showed two
//      identical blocks with the same copy and two buttons accepting the same
//      result. A second acceptance rewrites the first one's date, which the
//      server already refuses — the page must not offer a door the server closes.
//   3. An empty `Settled decisions` read rendered a whole section whose body was
//      its own emptiness: `0 settled` over `No settled decision is committed for
//      this project` over a note about what a branch view omits. Three sentences
//      about one absence, none of them actionable. Its guard is rendered, not
//      pinned here: tests/settled-decisions-section.test.mjs, "zero records
//      renders no section at all".
//
// These tests are the rule, because this repo's rule is that a rule with no test
// is not a rule. Each was verified red against the card that had the defect.
// ---------------------------------------------------------------------------

/** Every card-detail file that draws a section. Add one when it starts drawing. */
const NAMED_SECTION_FILES = [
  "components/detail/build-detail-hero.tsx",
  "components/detail/build-detail-progress.tsx",
  "components/detail/build-diff.tsx",
  "components/detail/build-progress.tsx",
  "components/detail/build-publication.tsx",
  "components/detail/card-activity.tsx",
  "components/detail/card-ask-body.tsx",
  "components/detail/catch-up-section.tsx",
  "components/detail/detail-question-sections.tsx",
  "components/detail/execution-runs-section.tsx",
  "components/detail/explore-detail-content.tsx",
  "components/detail/explore-quality-section.tsx",
  "components/detail/file-occupancy.tsx",
  "components/detail/inbox-event-banner.tsx",
  "components/detail/input-files.tsx",
  "components/detail/preview-section.tsx",
  "components/detail/progress/build-gaps.tsx",
  "components/detail/research-detail-content.tsx",
  "components/detail/research-quality-section.tsx",
  "components/detail/settled-decisions-section.tsx",
  "components/detail/stage-section.tsx",
];

/**
 * The glosses this ticket removed, verbatim and case-insensitively. They are
 * listed rather than pattern-matched because the rule they break is not
 * grammatical: "checking the stage deliverable" is a state and belongs in a
 * header, "what each run did" is the section saying its own name again.
 *
 * Scanned over the whole comment-stripped file, never over one attribute
 * spelling: a gloss is a sentence a reader meets, and it reaches them the same
 * way as `subtitle="…"` whether it arrives as a `subtitle={cond ? "…" : …}`
 * branch or as a <p> under the heading. Reading code rather than prose is what
 * keeps the docstrings that quote these sentences — while explaining the
 * removal — from counting as the defect.
 *
 * "Where this card is" is deliberately absent: it is the stage section's own
 * title, which a whole-file ban cannot express. Its half of the rule is pinned
 * where the gloss must NOT appear — `terminality-contracts.test.mjs` asserts
 * `doesNotMatch(buildProgress, /where this card is/)`.
 */
const REMOVED_GLOSSES = [
  "what this card still owes",
  "files this card holds, and files it waits on",
  "what the plugin recorded doing on this card",
  "what the card agreed to do",
  "preview for the gate review — not approved",
  "each unit of work, in dependency order",
  "spelled out by you, never inferred",
  "who else is in the files this card holds",
  "what each run did",
  "what the critique found",
  "what each of the 17 stages produces",
  "What changed since you last looked",
  "named in the request",
];

test("a card section's header is its name plus a fact, never a sentence about its own name", () => {
  const offenders = NAMED_SECTION_FILES.flatMap((file) => {
    const code = codeLinesOf(file).join("\n");
    assert.match(code, /<DisclosureSection\b|<ProgressRegion\b|<section\b|<h[1-6]\b/,
      `${file} is on this list because it draws a section; the list must not outlive that`);
    const literal = [...code.matchAll(/\b(?:subtitle|hint)="([^"]*)"/g)].map((match) => `${file} · "${match[1]}"`);
    const glosses = REMOVED_GLOSSES
      .filter((gloss) => code.toLowerCase().includes(gloss.toLowerCase()))
      .map((gloss) => `${file} · ${gloss}`);
    return [...literal, ...glosses];
  });
  assert.deepEqual(
    offenders,
    [],
    "A header's second element is for a DERIVED fact — a count, a commit, a stage, a state — written as an "
    + "expression (`subtitle={settledSubtitle(read)}`). A written sentence there can only gloss the title beside "
    + "it, which is how 'Approved scope map / what the card agreed to do / Scope map' said one thing three times. "
    + "Put the fact in the section that owns it, or drop the sentence: do not explain the title. Drop the gloss "
    + "from REMOVED_GLOSSES only when nothing can render it again.",
  );
});

test("a region never wraps a component that names its own section", () => {
  const regions = [...read("components/detail/build-progress.tsx")
    .matchAll(/<ProgressRegion\b([\s\S]*?)<\/ProgressRegion>/g)].map((match) => match[1]);
  assert.ok(regions.length >= 4, `build-progress.tsx still declares its regions; found ${regions.length}`);

  // Each of these owns a disclosure header because it owns what the region
  // cannot carry: an on-demand read, its own action, its own live count.
  for (const [component, file] of [
    ["CardActivity", "components/detail/card-activity.tsx"],
    ["FileOccupancy", "components/detail/file-occupancy.tsx"],
  ]) {
    assert.match(
      codeLinesOf(file).join("\n"),
      /<DisclosureSection\b/,
      `${component} is a section in its own right — it owns an on-demand read, an action and a live count`,
    );
    const wrapped = regions.filter((region) => new RegExp(`<${component}\\b`).test(region));
    assert.deepEqual(
      wrapped,
      [],
      `${component} draws its own header, so wrapping it in a ProgressRegion gives one section two — which is `
      + "what put 'Activity / what the plugin recorded doing on this card' under 'Activity', and 'Shared files / "
      + "who else is in the files this card holds' under 'File claims'",
    );
  }

  // The other direction: a component that does NOT name itself must not draw a
  // heading either, or the region's title and its first line are the same fact.
  for (const [component, file] of [
    ["ScopeXray", "components/detail/scope-xray.tsx"],
    ["ScopesProgress", "components/detail/scopes-list.tsx"],
  ]) {
    assert.ok(
      regions.some((region) => new RegExp(`<${component}\\b`).test(region)),
      `${component} is still a region on the card, so the rule below still covers something`,
    );
    assert.doesNotMatch(
      codeLinesOf(file).join("\n"),
      /<h[1-4]\b/,
      `${component} renders inside a region titled for it, so its own h3 was a second title for one section — `
      + "and an outline level ABOVE the h4 that named it. Its headings start at h5, inside a scope row.",
    );
  }
});

test("a Done card offers Accept result exactly once", () => {
  const hero = codeLinesOf("components/detail/build-detail-hero.tsx").join("\n");
  const mounts = hero.match(/<AcceptanceRow\b/g) ?? [];
  assert.equal(
    mounts.length,
    1,
    "one acceptance per card. It was mounted inside the hero's own section AND again in QuestionsAndSplit, so a "
    + "Done card showed two identical blocks with the same copy and two buttons accepting the same result. Only a "
    + "completed card can be accepted, and one of them already is.",
  );
});
