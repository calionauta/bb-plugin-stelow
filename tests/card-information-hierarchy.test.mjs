import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Every fact the card shows must have exactly one home.
 *
 * This exists because a summary strip was added to the top of the open card
 * and then had to be removed again. Its four fields were the blocker, the
 * stage, the file count and the scope tally — and every one of them was
 * ALREADY on the card, in a better place: the hero's title is the authoritative
 * state line ("At Critique — your answer is pending", "Working — Execution"), the question
 * section's subtitle is the decision count, the progress disclosure's hint is a
 * scope tally, and its action button plus the Artifacts hint are file counts. So
 * the strip added a fifteenth bordered box and a ninth border treatment in order
 * to restate the card four times.
 *
 * That is the failure this pins. It is not a styling opinion — it is the
 * difference between a card that reads as one thing and a card that reads as a
 * stack of equal-weight boxes, and it is invisible to every other test in this
 * repo because each of those facts is individually correct.
 *
 * The rule it enforces: a fact stated at the top of the card must be stated
 * where it is DECIDED, not where it happens to be convenient. The hero decides
 * the card's STATE; the question section decides HOW MANY decisions are open and
 * what answering does. A section that owns a thing reports that thing. Nothing
 * above a section may repeat what that section will say when opened — and a
 * disclosure's subtitle counts as "when opened", because it is visible with the
 * section closed.
 */

/** One place per fact. Add a fact here when it is added to the card. */
const FACT_HOMES = [  {
    fact: "what the card is waiting on you for",
    decidedIn: "components/detail/detail-question-sections.tsx",
    // The decision section's own subtitle. The hero names the state
    // ("At Critique — your answer is pending") but the COUNT belongs to the component
    // that holds the questions, the options and the submit, not to a summary
    // line above them.
    evidence: /subtitle=\{copy\.needsDecision\(total\)\}/,
    because: "the section that owns the decision owns how many decisions there are; a count in the hero made the "
      + "summary look like the place to act",
  },  {
    fact: "which stage the card is at",
    decidedIn: "components/detail/detail-hero.tsx",
    evidence: /title: `Working — \$\{stageLabel\(card\.stage\)\}`/,
    because: "a stage line above the hero, or beside it, competes with the hero for the reader's first glance",
  },  {
    fact: "which GitHub issue this card is linked to",
    decidedIn: "components/github/github-linked-discussion.tsx",
    evidence: /mirrored from \$\{discussion\.repo\}#\$\{discussion\.number\}/,
    because: "the linked issue's identity belongs to the section that owns GitHub linkage. It was a line "
      + "inside the worker section — a different component, two scroll positions up — while the mirror "
      + "said 'Open on GitHub' and never named the issue, so a reader could see that a link existed "
      + "without learning which issue it was",
  },  {
    fact: "that the host is not answering this card's state read",
    decidedIn: "components/detail/detail-hero.tsx",
    // The CALL, inside the function that decides the hero, above the failure
    // branch — not merely that a function with the right name exists. A pin on
    // the declaration passes on a hero that never consults it, which is the
    // door-shaped hole this repo keeps refusing: the sentence is right and the
    // card is still wrong. The sentence itself is proven where it is derived
    // (tests/host-read-streak.test.mjs); this proves the hero opens the door.
    evidence: /const unreadable = unreadableHero\(card\);\s*if \(unreadable\) return unreadable;[\s\S]*?if \(card\.activity === "error"\)/,
    because: "a frozen card looks like an idle card, and the whole fix is that the reader is told; "
      + "a copy beside the hero would restate the hero's own state line",
  },  {
    fact: "that the host is not answering, on the board tile",
    decidedIn: "components/dashboard/build-status-pills.tsx",
    // The tile's chip. A card's board tile is a different surface from its
    // detail, so this is not a second home for the hero's sentence — it is the
    // same channel's only door onto the board, and it names rather than
    // explains, because a tile has no room to explain and nobody opens one to
    // read a paragraph.
    evidence: /\{card\.readMissSince != null \? <ReadMissPill \/> : null\}/,
    because: "the board is where a stale card is noticed at all; without a chip here a reader must open "
      + "every frozen card to learn the host is down",
  },  {
    fact: "that this card is waiting on another card's file",
    decidedIn: "components/detail/detail-hero.tsx",
    // The hero decides the card's state, and contention is a state: the card is
    // paused, and the reason is another card. The per-scope lock line is a
    // different granularity, not a second copy — it answers "which scope, which
    // file" for the scope being worked, the way the scope's own pills answer for
    // its status. Both are derived from one record (lib/lock-blocked.mjs), so
    // neither can be written with a different fact than the other.
    evidence: /const contention = lockWaitHero\(detail\?\.fileLocks \?\? null\)/,
    because: "a reader told 'the worker is idle with unfinished work' cannot tell a contention from a crash; naming the holder is the whole fix",
  },  {
    fact: "why the card's newest host run failed, on the board tile",
    decidedIn: "components/board/board-cards.tsx",
    // The tile's one failure slot: the worker thread's failure falling back
    // to the newest host run's, with the worker winning. The Execution runs
    // section below owns the full raw host code; the tile names the mapped,
    // truncated state where the failure is noticed at all.
    evidence: /errorActivityLabel\(card\) \?\? card\.runFailure/,
    because: "the tile names the mapped and truncated state where the failure is noticed, while the Execution runs "
      + "section owns the full raw host code the reader investigates when they open the card; one names, the other explains",
  },
];

const read = (relative) => readFileSync(join(fileURLToPath(import.meta.url), "..", "..", relative), "utf8");
const linkedDiscussion = read("components/github/github-linked-discussion.tsx");

test("each fact on the card is decided in exactly one place", () => {
  for (const { fact, decidedIn, evidence, because } of FACT_HOMES) {
    assert.match(read(decidedIn), evidence, `${fact} must still be stated in ${decidedIn} — ${because}`);
  }
});






test("the unlinked discussion section is never silently absent", () => {
  // Pinning the exact `if (!canCreate || ...) return null;` line was the first
  // attempt and it was blind in the same way as the B1 guard: reintroduce the
  // regression as `if (noRepos) return null;` and the suite stayed green. The
  // property is therefore about the COMPONENT, not about one spelling of its
  // guard: the unlinked card must not have an early return at all, and both
  // answers must be reachable.
  // The slice originally stopped AT `CreateIssueForm`, which read as "the
  // unlinked half is covered" while covering one function of the two that
  // render it — an early return reinstated in the form passed 7/7. The comment
  // claimed the component; the assertion covered a slice. Both unlinked
  // components are inside the window now.
  const unlinked = linkedDiscussion.slice(
    linkedDiscussion.indexOf("function UnlinkedDiscussionCard("),
    linkedDiscussion.indexOf("function MirroredComment("),
  );
  assert.ok(unlinked.length > 0, "the unlinked component is present");
  assert.match(unlinked, /function CreateIssueForm\(/, "the create form is inside the guarded window");
  assert.doesNotMatch(
    unlinked,
    /\breturn null\b/,
    "the unlinked section must never return null — an affordance that vanishes is not "
    + "findable, and the case it would vanish for is the case a reader is stuck on",
  );
  assert.match(linkedDiscussion, /function NoGitHubAccess\(\)/, "the no-access case states the fact");
  assert.match(linkedDiscussion, /function CreateIssueForm\(/, "the creatable case offers the form");
  assert.match(
    linkedDiscussion,
    /noRepos[\s\S]{0,80}?\?\s*\(\s*<NoGitHubAccess \/>/,
    "the section chooses between the two rather than collapsing",
  );
});
