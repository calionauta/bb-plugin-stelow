import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { codeOf } from "./helpers/source-code.mjs";

// Topology pins for the bucket naming + parked prompt feature. Each pin
// constrains wiring, counts, or refusals and names the regression it
// catches — never copy, never existence for its own sake.
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");

const heroes = [
  "components/detail/build-detail-hero.tsx",
  "components/detail/research-detail-content.tsx",
  "components/detail/explore-detail-content.tsx",
];
const SINGLE_NAMER_NOTE = "a second slicing helper breaks the single-namer invariant";
const GALLERY_NOTE = "the bucket gallery never names on its own — creation owns titles";
const NO_BURST_NOTE = "a burst call in the mutation reintroduces the double-burst hazard";
const ATOMIC_WRITE_NOTE = "prompt and title refresh land in one atomic write";
const OPTIONAL_HOOK_NOTE = "the hook stays optional so legacy harnesses keep today's behavior";
const heroSources = heroes.map(read);
const control = read("components/detail/prompt-edit-control.tsx");
const mutations = read("server/runtime/card-mutations.ts");
const workers = read("server/workers.ts");
const contract = read("server/card-rpc-contract.ts");

test("one shared prompt editor serves all three detail heroes", () => {
  for (const [index, source] of heroSources.entries()) {
    assert.match(source, /import \{ PromptEdit \} from "\.\/prompt-edit-control"/, `${heroes[index]} imports the shared control instead of owning an editor`);
    assert.match(source, /<PromptEdit cardId=\{card\.id\}/, `${heroes[index]} renders the shared control with the card`);
  }
  assert.doesNotMatch(heroSources.join("\n"), /<textarea/, "no hero owns a track-local textarea — the shared control is the only editor");
  assert.equal((control.match(/<textarea/g) ?? []).length, 1, "and the shared control owns exactly one");
  assert.match(control, /from "@\/components\/ui\/button"/, "its actions use the shared Button, not raw elements");
});

test("exactly one sync namer with an allowlisted call-site set", () => {
  const lib = read("lib/draft-burst.mjs");
  const definitions = lib.match(/export function heuristicDisplayName/g) ?? [];
  assert.equal(definitions.length, 1, SINGLE_NAMER_NOTE);
  const callers = ["server/cards-create.ts", "server/runtime/card-mutations.ts", "lib/card-naming.mjs"]
    .map((path) => ({ path, source: read(path) }));
  for (const { path, source } of callers) {
    assert.match(source, /heuristicDisplayName\(/, `${path} reuses the shared namer`);
  }
  const gallery = read("components/board/card-gallery.tsx");
  assert.doesNotMatch(gallery, /heuristicDisplayName|validateCardName/, GALLERY_NOTE);
});

test("a prompt save never spawns: the mutation owns one atomic write and no burst", () => {
  assert.doesNotMatch(mutations, /suggestCardName|spawnDisposable|spawnTitle/, NO_BURST_NOTE);
  const write = /UPDATE cards SET prompt = \?, display_name = \?, updated_at = \? WHERE id = \?/;
  assert.match(mutations, write, ATOMIC_WRITE_NOTE);
});

test("the title re-fire is one call site, gated to human entries", () => {
  // What protects a settled title is the PREDICATE, not the entry gate: the hook
  // returns unless `needsNaming` still reads the heuristic, so a burst-written or
  // human-renamed title is never touched by any trigger. That is what makes the
  // gate safe to widen in one direction only — an automatic retry is a loop and
  // naming must not ride it. The pin used to freeze the condition at
  // `reason === "start"`, which also froze the failure: a card created while no
  // generation preset was designated had its burst refused for good, because
  // Start is a door a parked bucket card never goes through.
  assert.match(workers, /if \(!options\?\.automatic\) refreshUnsettledTitle\(deps, card\);/, "the title hook runs for every human entry and never for a retry");
  assert.equal((workers.match(/refreshUnsettledTitle\(deps, card\)/g) ?? []).length, 1, "exactly one call site, so no path reaches the hook twice");
  const hook = /titleRefresh\?: \{ request: \(\(cardId: string\) => void\) \| null \}/;
  assert.match(workers, hook, OPTIONAL_HOOK_NOTE);
});

test("BoardCard supports selection for bulk bucket actions", () => {
  // Read with comments stripped: two assertions below guard the ABSENCE of names this
  // file explains in prose, and a comment naming them would satisfy a raw-source match.
  const board = codeOf(read("components/board/board-cards.tsx"));
  assert.match(board, /export function BoardCard\(/, "BoardCard exists");
  assert.match(board, /selected\?/, "BoardCard supports selection prop for bucket bulk");
  assert.match(board, /onToggleSelection/, "BoardCard has selection toggle for bucket");
  // The parked-edit sheet is gone, and this pin guards its absence. Editing a parked card
  // happens in the card itself — title inline in the header, description through the prompt
  // control, provider through the preset dialog — so the sheet was a second entry point for
  // four forms that already existed, and it drifted from them.
  assert.doesNotMatch(
    board,
    /EditParkedSheet|canEdit/,
    "the tile carries no parked-edit affordance: a bucket card is edited inside the card",
  );
  assert.doesNotMatch(
    board,
    /onClick=\{\(event\) => \{ event\.stopPropagation\(\); onEdit\(\); \}\}/,
    "and no Edit button survives on the tile",
  );
});

/**
 * The gallery modal is a near-full-screen surface, and its grid is an explicit column ladder.
 *
 * Reported from a screenshot of the Bucket: a modal whose alignment and sizing were strange,
 * with cards that did not sit on one grid. Three shapes lost here, all in class strings:
 *
 *   1. `sm:w-[70vw]` — a width for a full grid, which read as a mistake with four cards.
 *   2. `min(92vw,64rem)` later — the modal followed its content, so two openings of the same
 *      bucket could be two different surfaces.
 *   3. `auto-fit` tracks with a `320px` cap — the cards were sized by their content, so no two
 *      rows lined up and there was no column the reader could see.
 *
 * The ticket asks for ~80% of the viewport in both axes, its own scroll, and cards laid left
 * to right then wrapped on one grid. Pinned on the CLASS rather than on a screenshot, because
 * that is what a future edit changes, and read with the repo's comment-stripping helper so the
 * explanation above cannot satisfy it.
 */
test("the gallery is near-full-screen and lays its cards on one grid, wrapping left to right", () => {
  const gallery = codeOf(read("components/board/card-gallery.tsx"));

  // Criterion 1: about 80% of both axes, and the dialog is the surface that scrolls.
  assert.match(gallery, /md:h-\[80dvh\]/, "the modal takes about 80% of the viewport height");
  assert.match(gallery, /md:w-\[80vw\]/, "and about 80% of its width");
  assert.match(gallery, /md:max-w-\[80vw\]/, "with the width cap agreeing with it, so it is one surface");
  assert.match(gallery, /className="content-start overflow-y-auto md:h-\[80dvh\]/, "and scrolls inside itself");
  assert.doesNotMatch(
    gallery,
    /sm:max-w-\[min\(92vw,64rem\)\]|w-\[70vw\]|max-w-\[70vw\]/,
    "and no longer follows its content or a width chosen for a full grid",
  );

  // Criterion 2: the wrap is the grid's, not the container's. Each breakpoint names its
  // column count, so a row fills left to right and the next card wraps.
  const tileGrid = gallery.match(/<ul[\s\S]*?className="([^"]*)"/);
  assert.ok(tileGrid, "the tiles render as a list with a class string");
  const held = tileGrid[1].split(/\s+/);
  for (const name of ["grid", "grid-cols-1", "sm:grid-cols-2", "lg:grid-cols-3", "xl:grid-cols-4"]) {
    assert.ok(held.includes(name), `the tile grid names its columns (${name}), got: ${tileGrid[1]}`);
  }
  assert.ok(held.includes("gap-3"), "with one consistent gap between both axes");
  assert.ok(
    held.includes("items-start"),
    "and the tiles aligned to one baseline rather than stretched to the tallest neighbour",
  );

  // Criterion 3: one column is the FLOOR. `grid-cols-1` at base is the whole point — a
  // `minmax` fit would squeeze a card on a phone instead of stacking it.
  assert.doesNotMatch(
    gallery,
    /auto-fit|auto-fill|grid-template-columns/,
    "no content-fitted tracks: the columns are the structure, so no two rows disagree",
  );
});

/**
 * The other half of the placement, and the one BBP-12 left alone.
 *
 * The tile list has carried `content-start` since that card, and the modal still
 * read centred because the surface AROUND it was the thing placing the box:
 * `DialogContent` is a grid of auto rows, and a grid's default `align-content`
 * is `normal` -> `stretch`, so at a pinned height each auto row grows to share
 * the free space and the tile row starts halfway down. Pinned on all three
 * branches, because the compact fullscreen branch is `h-[100dvh]` for every
 * caller and reproduces the same defect at a narrow window where the desktop
 * `md:` classes never apply. The regression this catches is a future edit that
 * drops `content-start` from one branch while the others keep it — a surface
 * that looks fixed wide and centred narrow, which is how this card was born.
 */
test("the dialog surface packs its rows at the top, in every branch", () => {
  const dialog = codeOf(read("components/ui/dialog.tsx"));
  const grids = [...dialog.matchAll(/"[^"]*grid-cols-\[minmax\(0,1fr\)\][^"]*"/g)].map((match) => match[0]);
  assert.equal(grids.length, 3, "the primitive has three content branches: compact fullscreen, compact drawer, desktop");
  const inline = grids.filter((grid) => grid.split(/\s+/).includes("content-start"));
  assert.equal(inline.length, 2, "the two compact branches name content-start in their own grid class");
  // The desktop branch adds it as the first `cn` argument instead: its base class
  // string is a single 394-character line that already exceeds the shape gate's
  // limit, so touching it would mean splitting it and growing a file that sits at
  // its recorded line ceiling. First argument also means a caller can still
  // override it, which is what `cn` promises.
  assert.match(dialog, /cn\("content-start", className\)/, "and the desktop branch prefixes the caller's class with it");
});

test("updateCardPrompt is a contracted RPC with handler-owned length gate", () => {
  assert.match(contract, /updateCardPrompt: \{\s*\n\s*experimental_description: "Edit a parked card's description/, "prompt edit is a contracted RPC");
  const entry = contract.match(/updateCardPrompt: \{[^}]*?prompt: (z\.string\(\.[^)]*\)|z\.string\(\)) \}\)/);
  assert.ok(entry, "updateCardPrompt declares a prompt input");
  assert.equal(entry[1], "z.string()", "raw .max would reject padded-but-legal inputs before the handler trims — length is the handler's gate");
});
