import { cliUnknownResult } from "../cli-registry.js";
import { createAnswerCommand, type AnswerDoors } from "./cli-answer.js";
import { createAskCommand } from "./cli-ask.js";
import { createDecideCommand } from "./cli-decide.js";
import { createDelegatedCommands } from "./cli-draft.js";
import { createDoneCommand } from "./cli-done.js";
import { createFanOutCommand } from "./cli-fan-out.js";
import { createHelperPassthroughCommands } from "./cli-helper-passthrough.js";
import { createLogCommand } from "./cli-log.js";
import { createReviewCommand } from "./cli-review.js";
import { createSeedCommand } from "./cli-seed.js";
import { createVerifyCommand } from "./cli-verify.js";
import type { CliCommandFn, CliResult, CliRunContext } from "./cli-contract.js";
import type { CliDeps } from "./cli-deps.js";

/** The command table, in the order the verbs are decided. Families that share
 * a lifecycle are declared once and flattened, so a verb has exactly one owner
 * and adding a family is one line. */
function commandTable(deps: CliDeps, doors: AnswerDoors): CliCommandFn[] {
  return [
    createAskCommand(deps),
    createAnswerCommand(deps, doors),
    createSeedCommand(deps),
    createLogCommand(deps),
    createDoneCommand(deps),
    ...createHelperPassthroughCommands(deps),
    createFanOutCommand(deps),
    createVerifyCommand(deps),
    createReviewCommand(deps),
    createDecideCommand(deps),
    ...createDelegatedCommands(deps),
  ];
}

/** `bb stelow <verb>`: inspection first (status/playbook/doctor), then the
 * command families in table order, then the shared unknown-command
 * suggestion. A family returns null for verbs it does not own, so exactly one
 * family answers any verb. */
export function createStelowCliRun(deps: CliDeps, doors: AnswerDoors) {
  const commands = commandTable(deps, doors);
  return async function runCliCommand(
    argv: string[],
    ctx: CliRunContext,
  ): Promise<CliResult> {
    const inspection = await deps.runInspection(argv, ctx);
    if (inspection) return inspection;
    for (const command of commands) {
      const result = await command(argv, ctx);
      if (result) return result;
    }
    return cliUnknownResult(argv);
  };
}
