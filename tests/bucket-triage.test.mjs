import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { execFile } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  DUPLICATE_MIN_SHARED,
  DUPLICATE_THRESHOLD,
  TRIAGE_CARD_CAP,
  findRequestDuplicates,
  quotedEvidence,
  quotedStrings,
} from "../lib/bucket-triage.mjs";
import { triageButtonLabel, triageRunLine } from "../lib/bucket-triage-run.mjs";
import { loadComponent } from "./helpers/render-component.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");

/**
 * Behaviour tests for the bucket check. The pair this file exists to guard is
 * "flag it, and show the evidence it was flagged on": every assertion below is
 * about a card that must or must not be flagged, and about whether a reader can
 * verify the flag without asking anyone.
 *
 * These are the numbers the module was built against, measured on the twelve
 * real parked cards in the operator's store before any of it was written (see
 * docs/bucket-triage.md): the highest-scoring pair of genuinely different
 * requests scores 0.308, and the same request filed twice scores 1.000.
 */

const CARD = (id, displayName, prompt = "") => ({ id, displayName, prompt });

test("two cards asking the same thing are a pair, and the shared words are named", () => {
  // Same request, filed twice — the very case card_kbo61p5f reported. The score
  // is measured, not asserted as a magic constant: containment of the shorter
  // token set, so a one-line re-file and a long card that says the same thing
  // still meet.
  const pairs = findRequestDuplicates([
    CARD("a", "Pausar e retomar cards a qualquer momento"),
    CARD("b", "criar opcao de pausar e retomar um card a qualquer momento"),
  ]);
  assert.equal(pairs.length, 1, "the two cards are one pair, not zero and not two");
  assert.deepEqual(
    { a: pairs[0].a, b: pairs[0].b },
    { a: "a", b: "b" },
    "and the pair names both sides, so either tile can show the other",
  );
  assert.ok(pairs[0].score >= 0.55, `a re-file scores above the gate: ${pairs[0].score}`);
  for (const word of ["pausar", "retomar"]) {
    assert.ok(pairs[0].shared.includes(word), `the shared request includes "${word}" and not only a vague overlap`);
  }
});

test("cards that merely share vocabulary are not a pair", () => {
  // The failure mode that makes a duplicate check worthless: every card in a
  // product bucket talks about cards, boards and status. A check that paired
  // them would flag the whole column and teach the reader to ignore it.
  const pairs = findRequestDuplicates([
    CARD("a", "Pausar e retomar cards a qualquer momento"),
    CARD("b", "Mostrar no card quem esta trabalhando nele"),
    CARD("c", "Board scrolls, columns grow with card count"),
  ]);
  assert.deepEqual(pairs, [], "no pair is claimed out of shared product vocabulary");
});

test("a pair must share enough words to be nameable, not just a high ratio", () => {
  // Containment cuts both ways: two cards of one distinctive word each score
  // 1.0. "It scores highest" is not evidence that a reader should go and read
  // one of them, so the minimum shared count is what stops the degenerate pair.
  const pairs = findRequestDuplicates([
    CARD("a", "pausar"),
    CARD("b", "pausar"),
  ]);
  assert.deepEqual(pairs, [], "one shared word is a coincidence, not a duplicate request");
});

/**
 * The gate has to sit inside the gap the two measurements left, and a test that
 * only asserts "a real pair is flagged" does not pin it there.
 *
 * The numbers are the ones this module was calibrated on, measured against the
 * twelve real parked cards with the SHIPPED `requestWords` (see
 * `docs/bucket-triage.md`, which records the command):
 *
 *   noise ceiling  0.308  card_kbo61p5f ~ card_r1u468bh, 8 shared words that
 *                         describe no request in common
 *   second closest 0.273  card_kbo61p5f ~ card_81ai9nag, 3 shared words
 *   a real re-file 1.000  the same request filed twice
 *
 * So the gap this gate has to sit inside is 0.308 -> 1.000. A gate at or below
 * 0.308 flags vocabulary; a gate above 1.000 flags nothing at all. Both sides are
 * asserted below, and both are asserted against BEHAVIOUR as well, because a
 * constant comparison alone cannot catch a pair that moved.
 */
test("the duplicate gate sits in the measured gap between noise and a re-file", () => {
  assert.ok(
    DUPLICATE_THRESHOLD > 0.308,
    `the noise ceiling measured 0.308; a gate at ${DUPLICATE_THRESHOLD} flags cards that share only vocabulary`,
  );
  assert.ok(
    DUPLICATE_THRESHOLD <= 1,
    `a real re-file scores 1.000; a gate at ${DUPLICATE_THRESHOLD} misses it`,
  );
  assert.equal(DUPLICATE_MIN_SHARED, 3, "and three shared words is the floor that kept the degenerate pair out");
});

/**
 * The same two sides, behaviourally. A constant test pins the number; this pins
 * what the number does to a pair, one word either side of it — the property a
 * future refactor breaks while leaving the constant untouched.
 */
test("a pair one shared word short of the floor is not flagged, and one over is", () => {
  // The floor is three shared words. Both card pairs below score at or near the
  // similarity gate — the short one especially, whose every word is in the long
  // one — so this pins the count separately from the fraction.
  const below = findRequestDuplicates([
    CARD("a", "pausar retomar arquivar qualquer momento detalhe"),
    CARD("b", "pausar retomar boards lista colunas"),
  ]);
  assert.deepEqual(below, [], "two shared words that restate the vocabulary are not a pair");
  const above = findRequestDuplicates([
    CARD("a", "pausar retomar arquivar cards qualquer momento"),
    CARD("b", "pausar retomar arquivar"),
  ]);
  assert.equal(above.length, 1, "the shorter card restating the longer one is the pair this exists to find");
  assert.equal(above[0].shared.length, 3, "named on its three shared words, not on a score");
});

test("a paraphrase in different words is not flagged, and the gate says so", () => {
  // The documented limit, pinned as behaviour: this is a LEXICAL duplicate check.
  // A re-file in the same words is caught; the same request in different words is
  // not, and the doc claims exactly this. Lowering the gate to catch the
  // paraphrase would start pairing cards that share only a topic (0.500 here),
  // which is why the limit is written down instead of tuned away.
  const pairs = findRequestDuplicates([
    { id: "a", displayName: "Pausar e retomar cards a qualquer momento" },
    { id: "b", displayName: "Poder interromper o trabalho do agente e voltar nele depois" },
  ]);
  assert.deepEqual(pairs, [], "a paraphrase scores 0.000 and must not be called a duplicate");
  const topicOnly = findRequestDuplicates([
    { id: "c", displayName: "mostrar presets customizados na lista" },
    { id: "d", displayName: "presets customizados devem aparecer primeiro" },
  ]);
  assert.deepEqual(topicOnly, [], "a shared topic at 0.500 is below the gate, deliberately");
});

test("a bucket past the cap is not compared at all, and is not reported clean", async () => {
  const { createBucketTriageHandler } = await import("../server/runtime/bucket-triage-handler.ts");
  // Every card asks for the same thing, so the unguarded pass would return
  // ~80,000 pairs: that is what makes the guard load-bearing in this fixture
  // rather than a line the test walks past.
  const cards = Array.from({ length: TRIAGE_CARD_CAP + 1 }, (_, index) => ({
    id: `card_${index}`,
    displayName: `pausar e retomar agentes a qualquer momento ${index}`,
    prompt: "",
    status: "draft",
    kind: "research",
  }));
  assert.deepEqual(
    findRequestDuplicates(cards),
    [],
    "the pure pass returns nothing rather than half a pairwise result",
  );
  const handler = createBucketTriageHandler({
    execFile,
    now: () => 1_700_000_000_000,
    listCards: async () => ({ cards }),
    rootFor: async () => null,
  });
  const payload = await handler({ projectId: null });
  assert.equal(payload.summary.cardsChecked, 0, "nothing was checked");
  assert.ok(payload.unavailable, "and the header says why, rather than reading clean");
  assert.equal(Object.keys(payload.verdicts).length, cards.length);
  assert.ok(
    payload.verdicts.card_0.unchecked[0].includes(`${TRIAGE_CARD_CAP}-card limit`),
    payload.verdicts.card_0.unchecked[0],
  );
});

test("a bucket holding two projects is refused, not grepped in one of them", async () => {
  const { createBucketTriageHandler } = await import("../server/runtime/bucket-triage-handler.ts");
  // A bucket read with no project filter holds every project's cards. The sweep
  // reads ONE checkout, so grepping it for all of them would report another
  // repository's work as `never committed` — the false negative this check exists
  // to prevent. `rootFor` throws to prove the refusal happens before any git work.
  const cards = [
    { id: "card_a1", displayName: "pausar agentes", prompt: "", status: "draft", kind: "research", projectId: "proj_one" },
    { id: "card_b1", displayName: "pausar agentes", prompt: "", status: "draft", kind: "research", projectId: "proj_two" },
  ];
  const handler = createBucketTriageHandler({
    execFile,
    now: () => 1_700_000_000_000,
    listCards: async () => ({ cards }),
    rootFor: async () => {
      throw new Error("the sweep must not read a checkout it cannot answer for");
    },
  });
  const payload = await handler({ projectId: null });
  assert.equal(payload.summary.cardsChecked, 0, "nothing was searched");
  assert.equal(payload.summary.ref, null, "and no ref is claimed");
  assert.match(payload.unavailable, /2 projects/, "the header names the real situation");
  assert.match(payload.unavailable, /open the board on a project/, "and names the exit");
  assert.deepEqual(Object.keys(payload.verdicts).sort(), ["card_a1", "card_b1"]);
  assert.deepEqual(payload.verdicts.card_a1.flags, [], "no flag is invented for a search that did not run");
  assert.ok(
    payload.verdicts.card_a1.unchecked[0].includes("one checkout per project"),
    payload.verdicts.card_a1.unchecked[0],
  );
});

test("a bucket with no project is refused, because there is no checkout to read", async () => {
  const { createBucketTriageHandler } = await import("../server/runtime/bucket-triage-handler.ts");
  const cards = [
    { id: "card_c1", displayName: "pausar agentes", prompt: "", status: "draft", kind: "research", projectId: null },
  ];
  const handler = createBucketTriageHandler({
    execFile,
    now: () => 1_700_000_000_000,
    listCards: async () => ({ cards }),
    rootFor: async () => {
      throw new Error("the sweep must not read a checkout it cannot answer for");
    },
  });
  const payload = await handler({ projectId: null });
  assert.equal(payload.summary.cardsChecked, 0);
  assert.match(payload.unavailable, /not scoped to a project/);
  assert.match(payload.unavailable, /open the board on a project/);
});

test("a single-project bucket still runs, and its no-ref sentence is then true", async () => {
  const { createBucketTriageHandler } = await import("../server/runtime/bucket-triage-handler.ts");
  // The guard must not swallow the ordinary case: one project, a checkout that
  // yields no ref, and the sentence that names exactly that.
  const cards = [
    {
      id: "card_d1",
      displayName: "pausar agentes",
      prompt: "o texto \"card is already paused\" some quando pauso duas vezes",
      status: "draft",
      kind: "research",
      projectId: "proj_one",
    },
  ];
  const handler = createBucketTriageHandler({
    execFile,
    now: () => 1_700_000_000_000,
    listCards: async () => ({ cards }),
    rootFor: async () => null,
  });
  const payload = await handler({ projectId: "proj_one" });
  assert.equal(payload.summary.ref, null);
  assert.equal(
    payload.unavailable,
    "no git ref was available in this project's checkout, so no string was searched",
  );
  assert.ok("card_d1" in payload.verdicts, "the card is still reported, with what could not be decided");
});

test("a quoted string is only evidence when it is distinctive", () => {
  // The gate that stopped `"Edit"` from matching half the repository. A bare
  // verb is quoted for emphasis; a phrase, a label with punctuation, or a long
  // token is a name for a piece of the product, and only those can be grepped
  // for without drowning a reader in hits.
  const strings = quotedStrings('na secao "Presets (1)" mostra "default" e "Edit" e "Save changes"');
  assert.deepEqual(
    strings.sort(),
    ["Presets (1)", "Save changes"],
    "phrases and punctuated labels survive the gate; bare words do not",
  );
});

test("a card's own words become the needles that get searched", () => {
  // `quotedStrings` is the gate; `quotedEvidence` is the join a caller uses so
  // the two halves cannot drift — one card in, one entry out, even when it
  // quotes nothing, so a caller can tell "no evidence" from "not looked at".
  const evidence = quotedEvidence([
    CARD("a", "chevron", 'na secao "Presets (1)" e "Save changes"'),
    CARD("b", "nothing quoted here at all"),
  ]);
  assert.equal(evidence.length, 2, "every card gets an entry, including the empty one");
  assert.deepEqual(evidence[0].needles, ["Presets (1)", "Save changes"]);
  assert.deepEqual(evidence[1].needles, [], "a card quoting nothing yields no needle, not a stray one");
});

test("the last-run line never reports a clean bucket it did not check", () => {
  // Acceptance criterion 3 is a timestamp, and the reason it matters is this
  // sentence: "not checked yet" and "checked, nothing found" are different
  // claims, and a surface that prints the second when the first is true is
  // lying about the only thing the reader asked it.
  assert.match(triageRunLine({ state: "never" }), /not checked/i);
  const done = triageRunLine({
    state: "done",
    summary: { ranAt: Date.UTC(2026, 0, 2, 3, 4, 5), ref: "origin/master", cardsChecked: 12, duplicatePairs: 0, flagged: 0 },
    undecidable: [],
    unavailable: null,
  });
  assert.match(done, /12 checked/, "a clean run says how many cards it looked at");
  assert.match(done, /origin\/master/, "and what it compared them with");
  assert.doesNotMatch(done, /not checked/i, "a run that happened is not also described as missing");
});

test("a run records its instant, and a failed run says so instead of reading clean", () => {
  const ranAt = Date.UTC(2026, 0, 2, 3, 4, 5);
  const line = triageRunLine({
    state: "done",
    summary: { ranAt, ref: "origin/master", cardsChecked: 3, duplicatePairs: 1, flagged: 2 },
    undecidable: ["superseded on master"],
    unavailable: null,
  });
  assert.ok(line.includes(new Date(ranAt).toLocaleString()), "the line carries the instant the check ran");
  assert.match(line, /2 of 3 cards flagged/, "the count is cards flagged against cards checked");
  assert.match(line, /1 repeated request\b/, "and pairs, singular, when there is one");
  assert.match(line, /Not decided here/, "what it could not decide is stated, not silently dropped");
  assert.match(triageRunLine({ state: "failed", message: "git failed" }), /Check failed: git failed/);
  assert.equal(triageButtonLabel({ state: "never" }), "Check bucket");
  assert.equal(triageButtonLabel({ state: "running" }), "Checking…", "the button cannot be pressed twice");
});

/**
 * The tile renders the evidence, not only the verdict — acceptance criterion 4.
 *
 * Asked of the rendered tree rather than the source text, per AGENTS.md: a
 * regex can be satisfied by an edit that changes what the component does. The
 * mutation this refuses is a flag that keeps its label and drops the line
 * underneath, which would leave a reader a claim they cannot check.
 */
test("a flag renders its evidence beside it on the tile", () => {
  const BucketTriageFlags = loadComponent("components/board/bucket-triage-flags.tsx", "BucketTriageFlags", {
    "../../lib/design-tokens": { TEXT_META: "meta", TEXT_SECTION: "section" },
  });
  const tree = BucketTriageFlags({
    triage: {
      flags: [{ kind: "present", label: 'possibly done: "Save changes" is already in the product', evidence: "components/settings/form.tsx in 3a204a7f" }],
      unchecked: [],
    },
  });
  const flat = JSON.stringify(tree);
  assert.ok(
    flat.includes("components/settings/form.tsx in 3a204a7f"),
    "the commit and file behind the flag reach the rendered tile",
  );
  assert.ok(flat.includes("possibly done"), "and the verdict it supports is rendered with it");
  assert.equal(
    BucketTriageFlags({ triage: { flags: [], unchecked: [] } }),
    null,
    "a checked card with nothing to report adds no line — no empty heading on every tile",
  );
  assert.ok(
    JSON.stringify(BucketTriageFlags({ triage: { flags: [], unchecked: ["superseded on master"] } }))
      .includes("superseded on master"),
    "and what was not checked is shown, so an unchecked card never looks cleared",
  );
});

/**
 * The advisory half of acceptance criterion 4: nothing here may act on a card.
 *
 * A check that archived or moved a card would be the one behaviour this ticket
 * explicitly forbids, and it is a single `call(` away in a component that
 * already holds an RPC. So the surface is pinned to read-only calls.
 */
test("the bucket check surface never mutates a card", () => {
  // The tile and the header both render a verdict, and both hold an RPC. A check
  // that archived or moved a card would be the one behaviour this ticket forbids,
  // and it is a single `call(` away in either of them — so every file on the
  // surface is pinned to its read-only call, and to nothing else.
  const surface = ["components/board/bucket-check-control.tsx", "components/board/card-gallery.tsx"]
    .map((path) => [path, read(path)]);
  for (const [path, source] of surface) {
    const calls = [...source.matchAll(/rpc\.call\(\s*"([A-Za-z]+)"/g)].map((match) => match[1]);
    const unexpected = calls.filter((name) => name !== "bucketTriage");
    assert.deepEqual(unexpected, [], `${path} issues no RPC but the read-only sweep, found: ${unexpected.join(", ")}`);
  }
  const check = read("components/board/bucket-check-control.tsx");
  assert.match(check, /rpc\.call\("bucketTriage"/, "it calls the one read-only sweep");
  for (const verb of ["archiveCard", "deleteCard", "moveCard", "advanceCard", "updateCard", "parkCard"]) {
    for (const [path, source] of surface) {
      assert.ok(
        !source.includes(verb),
        `${path} must not reach ${verb} — this ticket classifies, the reader decides`,
      );
    }
  }
});
