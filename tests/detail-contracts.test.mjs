import assert from "node:assert/strict";
import {
  app,
  researchDetail,
  researchContent,
  buildProgress,
  detailSource,
  workerHistory,
  artifactModule,
  detailBanner,
  detailPresentation,
  detailInputFiles,
  detailHero,
  detailHeroActions,
  buildDetailBody,
  detailComment,
  detailScopes,
} from "./card-lifecycle-contract.fixtures.mjs";

// Detail leaves: one banner definition for every body; event text, time,
// and the relative clock live in lib (tested), never pasted per surface.
assert.match(
  detailBanner,
  /export function InboxEventBanner\(\{ visible, event, sectionRef/,
  "the banner lives in the detail module",
);
assert.match(
  detailSource,
  /InboxEventBanner,[\s\S]*shouldShowInboxEventBanner,[\s\S]*useInboxEventFocus/,
  "all detail routes read the shared banner and visibility policy",
);
assert.doesNotMatch(
  app,
  /function InboxEventBanner\(/,
  "no local banner copy survives in the panel",
);
assert.doesNotMatch(
  app,
  /function inboxEventDescription\(/,
  "descriptions come from lib, never a local copy",
);
assert.doesNotMatch(
  app,
  /function inboxEventTime\(/,
  "event times come from lib, never a local copy",
);
assert.doesNotMatch(
  app,
  /function relativeTime\(/,
  "the relative clock lives in lib, never pasted",
);
assert.match(
  researchContent,
  /import \{ joinStrategyLabels, statusTone \} from "\.\.\/\.\.\/lib\/detail-presentation\.mjs"/,
  "research reads shared strategy and status presentation from one tested lib",
);
assert.match(
  researchDetail,
  /import \{ liveBorderClass \} from "\.\.\/\.\.\/lib\/detail-presentation\.mjs"/,
  "research reads the shared live border from the same tested lib",
);
assert.doesNotMatch(
  app,
  /function (joinStrategyLabels|liveBorderClass|statusTone)\(/,
  "no shared detail presentation copy remains in the panel",
);
assert.match(
  detailPresentation,
  /export function (joinStrategyLabels|liveBorderClass|statusTone)/,
  "the lib owns strategy labels, live borders, and status tones",
);
assert.match(
  detailBanner,
  /export function shouldShowInboxEventBanner/,
  "banner visibility belongs to the banner feature",
);
assert.doesNotMatch(
  app,
  /function shouldShowInboxEventBanner\(/,
  "no banner visibility copy remains in the panel",
);
assert.match(
  artifactModule,
  /export function openAskArtifact\(/,
  "ask artifacts open through the artifact target convention",
);
assert.match(
  researchContent,
  /import \{ ArtifactInventory, type ArtifactInventoryGroup \}/,
  "research composes the shared artifact inventory",
);
assert.match(
  researchContent,
  /<DetailQuestionSections/,
  "research delegates question artifacts to the shared detail section",
);
assert.doesNotMatch(
  app,
  /function openAskArtifact\(/,
  "no ask-artifact opener copy remains in the panel",
);
assert.match(
  workerHistory,
  /export function checkoutNoteFor\(/,
  "checkout wording belongs to worker presentation",
);
assert.match(
  researchContent,
  /import \{ checkoutNoteFor, WorkerSection \} from "\.\.\/worker-history\/worker-history"/,
  "research composes shared worker and checkout presentation",
);
// Input files: one shared renderer; openable files open in the viewer,
// the rest render as plain rows — never a dead button.
assert.match(
  detailInputFiles,
  /export function InputFiles\(\{ card, detail, onView/,
  "input files live in the detail module",
);
assert.match(
  detailSource,
  /import \{ InputFiles \} from/,
  "all detail routes read the shared input files",
);
assert.doesNotMatch(
  app,
  /function InputFiles\(/,
  "no local input-files copy survives in the panel",
);
assert.match(
  detailInputFiles,
  /: <div key={`/,
  "unopenable files render plain, never a dead button",
);
// Detail hero: one prioritized reading — archived history, then open
// questions, then worker states, then calm. Shared by the three bodies.
assert.match(
  detailHero,
  /export function heroFor\(card: HeroCardState, detail: HeroDetailState\)/,
  "the hero lives in the detail module",
);
assert.match(
  detailSource,
  /import \{ HERO_STYLE, heroFor \} from/,
  "all detail routes read the shared hero",
);
assert.doesNotMatch(
  app,
  /function heroFor\(/,
  "no local hero copy survives in the panel",
);
assert.match(
  detailHero,
  /return attentionHero\(card, detail\) \?\? workerHero\(card, detail\) \?\? calmHero\(card\)/,
  "priority reads attention, then worker, then calm",
);
assert.match(
  detailHero,
  /if \(archived\) return archived\.hero/,
  "archived history wins over every live state",
);
assert.match(
  detailSource,
  /<DetailHeroActions/g,
  "both surviving detail bodies use the shared hero action rail",
);
assert.equal(
  (detailSource.match(/<DetailHeroActions/g) ?? []).length,
  2,
  "Research and Explore must not drift into separate action policies",
);
assert.doesNotMatch(
  detailSource,
  /hero\.kind === "error" && card\.workerThreadId/,
  "recovery branches are no longer pasted per detail body",
);
assert.match(
  detailHeroActions,
  /heroKind === "paused" && card\.lastError \? "Retry" : "Resume"/,
  "paused failures retry while routine idles resume",
);
assert.match(
  detailHeroActions,
  /card\.activity === "error" && card\.lastError && !preset\.stale/,
  "a decision can retry a concurrent failure only when the preset is current",
);
assert.match(
  detailHeroActions,
  /<HeroErrorNote card=\{card\} \/>/,
  "a decision hero keeps the worker error beside the question",
);
// "Answering below resumes the worker" is a claim that a conversation exists.
// On an unowned card it does not — the conversation is refused until the
// records agree — so the sentence has to name the action that does work. Both
// arms are pinned because the fix is a gate, and a gate that closes on one
// case and forgets the other is a regression that reads as an improvement.
assert.match(
  detailHero,
  /isOwnershipRefusal\(card\.lastError\)/,
  "the error note distinguishes an unowned card from an ordinary failure",
);
assert.match(
  detailHero,
  /Restart fresh… in the card actions menu is what clears this/,
  "and names the door that does work",
);
assert.match(
  detailHeroActions,
  /heroKind === "calm" && card\.activity === "idle"/,
  "only a live calm idle offers resume",
);
assert.equal(
  (detailSource.match(/useDetailComment\(/g) ?? []).length,
  2,
  "both conversations share one comment submission seam",
);
assert.doesNotMatch(
  detailSource,
  /async function submitComment\(/,
  "no detail body keeps a private comment sender",
);
assert.match(
  detailComment,
  /rpc\.call\("addCardComment", \{ cardId, target: "card", targetId: cardId, body \}\)/,
  "trimmed comments route to the card worker",
);
assert.match(
  detailComment,
  /if \(result\.error\)[\s\S]*?setComment\(""\);[\s\S]*?await onChanged\(\);/,
  "failed comments stay drafted while success clears and refreshes",
);
// Stage timeline: one shared renderer, and it is INERT — no `onPick`, because the
// workflow is the agent's to drive. The chip used to be a button that moved the card, and
// a person who wants a different stage asks the agent in the conversation instead. Pinned
// as the absence of the prop, because re-adding a click target is the regression: the
// board would look like a drag-and-drop tool again.
// The stage timeline and its band vocabulary left with the Build board, so no
// detail component renders a stage chip at all — the pointer-is-not-a-control
// rule now holds trivially rather than by pinning an absent prop.
assert.doesNotMatch(
  detailSource,
  /function StageTimeline\(/,
  "no local timeline copy survives in the detail slice",
);
// The stage timeline, its legality rules and the scope list all left with the
// Build board. What survives in this file is the shared ordering rule: ordering
// lives in lib, never pasted into a component.
assert.doesNotMatch(
  detailSource,
  /function orderScopes\(/,
  "ordering lives in lib, never pasted in the detail slice",
);
console.log("detail contracts ok: shared hero, actions, and comment seams");
