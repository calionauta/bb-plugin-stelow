import { cliHelpText, cliUsageLine, nearestCommand } from "../../lib/cli-suggest.mjs";

export type CliCommand = {
  name: string;
  summary: string;
  usage: string;
};

const command = (name: string, summary: string, ...usage: string[]): CliCommand => ({
  name,
  summary,
  usage: usage.join(" "),
});

export const stelowCliCommands: CliCommand[] = [
  command("status", "Show Stelow workflows", "bb stelow status [--project <proj_id>] [--json]"),
  command(
    "ask",
    "Ask blocking structured questions",
    "bb stelow ask --thread <thr_id> --question <text> [--multiple] --option <label>",
    "[--desc <text>] [--preview <text>] [--artifact <path>]...",
    "(repeat --question groups to ask several at once; write all content in English)",
  ),
  command(
    "answer",
    "Answer a card's pending questions programmatically (same rules as answering on the card)",
    "bb stelow answer --card <card_id> --question <question_id> --answer <text>",
    "[--question <question_id> --answer <text>]... [--json]",
    "(repeat pairs; every open question must be answered in one call)",
  ),
  command(
    "seed",
    "Seed state.md, transitions.md, stelow.json",
    "bb stelow seed --project <proj_id> --name <name>",
    "--intent <new-product|feature|bugfix|refactor|investigate>",
  ),
  command("advance", "Advance to the next Stelow stage", "bb stelow advance [--project <proj_id>] [--dry-run] [--json] <stage>"),
  command("next", "Print the next stage the workflow allows (read-only)", "bb stelow next [--json] [--project <proj_id>]"),
  command(
    "audit-trail",
    "Build, check or print the portable audit trail (read-only unless build)",
    "bb stelow audit-trail build|check|path [--strict] [--json] [--project <proj_id>]",
  ),
  command(
    "check",
    "Check a breadboard map against the interface rule (read-only)",
    "bb stelow check breadboard <map.json> [--json] [--strict] [--project <proj_id>]",
  ),
  command(
    "decide",
    "Record a decided selection, or open a challenge against a receipt",
    "bb stelow decide --selected <option> [--rejected a,b] [--scopes s1,s2]",
    "[--reason <text>] [--supersedes r-old] [--challenge ch-id] [--card <id>]",
    "| bb stelow decide --open-challenge --against <receipt> --reason <text>",
  ),
  command("done", "Commit workflow completion (verified in code)", "bb stelow done [--card <card_id>]"),
  command("playbook", "Print this card's exact state and playbook paths", "bb stelow playbook [--card <card_id>]"),
  command("doctor", "Detect workflow drift (intent, state vs transitions)", "bb stelow doctor [--project <proj_id>] [--json]"),
  command("schema", "Show machine-readable subcommand contracts", "bb stelow schema [command]"),
  command(
    "sync-scopes",
    "Parse spec-tech scopes into tracking (idempotent)",
    "bb stelow sync-scopes [--project <proj_id>] [--name <workflow>] [--json]",
  ),
  command(
    "scope",
    "Validated scope transitions (single writer)",
    "bb stelow scope <start|done|seed-tasks> --scope <id>",
    "[--project <proj_id>] [--name <workflow>] [--iteration <n>] [--actual-files <a,b>]",
    "[--tasks <json>] [--start-sha <sha>] [--json]",
  ),
  command(
    "lock",
    "File-reservation locks for parallel scopes",
    "bb stelow lock <acquire|release|check> [--project <proj_id>] --scope <id>",
    "[--file <f>...] [--ttl N] [--json]",
  ),
  command("config", "Read workflow config from tracking", "bb stelow config get <field> [default] [--project <proj_id>]"),
  command(
    "fan-out",
    "Fan out index opportunities into research cards",
    "bb stelow fan-out --opportunity <id> [--opportunity ...] [--card <card_id>] [--project <proj_id>]",
  ),
  command("verify", "Verify a research or explore card's artifacts", "bb stelow verify [--card <card_id>] [--json]"),
  command(
    "log",
    "What the plugin recorded doing: RPCs, CLI verbs, decisions and effects (read-only)",
    "bb stelow log [--json] [--card <card_id>] [--kind <kind>] [--cause <code>]",
    "[--outcome <o>] [--layer <l>] [--since 6h|7d|6w] [--limit <n>] [--replay]",
  ),
  command(
    "draft",
    "Disposable Tier G draft burst on the generation preset (text-in/text-out)",
    "bb stelow draft --prompt <brief> [--json] [--card <card_id>]",
  ),
  command(
    "review",
    "Independent artifact review by the designated reviewer preset (opt-in, read-only)",
    "bb stelow review [--card <card_id>] [--artifact <path>]",
  ),
  command("preset", "Manage agent presets", "bb stelow preset list|add|remove|assign"),
  command("help", "Show help for a subcommand", "bb stelow help [command]"),
];

export function cliUnknownResult(argv: string[]) {
  const requested = argv[0];
  const suggestion = requested
    ? nearestCommand(requested, stelowCliCommands.map((entry) => entry.name))
    : null;
  const stderr = `Unknown command "${requested ?? ""}".${suggestion ? ` Did you mean "${suggestion}"?` : ""}\n${cliUsageLine(stelowCliCommands)}`;
  return { exitCode: 2, stderr };
}

export function cliHelpResult(argv: string[]) {
  const text = cliHelpText(stelowCliCommands, argv[1]);
  return text === null ? cliUnknownResult(argv.slice(1)) : { exitCode: 0, stdout: text };
}
