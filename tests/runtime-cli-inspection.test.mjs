import assert from "node:assert/strict";
import test from "node:test";
import { createInspectionCommand } from "../server/runtime/cli-inspection.ts";

const card = {
  id: "card-1",
  kind: "research",
  status: "in-progress",
  dir_hash: "hash-1",
  research_strategy: "jtbd",
  explore_stage: null,
};

function deps(overrides = {}) {
  return {
    skillsDir: "/plugin/skills",
    errors: { archived: "archived", workspace: "workspace unavailable" },
    getCard: (id) => (id === "card-1" ? card : undefined),
    getCardForThread: (threadId) => (threadId === "thr_1" ? card : undefined),
    cardWorkspace: async () => ({ path: "/workspace" }),
    listCards: async () => [{ id: "card-1", name: "card one", displayName: "Card one", status: "in-progress", kind: "research" }],
    workflowStateDir: async () => "/workspace/.stelow/card-1",
    researchStrategySkill: () => null,
    exploreTechnique: () => null,
    ...overrides,
  };
}

test("status lists cards as rows or JSON", async () => {
  const run = createInspectionCommand(deps());
  const text = await run(["status"], {});
  assert.equal(text.exitCode, 0);
  assert.match(text.stdout, /Card one\tresearch\tin-progress\tcard-1/);
  const json = await run(["status", "--json"], {});
  assert.equal(json.exitCode, 0);
  assert.equal(JSON.parse(json.stdout).cards[0].id, "card-1");
});

test("playbook renders for an owning card and refuses unknown or archived cards", async () => {
  const run = createInspectionCommand(deps());
  const playbook = await run(["playbook", "--card", "card-1"], {});
  assert.equal(playbook.exitCode, 0);
  assert.match(playbook.stdout, /state\.md/);
  assert.equal((await run(["playbook", "--card", "missing"], {})).exitCode, 2);
  const archived = createInspectionCommand(deps({ getCard: () => ({ ...card, status: "archived" }) }));
  assert.equal((await archived(["playbook", "--card", "card-1"], {})).exitCode, 1);
});

test("unrelated commands pass through", async () => {
  const run = createInspectionCommand(deps());
  assert.equal(await run(["ask"], {}), null);
});
