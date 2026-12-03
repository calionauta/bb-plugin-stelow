/**
 * The Settled decisions section, RENDERED: state, rows, summary, refusals, the
 * cap, the subtitle and the reopen read.
 *
 * Authority: `.stelow/2026-10-10/sw-card_g89gtmwt/scopes/test-behavior.json`
 * (acceptance criteria + test_map), plus the panel criteria that are about what
 * the section renders. The panel-level contract checks (RPC anchors, X-ray line,
 * FEATURES template, touch targets) live in `settled-decisions-panel.test.mjs`;
 * the host stub, fixtures and queries live in `helpers/settled-section-harness.mjs`.
 *
 * Rendered and not grepped because every criterion here is about what a reader
 * sees: "the retired record is absent" is a fact about the parsed DOM; "empty
 * looks different from refused" compares two renderings; "no number on an
 * unreadable read" is a claim about a summary line.
 *
 * A criterion that is UNMET is written as its own `PANEL:` test, so the failing
 * line names the criterion and prints the actual rendered text.
 */
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import {
  HEAD,
  RECORDED_HEAD,
  SECTION_SURFACE,
  calls,
  clickSummary,
  codeSource,
  details,
  empty,
  mount,
  newest,
  older,
  parsedText,
  populated,
  refused,
  refusal,
  resetHarness,
  retired,
  setRead,
  sha,
  summaryEl,
  summaryText,
  textOf,
  unreadable,
} from "./helpers/settled-section-harness.mjs";

beforeEach(resetHarness);
afterEach(cleanup);

/* --------------------------------------- one closed section, no bespoke UI --- */

test("a build card gets one closed Settled decisions section built on DisclosureSection, not a hand-rolled details", async () => {
  await mount(empty());

  const sections = document.querySelectorAll("details");
  assert.equal(sections.length, 1, "exactly one settled section on the card");
  assert.equal(sections[0].open, false,
    "CLOSED by default: settled decisions are history, and history does not push the page down");
  assert.ok(sections[0].className.includes(SECTION_SURFACE),
    `the shared SECTION_SURFACE token; rendered class was "${sections[0].className}"`);
  assert.doesNotMatch(sections[0].className, /border-amber-500/,
    "and not the decision tone — nothing is waiting on the reader here");
  assert.ok(screen.getByText("Settled decisions"), "the section names itself for what it lists");

  const source = codeSource("components/detail/settled-decisions-section.tsx");
  assert.equal((source.match(/<DisclosureSection\b/g) ?? []).length, 1,
    "exactly one DisclosureSection call: the disclosure family is imported, not re-spelled");
  assert.doesNotMatch(source, /<details\b|<summary\b/,
    "no hand-rolled <details>/<summary> — that is how the card grew eight different section shapes");

  const cardContent = codeSource("components/detail/build-detail-content.tsx");
  assert.match(cardContent, /<SettledDecisionsSection cardId=\{cardId\} \/>/,
    "the build card MOUNTS it with the card's own id; an exported section with no call site is on no card");
});

/* --------------------------------------------------------------- the rows --- */

test("rows carry title, author, date and the commit they were read at, newest first", async () => {
  await mount(populated([newest, older]));

  assert.ok(screen.getByText(newest.title), `the active record's title is on its row: "${newest.title}"`);
  assert.ok(screen.getByText(older.title), "and so is the second active record's");
  assert.ok(screen.getByText(`${newest.author} · ${newest.date} · ${sha(newest.head)}`),
    "each row carries author, date and the commit read — the commit is never behind a click");
  assert.ok(screen.getByText(`${older.author} · ${older.date} · ${sha(older.head)}`),
    "the second row carries its own author, date and commit");

  const rendered = parsedText();
  assert.ok(rendered.indexOf(newest.title) < rendered.indexOf(older.title),
    "the newest decision is rendered above the older one");
  assert.equal(rendered.includes(newest.head), false, "the row shows the 12-character commit, not the full sha");
});

test("the path and declared id of a row are reachable from its own Source control", async () => {
  await mount(populated([newest]));

  // Each row's control is named for its row, not "Source" 25 times over
  // (WCAG 2.4.6): the accessible name has to tell two rows apart.
  const sources = screen.getAllByRole("button", { name: `Source for ${newest.title}` });
  assert.equal(sources.length, 1, "one Source control per row");
  assert.equal(sources[0].getAttribute("aria-expanded"), "false", "the control starts collapsed and says so");
  assert.equal(parsedText().includes(newest.path), false,
    "the path is not on the closed row — the row stays scannable");

  await act(async () => { fireEvent.click(sources[0]); });

  assert.equal(
    screen.getByRole("button", { name: `Hide source for ${newest.title}` }).getAttribute("aria-expanded"),
    "true",
    "the same control expands and reports its state");
  assert.ok(screen.getByText(`${newest.id} · ${newest.path}`),
    "expanded, the row names its declared id and the file it came from");
});

test("a retired record is absent from the parsed rendering, not merely hidden", async () => {
  const corpus = [newest, retired, older];
  const inForce = corpus.filter((record) => record !== retired);
  assert.equal(inForce.length, 2, "the fixture corpus holds the retired record, or the absence proves nothing");

  await mount(populated(inForce));

  const text = parsedText();
  for (const value of [retired.title, retired.id, retired.author, retired.path]) {
    assert.equal(text.includes(value), false,
      `the retired record must be ABSENT from the parsed DOM, not off-screen: "${value}" was found`);
  }
  assert.ok(text.includes(newest.title), "the assertion is not vacuous — the active record IS in that DOM");
  assert.equal(document.querySelectorAll("details ul li").length, inForce.length,
    "and the section renders exactly the records the read carried: an extra row is an invented decision");
});

/* ------------------------------------------------------- empty vs refused --- */

test("zero records renders the empty copy, visibly different from the refused rendering", async () => {
  await mount(empty());
  const DISCLAIMER = /Decision receipts counted elsewhere/;
  const emptyParagraphs = [...document.querySelectorAll("details p")].map(textOf).filter((text) => !DISCLAIMER.test(text));
  const emptyDom = textOf(details());
  assert.ok(emptyParagraphs.length > 0, "the empty state renders reading copy, not a bare box");

  cleanup();
  await mount(refused([{ ...refusal, kind: "file", files: ["docs/settled/broken.md"] }]));
  const refusedParagraphs = [...document.querySelectorAll("details p")].map(textOf).filter((text) => !DISCLAIMER.test(text));
  const refusedDom = textOf(details());

  assert.notEqual(emptyDom, refusedDom,
    "an empty corpus and a refused corpus are two different facts, so they cannot render the same section");
  assert.deepEqual(emptyParagraphs.filter((paragraph) => refusedParagraphs.includes(paragraph)), [],
    "no sentence of the empty rendering survives into the refused one — 'nothing is committed' beside a refusal "
    + "row is two contradictory claims at once");
  assert.doesNotMatch(emptyDom, /refus/i, "the empty rendering never mentions a refusal — there was nothing to refuse");
  assert.match(refusedDom, /refus/i, "the refused rendering names what happened to the records");
  assert.match(refusedDom, /names its own fix/i,
    "and points at the fix each refusal row carries, instead of leaving a dead end");
});

/* ----------------------------------------------------------- the refusals --- */

test("a refusal renders as a row above the list, naming file, field, value and the door", async () => {
  await mount(populated([newest, older], { refusals: [refusal] }));

  const items = [...document.querySelectorAll("details li")];
  const refusalRow = items.find((item) => textOf(item).includes(refusal.reason));
  const recordRow = items.find((item) => textOf(item).includes(newest.title));

  assert.ok(refusalRow, "the refusal's reason renders as its own row");
  assert.ok(recordRow, "and the record list still renders below it");
  assert.ok(items.indexOf(refusalRow) < items.indexOf(recordRow),
    "the refusal row sits ABOVE the list: a defect under twenty rows is one the reader never learns about");

  const rowText = textOf(refusalRow);
  assert.ok(rowText.includes("docs/settled/a.md, docs/settled/b.md"),
    `the row names every file involved; rendered row was "${rowText}"`);
  assert.ok(rowText.includes("id = dec_7"),
    `the row names the field and value that disagree; rendered row was "${rowText}"`);
  assert.ok(rowText.includes(refusal.door),
    `the row names the door a reader can actually take; rendered row was "${rowText}"`);
});

test("PANEL: a refusal row also names its kind", async () => {
  await mount(populated([newest], { refusals: [refusal] }));

  const refusalRow = [...document.querySelectorAll("details li")]
    .find((item) => textOf(item).includes(refusal.reason));
  assert.ok(refusalRow, "the refusal row rendered");
  assert.ok(textOf(refusalRow).includes(refusal.kind),
    `panel criterion: each refusal row names kind, files, field, value and door. Kind "${refusal.kind}" `
    + `is not rendered. Actual row text: "${textOf(refusalRow)}"`);
});

test("above the cap the summary counts the corpus, not the visible page", async () => {
  // AC-15: the count is a claim about what is in force. Reporting the 25-row
  // page as the corpus understates the decisions by exactly the remainder.
  const rows = Array.from({ length: 25 }, (_, index) => ({
    ...newest,
    id: `row-${String(index).padStart(2, "0")}`,
    title: `Decision ${index}`,
    path: `docs/settled/row-${String(index).padStart(2, "0")}.md`,
    date: `2026-10-${String(index + 1).padStart(2, "0")}`,
  }));
  await mount(populated(rows, { remaining: 3, oldestDate: "2026-09-01" }));

  // The whole sentence, including the span: the age must come from the corpus's
  // oldest date (2026-09-01 -> 2026-10-25 = 54 days = 7 weeks), not from the
  // page's own window. Ignoring `oldestDate` changes this number.
  assert.match(summaryText(), /28 settled over 7 weeks · showing 25/,
    `the summary counts the corpus, dates the corpus and names the page; actual: "${summaryText()}"`);
  assert.match(textOf(details()), /3 more in docs\/settled/, "the body names the remainder");
});

/* ------------------------------------------------------------ the summary --- */

test("the closed summary counts the active records, including zero", async () => {
  await mount(empty());
  assert.match(summaryText(), /0 settled/,
    `an empty corpus says zero — "no number" and "zero" are different claims. Actual: "${summaryText()}"`);

  cleanup();
  await mount(populated([newest, older]));
  assert.match(summaryText(), /2 settled/, `two active records read as two. Actual: "${summaryText()}"`);
  assert.doesNotMatch(summaryText(), /refused/, "with no refusals the summary appends nothing about them");

  cleanup();
  await mount(populated([newest, older], { refusals: [refusal] }));
  const summary = summaryText();
  assert.match(summary, /2 settled/, `the active count is still stated when refusals exist. Actual: "${summary}"`);
  assert.match(summary, /1 refused/, `and the refusal count is APPENDED, not substituted. Actual: "${summary}"`);
  assert.ok(summary.indexOf("2 settled") < summary.indexOf("1 refused"), "active count first, refusals after it");
});

test("PANEL: the closed summary shows 0 settled when every record was refused", async () => {
  await mount(refused([refusal, { ...refusal, files: ["docs/settled/c.md"], field: "id", value: "dec_9" }]));
  assert.match(summaryText(), /0 settled/,
    `panel criterion: the active count is shown INCLUDING 0, with the refusal count appended. A refused read has `
    + `zero active records, so it must read "0 settled · 2 refused". Actual: "${summaryText()}"`);
});

test("PANEL: the appended refusal count wears the refusal tone", async () => {
  await mount(populated([newest], { refusals: [refusal] }));

  const naming = [...(summaryEl()?.querySelectorAll("span") ?? [])]
    .filter((element) => /refused/.test(textOf(element)));
  assert.ok(naming.length > 0, "the summary carries an element naming the refusal count");
  assert.ok(naming.some((element) => /amber|warning|destructive|refus/.test(element.className)),
    `panel criterion: the refusal count is appended IN THE REFUSAL TONE. Actual markup: `
    + `"${summaryEl()?.innerHTML}" — a muted count beside a muted count reads as one neutral fact, which is how a `
    + "refused corpus passes for a clean one");
});

test("an unreadable read shows no number in the summary, only the cause and the reopen door", async () => {
  await mount(unreadable("no-workspace"));

  assert.doesNotMatch(summaryText(), /\d/,
    `a read that never happened must not render a count. Actual summary: "${summaryText()}"`);
  assert.doesNotMatch(summaryText(), /0 settled/,
    "and in particular not the zero that would read as a clean, empty corpus");

  const body = textOf(details());
  assert.match(body, /checkout is gone/i, `the cause copy names what happened. Rendered body: "${body}"`);
  assert.match(body, /close and reopen this section to read again/i,
    "and the section names its one retry door — reopening — not a button that does not exist");
});

/* ---------------------------------------------------------------- the cap --- */

test("above the 25-row cap the list ends with a line naming the remainder", async () => {
  const rows = Array.from({ length: 25 }, (_, index) => ({
    ...newest,
    id: `record-${index}`,
    title: `Settled decision number ${index}`,
    date: `2026-09-${String(index + 1).padStart(2, "0")}`,
    path: `docs/settled/record-${index}.md`,
  }));

  await mount(populated(rows, { remaining: 3 }));
  assert.equal(document.querySelectorAll("details ul li").length, 25,
    "the list stops at the cap — 25 rows, not the whole corpus");
  assert.equal(textOf(screen.getByText(/more in docs\/settled/)),
    "3 more in docs/settled — this section shows the newest 25.",
    "the line names how many records are NOT shown and how many are, so the list cannot read as the whole corpus");
});

test("no remainder line is rendered when every record fits under the cap", async () => {
  await mount(populated([newest, older], { remaining: 0 }));
  assert.equal(screen.queryByText(/more in docs\/settled/), null,
    "a complete list states no remainder — a permanent '0 more' teaches the reader the line means nothing");
});

/* ------------------------------------------------------------ the subtitle --- */

test("the subtitle names the commit read and the omission; a differing recorded commit makes it a branch view", async () => {
  await mount(populated([newest]));
  assert.match(summaryText(), new RegExp(`Read at ${sha(HEAD)} · uncommitted records are not shown`),
    `the subtitle states the commit the whole set was read at and the omission that makes it honest. `
    + `Actual summary: "${summaryText()}"`);
  assert.match(summaryText(), /receipts not counted/,
    "and it disambiguates the two counters while the section is still closed (AC-24 names the subtitle)");

  cleanup();
  await mount(populated([newest], { recordedHead: RECORDED_HEAD }));
  assert.match(summaryText(), new RegExp(`Branch view · read at ${sha(HEAD)} · card recorded ${sha(RECORDED_HEAD)}`),
    `a differing recorded commit labels it a branch view and names BOTH commits. Actual summary: "${summaryText()}"`);
  // AC-11 asks for the omission in every state; a branch view describes a
  // different tree, and that makes the omission MORE important there, not less.
  assert.match(summaryText(), /uncommitted records are not shown/,
    "the branch view still states what it does not show");
  assert.match(summaryText(), /receipts not counted/,
    "and AC-24's disambiguation is not dropped in a snapshot state either");
});

/* --------------------------------------------------------- reopening reads --- */

test("reopening the section issues a second read and shows a record committed in between", async () => {
  const committedLater = {
    ...newest,
    id: "decided-after-first-read",
    title: "A decision committed after the first read",
    date: "2026-11-02",
    path: "docs/settled/decided-after-first-read.md",
  };

  await mount(populated([newest]));
  assert.equal(calls.length, 1, "the mount performs one read, so the closed summary can state a count");
  assert.equal(calls[0].name, "settledDecisions", "through the contracted RPC name");
  assert.equal(calls[0].input?.cardId, "card_settled_1", "and for this card, not a guessed workspace");
  assert.equal(parsedText().includes(committedLater.title), false,
    "the record committed after the first read is not on the card yet");

  setRead(populated([committedLater, newest])); // a commit lands
  await clickSummary();
  assert.equal(calls.length, 2,
    "opening issues a SECOND read — the section has no cache, and reopening is the refresh it promises");
  assert.equal(details()?.open, true, "and it is open for the reader");
  assert.ok(screen.getByText(committedLater.title), "the record committed between the two reads is now shown");

  await clickSummary();
  assert.equal(calls.length, 2, "closing reads nothing: a close is not a refresh");
  assert.equal(details()?.open, false, "and the door toggled closed");

  await clickSummary();
  assert.equal(calls.length, 3, "reopening reads again — a cache would still show the first snapshot");
  assert.equal(calls[2].name, "settledDecisions", "with the same contracted call");
  assert.equal(calls[2].input?.cardId, "card_settled_1", "and the same card");
});

test("the refusal tone marks the refusal count, never the healthy one", async () => {
  // AC-15 asks for the refusal count IN THE REFUSAL TONE. Tinting the whole
  // summary satisfies "some element with an amber class mentions refused" while
  // making every corpus look broken, so the assertion is positional: the toned
  // element must hold the refusal suffix only.
  await mount(populated([newest, older], { refusals: [refusal] }));

  const toned = [...summaryEl().querySelectorAll("*")].filter((element) =>
    /amber|destructive/.test(element.className));
  assert.ok(toned.length > 0, "the refusal count wears a tone");
  for (const element of toned) {
    assert.doesNotMatch(textOf(element), /\d+ settled/,
      `the healthy count must not sit inside the toned element; actual toned text: "${textOf(element)}"`);
    assert.match(textOf(element), /refused/, "and the toned element is the refusal suffix");
  }
  const count = [...summaryEl().querySelectorAll("*")].find((element) => /^\d+ settled/.test(textOf(element)));
  assert.ok(count, "the count renders");
  assert.doesNotMatch(count.className, /amber|destructive/, "the count itself stays untoned");
});

test("a single decision has no span to report", async () => {
  // "1 settled over 0 weeks" states a span that does not exist, on the normal
  // first corpus. One record is one record; the span appears from two.
  await mount(populated([newest]));
  assert.equal(summaryText().includes("over 0 weeks"), false, `actual: "${summaryText()}"`);
  assert.match(summaryText(), /1 settled/);
});

test("a recorded-commit read states the omission it shares with a live read", async () => {
  // AC-11: the omission is visible in every state. A discarded checkout is the
  // state where it matters most — the commit shown is a snapshot, so what was
  // never committed to it is even more invisible than usual.
  await mount(populated([newest], { source: "recorded" }));
  assert.match(summaryText(), /Recorded commit /, `actual: "${summaryText()}"`);
  assert.match(summaryText(), /checkout is gone/);
  assert.match(summaryText(), /uncommitted records are not shown/);
  assert.match(summaryText(), /receipts not counted/);
});

test("a truncated read says its total is a floor", async () => {
  // 130 files on disk, 100 read: "100 settled" would be a claim about files the
  // read never opened. The hint has to say the number is a floor.
  await mount(populated([newest, older], {
    remaining: 105,
    oldestDate: "2026-09-01",
    truncated: true,
    listedPaths: 130,
  }));
  assert.match(summaryText(), /at least 107 settled/, `actual: "${summaryText()}"`);
  assert.match(textOf(details()), /reading the first 100 files only/,
    "and the body names the cap that produced the floor");
});
