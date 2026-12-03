/**
 * Fixtures and waits shared by the two release-chip test files.
 *
 * Split out when the single file crossed the repository's 400-line budget after
 * the UI audit added three gates. The seam is real: one file owns what the CHIP
 * says, the other owns what the DRAWER does, and both need the same fake rpc,
 * the same entry shape and the same settled-wait.
 */
import assert from "node:assert/strict";
import { screen } from "@testing-library/react";

/** What the drawer says for a project whose releases it could not show. */
export const STATE_LABEL = {
  "no-repo": "Not a repository",
  "no-tags": "No release tags yet",
  "no-record": "No versioned releases",
  "path-missing": "Project path is missing",
  unreadable: "Could not read this project's releases",
};

/** The sentence the drawer uses when there is no project at all to report on. */
export const NO_PROJECTS = "No project on this host has a release record to read.";

export function row(version, day, takeaway = null) {
  return { version, day, documented: takeaway !== null, takeaway };
}

export function entry(projectId, name, state, releases = []) {
  return {
    projectId,
    name,
    state,
    newest: releases[0] ?? null,
    releases,
    undocumentedCount: releases.filter((release) => !release.documented).length,
    notesAhead: false,
  };
}

/** A fake rpc that records what the chip asked for and resolves the entries. */
export function rpcOf(entries) {
  const calls = [];
  return {
    calls,
    call: async (method, input) => {
      calls.push({ method, input });
      return { entries };
    },
  };
}

/** The chip label without the trailing glyph, ready to be read as a sentence. */
export function labelOf(button) {
  return (button.textContent ?? "").replace(/›$/, "").trim();
}

export function absenceSentenceOf(button) {
  return labelOf(button).replace(/^Releases · /, "").trim();
}

/**
 * A bounded wait that fails with the given message.
 *
 * Deliberately not `waitFor(() => assert...)`: an assertion thrown inside
 * testing-library's act wrapper on the FAILING path never settles here, so a
 * broken Escape would hang the suite until CI kills it instead of reporting a
 * failure. This polls in plain timers and calls `assert.fail` when the deadline
 * passes, which is a normal red.
 */
export async function until(check, message, timeoutMs = 1_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (check()) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  assert.fail(message);
}

/**
 * The chip once its first read has landed.
 *
 * `Releases · reading` is a real, brief state: the button exists before the rpc
 * answers, so a label assertion taken the moment the button is found would read
 * the loading text instead of the release.
 */
export async function settledChip() {
  const chip = await screen.findByRole("button", { name: /Releases/ });
  await until(() => !/reading/i.test(labelOf(chip)), "the chip label settles once the first read lands");
  return chip;
}
