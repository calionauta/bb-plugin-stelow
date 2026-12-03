/**
 * The shared rig for the Settled decisions section: the host stub, the fixtures
 * and the queries, so the behaviour file and the panel-contract file render the
 * same section the same way.
 *
 * Two rules live here, and both are load-bearing:
 *
 *  - `@get-bb/plugin-sdk/app` snapshots `useRpc` off
 *    `globalThis.__bbPluginRuntime` at import time, so the stub is installed at
 *    the top of this module and the component is imported AFTER it, dynamically.
 *    A static import anywhere up the chain would evaluate the SDK unstubbed.
 *  - `useRpc` returns ONE stable object. The component's mount effect depends on
 *    that identity, so a fresh handle per render would re-read forever — a fake
 *    that leaks its own bug into the section under test.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement as h } from "react";
import { act, fireEvent, render } from "@testing-library/react";
import { codeOf } from "./source-code.mjs";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** A file's raw text, for artefacts that are prose (FEATURES.md). */
export const readRaw = (relative) => readFileSync(join(repoRoot, relative), "utf8");

/** A source file with its comments stripped, for code-only pins. */
export const codeSource = (relative) => codeOf(readRaw(relative));

/* ------------------------------------------------------------- the host --- */

export let currentRead = null;
export const calls = [];

const rpc = {
  call: async (name, input) => {
    calls.push({ name, input });
    if (name !== "settledDecisions") throw new Error(`unexpected rpc from this section: ${name}`);
    if (currentRead instanceof Error) throw currentRead;
    return currentRead;
  },
};

globalThis.__bbPluginRuntime = {
  ...globalThis.__bbPluginRuntime,
  pluginSdkApp: { useRpc: () => rpc },
};

export const { SettledDecisionsSection } = await import("../../components/detail/settled-decisions-section.tsx");
export const { SECTION_SURFACE } = await import("../../components/disclosure.tsx");

/** Point the next read at a new payload (the reopen test commits in between). */
export function setRead(value) {
  currentRead = value;
}

/** Between tests: no remembered payload, no call history. */
export function resetHarness() {
  currentRead = null;
  calls.length = 0;
}

/* ------------------------------------------------------------- fixtures --- */

export const HEAD = "5f4d0c1a2b3e4f5061728394a5b6c7d8e9f0a1b2";
export const RECORDED_HEAD = "0a1b2c3d4e5f60718293a4b5c6d7e8f9a0b1c2d3";
export const sha = (value) => value.slice(0, 12);

export const newest = {
  id: "panel-reads-committed-records",
  title: "The panel reads only committed settled decisions",
  author: "deploy",
  date: "2026-10-28",
  path: "docs/settled/panel-reads-committed-records.md",
  head: HEAD,
  supersedes: [],
};

export const older = {
  id: "settled-section-starts-closed",
  title: "The settled section starts closed",
  author: "ana",
  date: "2026-10-20",
  path: "docs/settled/settled-section-starts-closed.md",
  head: HEAD,
  supersedes: [],
};

/** In the project's corpus, not in force. Exactly what a reader must not see. */
export const retired = {
  id: "queue-drained-nightly",
  title: "The queue is drained every night at midnight",
  author: "retired-author-bot",
  date: "2026-09-01",
  path: "docs/settled/queue-drained-nightly.md",
  head: HEAD,
  supersedes: [],
};

export const refusal = {
  kind: "corpus",
  files: ["docs/settled/a.md", "docs/settled/b.md"],
  field: "id",
  value: "dec_7",
  reason: 'more than one committed record declares the id "dec_7" and their fields disagree',
  door: "delete or rename the copy that is not the decision, then commit the change",
};

export const empty = (retired = 0) => ({ state: "empty", head: HEAD, recordedHead: HEAD, retired });

export const populated = (records, overrides = {}) => ({
  state: "populated",
  head: HEAD,
  recordedHead: HEAD,
  records,
  refusals: [],
  remaining: 0,
  retired: 0,
  ...overrides,
});

export const refused = (refusals, retired = 0) => ({ state: "refused", head: HEAD, recordedHead: HEAD, refusals, retired });

export const unreadable = (cause) => ({ state: "unreadable", cause, head: null, recordedHead: null });

/* -------------------------------------------------------------- queries --- */

export const details = () => document.querySelector("details");
export const summaryEl = () => document.querySelector("details > summary");
export const summaryText = () => summaryEl()?.textContent ?? "";
export const parsedText = () => document.body.textContent ?? "";
export const textOf = (element) => element?.textContent ?? "";

export async function mount(readValue, cardId = "card_settled_1") {
  currentRead = readValue;
  render(h(SettledDecisionsSection, { cardId }));
  // The mount effect awaits one RPC; flush that microtask inside act.
  await act(async () => {});
}

export async function clickSummary() {
  const summary = summaryEl();
  if (!summary) throw new Error("the section renders no <summary> to open");
  await act(async () => { fireEvent.click(summary); });
}
