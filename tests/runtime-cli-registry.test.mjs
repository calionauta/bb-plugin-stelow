import assert from "node:assert/strict";
import test from "node:test";
import { cliHelpResult, cliUnknownResult, stelowCliCommands } from "../server/runtime/cli-registry.ts";

test("CLI registry keeps unique command names and help wired to the same catalog", () => {
  const names = stelowCliCommands.map((entry) => entry.name);
  assert.equal(new Set(names).size, names.length, "duplicate CLI names make help ambiguous");
  assert.ok(names.includes("status"));
  assert.ok(names.includes("verify"));
  assert.ok(names.includes("done"));
  assert.ok(names.includes("help"));

  const result = cliHelpResult(["help", "verify"]);
  assert.equal(result.exitCode, 0);
  assert.match(result.stdout, /bb stelow verify/);
});

test("unknown CLI commands and help share suggestion and usage behavior", () => {
  const help = cliHelpResult(["help", "verif"]);
  const command = cliUnknownResult(["verif"]);

  assert.equal(help.exitCode, 2);
  assert.deepEqual(help, command, "help and dispatch cannot drift into different refusal behavior");
  assert.match(command.stderr, /Unknown command "verif"/);
  assert.match(command.stderr, /Did you mean "verify"\?/);
  assert.match(command.stderr, /\|help$/);
});
