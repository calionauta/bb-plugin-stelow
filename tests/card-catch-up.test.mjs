import assert from "node:assert/strict";
import test from "node:test";
import {
  CATCH_UP_KINDS,
  catchUpAnchor,
  catchUpFactLine,
  catchUpFacts,
  catchUpSummary,
} from "../lib/card-catch-up.mjs";

/** The inbox row's own summary for a waiting question — a notification, never the question. */
const WAITING = "The agent is waiting for your answer to continue.";

/**
 * Catch up answers one question — "what changed on this card since I last
 * looked" — and it answers it from rows that already exist. The guards here are
 * for the three ways it stops being honest: an anchor that guesses where the
 * reader stopped, a delta that repeats what they already saw, and a model
 * creeping in to phrase facts it does not have.
 */

test("the anchor is the newest recorded read, and says when there is none", () => {
  assert.deepEqual(
    catchUpAnchor({ readAts: [100, 400, 200], createdAt: 10 }),
    { since: 400, basis: "last-read" },
    "the newest read is the anchor",
  );
  assert.deepEqual(
    catchUpAnchor({ readAts: [], createdAt: 10 }),
    { since: 10, basis: "created" },
    "never read means everything since creation, not 'caught up'",
  );
  assert.deepEqual(
    catchUpAnchor({ readAts: [null, "x", NaN], createdAt: 10 }),
    { since: 10, basis: "created" },
    "junk read stamps are not reads",
  );
  assert.deepEqual(catchUpAnchor({}), { since: 0, basis: "created" }, "no timestamps at all degrades, never throws");
});

test("the list is a delta: everything at or before the anchor is dropped", () => {
  const facts = catchUpFacts({
    since: 100,
    stageEvents: [
      { stage: "triage", entered_at: 100 },
      { stage: "execution", entered_at: 150 },
      { stage: "audit", entered_at: 200 },
    ],
    inboxEvents: [
      { kind: "question", occurred_at: 120, summary: "which one?", resolved_at: null },
    ],
  });
  assert.deepEqual(
    facts.map((fact) => fact.kind),
    ["question", "stage", "stage"],
    "only the delta, in the order it happened",
  );
  assert.deepEqual(
    facts.map((fact) => fact.at),
    [120, 150, 200],
    "sorted oldest-first so the report reads as a sequence",
  );
  assert.equal(facts[0].open, true, "an unanswered question is still open");
});

test("a question a person answered reads as an answer, not as a question", () => {
  const [fact] = catchUpFacts({
    since: 0,
    inboxEvents: [
      {
        kind: "question",
        occurred_at: 50,
        summary: WAITING,
        question_summary: "which one?",
        resolved_at: 80,
        resolved_reason: "answered",
      },
    ],
  });
  assert.equal(fact.kind, "answer", "the same row is a different fact once it is answered");
  assert.equal(fact.open, false, "and it is no longer waiting on anyone");
  assert.equal(fact.text, "which one?", "the fact carries the question that was answered");
});

// The card's own words are "you answered: …", so a row that closed for any
// other reason would claim a decision the person never made. `superseded` alone
// was 35 of the 95 resolved question rows in the live database, and the review
// of the Done column named this line as still live on master.
test("a question that closed unanswered is not reported as an answer", () => {
  for (const resolved_reason of ["superseded", "archived", "completed", null]) {
    const [fact] = catchUpFacts({
      since: 0,
      inboxEvents: [
        {
          kind: "question",
          occurred_at: 50,
          summary: WAITING,
          question_summary: "deploy tonight?",
          resolved_at: 80,
          resolved_reason,
        },
      ],
    });
    assert.equal(fact.kind, "question", `closed by ${resolved_reason} is not an answer`);
    assert.equal(fact.open, false, "closed all the same — it is not waiting on anyone");
  }
});

// A waiting question's `summary` is the notification, not the question: all 95
// question rows in the live database carry "The agent is waiting for your answer
// to continue." there, so the line read "you answered: The agent is waiting for
// your answer to continue." A fact the data does not hold is worse than a short
// one.
test("the fact text is the question, never the inbox wait notice", () => {
  const [open] = catchUpFacts({
    since: 0,
    inboxEvents: [{ kind: "question", occurred_at: 50, summary: WAITING, resolved_at: null }],
  });
  assert.equal(open.text, "", "no recorded question means no text, not the wait notice");
  const [plain] = catchUpFacts({
    since: 0,
    inboxEvents: [
      { kind: "question", occurred_at: 50, summary: WAITING, question_summary: "  ship it?  ", resolved_at: null },
    ],
  });
  assert.equal(plain.text, "ship it?", "the recorded question, trimmed");
});

test("stalls, failures and completions keep their own kinds and open state", () => {
  const facts = catchUpFacts({
    since: 0,
    inboxEvents: [
      { kind: "paused", occurred_at: 10, summary: "idle", resolved_at: null },
      { kind: "error", occurred_at: 20, summary: "boom", resolved_at: 25 },
      { kind: "completed", occurred_at: 30, summary: "done", resolved_at: null },
      { kind: "mystery", occurred_at: 40, summary: "?", resolved_at: null },
    ],
  });
  assert.deepEqual(
    facts.map((fact) => [fact.kind, fact.open]),
    [["blocked", true], ["error", false], ["completed", true]],
    "each inbox kind maps to its own fact; an unknown kind is not invented into one",
  );
  for (const fact of facts) assert.ok(CATCH_UP_KINDS.includes(fact.kind), "every fact kind is declared");
});

test("artifacts are not a fact kind, because the manifest carries no time", async () => {
  // The manifest records a path and a stage and never a registration stamp, so
  // "this artifact is new since you looked" cannot be derived from it. The
  // module refuses the fact rather than guessing a timestamp for it.
  assert.ok(!CATCH_UP_KINDS.includes("artifact"), "artifact is not a declared fact kind");
  const facts = catchUpFacts({
    since: 0,
    artifacts: [{ name: "spec-tech.md", registeredAt: 180 }],
  });
  assert.deepEqual(facts, [], "an artifact row produces no fact, however it is shaped");
});

test("an empty delta says nothing changed — that IS the answer", () => {
  const facts = catchUpFacts({ since: 500, stageEvents: [{ stage: "audit", entered_at: 100 }] });
  assert.deepEqual(facts, [], "nothing after the anchor means nothing to report");
  assert.equal(
    catchUpSummary(facts, { basis: "last-read" }),
    "Nothing changed since you last looked.",
    "an empty list is reported, not hidden",
  );
  assert.match(
    catchUpSummary([{ kind: "question", at: 1, open: true }], { basis: "created" }),
    /^1 change since this card was created\. 1 still waiting on you\.$/,
    "the summary names the size of the delta and what is actionable",
  );
  assert.match(
    catchUpSummary([{ kind: "stage", at: 1 }, { kind: "stage", at: 2 }], { basis: "last-read" }),
    /^2 changes since you last looked\.$/,
    "plural, and no waiting clause when nothing is open",
  );
});

test("the module is deterministic: same rows, same list, and no model in it", async () => {
  const input = {
    since: 0,
    stageEvents: [{ stage: "execution", entered_at: 5 }],
    inboxEvents: [{ kind: "question", occurred_at: 5, summary: "q", resolved_at: null }],
  };
  assert.deepEqual(catchUpFacts(input), catchUpFacts(input), "same input, same output — no clock, no randomness");
  const source = await import("node:fs").then((fs) => fs.readFileSync(
    new URL("../lib/card-catch-up.mjs", import.meta.url),
    "utf8",
  ));
  assert.doesNotMatch(source, /Date\.now|Math\.random/, "a fact list that depends on the clock is not reproducible");
  // Code shapes, not words: the docstring says a model may PHRASE this list, and
  // a guard on the word would forbid saying so. What must not exist here is a
  // spawn, an import of the host, or anything that could add a fact.
  assert.doesNotMatch(source, /spawnDisposable\(|threads\.spawn\(|@get-bb\/plugin-sdk/, "no spawn belongs in the deterministic half of catch up");
  assert.doesNotMatch(source, /^import /m, "the module imports nothing — its facts are all arguments");
});

test("a fact with no recorded text names itself and stops", () => {
  // Why this is a test and not a preference: a question whose `question_summary`
  // was never written has no text, and `asked: ` with nothing after the colon
  // tells the reader words were stored and are being withheld. The kinds that
  // take a suffix are all covered, because each is a separate branch.
  for (const kind of ["question", "answer", "blocked", "error"]) {
    const line = catchUpFactLine({ kind, at: 1, text: "" });
    assert.doesNotMatch(line, /:$/, `${kind} with no text must not end in a colon`);
    assert.match(line, /^[a-z ]+$/, `${kind} with no text is the bare label: ${line}`);
  }
  assert.equal(catchUpFactLine({ kind: "question", at: 1, text: null }), "asked");
  assert.equal(catchUpFactLine({ kind: "error", at: 1, text: null }), "failed");
});

test("a fact with recorded text still names it after the colon", () => {
  assert.equal(catchUpFactLine({ kind: "question", at: 1, text: "Deploy now?" }), "asked: Deploy now?");
  assert.equal(catchUpFactLine({ kind: "answer", at: 1, text: "Deploy now?" }), "you answered: Deploy now?");
  assert.equal(catchUpFactLine({ kind: "stage", at: 1, stage: "build" }), "moved to build");
  assert.equal(catchUpFactLine({ kind: "completed", at: 1 }), "finished and awaiting your read");
  assert.equal(catchUpFactLine(null), "");
});

test("the section renders the module's line and keeps no copy of its own", async () => {
  // Two copies of the fact wording is the bug this guards: the component had its
  // own `factLine` and lib had the facts, so the "names itself and stops" rule
  // held in neither place anyone could test.
  const source = await import("node:fs").then((fs) => fs.readFileSync(
    new URL("../components/detail/catch-up-section.tsx", import.meta.url),
    "utf8",
  ));
  assert.match(source, /catchUpFactLine\(fact\)/, "the section renders the module's line");
  assert.doesNotMatch(source, /function factLine/, "and defines no second copy of it");
});

test("nothing changed is one sentence, and before the press the section is only its button", async () => {
  const source = await import("node:fs").then((fs) => fs.readFileSync(
    new URL("../components/detail/catch-up-section.tsx", import.meta.url),
    "utf8",
  ));

  // "Nothing changed" used to be said three times on one almost-empty card: the
  // server's summary ("Nothing changed since you last looked"), the model's
  // narration of an empty list, then a "Nothing to list" line beneath it. One
  // sentence, in one place.
  assert.match(
    source,
    /if \(result\.facts\.length === 0\) \{\s*return <p className="[^"]+">\{result\.summary\}<\/p>;/,
    "with no facts the section returns the summary ALONE — the narration and the empty-list line each said "
    + "the same sentence a second and third time",
  );
  assert.doesNotMatch(source, /Nothing to list/,
    "the empty-list line is gone, not restyled: one sentence is the whole answer");

  // Before the button is pressed there is no result, so there is no body. An
  // explanation of what the section would do, under a button labelled with the
  // section's own title, made an unpressed section look like an answered one.
  assert.match(source, /if \(state\.phase !== "error"\) return null;/,
    "the body before a read is nothing, not an explanation of what pressing would do");
  assert.match(source, /"Show changes"/, "the button names the action it performs");
  assert.doesNotMatch(source, /:\s*"Catch up"/,
    "and does not repeat the section title it sits inside — 'Catch up' over 'Catch up' was the same name twice");
});

console.log("card catch-up test ok: read anchor, delta, kind mapping, honest empty, fact lines, determinism");
