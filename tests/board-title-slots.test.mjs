/**
 * The two board views that name a card in a list: the throughput rows and the
 * review queue.
 *
 * Neither asks `cardTitle`: a list row prints the name its payload carries, and
 * the payload was built where the card still had its prompt (the panel grouping
 * for a list, `rowOf` for the queue). The rows are rendered here rather than
 * pinned as source text, because the defect was never a missing call: it was the
 * heuristic printed in a title's weight, which only the output shows.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { loadComponent, renderTree, treeText, walk } from "./helpers/render-component.mjs";
import * as cardNaming from "../lib/card-naming.mjs";
import * as detailPresentation from "../lib/detail-presentation.mjs";
import { filterAndGroupBuildCards } from "../lib/build-panel-state.mjs";
import { reviewQueueRows, REVIEW_QUEUE_GATES } from "../lib/review-queue.mjs";

const PROMPT = "# Bucket: select many cards, act on them, filter them, and share them";
const HEURISTIC = "# Bucket: select many cards, act on them,";

/** What a row prints when the card has no title: the request, cut by the module. */
const UNTITLED = cardNaming.fallbackTitle(PROMPT);

function card(overrides = {}) {
  return {
    id: "card_uq739fxn",
    kind: "build",
    displayName: HEURISTIC,
    name: "bucket-select-many-cards-act-on-them-filter",
    prompt: PROMPT,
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

const BuildList = loadComponent("components/board/track-lists.tsx", "BuildList", {
  react: { useState: (initial) => [initial, () => {}] },
  "../disclosure": { DisclosureChevron: () => null },
  "./selection-mark": { selectionMarkClass: () => "" },
  "../dashboard/build-status-pills": pills,
  "./use-return-focus": { useReturnFocus: () => {} },
  "../../lib/card-naming.mjs": cardNaming,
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
    LIGHTWEIGHT_COLUMN_LABELS: { open: "Open" },
    LIGHTWEIGHT_VISIBLE_COLUMNS: ["open"],
  },
  "../../lib/detail-presentation.mjs": detailPresentation,
});

/** The groups a panel hands a list, built the way the panel builds them. */
function groups(cards) {
  return filterAndGroupBuildCards(cards, {
    columns: ["analysis"],
    projectIds: [],
    intents: [],
    statuses: [],
    activities: [],
    stages: [],
    attention: false,
  });
}

function listRows(cards = [card()]) {
  const tree = renderTree({
    type: BuildList,
    props: {
      groups: groups(cards),
      collapsed: {},
      onToggle: () => {},
      onOpenCard: () => {},
      onOpenThread: () => {},
    },
    children: [],
  });
  const buttons = [];
  walk(tree, (node) => {
    if (node.type === "button") buttons.push(node);
  });
  return { tree, buttons };
}

test("a throughput row shows the title, not the heuristic, and marks the absence", () => {
  const untitled = listRows();
  assert.ok(!treeText(untitled.tree).includes(HEURISTIC), "no row prints the description's opening");
  assert.ok(treeText(untitled.tree).includes(UNTITLED), "the row marks the missing title");
  const marker = untitled.tree;
  let strong = null;
  walk(marker, (node) => {
    if (!strong && node.type === "strong") strong = node;
  });
  assert.equal(String(strong?.props?.className ?? "").includes("text-muted-foreground"), true,
    "in the muted tone the rest of the board uses for a value it does not have");
  const row = untitled.buttons.find((button) => String(button.props?.["aria-label"] ?? "").startsWith("Open card"));
  assert.equal(row?.props["aria-label"], `Open card ${UNTITLED}.`,
    "and the row's accessible name carries the same decision");

  const tree = renderTree({
    type: BuildList,
    props: {
      groups: groups([card({ displayName: "Bucket modal alignment" })]),
      collapsed: {},
      onToggle: () => {},
      onOpenCard: () => {},
      onOpenThread: () => {},
    },
    children: [],
  });
  assert.ok(treeText(tree).includes("Bucket modal alignment"), "a titled card prints its title");
  assert.ok(!treeText(tree).includes(HEURISTIC), "and still no part of the description");
});

test("a review-queue row names the title, and marks the absence", () => {
  const gate = REVIEW_QUEUE_GATES[0].id;
  const [untitled] = reviewQueueRows({ cards: [card({ stage: gate })], notifications: [], ledgerOk: false });
  assert.equal(untitled.name, UNTITLED, "an untitled card carries the board's marker");
  assert.equal(untitled.titleAbsent, true, "and says the name is an absence, so the rail can mute it");
  assert.notEqual(untitled.name, HEURISTIC, "never the description's opening");

  const named = card({ displayName: "Bucket modal alignment", stage: gate });
  const [titled] = reviewQueueRows({ cards: [named], notifications: [], ledgerOk: false });
  assert.equal(titled.name, "Bucket modal alignment", "a titled card is named by its title");
});
