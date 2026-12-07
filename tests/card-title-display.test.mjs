import assert from "node:assert/strict";
import test from "node:test";
import { loadComponent, renderTree, treeText, walk } from "./helpers/render-component.mjs";
import * as cardAttention from "../lib/card-attention.mjs";
import * as cardMetrics from "../lib/card-metrics.mjs";
import * as cardNaming from "../lib/card-naming.mjs";
import * as detailPresentation from "../lib/detail-presentation.mjs";
import * as doingNow from "../lib/doing-now.mjs";
import { NO_TITLE_LABEL, cardTitle } from "../lib/card-naming.mjs";
import { heuristicDisplayName } from "../lib/draft-burst.mjs";

/**
 * The card shows its title, and says so when it has none.
 *
 * The defect this pins: the naming pass is what turns a request into a title,
 * and when it does not land — the ordinary cause is a board with no generation
 * preset, where the spawn is refused and the burst is not retried — the card
 * keeps the value creation gave it, which IS the description's first line
 * (`heuristicDisplayName`). Every surface then printed that value in a title's
 * typography, so a card with no title looked like a card with a bad one, and a
 * reader had no way to tell the two apart.
 *
 * These cases ask the rendered tree, not the source text: a regex can be
 * satisfied by an edit that changes what the component prints, and the claim
 * here is exactly what is printed.
 */

const PROMPT = "remova o botão duplicado do hero e mostre o título do card no topo";
const PROMPT_HEAD = "remova o botão duplicado";

const mark = (name) => {
  const Component = () => null;
  Component.displayName = name;
  return Component;
};

const react = {
  Children: { toArray: (value) => (value == null ? [] : Array.isArray(value) ? value.flat() : [value]) },
  useCallback: (fn) => fn,
  useState: (initial) => [typeof initial === "function" ? initial() : initial, () => {}],
};

const pills = {
  ActivityPill: mark("ActivityPill"),
  BuildStatusPills: mark("BuildStatusPills"),
  DoingNowPill: mark("DoingNowPill"),
  IntegrationPendingChip: mark("IntegrationPendingChip"),
  LightweightStatusPills: mark("LightweightStatusPills"),
  PausedChip: mark("PausedChip"),
  ReviewChip: mark("ReviewChip"),
  ScopeStrip: mark("ScopeStrip"),
};

const BoardCard = loadComponent("components/board/board-cards.tsx", "BoardCard", {
  react,
  "@get-bb/plugin-sdk/app": { useBbNavigate: () => ({ toThread() {} }), useRpc: () => ({ call: async () => ({}) }) },
  sonner: { toast: { error() {}, success() {}, message() {} } },
  "@/components/detail/card-detail-route": { INTENT_LABEL: {} },
  "../dashboard/build-status-pills": pills,
  "./card-select-row": { CardSelectRow: mark("CardSelectRow") },
  "./use-return-focus": { useReturnFocus: () => ({ current: null }) },
  "../ui/reason-popover": { ReasonPopover: (props) => ({ type: "span", props, children: [] }) },
  "./bucket-triage-flags": { BucketTriageFlags: () => null, triageSentenceOf: () => null },
  "../../lib/detail-presentation.mjs": detailPresentation,
  "../../lib/card-attention.mjs": cardAttention,
  "../../lib/card-metrics.mjs": cardMetrics,
  "../../lib/doing-now.mjs": doingNow,
  // The subject. Handed over as the module the test itself asserts on, so the
  // component is asking the same code these cases call directly.
  "../../lib/card-naming.mjs": cardNaming,
});

// The description's door, kept real in shape: the hero must hand it the WHOLE
// prompt and print none of it itself, so the probe records what it was given.
const promptDoors = [];
const PromptEditProbe = (props) => {
  promptDoors.push(props);
  return null;
};

const BuildReviewHero = loadComponent("components/detail/build-detail-hero.tsx", "BuildReviewHero", {
  "../../lib/build-review-target.mjs": { selectBuildReviewArtifact: () => null },
  "@/components/ui/button": { Button: mark("Button") },
  "../disclosure": { SECTION_SURFACE: "surface" },
  "../artifacts/artifact-inventory": { fileLinkTarget: () => ({}) },
  "./acceptance-row": { AcceptanceRow: () => null },
  "./frozen-acceptance-row": { FrozenAcceptanceRow: () => null },
  "./detail-question-sections": { DetailQuestionSections: () => null },
  "./detail-hero-actions": { DetailHeroActions: () => null },
  "./verify-blockage-notice": { VerifyBlockageNotice: () => null },
  "./detail-hero": { HERO_STYLE: { calm: { wrap: "", dot: "" } }, heroFor: () => ({ kind: "calm", title: "Idle", sub: "Nothing needs you." }) },
  "./prompt-edit-control": { PromptEdit: PromptEditProbe },
  "../../lib/card-naming.mjs": cardNaming,
});

/** The open card's header: the breadcrumb is the card's title slot, beside the rename control. */
const CardDetailHeader = loadComponent("components/manage/card-detail-header.tsx", "CardDetailHeader", {
  react: { ...react, useEffect: () => {}, useRef: (value) => ({ current: value }) },
  "@get-bb/plugin-sdk/app": { useRpc: () => ({ call: async () => ({ ok: true }) }) },
  sonner: { toast: { error() {}, success() {}, message() {} } },
  "@/components/ui/button": { Button: mark("Button") },
  "@/components/ui/icon": { Icon: mark("Icon") },
  "@/components/ui/input": { Input: mark("Input") },
  "../dashboard/build-status-pills": pills,
  "../../lib/workflow-vocabulary.mjs": { STAGE_TO_BAND: {}, WORKFLOW_PHASES: [] },
  // Refusing the intent editor keeps this test on the title slot: the select has its own cases.
  "../../lib/workflow-intent-policy.mjs": { canEditWorkflowIntent: () => false },
  "./card-actions-menu": { CardActionsMenu: mark("CardActionsMenu") },
  "../../lib/card-naming.mjs": cardNaming,
});

const HillBoard = loadComponent("components/board/hill-board.tsx", "HillBoard", {
  react: { ...react, useMemo: (fn) => fn() },
  "./card-gallery": { CardGalleryDialog: mark("CardGalleryDialog") },
  "../dashboard/build-status-pills": { activityDotTone: () => "" },
  // The vendored catalog validates on import, which this loader cannot resolve.
  "./workflow-vocabulary.mjs": { STAGE_SEQUENCE: ["triage", "context", "build", "audit"] },
  "../../lib/card-naming.mjs": cardNaming,
});

const AskDoorHeader = loadComponent("components/detail/card-ask-body.tsx", "AskDoorHeader", {
  react: { ...react, useEffect: () => {}, useRef: (value) => ({ current: value }) },
  "@get-bb/plugin-sdk/app": { useRpc: () => ({ call: async () => ({}) }) },
  "../use-debounced-realtime": { useDebouncedRealtime: () => {} },
  "./detail-hero": { heroFor: () => ({ kind: "calm" }), HERO_STYLE: {} },
  "./prompt-edit-control": { PromptRead: mark("PromptRead") },
  "./detail-question-sections": { DetailQuestionSections: () => null },
  "./artifact-viewer-dialog": { ArtifactViewerDialog: () => null },
  "../disclosure": { SECTION_SURFACE: "surface" },
  "../ui/button": { Button: mark("Button") },
  "../../lib/card-naming.mjs": cardNaming,
});

const NOOP_HANDLERS = {
  onRestartFresh() {},
  onPause() {},
  onResume() {},
  onArchive() {},
  onDiscard() {},
  onDelete() {},
  onRestore() {},
  onReclassify() {},
};

/** A board row as the server sends it: `displayName` is the title it stored. */
function boardCard(overrides = {}) {
  return {
    id: "card_t",
    name: "remova-o-botao-duplicado-do-hero-e-mostre-o-",
    displayName: heuristicDisplayName(PROMPT, "remova-o-botao-duplicado-do-hero-e-mostre-o-"),
    prompt: PROMPT,
    kind: "build",
    stage: "build",
    intent: "feature",
    status: "draft",
    activity: "idle",
    workerThreadId: null,
    projectName: "stelow",
    updatedAt: 1_700_000_000_000,
    scopeSummary: { scopesDone: 0, scopesTotal: 0, tasksDone: 0, tasksTotal: 0 },
    ...overrides,
  };
}

function tileOf(card, props = {}) {
  return renderTree({ type: BoardCard, props: { card, onOpen: () => {}, ...props }, children: [] });
}

function headingOf(tree) {
  let heading = null;
  walk(tree, (node) => {
    if (!heading && node.type === "h3") heading = node;
  });
  return heading;
}

function heroOf(card) {
  promptDoors.length = 0;
  const view = {
    card,
    detail: {
      pendingQuestions: [],
      expiredQuestions: [],
      card: { needsAttention: false, stallCount: 0 },
    },
    load: () => {},
    lifecycle: { starting: false, retrying: false, restarting: false, pausing: false, resuming: false },
  };
  return renderTree({ type: BuildReviewHero, props: { view, presetStale: false }, children: [] });
}

function headerOf(card) {
  return renderTree({
    type: CardDetailHeader,
    props: { card, statusTone: () => "", intentLabel: (intent) => intent, ...NOOP_HANDLERS },
    children: [],
  });
}

function buttonOf(tree) {
  let button = null;
  walk(tree, (node) => {
    if (!button && node.props?.role === "button") button = node;
  });
  return button;
}

/** The hill view with one on-hill card: one cluster, and its only button is the dot. */
function dotOf(card) {
  const tree = renderTree({ type: HillBoard, props: { cards: [card], onOpenCard: () => {} }, children: [] });
  let dot = null;
  walk(tree, (node) => { if (!dot && node.type === "button") dot = node; });
  return dot;
}

function askHeaderOf(card) {
  const props = { card: { projectName: "stelow", ...card }, onOpenCard: () => {} };
  return renderTree({ type: AskDoorHeader, props, children: [] });
}

function nodeWithText(tree, text) {
  let found = null;
  walk(tree, (node) => {
    if (!found && node.children?.[0] === text) found = node;
  });
  return found;
}

test("a delivered title is the value a title surface prints", () => {
  const named = cardTitle(boardCard({ displayName: "Dedup the hero's description and show the title" }));
  assert.deepEqual(
    named,
    { text: "Dedup the hero's description and show the title", absent: false },
    "a burst-written or human-renamed title is printed as itself: `cardTitle` is the one place that decides, so an "
      + "absent flag here would make every surface mark a card that does have a title",
  );
});

test("the heuristic a refused naming pass left behind is not a title", () => {
  const verdict = cardTitle(boardCard());
  assert.deepEqual(
    verdict,
    { text: NO_TITLE_LABEL, absent: true },
    "`displayName` equal to `heuristicDisplayName(prompt)` is the description's first words, not a title. It has to be "
      + "reported as absent — this is the value that was printed in a heading for every card whose burst did not land",
  );
});

test("a card with no name at all is absent, not settled", () => {
  assert.equal(
    cardTitle(boardCard({ displayName: "" })).absent,
    true,
    "an empty name is nothing to print. The server coalesces it to the slug (`display_name ?? name`), which is a "
      + "50-character cut of the request — the same truncation this module exists to stop printing as a title",
  );
});

test("the tile prints the title, and no part of the description", () => {
  const title = "Dedup the hero's description and show the title";
  const tree = tileOf(boardCard({ displayName: title }));
  assert.equal(headingOf(tree)?.children?.[0], title, "the tile's heading is the card's title");
  assert.doesNotMatch(
    treeText(tree),
    new RegExp(PROMPT_HEAD),
    "the description is not on the tile: while the naming pass is what turns a request into a title, a tile that "
      + "prints the request is showing a truncation of the description in the title's place",
  );
});

test("the tile marks the missing title instead of passing the description off as one", () => {
  const tree = tileOf(boardCard());
  const heading = headingOf(tree);
  assert.equal(heading?.children?.[0], NO_TITLE_LABEL, "the heading says the card has no title yet");
  assert.doesNotMatch(
    treeText(tree),
    new RegExp(PROMPT_HEAD),
    "and the heuristic that stood in for the title appears nowhere on the tile — printing it again, muted, would "
      + "keep the same false claim in a different colour",
  );
  assert.match(
    String(heading?.props?.title ?? ""),
    /not titled this card yet/,
    "the marker explains itself on hover: a reader who wants the description needs to know where it is",
  );
});

test("the absence is marked in the muted tone the card uses for a value it does not have", () => {
  const classes = String(headingOf(tileOf(boardCard()))?.props?.className ?? "").split(/\s+/);
  assert.ok(classes.includes("text-muted-foreground"), `the marker is muted, never primary text: ${classes.join(" ")}`);
  assert.ok(!classes.includes("font-semibold"), "and it is not weighted like a title, because it is not one");
  const titled = String(headingOf(tileOf(boardCard({ displayName: "A real title here" })))?.props?.className ?? "");
  assert.ok(titled.includes("font-semibold"), "a real title keeps the heading's weight, so the two are told apart");
});

test("the open card prints the title above its state reading", () => {
  const title = "Dedup the hero's description and show the title";
  const text = treeText(heroOf(boardCard({ displayName: title })));
  assert.ok(text.includes(title), "the open card names the card it is showing");
});

test("the open card marks the missing title the same way the tile does", () => {
  const text = treeText(heroOf(boardCard()));
  assert.ok(text.includes(NO_TITLE_LABEL), "the same marker and the same word, from the same decision");
  assert.doesNotMatch(text, new RegExp(PROMPT_HEAD), "and the heuristic is not printed here either");
});

test("the whole prompt reaches the one door, and the open card prints none of it", () => {
  const tree = heroOf(boardCard());
  assert.equal(promptDoors.length, 1, "exactly one description door on the open card");
  assert.equal(
    promptDoors[0].prompt,
    PROMPT,
    "the door receives the card's prompt verbatim: 'show full description' must reveal the description itself, not a "
      + "second truncation of it, which means nothing may shorten it on the way in",
  );
  assert.doesNotMatch(treeText(tree), new RegExp(PROMPT_HEAD), "the hero itself prints no part of the description");
});

test("the slug the server coalesces into displayName is not a title either", () => {
  const slug = boardCard().name;
  assert.deepEqual(
    cardTitle(boardCard({ displayName: slug })),
    { text: NO_TITLE_LABEL, absent: true },
    "`row.display_name ?? row.name` hands over a 50-character cut of the request when the title column is null. It is "
      + "not the heuristic, so `needsNaming` would call it settled and this module would print it as a title — the "
      + "guarantee the docstring makes has to hold in the code, not just in the comment",
  );
});

test("the tile's accessible name carries the same decision as its heading", () => {
  const untitled = buttonOf(tileOf(boardCard()));
  const label = String(untitled?.props?.["aria-label"] ?? "");
  assert.match(label, new RegExp(NO_TITLE_LABEL), `a screen reader is told what the heading says: ${label}`);
  assert.doesNotMatch(
    label,
    new RegExp(PROMPT_HEAD),
    "an `aria-label` on the role=button tile REPLACES the text of its descendants, so a heading that says 'No title "
      + "yet' is invisible to assistive tech while the label announces the heuristic — the same false claim, heard "
      + "instead of seen",
  );
  const title = "Dedup the hero's description and show the title";
  assert.match(
    String(buttonOf(tileOf(boardCard({ displayName: title })))?.props?.["aria-label"] ?? ""),
    new RegExp(title),
    "and a card with a title announces that title",
  );
  const selecting = String(
    buttonOf(tileOf(boardCard(), { selectMode: true, selected: false, onToggleSelection: () => {} }))?.props?.["aria-label"] ?? "",
  );
  assert.match(selecting, new RegExp(NO_TITLE_LABEL), `select mode announces the absence too: ${selecting}`);
  assert.doesNotMatch(selecting, new RegExp(PROMPT_HEAD), "the toggle's name is built from the card as well");
});

test("the open card's breadcrumb asks the same decision as its hero", () => {
  const untitled = headerOf(boardCard());
  assert.ok(treeText(untitled).includes(NO_TITLE_LABEL), "the breadcrumb is the card's title slot, so it says what the hero says");
  assert.doesNotMatch(
    treeText(untitled),
    new RegExp(PROMPT_HEAD),
    "it used to print `displayName ?? name` in `font-medium text-foreground` — the heuristic, in title weight, one "
      + "line above a hero that said the card had no title. Two homes of one fact, disagreeing",
  );
  const marker = nodeWithText(untitled, NO_TITLE_LABEL);
  assert.ok(
    String(marker?.props?.className ?? "").includes("text-muted-foreground"),
    "the marker keeps the muted tone the rest of the card uses for a value it does not have",
  );
  const title = "Dedup the hero's description and show the title";
  const named = headerOf(boardCard({ displayName: title }));
  assert.ok(treeText(named).includes(title), "a card with a title prints that title");
  assert.ok(
    String(nodeWithText(named, title)?.props?.className ?? "").includes("font-medium text-foreground"),
    "and keeps the title weight it had",
  );
});

test("the hill dot announces the title, or the absence, never the description", () => {
  const dot = dotOf(boardCard());
  const label = String(dot?.props?.["aria-label"] ?? "");
  assert.match(label, new RegExp(NO_TITLE_LABEL), `the dot asks the same decision: ${label}`);
  assert.doesNotMatch(label, new RegExp(PROMPT_HEAD),
    "the dot has no visible text, so this label IS the card's name to a screen-reader user");
  assert.doesNotMatch(String(dot?.props?.title ?? ""), new RegExp(PROMPT_HEAD), "its tooltip is the same slot");
  const named = "Dedup the hero's description and show the title";
  assert.match(String(dotOf(boardCard({ displayName: named }))?.props?.["aria-label"] ?? ""), new RegExp(named));
});

test("the ask door's header asks the same decision in the same muted tone", () => {
  const untitled = askHeaderOf(boardCard());
  assert.ok(treeText(untitled).includes(NO_TITLE_LABEL), "the door names the card the way the open card does");
  assert.doesNotMatch(treeText(untitled), new RegExp(PROMPT_HEAD),
    "it printed `displayName ?? name` in title weight — the heuristic, seen from an inbox row");
  const marker = nodeWithText(untitled, NO_TITLE_LABEL);
  assert.ok(String(marker?.props?.className ?? "").includes("text-muted-foreground"), "the marker keeps the muted tone");
  const named = nodeWithText(askHeaderOf(boardCard({ displayName: "A real title here" })), "A real title here");
  assert.ok(String(named?.props?.className ?? "").includes("font-medium text-foreground"), "a title keeps its weight");
});
