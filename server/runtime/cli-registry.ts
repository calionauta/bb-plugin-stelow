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
  command("status", "Show Stelow cards and workspaces", "bb stelow status [--project <proj_id>] [--json]"),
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
  command("done", "Complete a card (verified in code)", "bb stelow done [--card <card_id>]"),
  command("playbook", "Print this card's workspace and guidance paths", "bb stelow playbook [--card <card_id>]"),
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
