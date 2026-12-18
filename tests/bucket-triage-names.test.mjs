import assert from "node:assert/strict";
import test from "node:test";
import { execFile } from "node:child_process";

/**
 * A duplicate flag names the card it repeats.
 *
 * `display_name` is the heuristic for a card the naming pass never reached, so
 * printing it carried the description's opening onto the board a second time —
 * one line above a tile that said the card had no title. The label asks
 * `cardTitle`, the same decision every card surface asks, and falls back to the
 * id only when the card has no title at all: an id is a reference a reader can
 * follow, the heuristic is a claim that the flag is not making.
 */
const REQUEST = "# Bucket: select many cards, act on them, and filter them";

function card(id, displayName, name) {
  return {
    id,
    displayName,
    name,
    prompt: REQUEST,
    status: "draft",
    kind: "research",
    projectId: "proj_one",
  };
}

test("a duplicate names the card it repeats by title, or by id when it has none", async () => {
  const { createBucketTriageHandler } = await import("../server/runtime/bucket-triage-handler.ts");
  const handler = createBucketTriageHandler({
    execFile,
    now: () => 1_700_000_000_000,
    listCards: async () => ({
      cards: [
        card(
          "card_982gdqid",
          "# Bucket: select many cards, act on them,",
          "bucket-select-many-cards-act-on-them",
        ),
        card("card_uq739fxn", "Bucket select duplicates", "bucket-select-duplicates"),
      ],
    }),
    rootFor: async () => null,
  });
  const payload = await handler({ projectId: "proj_one" });
  const label = (id) => payload.verdicts[id].flags.find((flag) => flag.kind === "duplicate")?.label;
  assert.equal(label("card_uq739fxn"), "duplicate: repeats card_982gdqid", "an untitled card is named by its id");
  assert.equal(
    label("card_982gdqid"),
    "duplicate: repeats Bucket select duplicates",
    "and a titled card by its title",
  );
  for (const id of ["card_uq739fxn", "card_982gdqid"]) {
    assert.ok(
      !label(id).includes("# Bucket: select many cards, act on them,"),
      `no flag prints the heuristic: ${label(id)}`,
    );
  }
});
