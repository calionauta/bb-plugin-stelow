/**
 * The contract and the producer must agree about the card detail.
 *
 * BB validates an RPC's output and fails the whole read with
 * "rpc output validation failed (scopeXray: Invalid input: expected object,
 * received undefined)": a field the contract requires and the assembler stopped
 * writing is not a cosmetic mismatch — every card fails to open, and the reader
 * sees an error where the questions were.
 *
 * That is the regression this pins. #581 deleted the build track, which owned the
 * scope map, and left `scopeXray`/`scopeDraft` required in the contract, so no
 * card opened until they went too. The check is on the KEY SET rather than a full
 * parse, because the shared fixture is a minimal card: what this test answers is
 * "does every field the contract demands have a producer", which is exactly the
 * question the runtime raises, and nothing about whether a fixture is complete.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { cardDetailRpcContract } from "../server/card-detail-rpc-contract.ts";
import { createCardDetailHandler } from "../server/runtime/card-detail.ts";
import { card, detailDeps } from "./helpers/card-detail-fixture.mjs";

const output = cardDetailRpcContract.cardDetail.output;

/** Fields the contract refuses to receive as undefined, i.e. a producer is required. */
const requiredKeys = Object.entries(output.shape)
  .filter(([, schema]) => !schema.isOptional())
  .map(([key]) => key);

function missingRequired(answer) {
  return requiredKeys.filter((key) => !(key in answer));
}

test("every field the detail contract requires is written by the handler", async () => {
  const answer = await createCardDetailHandler(detailDeps(card({ kind: "explore", stage: "explore" })))({ cardId: "card_1" });
  assert.deepEqual(missingRequired(answer), []);
});

test("the check has teeth: a required field removed from a real answer is reported", async () => {
  // Without this, an empty or over-eager `requiredKeys` would pass forever.
  assert.ok(requiredKeys.includes("card") && requiredKeys.includes("pendingQuestions"));
  const answer = await createCardDetailHandler(detailDeps(card({ kind: "explore", stage: "explore" })))({ cardId: "card_1" });
  const { comments: _dropped, ...rest } = answer;
  assert.deepEqual(missingRequired(rest), ["comments"]);
});
