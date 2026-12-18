import { join } from "node:path";
import { resolveArtifactPath } from "../../../lib/artifact-manifest.mjs";
import { contractForExplore } from "../../../lib/artifact-contracts.mjs";
import { exploreArtifactFile } from "../../../lib/research-artifacts.mjs";
import {
  exploreVerifyReport,
  exploreVerifyText,
  researchVerifyReport,
  researchVerifyText,
} from "../../../lib/research-artifacts.mjs";
import { researchStrategyById } from "../../../lib/research-strategies.mjs";
import { techniqueById } from "../../../lib/technique-catalog.mjs";
import { refuse, type CliResult, type Refusal } from "./cli-contract.js";
import type { CliDeps } from "./cli-deps.js";
import type { ResearchReadiness } from "../research-artifacts.js";
import type { WorkerCard } from "../../workers-types.js";

export type ReviewSubject = {
  artifactText: string;
  contractLabel: string;
  evidence: "verified" | "hypothesis-only";
  fingerprint: string | null;
  /** The resolved depth contract, when there is one. The reviewer's excerpt is
   * chosen from the headings this names, so a long document's required sections
   * survive the cost cap (lib/review-excerpt.mjs). Null for subjects with no
   * contract — research deliverables — where the head slice is used and said so. */
  contract: unknown;
};


/** The card deliverable for research and explore: the primary round plus the
 * index, or the stage artifact. Both read through the same deterministic
 * verify the sync gate uses, so a non-PASS card never spends review budget. */
export async function deliverableSubject(
  deps: CliDeps,
  card: WorkerCard,
): Promise<ReviewSubject | Refusal> {
  if (card.kind === "research") return researchSubject(deps, card);
  const artifact = await deps.researchArtifacts
    .exploreArtifact(card)
    .catch(() => ({
      ready: false as const,
      fingerprint: null as string | null,
      failures: [] as string[],
    }));
  if (!artifact.ready) {
    const report = exploreVerifyReport(
      card.id,
      card.explore_stage,
      artifact.ready,
      artifact.failures,
    );
    return refuse(verifyRefusal(exploreVerifyText(report)));
  }
  const techniqueLabel =
    techniqueById(card.explore_stage ?? "")?.label ??
    card.explore_stage ??
    "explore";
  const stateDir = await exploreStateDir(deps, card);
  const content = stateDir
    ? await deps.bb.sdk.files
        .read({
          path: join(stateDir, exploreArtifactFile(card.explore_stage ?? "")),
        })
        .then((file) => file.content)
        .catch(() => null)
    : null;
  return {
    artifactText: typeof content === "string" ? content : "",
    contractLabel: `${techniqueLabel} stage deliverable`,
    evidence: "verified",
    fingerprint: artifact.fingerprint,
    contract: contractForExplore(card.explore_stage ?? ""),
  };
}

/**
 * A research card's deliverable: its index plus the newest round.
 *
 * Split out of `deliverableSubject` when the explore branch and this one
 * together crossed the function budget. There is no depth contract for a
 * research round — the readiness check is the deterministic gate instead — so
 * `contract` is explicitly null and the reviewer gets the head slice, reported
 * as such rather than as a contract-aware excerpt.
 */
async function researchSubject(deps: CliDeps, card: WorkerCard): Promise<ReviewSubject | Refusal> {
  const readiness = await deps.researchArtifacts
    .researchReadiness(card)
    .catch(() => null);
  if (!readiness)
    return refuse({ exitCode: 1, stderr: "Unable to read card state — retry review." });
  if (!readiness.ready || readiness.invalid.length > 0)
    return refuse(researchVerifyRefusal(deps, card, readiness));
  const history = deps.strategyRounds(card);
  const latest = history[history.length - 1];
  const strategyLabel =
    researchStrategyById(latest?.id ?? "")?.label ?? latest?.id ?? "research";
  const workspace = await deps.cardWorkspace(card);
  const index = await deps.readResearchIndex(card).catch(() => null);
  const indexText = index && index.ok === true ? index.content : "";
  const primary =
    workspace?.path && latest?.file
      ? await deps.bb.sdk.files
          .read({ path: resolveArtifactPath(workspace.path, latest.file) ?? "" })
          .then((file) => file.content)
          .catch(() => null)
      : null;
  return {
    artifactText: `Research index:\n${typeof indexText === "string" ? indexText : ""}\n\nPrimary round:\n${typeof primary === "string" ? primary : ""}`,
    contractLabel: `${strategyLabel} primary round`,
    evidence: readiness.evidence,
    fingerprint: readiness.fingerprint,
    contract: null,
  };
}

function researchVerifyRefusal(
  deps: CliDeps,
  card: WorkerCard,
  readiness: ResearchReadiness,
): CliResult {
  const report = researchVerifyReport(
    card.id,
    deps.strategyRounds(card).length,
    readiness.ready || readiness.invalid.length > 0,
    readiness.invalid,
    readiness.evidence,
  );
  return verifyRefusal(researchVerifyText(report));
}

function verifyRefusal(textOut: { stdout?: string; stderr?: string }): CliResult {
  return {
    exitCode: 1,
    stderr: `Review refused: deterministic verify fails — fix first, then review \
(review budget is never spent on thin files).\n${
      textOut.stderr ?? textOut.stdout ?? ""
    }`,
  };
}

async function exploreStateDir(
  deps: CliDeps,
  card: WorkerCard,
): Promise<string | null> {
  const workspace = await deps.cardWorkspace(card);
  if (!card.dir_hash || !workspace?.path) return null;
  return deps
    .workflowStateDir(workspace.path, card.id, card.dir_hash)
    .catch(() => null);
}
