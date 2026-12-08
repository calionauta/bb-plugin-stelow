/**
 * The title decision is made where the list payload is built, not where the row
 * is printed.
 *
 * A board tile always had the card, and the card has its prompt, so `cardTitle`
 * could be asked at render time. A list row is downstream of a payload and a
 * review queue entry is downstream of a projection, and neither may carry the
 * prompt to ask again — so the decision has to be part of what they receive.
 * The regression these cases refuse is the one this ticket exists for in its
 * second form: a row that decides for itself, and therefore prints the
 * description's first line as a name whenever the prompt is not in hand.
 *
 * The AC4 mutation check: every case here fails against the commit before the
 * payload carried `title`/`titleAbsent` — a row built from a card with no prompt
 * printed the absence marker even for a titled card, and the grouping handed the
 * view the raw heuristic.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { loadComponent, renderTree, treeText, walk } from "./helpers/render-component.mjs";
import * as cardNaming from "../lib/card-naming.mjs";
import * as detailPresentation from "../lib/detail-presentation.mjs";
import { filterAndGroupBuildCards } from "../lib/build-panel-state.mjs";
import { filterAndGroupTrackCards } from "../lib/track-panel-state.mjs";
import { reviewQueueRows, REVIEW_QUEUE_GATES } from "../lib/review-queue.mjs";

const PROMPT = "# Bucket: select many cards, act on them, filter them, and share them";
// What the naming pass leaves behind when it never runs: the description's
// first eight words, wearing a title's slot.
const HEURISTIC = "# Bucket: select many cards, act on them,";

/** What a row prints when the card has no title: the request, cut by the module. */
const UNTITLED = cardNaming.fallbackTitle(PROMPT);
const TITLE = "Bucket modal alignment";

function card(overrides = {}) {
  return {
    id: "card_uq739fxn",
    kind: "build",
    // The slug the server coalesces a null display_name to: a 50-character cut
    // of the request, and one of the values that reaches a title slot without
    // being a title.
    name: "bucket-select-many-cards-act-on-them-filter",
    displayName: HEURISTIC,
    prompt: PROMPT,
    projectId: "proj_a6wdkdcfkk",
    projectName: "alpha",
    status: "in-progress",
    stage: "build",
    activity: "idle",
    needsAttention: false,
    hasPendingReview: false,
    scopeSummary: { scopesDone: 0, scopesTotal: 1, tasksDone: 0, tasksTotal: 1 },
    updatedAt: 0,
    ...overrides,
  };
}

const pills = {
  ActivityPill: () => null,
  IntegrationPendingChip: () => null,
  DoingNowPill: () => null,
  ErrorChip: () => null,
  PausedChip: () => null,
  ReviewChip: () => null,
  ScopeStrip: () => null,
};

// The real name builder, not a stub: the row's aria-label is one of the two
// claims under test, and a stub would let a second dialect pass.
const BuildList = loadComponent("components/board/track-lists.tsx", "BuildList", {
  react: { useState: (initial) => [initial, () => {}] },
  "../disclosure": { DisclosureChevron: () => null },
  "./selection-mark": { selectionMarkClass: () => "" },
  "../dashboard/build-status-pills": pills,
  "./use-return-focus": { useReturnFocus: () => {} },
  "../../lib/card-metrics.mjs": { formatDuration: () => "1m" },
  "../../lib/relative-time.mjs": { relativeTime: () => "now" },
  "../../lib/doing-now.mjs": { orderedDoingNow: () => [] },
  "../../lib/board-list-presentation.mjs": {
    buildListMeta: () => null,
    pendingReview: () => false,
    showScopeStrip: () => false,
  },
  "../../lib/workflow-vocabulary.mjs": {
    BUILD_BOARD_COLUMN_LABELS: { analysis: "Analysis" },
    BUILD_BOARD_VISIBLE_COLUMNS: ["analysis"],
  },
  "../../lib/tracks.mjs": {
    LIGHTWEIGHT_COLUMN_LABELS: { doing: "Doing" },
    LIGHTWEIGHT_VISIBLE_COLUMNS: ["doing"],
  },
  "../../lib/detail-presentation.mjs": detailPresentation,
});

/** The groups a panel hands a list, built the way the panel builds them. */
function buildGroups(cards, options = {}) {
  return filterAndGroupBuildCards(cards, {
    columns: ["analysis"],
    projectIds: [],
    intents: [],
    statuses: [],
    activities: [],
    stages: [],
    attention: false,
    ...options,
  });
}

function renderList(groups, props = {}) {
  return renderTree({
    type: BuildList,
    props: {
      groups,
      collapsed: {},
      onToggle: () => {},
      onOpenCard: () => {},
      onOpenThread: () => {},
      ...props,
    },
    children: [],
  });
}

function buttons(tree) {
  const found = [];
  walk(tree, (node) => {
    if (node.type === "button") found.push(node);
  });
  return found;
}

// --- the payload: one decision per card, carried to the view --------------

test("the build grouping carries the title decision, so no row has to ask", () => {
  const groups = buildGroups([card(), card({ id: "card_titled", displayName: TITLE })]);
  const [untitled, titled] = groups.analysis;

  assert.deepEqual(
    { title: untitled.title, titleAbsent: untitled.titleAbsent },
    { title: UNTITLED, titleAbsent: true },
    "a card the naming pass never reached travels as an absence, not as the heuristic",
  );
  assert.equal(titled.title, TITLE, "a named card travels as its title");
  assert.equal(titled.titleAbsent, false, "and as a title, not an absence");
  assert.equal(untitled.displayName, HEURISTIC, "the raw value is left alone for the board tile to judge");
});

test("the track grouping applies the same decision", () => {
  const groups = filterAndGroupTrackCards(
    [
      card({ status: "in-progress" }),
      card({ id: "card_titled", displayName: TITLE, status: "in-progress" }),
    ],
    { columns: ["doing"], projectIds: [], attention: false },
  );
  assert.deepEqual(
    groups.doing.map((entry) => [entry.title, entry.titleAbsent]),
    [[UNTITLED, true], [TITLE, false]],
    "the lightweight list is handed decisions, never the request",
  );
});

// --- the row: prints the decision it was handed ---------------------------

test("a row renders its title without ever seeing the request", () => {
  // The card as a list payload delivers it: the decision, and no prompt. A row
  // that re-decided could only answer "absence" here, which is exactly the bug.
  const withoutPrompt = card({ displayName: TITLE });
  delete withoutPrompt.prompt;
  const tree = renderList({ analysis: [{ ...withoutPrompt, title: TITLE, titleAbsent: false }] });

  assert.ok(treeText(tree).includes(TITLE), "the title is printed");
  assert.ok(!treeText(tree).includes(HEURISTIC), "and no part of the description");
  assert.equal(
    buttons(tree).find((button) => String(button.props?.["aria-label"] ?? "").startsWith("Open card"))
      ?.props["aria-label"],
    `Open card ${TITLE}.`,
    "the accessible name is the title, from the one module that builds one",
  );
});

test("an absent title prints the board's marker, muted, in the name and the label", () => {
  const tree = renderList(buildGroups([card()]));
  const text = treeText(tree);

  assert.ok(text.includes(UNTITLED), "the same words the board tile uses");
  assert.ok(!text.includes(HEURISTIC), "never the description's first line");

  let strong = null;
  walk(tree, (node) => {
    if (!strong && node.type === "strong") strong = node;
  });
  assert.equal(String(strong?.props?.className ?? "").includes("text-muted-foreground"), true,
    "in the muted tone the rest of the board uses for a value it does not have");

  const labels = buttons(tree).map((button) => button.props?.["aria-label"]);
  assert.ok(
    labels.includes(`Open card ${UNTITLED}.`),
    "an aria-label replaces the text of the row's descendants, so it must carry the marker",
  );
  assert.ok(
    labels.every((label) => !String(label).includes(HEURISTIC)),
    "no accessible name announces the description",
  );
});

test("selecting a row says so, around the same marker", () => {
  const labelsFor = (selectedIds) => buttons(renderList(buildGroups([card()]), {
    selection: { selectMode: true, selectedIds, onToggleSelection: () => {} },
  })).map((button) => button.props?.["aria-label"]);

  // The tile's phrasing, because the tile's builder is the one that answers: the
  // mode changes the verb and drops the noun, and never the name.
  assert.ok(
    labelsFor(new Set()).includes(`Select ${UNTITLED}.`),
    "the verb says what the click does",
  );
  assert.ok(
    labelsFor(new Set(["card_uq739fxn"])).includes(`Deselect ${UNTITLED}.`),
    "and the selected half of the pair carries the marker too",
  );
});

// --- the review queue entry: one name, visible and announced --------------

test("the queue entry carries a title, an absence, or neither the description nor the slug", () => {
  const gate = REVIEW_QUEUE_GATES[0].id;
  // Indexed by id: the queue orders itself by wait, and which card is oldest is
  // not what these cases are about.
  const byId = Object.fromEntries(
    reviewQueueRows({
      cards: [
        card({ stage: gate }),
        card({ id: "card_slug", displayName: "bucket-select-many-cards-act-on-them-filter", stage: gate }),
        card({ id: "card_titled", displayName: TITLE, stage: gate }),
      ],
      notifications: [],
      ledgerOk: false,
    }).map((row) => [row.id, row]),
  );
  const [untitled, slugged, titled] = [byId.card_uq739fxn, byId.card_slug, byId.card_titled];

  assert.deepEqual([untitled.name, untitled.titleAbsent], [UNTITLED, true],
    "an unsettled card is named by the marker the board uses");
  assert.deepEqual([slugged.name, slugged.titleAbsent], [UNTITLED, true],
    "and so is one whose display name is still the slug");
  assert.deepEqual([titled.name, titled.titleAbsent], [TITLE, false],
    "a titled card is named by its title");
  assert.ok([untitled, slugged, titled].every((row) => row.name !== HEURISTIC),
    "no entry is named by the description");
  assert.equal(untitled.id, "card_uq739fxn", "the card's identity stays on the entry, where the click needs it");
});
