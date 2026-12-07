/**
 * The two board views that name a card in a list: the throughput rows and the
 * review queue.
 *
 * Both have the prompt in hand — the board's card payload carries it — so both
 * ask `cardTitle`, the same decision the tile asks. Rendered rather than pinned
 * as source text, because the defect was never a missing call: it was the
 * heuristic printed in a title's weight, which only the output shows.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { loadComponent, renderTree, treeText, walk } from "./helpers/render-component.mjs";
import * as cardNaming from "../lib/card-naming.mjs";
import { reviewQueueRows, REVIEW_QUEUE_GATES } from "../lib/review-queue.mjs";

const PROMPT = "# Bucket: select many cards, act on them, filter them, and share them";
const HEURISTIC = "# Bucket: select many cards, act on them,";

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
    BUILD_BOARD_COLUMN_LABELS: { in_progress: "In progress" },
    BUILD_BOARD_VISIBLE_COLUMNS: ["in_progress"],
  },
  "../../lib/tracks.mjs": {
    LIGHTWEIGHT_COLUMN_LABELS: { open: "Open" },
    LIGHTWEIGHT_VISIBLE_COLUMNS: ["open"],
  },
  "../../lib/detail-presentation.mjs": {
    errorActivityLabel: () => "",
    idleDurationLabel: () => "",
    pausedActivityLabel: () => "",
    pausedCardLabel: () => "",
  },
});

function listRows() {
  const tree = renderTree({
    type: BuildList,
    props: {
      groups: { in_progress: [card()] },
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
  assert.ok(treeText(untitled.tree).includes(cardNaming.NO_TITLE_LABEL), "the row marks the missing title");
  const marker = untitled.tree;
  let strong = null;
  walk(marker, (node) => {
    if (!strong && node.type === "strong") strong = node;
  });
  assert.equal(String(strong?.props?.className ?? "").includes("text-muted-foreground"), true,
    "in the muted tone the rest of the board uses for a value it does not have");
  const row = untitled.buttons.find((button) => String(button.props?.["aria-label"] ?? "").startsWith("Open card"));
  assert.equal(row?.props["aria-label"], `Open card ${cardNaming.NO_TITLE_LABEL}.`,
    "and the row's accessible name carries the same decision");

  const titled = card({ displayName: "Bucket modal alignment" });
  const tree = renderTree({
    type: BuildList,
    props: {
      groups: { in_progress: [titled] },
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

test("a review-queue row names the title, and falls back to the id", () => {
  const gate = REVIEW_QUEUE_GATES[0].id;
  const [untitled] = reviewQueueRows({ cards: [card({ stage: gate })], notifications: [], ledgerOk: false });
  assert.equal(untitled.name, "card_uq739fxn", "an untitled card is named by its id, a reference");
  assert.notEqual(untitled.name, HEURISTIC, "never the description's opening");

  const named = card({ displayName: "Bucket modal alignment", stage: gate });
  const [titled] = reviewQueueRows({ cards: [named], notifications: [], ledgerOk: false });
  assert.equal(titled.name, "Bucket modal alignment", "a titled card is named by its title");
});
