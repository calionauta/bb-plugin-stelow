import assert from "node:assert/strict";
import test from "node:test";
import { treeText } from "./helpers/render-component.mjs";
import { descendantSelects, descendants, renderGallery } from "./helpers/bucket-gallery.mjs";
import { BUCKET_SORT_VALUE, bucketSortOption } from "../lib/bucket-order.mjs";
import { triageRunLine } from "../lib/bucket-triage-run.mjs";

/**
 * The Bucket header is one band: the order control and the check, one caption.
 *
 * Asked of the rendered tree rather than the source text, because every claim
 * here is about where a node sits: a check rendered beside the band and a check
 * rendered inside it read identically in a grep. The fixture and the stub map are
 * shared with `bucket-order-modal.test.mjs`, which owns the claim that the order
 * control is in the header at all — this file owns the claim that both controls
 * are the same toolbar.
 */
const NEVER_CHECKED = triageRunLine({ state: "never" });

test("the check and the order control share one band in the header", () => {
  // `role="group"` and not `role="toolbar"`: two controls, two tab stops, and a
  // toolbar role promises arrow-key roving nobody implemented. The group has to
  // be inside the header and hold both controls, or a future edit can move the
  // check back out while every text assertion still passes.
  const tree = renderGallery();
  const [header] = descendants(tree, (node) => node.type === "dialog-header");
  const bands = descendants(header, (node) => node.props?.role === "group");
  assert.equal(bands.length, 1, "the header carries exactly one control band");
  const [band] = bands;
  assert.equal(descendantSelects(band).length, 1, "the order control is inside the band, not beside it");
  assert.equal(
    descendants(band, (node) => node.type === "bucket-check").length,
    1,
    "and the check is in the same band, so the two are one toolbar",
  );
  assert.equal(descendantSelects(tree).length, 1, "and the modal still has exactly one select");
  assert.equal(
    descendants(tree, (node) => node.type === "dialog-header").length,
    1,
    "with the title block outside the band: the band is the controls, not the header",
  );
});

test("one caption under the band carries the order's hint and the check's last run", () => {
  // Two captions of unequal length are what made the header ragged; one block is
  // the decision. It has to keep both sentences in the libraries' own words: the
  // hint is what lets a reader trust the value order, and the run line is the only
  // place a failed check says so.
  const tree = renderGallery({ storedSort: BUCKET_SORT_VALUE });
  const [header] = descendants(tree, (node) => node.type === "dialog-header");
  const captions = descendants(header, (node) => node.type === "p");
  assert.equal(captions.length, 1, "exactly one caption line under the band");
  const text = treeText(captions[0]);
  assert.ok(text.includes(bucketSortOption(BUCKET_SORT_VALUE).hint), `the caption explains the order, got: ${text}`);
  assert.ok(text.includes(NEVER_CHECKED), "and states the check's last run, unparaphrased");
  assert.equal(
    captions[0].props.title,
    `${bucketSortOption(BUCKET_SORT_VALUE).hint} ${NEVER_CHECKED}`,
    "and keeps the full sentence available for when the two-line clamp cuts it",
  );
});

test("an empty bucket has no band, no caption, and still says it is empty", () => {
  // A control that cannot change anything is the phantom affordance the repo's
  // state-honesty rule forbids: Sort would order nothing and Check would compare
  // nothing. So the band keeps the `!empty` gate it shipped with.
  const tree = renderGallery({ cards: [] });
  assert.deepEqual(descendantSelects(tree), [], "no order control over no cards");
  assert.deepEqual(
    descendants(tree, (node) => node.type === "bucket-check"),
    [],
    "and no check button that would compare nothing",
  );
  assert.equal(descendants(tree, (node) => node.props?.role === "group").length, 0, "so no band either");
  assert.ok(treeText(tree).includes("Bucket's empty"), "while the empty note is still the thing the reader sees");
});
