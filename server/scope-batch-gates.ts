/**
 * The two scope-batch gates the `bb stelow scope` CLI path reads, and the task
 * reconciliation gate both that path and `done` read before either may finish.
 *
 * A card running a batch is a card with N scopes in flight, so the single-scope
 * command can no longer trust "this scope is mine" to mean "this scope is
 * free". `scope start` admits the scope against its in-progress siblings and
 * claims its files before the helper transition runs; `scope done` proves the
 * scope still holds live claims on its target files and then releases exactly
 * its own. Both are dormant unless the card holds a batch-namespaced claim, so
 * a legacy single-scope card passes through untouched.
 *
 * These are the gates, not the coordinator: the batch lifecycle (claim, finish,
 * retry, merge, cancel) lives in `scope-batch.ts`, and this module only decides
 * whether one CLI call may proceed.
 */
import { isDoneStatus, isSkippedStatus } from "../lib/trackables.mjs";
import { plannedTaskGhosts } from "../lib/spec-scope-reader.mjs";
import {
  admitScopeBatchRun,
  batchIdsForCard,
  batchScopeFiles,
  claimScopeBatchRun,
  finishScopeBatchRun,
  guardScopeBatchWrite,
  type BatchClaimSteal,
  type BatchScope,
  type ScopeBatchDb,
} from "./scope-batch.js";

function scopeIdOf(scope: BatchScope): string | null {
  const id = scope?.scopeId ?? scope?.id;
  return typeof id === "string" && id ? id : null;
}

/**
 * The reconciliation gate: nothing finishes while its tasks are unresolved.
 *
 * Two halves, one rule. A tracked task still `in-progress` is work a worker
 * started and nobody finished; a row the technical spec's task table declares
 * and no worker ever seeded or claimed is work nobody did, and a scope closing
 * over it certifies a plan as if it were the work. Excluding those rows from
 * the card's counts is a display decision — this is the half that stops a
 * scope, a stage or a card completing while they stand unaccounted for.
 *
 * Both exits are named, because a refusal with no door is a deadlock with a good
 * error message: claim the row, or remove/adapt it with a recorded reason.
 */
export function taskReconciliationRefusal(
  subject: string,
  open: Array<{ id?: unknown; name?: unknown }>,
  unclaimed: Array<{ id?: unknown; name?: unknown; scopeId?: unknown }>,
): string | null {
  const lines: string[] = [];
  const openRows = open.map((task) => taskLabel(task));
  if (openRows.length > 0) {
    lines.push(
      `${subject} cannot complete: ${openRows.length} tracked task(s) are still open — work a worker started `
      + `and nobody finished: ${openRows.join(", ")}. Mark each one done or skipped before finishing.`,
    );
  }
  const unclaimedRows = unclaimed.map((task) => taskLabel(task, task.scopeId));
  if (unclaimedRows.length > 0) {
    lines.push(
      `${subject} cannot complete: ${unclaimedRows.length} task(s) the technical spec declares were never `
      + "claimed by any worker. A spec row is a projection of a document, not work somebody did:",
      ...unclaimedRows.map((row) => `  - ${row}`),
      "Two exits, either one: claim the row (`bb stelow scope seed-tasks --scope <id> --tasks '<json array>'`,"
      + " then mark it done or skipped), or remove/adapt it in the plan, record why, and run the transition again.",
    );
  }
  return lines.length === 0 ? null : lines.join("\n");
}

function taskLabel(task: { id?: unknown; name?: unknown }, scopeId?: unknown): string {
  const id = typeof task?.id === "string" && task.id ? task.id : "(unnamed task)";
  const label = typeof task?.name === "string" && task.name ? `${id} ${task.name}` : id;
  return typeof scopeId === "string" && scopeId ? `${scopeId}: ${label}` : label;
}

/** A scope's own rows, for the `scope done` path: its tracked tasks still open,
 * and the spec rows nobody claimed for it. */
export function scopeTaskReconciliationRefusal(args: {
  scopeId: string;
  trackedScopes: unknown;
  specContent: unknown;
}): string | null {
  const scopes = Array.isArray(args.trackedScopes) ? args.trackedScopes as Array<{ id?: string; tasks?: unknown }> : [];
  const scope = scopes.find((candidate) => candidate?.id === args.scopeId);
  return taskReconciliationRefusal(
    `Scope ${args.scopeId}`,
    openTasksOf(scope?.tasks),
    plannedTaskGhosts(scopes, args.specContent).filter((row) => row.scopeId === args.scopeId),
  );
}

/** The card's side of the same rule, for `done`: tracked work is already refused
 * by the scope-status and containment gates above it, each naming its own exit,
 * so this half adds only the rows nobody claimed. */
export function cardTaskReconciliationRefusal(args: {
  trackedScopes: unknown;
  specContent: unknown;
}): string | null {
  return taskReconciliationRefusal("This card", [], plannedTaskGhosts(args.trackedScopes, args.specContent));
}

function openTasksOf(tasks: unknown): Array<{ id?: unknown; name?: unknown }> {
  const rows = Array.isArray(tasks) ? tasks as Array<{ id?: unknown; name?: unknown; status?: string }> : [];
  return rows.filter((task) => task && !isDoneStatus(task.status) && !isSkippedStatus(task.status));
}

/**
 * Frozen-gates kill-switch (toggle-plugin half owned by this package).
 * Default on: frozen acceptance (baseline / test_map / red_proof /
 * freeze_sha) blocks done. Set STELOW_FROZEN_GATES to 0/off/false/no to
 * roll the rollout back without a deploy — done and verify then behave as
 * before the freeze existed. The env object is injected so the predicate
 * stays unit-testable; callers pass process.env.
 */
export function frozenGatesEnabled(env: Record<string, string | undefined> = process.env): boolean {
  const raw = env?.STELOW_FROZEN_GATES;
  if (raw === undefined) return true;
  return !["0", "off", "false", "no"].includes(String(raw).trim().toLowerCase());
}

/**
 * Admission + claim, before the helper can move anything. A refused batch
 * never reaches the transition, so no partial dispatch can happen.
 */
export function scopeStartGate(
  db: ScopeBatchDb,
  args: { cardId: string; scopeId: string; workspacePath: string; scopes: BatchScope[] },
): { ok: true; coordinated: boolean; stolen: BatchClaimSteal[] }
  | { ok: false; code: string; reason: string; conflicts?: unknown; undeclared?: string[] } {
  const batches = batchIdsForCard(db, args.cardId);
  if (batches.length === 0) return { ok: true, coordinated: false, stolen: [] };
  const batchId = batches[0]!;
  const starting = args.scopes.find((scope) => scopeIdOf(scope) === args.scopeId);
  const siblings = args.scopes.filter((scope) => {
    const id = scopeIdOf(scope);
    return id && id !== args.scopeId && scope?.status === "in-progress";
  });
  const admission = admitScopeBatchRun(starting ? [...siblings, starting] : siblings);
  if (!admission.admitted) {
    if (admission.code === "PARTITION_UNDECLARED") {
      return {
        ok: false,
        code: "PARTITION_UNDECLARED",
        reason: `scope ${args.scopeId} or a sibling declared no target files, so the batch cannot prove it is disjoint; it refuses before any spawn.`,
        undeclared: admission.undeclared,
      };
    }
    return {
      ok: false,
      code: "PARTITION_OVERLAP",
      reason: `scope ${args.scopeId} overlaps an in-progress sibling; the batch refuses before any spawn.`,
      conflicts: admission.overlaps,
    };
  }
  const files = starting ? batchScopeFiles(starting) : [];
  if (files.length === 0) return { ok: true, coordinated: true, stolen: [] };
  const claimed = claimScopeBatchRun(db, {
    cardId: args.cardId,
    batchId,
    workspacePath: args.workspacePath,
    scopes: [{ scopeId: args.scopeId, files }],
  });
  if (!claimed.ok) {
    return {
      ok: false,
      code: "SCOPE_BATCH_CONFLICT",
      reason: `scope ${args.scopeId} cannot claim its files; park it and work an independent scope.`,
      conflicts: claimed.conflicts,
    };
  }
  return { ok: true, coordinated: true, stolen: claimed.stolen };
}

/**
 * Pre-write proof + release. The scope must still hold live batch claims
 * covering its target files, and its own claims release exactly once with
 * waiter notify; the other scopes' claims are never touched.
 */
export function scopeDoneGate(
  db: ScopeBatchDb,
  args: { cardId: string; scopeId: string; workspacePath: string; targetFiles?: string[] },
): { ok: true; coordinated: boolean; released?: number }
  | { ok: false; code: string; reason: string } {
  const batches = batchIdsForCard(db, args.cardId);
  if (batches.length === 0) return { ok: true, coordinated: false };
  const batchId = batches[0]!;
  const tag = `${batchId}::${args.scopeId}`;
  let live: Array<{ file_path: string }> = [];
  try {
    live = db.prepare(
      "SELECT file_path FROM card_claims WHERE card_id = ? AND scope = ?",
    ).all(args.cardId, tag) as Array<{ file_path: string }>;
  } catch {
    return { ok: true, coordinated: true, released: 0 };
  }
  const held = live.map((row) => ({ scopeId: tag, file: row.file_path, checkout: args.workspacePath }));
  for (const file of args.targetFiles ?? []) {
    try {
      guardScopeBatchWrite({ scopeId: tag, file, checkout: args.workspacePath }, held);
    } catch {
      return {
        ok: false,
        code: "CLAIM_REQUIRED",
        reason: `scope ${args.scopeId} no longer holds a live claim on ${file}; re-acquire before completing.`,
      };
    }
  }
  const done = finishScopeBatchRun(db, { batchId, scopeId: args.scopeId, cardId: args.cardId, outcome: "succeeded" });
  return { ok: true, coordinated: true, released: done.released.length };
}
