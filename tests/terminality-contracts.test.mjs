import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  root,
  server,
  serverOperations,
  threadProjection,
  cliAsk,
  cardDiff,
  cardPromotion,
  serverRecovery,
  app,
  questionHeading,
  rpcMethod,
  askArtifacts,
} from "./card-lifecycle-contract.fixtures.mjs";

// Archived terminality binds every worker-touching or state-moving RPC, not
// just the poll path: each refuses upfront with the named exit.
const move = serverOperations;
assert.match(
  move,
  /if \(isArchivedCard\(card\)\)\s*return \{ ok: false, error: deps\.errors\.cardArchived \}/,
  "archived cards refuse board moves",
);
const cardDetailRuntime = readFileSync(
  join(root, "server", "runtime", "card-detail.ts"),
  "utf8",
);
// The execution-advance route was Build-only and left with that track, so there
// is no stage-advance path left to bind to archived state. Its terminal rule is
// now carried entirely by the archived-card refusals below.
const comment = rpcMethod("addCardComment", "cancelCard");
assert.match(
  comment,
  /if \(isArchivedCard\(card\)\)\s*\{\s*return \{[^}]*error: ERR_CARD_ARCHIVED/,
  "archived cards refuse new comments",
);
assert.match(
  server,
  /statusForNewCardWork\(\{[\s\S]*?kind: card\.kind,[\s\S]*?status: card\.status,[\s\S]*?stage: card\.stage[\s\S]*?\}\)/,
  "a card comment reopens completed work through the shared lifecycle helper",
);
assert.match(
  threadProjection,
  /status: statusForNewCardWork\(\{\s*kind: card\.kind,\s*status: card\.status,\s*stage,\s*\}\)\.status,/,
  "a direct thread message reopens completed work through the same helper, on the projected stage",
);
assert.equal(
  (server.match(/statusForNewCardWork\(\{/g) ?? []).length,
  2,
  "the reopen helper has exactly two call sites: the card comment and the thread projection",
);
assert.match(
  serverRecovery,
  /async function recoveredCheckoutIntegrity\(/,
  "recovered checkouts have a dedicated integrity check before diffing",
);
assert.match(
  cardDiff,
  /const recoveryError = await deps\.recoveredIntegrity\(card, checkout\.path\)/,
  "recovered diffs fail closed when their attached Git root changes",
);
assert.match(
  server,
  /hasWorker: card\.worker_thread_id !== null/,
  "the split flag knows whether a worker exists to propose from",
);
assert.match(
  server,
  /if \(!card\.worker_thread_id\)\s*return \{ ok: false, error: "This card has no worker thread\." \}/,
  "the split trigger refuses threadless cards even if the UI ever offers it",
);
assert.match(
  server,
  /CREATE TABLE IF NOT EXISTS question_evidence/,
  "asked documents keep an ask-time baseline for staleness notices",
);
// The ask gate that called it is gone, but the seam itself survives: the
// snapshotter is exported from the ask-artifacts module it was extracted into.
assert.match(
  askArtifacts,
  /snapshotQuestionEvidence: snapshotQuestionEvidence\.bind\(null, deps\)/,
  "the evidence snapshotter stays behind one injected seam",
);
assert.match(
  server,
  /stalenessForQuestions: createQuestionStaleness\(/,
  "the composition root wires the question-staleness evidence reader",
);
assert.match(
  cardDetailRuntime,
  /deps\.stalenessForQuestions\(cardId, \[\.\.\.pending, \.\.\.expiredQuestions\]\)/,
  "card reads compare every open question against its baseline",
);
// The notice renders in the question's HEADING, beside the title and prompt it
// is about — not in the stepper that owns selection and submission. The pin
// reads the file the notice actually lives in.
assert.match(
  questionHeading,
  /<StalenessNotice staleness=\{current\.staleness\} \/>/,
  "each open question carries its own notice",
);
const receiptArgs = new RegExp([
  String.raw`auditReceiptReadiness\(`,
  String.raw`\s*await receiptContent\(deps, stateDir\),`,
  String.raw`\s*stateBlob \? parseArtifactManifest\(stateBlob\) : \[\],`,
  String.raw`\s*evidence\.checkoutPath,\s*evidence\.git,\s*verificationRun,`,
].join(""));

// The single updateCard choke point strips resuscitations twice: against the
// read-time snapshot and, for async callers whose write lands after Archive,
// against a fresh write-time read. That shape was pinned here as source text
// (`stripArchivedResuscitation(...)`), which broke when the two rules were
// composed into `stripResuscitations(previousStatus, fields, options)`. A rename
// is not a regression, so the pin is gone: `runtime-card-state.test.mjs`
// "write-time re-check" drives an archive landing mid-call and is what actually
// keeps the second read honest.
// The sync entry skips archived cards before any thread read, and the ask
// CLI names archived threads instead of misreporting ownership.
assert.match(
  server,
  /card\.status === "completed" \|\| card\.status === "blocked"/,
  "sync polls never touch archived cards",
);
// The ask CLI, the state.md convergence write and the stage checkpoint pill all
// left with the Build stage machine: nothing polls a stage any more, so there is
// no cache to converge and no checkpoint to render.
// The progress section, its checkpoint pill and the stage timeline all left with
// the Build board. No surviving detail surface renders a stage at all, so the
// "a checkpoint is never a click target" rule holds by construction.
assert.match(
  server,
  /cardStatus: snapshot\.card\.status/,
  "the audit watchdog refuses an already-completed card",
);

// Explore headers never regress to stage/skill wording.
assert.doesNotMatch(
  app,
  /Choose a single stage from|Choose one specialized skill and an AI agent runs it/,
  "stage/skill wording is gone from explore headers",
);

// Promotion is a true ownership handoff: a new project worker takes over only
// after it starts, and a failed handoff restores the exploratory card.
const promote = cardPromotion;
const promotionRespawn =
  /deps\.respawn\(card\.id, preset\.id, "project-promotion", [\s\S]*?previousProjectId: card\.project_id[\s\S]*?\)/;
assert.match(
  promote,
  promotionRespawn,
  "promotion starts a worker in the new project",
);
assert.match(
  promote,
  /workspace_kind = 'exploratory'/,
  "failed handoff restores the exploratory workspace",
);
assert.match(
  promote,
  /The card remains exploratory; its existing worker is still active/,
  "failed handoff explains the safe state",
);

// The archived door has exactly one keyhole: restoreFromArchive may be set
// at a single call site (the restoreCard handler). A second setter would
// silently widen the only path that bypasses the terminal strip.
const restoreSetters = (server.match(/restoreFromArchive: true/g) ?? []).length;
assert.equal(restoreSetters, 1, "only restoreCard carries the archived-restore bypass");
