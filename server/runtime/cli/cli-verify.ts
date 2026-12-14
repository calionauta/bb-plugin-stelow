import {
  exploreVerifyReport,
  exploreVerifyText,
  researchVerifyReport,
  researchVerifyText,
} from "../../../lib/research-artifacts.mjs";
import {
  noCardInContext,
  scanCardId,
  unknownCard,
  type CliCommandFn,
  type CliResult,
} from "./cli-contract.js";
import type { CliDeps } from "./cli-deps.js";
import type { WorkerCard } from "../../workers-types.js";

const USAGE = "Usage: bb stelow verify [--card <card_id>] [--json]";

/** Deterministic worker self-check: the same predicates the sync gate
 * enforces (lib/research-artifacts), runnable BEFORE finishing so a worker
 * fixes its own artifacts instead of the inbox flagging them after. Prompts
 * require this; the sync stays the backstop. */
export function createVerifyCommand(deps: CliDeps): CliCommandFn {
  return async (argv, ctx) => {
    if (argv[0] !== "verify") return null;
    const scanned = scanCardId(argv.slice(1), ctx, deps.getCardByWorkerThread, {
      usage: USAGE,
      boolean: ["--json"],
    });
    if (scanned.result) return scanned.result;
    if (!scanned.cardId) return noCardInContext();
    const card = deps.getCard(scanned.cardId);
    if (!card) return unknownCard(scanned.cardId);
    return verifyArtifact(deps, card, Boolean(scanned.flags.json));
  };
}

/** Research and explore verify their own deliverable through the pure
 * predicates the sync gate uses. */
async function verifyArtifact(
  deps: CliDeps,
  card: WorkerCard,
  json: boolean,
): Promise<CliResult> {
  if (card.kind === "research") return verifyResearch(deps, card, json);
  const artifact = await deps.researchArtifacts
    .exploreArtifact(card)
    .catch(() => ({
      ready: false as const,
      fingerprint: null as string | null,
      failures: [] as string[],
    }));
  const report = exploreVerifyReport(
    card.id,
    card.explore_stage,
    artifact.ready,
    artifact.failures,
  );
  if (json)
    return {
      exitCode: report.pass ? 0 : 1,
      stdout: JSON.stringify(report, null, 2),
    };
  return verifyText(exploreVerifyText(report));
}

async function verifyResearch(
  deps: CliDeps,
  card: WorkerCard,
  json: boolean,
): Promise<CliResult> {
  const readiness = await deps.researchArtifacts
    .researchReadiness(card)
    .catch(() => null);
  if (!readiness)
    return { exitCode: 1, stderr: "Unable to read card state — retry verify." };
  const report = researchVerifyReport(
    card.id,
    deps.strategyRounds(card).length,
    readiness.ready || readiness.invalid.length > 0,
    readiness.invalid,
    readiness.evidence,
  );
  if (json)
    return {
      exitCode: report.pass ? 0 : 1,
      stdout: JSON.stringify(report, null, 2),
    };
  return verifyText(researchVerifyText(report));
}

function verifyText(text: {
  exitCode: number;
  stdout?: string;
  stderr?: string;
}): CliResult {
  return {
    exitCode: text.exitCode,
    ...(text.stdout ? { stdout: text.stdout } : {}),
    ...(text.stderr ? { stderr: text.stderr } : {}),
  };
}
