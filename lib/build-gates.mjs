/**
 * Build completion gates (pure, no I/O).
 *
 * Every refusal on the way into execution and into done lives here, in
 * documented order — first refusal wins. Callers (server advance/done,
 * the upstream CLI equivalents) only gather inputs; the ORDER below is the
 * contract, pinned by tests, so a reordered gate breaks the build instead
 * of silently changing which refusal a worker sees.
 *
 * Advance order: untracked-execution → dependency cycle → scope sufficiency
 * (broad refactors need an approved Scope Map) → unstartable ordering note
 * (advisory, never a refusal).
 * Done order: untracked-execution → unverified Record → open children.
 * Every refusal names the valid redirect.
 */
import { BLOCKING_CONDITION_TYPES } from "./trackables.mjs";
import { buildRegistry, openChildren } from "./trackable-relations.mjs";
import { diagnoseScopeSync, humanScopeLines } from "./spec-scope-reader.mjs";
import { evidenceConditions, unmappedCriterionConditions } from "./trackable-evidence.mjs";
import { frozenAcceptanceReadiness } from "./audit-verification.mjs";

function scopeSufficiencyRefusal({ intent, scopeCount = 0, hasScopeMap = false } = {}) {
  if (intent !== "refactor" || scopeCount <= 1 || hasScopeMap) return null;
  return "Refused: this refactor has multiple delivery scopes but no approved Scope Map — "
    + "return to the Scope stage, record the map and its approval receipt, then advance again.";
}

function humanLinesNote(specContent) {
  if (typeof specContent !== "string" || !specContent.trim()) return "";
  const lines = humanScopeLines(specContent);
  return lines.length > 0 ? ` (headings at line${lines.length === 1 ? "" : "s"} ${lines.join(", ")})` : "";
}

function untrackedRefusal({ kind, at, specMachine, specHuman, specContent = null }) {
  if (kind !== "build") return null;
  if (specHuman > 0 && specMachine === 0) {
    return `Refused: ${at} with 0 synced scopes, but spec-tech uses human headings (\`### SCOPE-N:\`) that sync-scopes silently skips${humanLinesNote(specContent)}. Rewrite each scope opener as \`[SCOPE-N] Title\` (see scopes-and-sequencing), run \`bb stelow sync-scopes\`, \`bb stelow advance execution\`, execute the scopes, then run done again.`;
  }
  if (specMachine > 0) {
    return `Refused: ${at} with 0 synced scopes, but spec-tech has ${specMachine} machine scope block(s). Run \`bb stelow sync-scopes\`, \`bb stelow advance execution\`, execute the scopes, then run done again.`;
  }
  return null;
}

/**
 * Advance-into-execution gates. Returns { refusal, note }: refusal blocks,
 * note rides a successful advance (ordering advisory).
 */
export function advanceExecutionGates({ kind, stage, specContent, syncedCount, cycles = [], hasUnstartablePending = false, intent, hasScopeMap = false } = {}) {
  if (kind !== "build" || stage !== "execution") return { refusal: null, note: null };
  const diagnosis = diagnoseScopeSync({ specContent, syncedCount });
  if (diagnosis.state === "human-dialect" || diagnosis.state === "unsynced") {
    const refusal = untrackedRefusal({ kind, stage, at: "entering execution", specMachine: diagnosis.machine, specHuman: diagnosis.human, specContent });
    if (refusal) return { refusal, note: null };
  }
  if (Array.isArray(cycles) && cycles.length > 0 && Array.isArray(cycles[0])) {
    return {
      refusal: `Refused: blockedBy cycle detected (${cycles[0].join(" -> ")}) — fix Dependencies: in the spec-tech file so the graph is acyclic, run \`bb stelow sync-scopes\`, then advance again.`,
      note: null,
    };
  }
  const scopeRefusal = scopeSufficiencyRefusal({ intent, scopeCount: syncedCount ?? 0, hasScopeMap });
  if (scopeRefusal) return { refusal: scopeRefusal, note: null };
  if (hasUnstartablePending) {
    return {
      refusal: null,
      note: "no scope can start — every pending scope waits on unfinished work; check blockedBy before executing",
    };
  }
  return { refusal: null, note: null };
}

/**
 * Done gates over tracked truth (never merged display tasks). First
 * refusal wins: untracked → unverified Record → open children. The blocking
 * set derives from evidenceConditions (BLOCKING_CONDITION_TYPES) — gates
 * never reimplement what counts as blocking; they only frame the refusal
 * with counts and names.
 */
export function doneBuildGates({ kind, stage, scopes = [], specMachine = 0, specHuman = 0, specContent = null } = {}) {
  if (kind !== "build" || stage !== "audit") return null;
  const tracked = Array.isArray(scopes) ? scopes.filter((scope) => scope && typeof scope === "object") : [];
  if (tracked.length === 0) {
    return untrackedRefusal({ kind, stage, at: "audit reached", specMachine, specHuman, specContent });
  }
  const registry = buildRegistry(tracked);
  const blocking = new Map();
  for (const scope of tracked) {
    for (const condition of evidenceConditions({ entry: scope, registry })) {
      if (BLOCKING_CONDITION_TYPES.includes(condition.type)) {
        if (!blocking.has(condition.type)) blocking.set(condition.type, []);
        blocking.get(condition.type).push(scope);
      }
    }
  }
  if ((blocking.get("UnverifiedClose") ?? []).length > 0) {
    const scopes = blocking.get("UnverifiedClose");
    return `Build completion is blocked: ${scopes.length} done scope(s) carry an unverified Record — complete every verification checklist item and re-run the scope's verify commands, then run done again:\n${scopes.map((scope) => `- ${scope.name ?? scope.id}`).join("\n")}`;
  }
  if ((blocking.get("OpenChildrenOnClose") ?? []).length > 0) {
    const scopes = blocking.get("OpenChildrenOnClose");
    const openNames = (id) => openChildren(registry.get(id), registry).map((task) => task.name ?? task.id).join("; ");
    return `Build completion is blocked: ${scopes.length} done scope(s) still hold open tasks — a scope closes only when its tasks do. Mark each done or skipped, then run done again:\n${scopes.map((scope) => `- ${scope.name ?? scope.id}: ${openNames(scope.id)}`).join("\n")}`;
  }
  return null;
}

/**
 * Frozen technical acceptance gate (pure, no I/O). Null/undefined means "no
 * snapshot was taken" — old cards fail open. Any OBJECT (even {}) is
 * evaluated strictly: presence of the snapshot opts the card in, so junk
 * reports MissingBaseline instead of slipping through. First refusal wins
 * inside frozenAcceptanceReadiness; the [CODE] prefix keeps the four facts
 * greppable across done refusals and verify warnings.
 */
export function frozenAcceptanceGates(frozen = null) {
  if (frozen === null || frozen === undefined) return null;
  const snapshot = frozen && typeof frozen === "object" && !Array.isArray(frozen) ? frozen : {};
  const check = frozenAcceptanceReadiness({
    baseline: snapshot.baseline,
    testMap: snapshot.testMap ?? snapshot.test_map,
    redProof: snapshot.redProof ?? snapshot.red_proof,
    freezeSha: snapshot.freezeSha ?? snapshot.freeze_sha,
    headSha: snapshot.headSha ?? snapshot.head_sha,
  });
  if (check.ready) return null;
  return `Build completion is blocked [${check.code}]: ${check.error}`;
}

/**
 * What the card's Acceptance-tests mode does with that gate.
 *
 * The mode used to reach only the vendored helper at scope close; the plugin's
 * own `done` gate ran under an env var and no mode at all, so a card created
 * with "Off" ("no acceptance-test gate") was still refused — the setting was
 * displayed and never read. This is the one place that turns a mode into an
 * outcome, and both surfaces (`done` and `verify`) read it, so they cannot
 * disagree about the same snapshot.
 *
 *   off       — the gate does not run. Nothing to refuse, nothing to warn.
 *   advisory  — the finding is reported, the card still completes.
 *   strict    — the finding is a refusal.
 *
 * A mode the resolver could not name never arrives here as itself (the parser
 * nulls it), so this function's `strict` branch also covers "unknown": a mode
 * nobody can name must not be the one that silently switches a gate off.
 */
export function frozenAcceptanceOutcome(frozen, mode) {
  if (mode === "off") return { refusal: null, warning: null };
  const finding = frozenAcceptanceGates(frozen);
  if (!finding) return { refusal: null, warning: null };
  return mode === "advisory"
    ? { refusal: null, warning: finding }
    : { refusal: finding, warning: null };
}

/**
 * The sentence `verify` prints for that outcome, and the detail lines under it.
 *
 * Pure, and next to the outcome on purpose: `verify` used to keep its own
 * refusal-shaped copy of what a finding means, so it told an advisory card
 * "done will refuse" — a promise the submit then broke. The wording now comes
 * from the same outcome `done` acts on, which is what makes it one rule and not
 * two readings of one fact.
 */
export function frozenAcceptanceWarningText(frozen, mode) {
  const outcome = frozenAcceptanceOutcome(frozen, mode);
  if (!outcome.refusal && !outcome.warning) return "";
  const verdict = outcome.refusal
    ? "done will refuse"
    : "advisory: done will report this and complete";
  const check = frozenAcceptanceReadiness(frozen);
  const rows = [];
  if (check.code === "UnmappedCriterion") {
    const entries = Array.isArray(frozen.testMap ?? frozen.test_map) ? (frozen.testMap ?? frozen.test_map) : [];
    const criteria = entries.map((entry) =>
      entry && typeof entry === "object" ? (entry.criterion ?? entry.name ?? entry) : entry,
    );
    for (const condition of unmappedCriterionConditions({
      criteria,
      testMap: frozen.testMap ?? frozen.test_map,
    })) {
      rows.push(`UNMAPPED ${condition.message}`);
    }
  } else {
    rows.push(`FROZEN ${(check.code ?? "FrozenAcceptance").toUpperCase()} ${(check.error ?? "").split("\n")[0]}`);
  }
  if (rows.length === 0) return "";
  return `\nWARNING: frozen acceptance open (${verdict}):\n${rows.join("\n")}`;
}
