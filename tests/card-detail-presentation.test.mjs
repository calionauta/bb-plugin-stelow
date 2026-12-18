import assert from "node:assert/strict";
import { archivedCardDetailPresentation } from "../lib/card-detail-presentation.mjs";

const archived = archivedCardDetailPresentation({ status: "archived" });
assert.deepEqual(archived, {
  hero: { kind: "calm", title: "Archived", sub: "This card is kept for reference. No action is needed." },
}, "archived cards show one terminal state");
assert.equal(archivedCardDetailPresentation({ status: "in-progress" }), null, "live cards keep their normal presentation");

console.log("card detail presentation test ok: archived cards stay terminal");
