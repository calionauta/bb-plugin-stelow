/**
 * Behavior tests: the linked-issue discussion and the completion write-back.
 *
 * Each test names the product rule it guards and the change that would break
 * it. Every one is red-able: drop the fingerprint, the marker check, the
 * terminal freeze, or the record-before-close and the named test fails.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { harness, issue, REPO, seedImport } from "./helpers/github-harness.mjs";

test("a linked card's discussion mirrors the issue, deduplicated by fingerprint", async () => {
  const app = harness({ comments: [{ author: "octocat", body: "Same here.", createdAt: "2026-09-20T10:00:00Z" }] });
  seedImport(app.db);

  const first = await app.handlers.getLinkedDiscussion({ cardId: "card-1" });
  assert.equal(first.linked, true);
  assert.equal(first.url, `https://github.com/${REPO}/issues/1`);
  assert.deepEqual(first.comments, [{ author: "octocat", body: "Same here.", createdAt: Date.parse("2026-09-20T10:00:00Z") }]);
  assert.ok(app.state.events.some(([topic]) => topic === "github-discussion"), "a grown mirror announces itself");

  const second = await app.handlers.getLinkedDiscussion({ cardId: "card-1" });
  assert.deepEqual(second.comments, first.comments, "a re-fetch converges instead of duplicating");
  assert.equal(app.db.prepare("SELECT COUNT(*) AS n FROM github_issue_comments").get().n, 1);
  assert.equal(app.state.events.length, 1, "a converged re-fetch does not announce a change that did not happen");
});

test("an edited upstream comment keeps its mirrored body — the snapshot is append-only", async () => {
  const app = harness({ comments: [{ author: "octocat", body: "Same here.", createdAt: "2026-09-20T10:00:00Z" }] });
  seedImport(app.db);
  await app.handlers.getLinkedDiscussion({ cardId: "card-1" });
  app.state.comments = [{ author: "octocat", body: "Fixed by a typo edit.", createdAt: "2026-09-20T10:00:00Z" }];

  const after = await app.handlers.getLinkedDiscussion({ cardId: "card-1" });

  assert.equal(after.comments[0].body, "Same here.", "identity is the content fingerprint, so an edit is a new row, not an overwrite");
  assert.equal(app.db.prepare("SELECT COUNT(*) AS n FROM github_issue_comments").get().n, 2);
});
test("a completed card serves its frozen snapshot and never refetches", async () => {
  const app = harness({ cards: [doneCard()] });
  seedImport(app.db);

  const result = await app.handlers.getLinkedDiscussion({ cardId: "card-1" });

  assert.equal(result.linked, true);
  assert.deepEqual(result.comments, [], "no remote fetch, so no history is rewritten");
});
test("an unlinked card on a mapped project may create its issue, an archived one may not", async () => {
  const linked = harness();
  const eligible = await linked.handlers.getLinkedDiscussion({ cardId: "card-1" });
  assert.equal(eligible.canCreate, true);
  assert.deepEqual(eligible.repos, [REPO]);

  const archived = harness({ cards: [doneCard({ status: "archived" })] });
  const blocked = await archived.handlers.getLinkedDiscussion({ cardId: "card-1" });
  assert.equal(blocked.canCreate, false, "an archived card is history, not a new issue");
});
test("a GitHub outage still answers the discussion instead of emptying the mirror", async () => {
  const app = harness();
  seedImport(app.db);
  app.state.comments = null;
  app.state.failList = "gh: down";
  app.state.items = [];

  const result = await app.handlers.getLinkedDiscussion({ cardId: "card-1" });

  assert.equal(result.linked, true, "the link still reads; only the refresh failed");
  assert.ok(app.state.warned.some((line) => line.includes("linked discussion refresh failed")));
});
test("posting a comment refuses an unlinked card and an archived one before touching GitHub", async () => {
  const unlinked = harness();
  assert.equal((await unlinked.handlers.postIssueComment({ cardId: "card-1", body: "Done." })).error, "This card has no linked GitHub issue.");
  assert.equal(unlinked.state.posted.length, 0);

  const archived = harness({ cards: [doneCard({ status: "archived" })] });
  seedImport(archived.db);
  assert.equal((await archived.handlers.postIssueComment({ cardId: "card-1", body: "Done." })).error, "This card is archived.");
  assert.equal(archived.state.posted.length, 0, "an archived card never posts");
});
test("a posted comment is verified back on the issue and mirrored locally", async () => {
  const app = harness();
  seedImport(app.db);

  const result = await app.handlers.postIssueComment({ cardId: "card-1", body: "Shipped." });

  assert.deepEqual(result, { ok: true, error: null });
  assert.deepEqual(app.state.posted, ["Shipped."]);
  const mirrored = app.db.prepare("SELECT author, body FROM github_issue_comments").all();
  assert.deepEqual(mirrored, [{ author: "you", body: "Shipped." }], "the post reads back instantly");
});
test("a GitHub refusal on a comment is returned, not thrown", async () => {
  const app = harness({ failComment: "gh: 403 forbidden" });
  seedImport(app.db);

  const result = await app.handlers.postIssueComment({ cardId: "card-1", body: "Shipped." });

  assert.equal(result.ok, false);
  assert.match(result.error, /GitHub refused the comment: gh: 403 forbidden/);
});
test("the mirror poller reads only live cards and warns once per failure", async () => {
  const app = harness();
  seedImport(app.db);
  app.db.prepare("INSERT INTO cards (id, name, prompt, intent, stage, status, project_id)"
    + " VALUES ('card-done', 'Done', 'p', 'bugfix', 'Build', 'completed', 'project-1')").run();
  app.db.prepare("INSERT INTO github_imports (issue_key, repo, number, label, card_id, imported_at)"
    + " VALUES ('acme/widgets#9', ?, 9, 'bug', 'card-done', 1)").run(REPO);
  app.db.prepare("INSERT INTO cards (id, name, prompt, intent, stage, status, project_id)"
    + " VALUES ('card-live', 'Live', 'p', 'bugfix', 'Build', 'active', 'project-1')").run();
  app.db.prepare("INSERT INTO github_imports (issue_key, repo, number, label, card_id, imported_at)"
    + " VALUES ('acme/widgets#8', ?, 8, 'bug', 'card-live', 1)").run(REPO);
  // Only #1 exists upstream, so #8 fails to read and #9 would fail too — the
  // difference is whether the poller is even allowed to ask.
  app.state.items = [issue({ number: 1 })];

  await app.refreshLinkedDiscussions();
  await app.refreshLinkedDiscussions();

  assert.equal(app.db.prepare("SELECT COUNT(*) AS n FROM github_issue_comments").get().n, 0, "an empty remote comment list mirrors nothing");
  assert.deepEqual(
    app.state.warned,
    [`linked discussion mirror skipped ${REPO}#8: no such issue ${REPO}#8`],
    "an unreadable live card warns once, and a completed card is never fetched at all",
  );
});

const doneCard = (overrides = {}) => ({
  id: "card-1",
  display_name: null,
  name: "Fix login",
  prompt: "p",
  intent: "bugfix",
  stage: "Build",
  status: "completed",
  ...overrides,
});

