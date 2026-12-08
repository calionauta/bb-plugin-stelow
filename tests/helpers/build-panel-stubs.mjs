/**
 * Doubles for the Build panel's children, shared by `tests/board-expand-mode.test.mjs`
 * and anything else that renders `BuildPanelView` to ask about order or mode.
 *
 * One state object and one stub map, because two copies drift: the panel gained an
 * escape guard and a board zone in the same change that made these tests, and a copy
 * per file would have had to be updated in step with `BuildPanelState` three times.
 */

import { boardBottomPadding } from "../../lib/bulk-bar-placement.mjs";
import * as kanban from "../../lib/kanban-layout.mjs";
import * as vocabulary from "../../lib/workflow-vocabulary.mjs";
import { panelHeaderStub } from "./panel-header-stub.mjs";

/** A stub that keeps its props, so ORDER can be asked of the tree it lands in. */
export const asNode = (type) => (props) => ({ type, props: props ?? {}, children: [] });

/** A stub that renders nothing: right when the test only cares that a child exists. */
export const marker = (name) => {
  const fn = () => null;
  fn.displayName = name;
  return fn;
};

/** A `<button>` that keeps what the component handed it: the strip is only buttons. */
export const Button = (props) => ({ type: "button", props, children: props.children ?? [] });

export const buildState = (overrides = {}) => ({
  cards: [],
  grouped: Object.fromEntries(vocabulary.BUILD_BOARD_VISIBLE_COLUMNS.map((column) => [column, []])),
  githubAutomationEnabled: false,
  githubAuthMissing: false,
  loading: false,
  selectMode: false,
  viewMode: "board",
  projectIds: [],
  projects: [],
  stageOptions: [],
  stages: [],
  intents: [],
  statuses: [],
  activities: [],
  collapsedColumns: {},
  collapsedListGroups: {},
  selectedIds: new Set(),
  attention: false,
  rpc: {},
  setAttention() {},
  toggleProject() {},
  toggleStage() {},
  toggleIntent() {},
  toggleStatus() {},
  toggleActivity() {},
  reset() {},
  toggleColumn() {},
  toggleListGroup() {},
  setViewMode() {},
  enterSelectMode() {},
  exitSelectMode() {},
  ...overrides,
});

/**
 * Every child `BuildPanelView` renders, doubled. `asNodes` names the ones the test
 * wants to find in the rendered tree — a stub that keeps its props is how an order
 * assertion asks "was this rendered, and when"; the rest only need to not explode.
 */
export function buildPanelStubs({ react, asNodes = [] }) {
  const part = (name) => (asNodes.includes(name) ? asNode(name) : marker(name));
  return {
    react,
    "@get-bb/plugin-sdk/app": { UrlLink: part("UrlLink") },
    "../detail/card-detail-route": { INTENT_LABEL: {} },
    "../../lib/kanban-layout.mjs": kanban,
    "../../lib/workflow-vocabulary.mjs": vocabulary,
    "../../lib/bulk-bar-placement.mjs": { boardBottomPadding },
    "../board/board-filters": { FiltersBar: part("FiltersBar") },
    "../board/board-view-toggle": { ViewToggle: part("ViewToggle") },
    "../board/select-mode-toggle": { SelectModeToggle: part("SelectModeToggle") },
    "./build-control-strip": { BuildControlStrip: part("BuildControlStrip") },
    "./build-header-actions": { BuildHeaderActions: part("BuildHeaderActions") },
    "../board/track-lists": { BuildList: part("BuildList") },
    "../board/board-column": { BoardColumn: part("BoardColumn") },
    "./panel-header": panelHeaderStub(),
    "../board/archived-delete-props": { archivedDeleteProps: () => undefined },
    "../board/use-delete-archived-cards": { useDeleteArchivedCards: () => async () => {} },
    "../board/board-cards": { BoardCard: part("BoardCard") },
    "../board/flow-strip": { FlowStrip: part("FlowStrip") },
    "../board/review-queue": { ReviewQueue: part("ReviewQueue") },
    "../board/release-chip": { ReleaseChip: part("ReleaseChip") },
    "../board/hill-board": { HillBoard: part("HillBoard") },
    "../board/card-gallery": { BucketGalleryButton: part("BucketGalleryButton") },
    "../board/build-bulk-bar": { BulkBarSlot: part("BulkBarSlot") },
    "../ui/button": { Button: part("Button") },
    "../ui/icon": { Icon: part("Icon") },
    "../../lib/utils": { cn: (...values) => values.filter(Boolean).join(" ") },
  };
}
