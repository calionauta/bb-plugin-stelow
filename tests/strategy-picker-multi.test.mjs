import assert from "node:assert/strict";
import test from "node:test";
import { createElement as h } from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { setStubRpcHandler } from "./helpers/plugin-sdk-app-stub.mjs";
import { TrackPanelDialogs, RESEARCH_DIALOGS_CONFIG } from "../components/panels/track-panel-dialogs.tsx";

// The ordered multi pick, rendered through the real dialog chain. These are the
// assertions the cap would otherwise be: a state-only cap is invisible, and a
// fourth card that silently ignores a click is the failure the spec forbids.

const CATALOG = [
  { id: "pricing", label: "Pricing", emoji: "💸", blurb: "Exchange bases and controls.", keywords: ["price"] },
  { id: "ads", label: "Advertising", emoji: "📣", blurb: "Paid channels.", keywords: ["ads"] },
  { id: "promotions", label: "Promotions", emoji: "🎁", blurb: "Discounts and trials.", keywords: ["promo"] },
  { id: "jobs", label: "Jobs to be done", emoji: "🎯", blurb: "Job map.", keywords: ["jobs"] },
  { id: "market", label: "Market analysis", emoji: "🔭", blurb: "Landscape.", keywords: ["market"] },
];

function renderDialog() {
  render(h(TrackPanelDialogs, {
    active: true,
    projectId: "project_1",
    data: {
      projects: [{ id: "project_1", name: "One" }],
      catalog: CATALOG,
      presets: [{ id: "band-preset", name: "Band preset" }],
    },
    preset: { preset: { id: "band-preset", name: "Band preset" }, hasBandPreset: true },
    rpc: { call: async () => ({ picks: [], source: "rules", reason: "none" }) },
    createOpen: true,
    presetsOpen: false,
    onCreateOpenChange: () => {},
    onPresetsOpenChange: () => {},
    onOpenPresets: () => {},
    bucketGallery: { openBucketGallery: () => {}, bucketGallery: null },
    onChanged: async () => {},
    renderOnboarding: () => null,
    renderPresetManager: () => null,
    config: RESEARCH_DIALOGS_CONFIG,
  }));
}

function picker() {
  return within(screen.getByRole("group", { name: "Research strategy" }));
}

// The suggestion button reads the dialog's OWN composer. The host mounts that
// composer with no plugin binding, so a test that only stubs the ambient draft
// cannot tell "disabled because empty" from "disabled forever" — the failure
// this file exists to rule out.
function typeDraft(text) {
  const editor = screen.getByTestId("host-composer-editor");
  editor.textContent = text;
  fireEvent.input(editor);
}

test("research creation offers ordered checkboxes, and the cap disables the rest with its reason", () => {
  renderDialog();
  const list = picker();
  assert.equal(list.getAllByRole("checkbox").length, CATALOG.length, "every strategy is offered");
  assert.equal(screen.getByText("Plan 0 of 3").textContent, "Plan 0 of 3", "the plan starts empty");

  for (const label of ["Pricing", "Advertising", "Promotions"]) {
    fireEvent.click(list.getByRole("checkbox", { name: new RegExp(`^${label}`) }));
  }
  assert.equal(screen.getByText("Plan 3 of 3").textContent, "Plan 3 of 3", "the strip counts the picks");
  // The rank is announced, not only painted: the chip is decorative until the
  // checkbox carries the order in its accessible name.
  assert.ok(
    list.getByRole("checkbox", { name: /Pricing, 1 in the plan/ }),
    "the first pick announces its rank",
  );
  // The fourth card is disabled AND says why — a dimmed row with no reason is
  // the failure this asserts against.
  const fourth = list.getByRole("checkbox", { name: /Jobs to be done/ });
  assert.equal(fourth.disabled, true, "the cap disables an unpicked strategy");
  assert.ok(
    list.queryAllByText(/cap reached — remove one to swap/).length >= 1,
    "the disabled row states the cap instead of silently ignoring the click",
  );
  cleanup();
});

test("removing a pick frees the cap and keeps the order of the rest", () => {
  renderDialog();
  const list = picker();
  for (const label of ["Pricing", "Advertising", "Promotions"]) {
    fireEvent.click(list.getByRole("checkbox", { name: new RegExp(`^${label}`) }));
  }
  fireEvent.click(screen.getByRole("button", { name: /Remove Advertising from the plan/ }));
  assert.equal(screen.getByText("Plan 2 of 3").textContent, "Plan 2 of 3", "the strip follows the removal");
  assert.ok(
    list.getByRole("checkbox", { name: /Promotions, 2 in the plan/ }),
    "the remaining picks close the gap in order",
  );
  assert.equal(
    list.getByRole("checkbox", { name: /Jobs to be done/ }).disabled,
    false,
    "a freed slot is pickable again",
  );
  cleanup();
});

test("the suggestion is disabled, with the reason on screen, until there is a draft", () => {
  renderDialog();
  const suggest = screen.getByRole("button", { name: /Let Stelow choose/ });
  assert.equal(suggest.disabled, true, "an empty draft cannot be judged");
  assert.ok(
    screen.queryByText(/Write what you want to research first/),
    "the disabled button says what is missing",
  );
  cleanup();
});

test("typing in the dialog's composer is what enables the suggestion", () => {
  renderDialog();
  typeDraft("Which pricing model fits a two-person team?");
  assert.equal(
    screen.getByRole("button", { name: /Let Stelow choose/ }).disabled,
    false,
    "the draft the button reads is the one rendered inside this dialog",
  );
  cleanup();
});

test("a suggestion replaces the picks in rank order and names the path that answered", async () => {
  setStubRpcHandler(async (name) => (name === "suggestResearchStrategies"
    ? { picks: [{ id: "pricing" }, { id: "ads" }], source: "api" }
    : {}));
  renderDialog();
  fireEvent.click(picker().getByRole("checkbox", { name: "Promotions" }));
  typeDraft("Which pricing model fits a two-person team?");
  fireEvent.click(screen.getByRole("button", { name: /Let Stelow choose/ }));
  assert.ok(
    await screen.findByText(/Stelow picked 2 — edit any of them/),
    "the result line says which path answered",
  );
  assert.equal(screen.getByText("Plan 2 of 3").textContent, "Plan 2 of 3", "the suggestion replaces the picks, never merges");
  assert.ok(picker().getByRole("checkbox", { name: "Pricing, 1 in the plan" }), "rank order comes from the suggestion");
  assert.ok(picker().getByRole("checkbox", { name: "Advertising, 2 in the plan" }), "the second pick keeps its order");
  assert.equal(
    picker().queryByRole("checkbox", { name: /Promotions, / }),
    null,
    "the manual pick the suggestion replaced is gone",
  );
  cleanup();
  setStubRpcHandler(null);
});
