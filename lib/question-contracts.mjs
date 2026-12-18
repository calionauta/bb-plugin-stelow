import { contrastAskDeclarations } from "./contrast-artifact.mjs";
import { isPremise, isReversalCost, premiseRefs, premiseVerdict } from "./premise-staleness.mjs";

/** Closed vocabulary shared by the upstream contract and host enforcement. */
export const QUESTION_KINDS = ["human-ask", "agent-receipt", "skip"];

export function normalizeQuestionText(text) {
  return String(text ?? "").trim().replace(/\s+/g, " ");
}

/** Persist declarations ({ id, cardId, question, contractId, askedAt }). */
export function recordAskContracts(db, rows) {
  let count = 0;
  const insert = db.prepare("INSERT INTO ask_contracts (id, card_id, question_text, contract_id, asked_at, consumed_at) VALUES (?, ?, ?, ?, ?, NULL)");
  db.transaction(() => {
    for (const row of rows ?? []) {
      const question = normalizeQuestionText(row?.question);
      if (!row?.id || !row?.cardId || !question || !row?.contractId) continue;
      insert.run(row.id, row.cardId, question, row.contractId, row.askedAt ?? Date.now());
      count++;
    }
  })();
  return count;
}

/**
 * Record the questions a DERIVED ask produced — one the host read off an
 * artifact (a contrast matrix, today) rather than one a worker phrased freely.
 *
 * Two fields are mandatory here and absent from every legacy row, and that is
 * the whole point of the split:
 *
 * - `premise` names the cell (`cart|paid`, `cart|paid|pay-button`) or the
 *   artifact line (`artifact:plans/spec-tech.md:118`) the question came from.
 *   Without it the question cannot be checked, located, or invalidated by a
 *   rewind — it is a complaint with options.
 * - `reversalCost` is `{ level: low|medium|high, why }`, the cost of reversing
 *   the answer. A decision with no stated cost is one the next reader cannot
 *   weigh.
 *
 * Validation runs over every row BEFORE the transaction opens, so a faulty
 * batch writes nothing: half a derived ask is worse than none, because the
 * half that landed is the half a reader will find.
 *
 * `contract_id` is NOT NULL in the table it grew out of, and a derived question
 * answers no checklist contract — `''` is the row's way of saying none, the same
 * convention `expired_questions.question` already uses. Falsy reads as none
 * everywhere (`consumeAnsweredContract`), so the sentinel cannot leak out as a
 * contract id.
 */
export function recordDerivedQuestions(db, rows) {
  const prepared = (Array.isArray(rows) ? rows : []).map((row, index) => derivedRow(row, index));
  let count = 0;
  const insert = db.prepare(
    "INSERT INTO ask_contracts (id, card_id, question_text, contract_id, asked_at, consumed_at, premise, reversal_cost) "
    + "VALUES (?, ?, ?, ?, ?, NULL, ?, ?)",
  );
  db.transaction(() => {
    for (const row of prepared) {
      insert.run(row.id, row.cardId, row.question, row.contractId, row.askedAt, row.premise, row.reversalCost);
      count++;
    }
  })();
  return count;
}

function derivedRow(row, index) {
  const subject = typeof row?.id === "string" && row.id ? `"${row.id}"` : `rows[${index}]`;
  if (typeof row?.id !== "string" || !row.id) throw new Error(`derived question ${subject} has no id`);
  if (typeof row.cardId !== "string" || !row.cardId) throw new Error(`derived question ${subject} has no cardId`);
  const question = normalizeQuestionText(row.question);
  if (!question) throw new Error(`derived question ${subject} has no question text`);
  const premise = typeof row.premise === "string" ? row.premise.trim() : "";
  if (!premise) {
    throw new Error(
      `derived question ${subject} has no premise — a derived question must name the cell `
      + "(place|state) or artifact (artifact:<path>:<line>) it came from; a question without one "
      + "cannot be checked or invalidated by a rewind",
    );
  }
  if (!isPremise(premise)) {
    let why = "it is not a cell or artifact reference";
    try {
      premiseRefs(premise);
    } catch (error) {
      why = error instanceof Error ? error.message : why;
    }
    throw new Error(`derived question ${subject} has an unreadable premise: ${why}`);
  }
  if (!isReversalCost(row.reversalCost)) {
    throw new Error(
      `derived question ${subject} has no reversal_cost — it needs a level (low, medium or high) `
      + "and one sentence saying why reversing the answer costs that much",
    );
  }
  return {
    id: row.id,
    cardId: row.cardId,
    question,
    contractId: typeof row.contractId === "string" ? row.contractId : "",
    askedAt: typeof row.askedAt === "number" ? row.askedAt : Date.now(),
    premise,
    reversalCost: JSON.stringify({ level: row.reversalCost.level, why: row.reversalCost.why.trim() }),
  };
}

/**
 * Every question the card recorded with its premise, oldest first. A legacy row
 * (written before the premise existed) comes back with `premise: null` and
 * `reversalCost: null` — it still loads, and it never reads as stale, because a
 * decision with no premise has no ground to lose.
 */
export function questionPremises(db, cardId) {
  const rows = db.prepare(
    "SELECT id, question_text AS question, contract_id AS contractId, premise, reversal_cost AS reversalCost, "
    + "asked_at AS askedAt, consumed_at AS consumedAt FROM ask_contracts "
    + "WHERE card_id = ? ORDER BY asked_at ASC, id ASC",
  ).all(cardId);
  return rows.map((row) => ({
    ...row,
    premise: typeof row.premise === "string" && row.premise ? row.premise : null,
    reversalCost: parseReversalCost(row.reversalCost),
  }));
}

function parseReversalCost(value) {
  if (typeof value !== "string" || !value) return null;
  try {
    const parsed = JSON.parse(value);
    return isReversalCost(parsed) ? { level: parsed.level, why: parsed.why } : null;
  } catch {
    return null;
  }
}

/**
 * Consume the earliest unconsumed declaration matching the answered question
 * text. Returns the contract id, or null when nothing matches (normal path for
 * undeclared asks — no behavior change there).
 */
export function consumeAskContract(db, cardId, questionText, consumedAt = Date.now()) {
  return consumeAnsweredContract(db, cardId, questionText, { consumedAt }).contract;
}

/**
 * The answer boundary's consume, with its premise verdict.
 *
 * An answer resting on a premise that is gone is not an answer: the cell was
 * removed by a rewind, or the cited artifact line no longer exists. Consuming
 * the declaration would let that stale decision satisfy a checklist contract,
 * which is the side of the ledger a human reads later and believes. So a stale
 * premise leaves the row unconsumed and comes back with the verdict, and the
 * answer door names it on the trail instead of silently accepting it.
 *
 * `observe` is the card's premise observation (lib/premise-staleness). Absent
 * or unobservable means NO VERDICT — never "stale": an artifact the host could
 * not read must not accuse a decision, and every ask recorded before this
 * change keeps working exactly as it did.
 */
export function consumeAnsweredContract(db, cardId, questionText, { consumedAt = Date.now(), observe = null } = {}) {
  const text = normalizeQuestionText(questionText);
  if (!text) return { contract: null, premise: null, verdict: null };
  const row = db.prepare(
    "SELECT id, contract_id AS contractId, premise FROM ask_contracts "
    + "WHERE card_id = ? AND consumed_at IS NULL AND question_text = ? "
    + "ORDER BY asked_at ASC, id ASC LIMIT 1",
  ).get(cardId, text);
  if (!row) return { contract: null, premise: null, verdict: null };
  const premise = typeof row.premise === "string" && row.premise ? row.premise : null;
  const verdict = premise ? premiseVerdict(premise, observe) : null;
  if (verdict?.stale) return { contract: null, premise, verdict };
  db.prepare("UPDATE ask_contracts SET consumed_at = ? WHERE id = ? AND consumed_at IS NULL").run(consumedAt, row.id);
  return { contract: typeof row.contractId === "string" && row.contractId ? row.contractId : null, premise, verdict };
}

/**
 * Record the questions a contrast artifact implies, through the derived
 * question path. This is the seam the ask boundary calls with the matrix the
 * Explore contrast technique wrote: the artifact is parsed, the model derives its questions,
 * and each one lands with the cell or artifact line it came from.
 *
 * One row per question TEXT per card, because the matrix is read on every
 * detail open and the answer door already identifies a question by its text
 * (`consumeAnsweredContract` matches `question_text` and consumes the earliest
 * row). A second row with the same text could never be answered on its own — it
 * would be a wait nobody can end — so a premise already asked is not asked
 * again. A cell that is blanked again after its question was answered keeps its
 * one row, which is the honest record: the decision was made once. A genuinely
 * new hole derives a new question and lands normally.
 */
export function recordContrastAsks(db, { cardId, artifact, askedAt, makeId, contractId = "" } = {}) {
  if (typeof cardId !== "string" || !cardId) throw new Error("recordContrastAsks: cardId is required.");
  if (typeof makeId !== "function") throw new Error("recordContrastAsks: makeId is required to mint one row id per question.");
  if (typeof askedAt !== "number") throw new Error("recordContrastAsks: askedAt is required.");
  const asked = new Set(
    db.prepare("SELECT question_text AS question FROM ask_contracts WHERE card_id = ?")
      .all(cardId)
      .map((row) => normalizeQuestionText(row.question)),
  );
  const rows = contrastAskDeclarations(artifact)
    .filter((declaration) => !asked.has(normalizeQuestionText(declaration.question)))
    .map((declaration, index) => ({
      id: makeId(declaration, index),
      cardId,
      question: declaration.question,
      premise: declaration.premise,
      reversalCost: declaration.reversalCost,
      contractId,
      askedAt,
    }));
  return { declarations: rows.length, recorded: recordDerivedQuestions(db, rows) };
}