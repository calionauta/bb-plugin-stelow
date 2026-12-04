import assert from "node:assert/strict";
import {
  loadComponent,
  renderTree,
  treeText,
  walk,
} from "./helpers/render-component.mjs";
import { canApplyPresetSelection, presetProviderGroups } from "../lib/preset-selection.mjs";

// card_ia2fet0x: "it shows a list of providers and models. I did not see the
// presets I registered... they should be easy to see as the first options, and
// only if I click Custom should I see providers and models."
//
// Two claims, and only the first was true. Saved presets came THIRD, below a
// Custom row that already carried a provider+model picker, and the whole
// provider catalog followed. On a phone the list scrolls at 16rem, so "third"
// and "not there" look the same — which is why the report hedged ("maybe I did
// not find them").
//
// Rendered and ordered, not grepped: the same strings are present before and
// after the fix, and only their ORDER and their presence-under-Custom differ.
const normalize = (text) => text.replace(/\s+/g, " ").trim();

// treeText keeps only string children, so a node's numeric text is invisible to
// it; no assertion here rests on a number, and the picker is a sentinel string.

const catalog = {
  providers: [{ id: "pi", displayName: "Pi", modelsAvailable: true }],
  models: [
    { providerId: "pi", model: "pi/one", displayName: "Pi One" },
    { providerId: "pi", model: "pi/two", displayName: "Pi Two" },
  ],
};

const boardDefault = {
  id: "p-default",
  name: "Board Primary",
  providerId: "pi",
  modelId: "pi/one",
  reasoningLevel: "medium",
  permissionMode: "full",
  environmentKind: "project-default",
  isDefault: true,
};
const mine = {
  id: "p-mine",
  name: "Strict Reviewer",
  providerId: "pi",
  modelId: "pi/two",
  reasoningLevel: "high",
  permissionMode: "full",
  environmentKind: "project-default",
  isDefault: false,
};

const PresetAssignOptions = loadComponent(
  "components/settings/preset-assign-options.tsx",
  "PresetAssignOptions",
  {
    react: {
      useState: (initial) => [initial, () => {}],
      useRef: (initial) => ({ current: initial }),
      useEffect: () => {},
    },
    "./preset-execution-picker": {
      PresetExecutionPicker: () => ({ type: "picker", props: {}, children: ["picker"] }),
    },
    "../../lib/preset-selection.mjs": { canApplyPresetSelection, presetProviderGroups },
  },
);

function render(selected, onSelect) {
  return PresetAssignOptions({
    open: true,
    presets: [boardDefault, mine],
    catalog,
    selected,
    customValue: { providerId: "", modelId: "", reasoningLevel: "", permissionMode: "" },
    onCustomChange: () => {},
    onSelect: onSelect ?? (() => {}),
  });
}

const textOf = (selected) => normalize(treeText(renderTree(render(selected))));

/** The radio belonging to the row whose text carries `label`, and its state. */
function radioFor(tree, label) {
  let found = null;
  walk(renderTree(tree), (node) => {
    if (found || node.type !== "label") return;
    const text = normalize(treeText({ type: "fragment", props: {}, children: node.children }));
    if (!text.includes(label)) return;
    walk(node, (child) => {
      if (!found && child.type === "input") found = child;
    });
  });
  return found;
}

/** Every radio in the tree that renders checked — the count IS the claim. */
function checkedRadios(tree) {
  const found = [];
  walk(renderTree(tree), (node) => {
    if (node.type === "input" && node.props.type === "radio" && node.props.checked) {
      found.push(node.props.name);
    }
  });
  return found;
}

// Before the reader chose Custom, the presets are the list. A saved preset is
// visible without scrolling past the provider catalog.
{
  const text = textOf(null);
  const mineAt = text.indexOf("Strict Reviewer");
  const defaultAt = text.indexOf("Board default");
  assert.ok(defaultAt >= 0, "the board default is offered");
  assert.ok(mineAt >= 0, "a saved preset is offered");
  assert.ok(
    defaultAt < mineAt,
    "the board default leads, because it is the one that applies to every card",
  );
  for (const model of ["Pi One", "Pi Two"]) {
    assert.equal(
      text.includes(model),
      false,
      `"${model}" belongs to Custom, and this defect was the provider catalog standing in front of the presets`,
    );
  }
}

// Custom is the door to the provider list: choosing it is what shows them.
{
  const text = textOf("custom");
  assert.ok(text.includes("Pi One"), "choosing Custom shows the provider catalog");
  assert.ok(text.includes("Pi Two"), "and every model it lists");
  assert.ok(
    text.indexOf("Strict Reviewer") < text.indexOf("Pi One"),
    "the presets stay above the catalog even once it opens — the reader's own presets never move down the list",
  );
}

// And the picker is offered inside Custom only, so the list a reader scrolls is
// the presets they saved rather than a catalog they did not ask for.
{
  assert.equal(
    /picker/.test(textOf(null)),
    false,
    "the provider+model picker is Custom's contents, not a row above the presets",
  );
  assert.ok(/picker/.test(textOf("custom")), "and choosing Custom is what opens it");
}

// The one interaction a reader actually performs: pick a model, then Apply.
//
// This assertion has been wrong in BOTH directions, which is why it checks
// three separate things about the same click.
//
// v1 gated the catalog on `selected === "custom"`, unmounting it on the click
// itself. v2 kept the catalog by treating a `model:` selection as "custom" —
// which also marked the Custom ROW as checked (two `checked` radios in one
// `name="card-preset"` group, two highlighted rows) and mounted Custom's
// provider+model picker still holding the board default's values. That picker's
// onChange is `onCustomChange`, wired by the dialog to `setSelected("custom")`,
// so the next touch there silently replaced the model the reader had just
// picked, and `customRequest` then took the `custom` branch for a card the
// screen said was pinned to a model.
//
// Checked and open are different roles: a model selection keeps the catalog on
// screen without selecting the Custom row.
{
  const emitted = [];
  const modelRadio = radioFor(render("custom", (value) => emitted.push(value)), "Pi Two");
  assert.ok(modelRadio, "the catalog lists the model row while Custom is open");
  modelRadio.props.onChange();
  assert.deepEqual(
    emitted,
    ["model:pi/pi/two"],
    "clicking a model row selects the model, not the literal word \"custom\" — which is why the catalog cannot be gated on that word alone",
  );

  const after = render("model:pi/pi/two");
  const afterText = normalize(treeText(renderTree(after)));
  assert.ok(
    afterText.includes("Pi Two"),
    "after that click the chosen model is still on screen — the catalog stays open, so the reader can see what Apply will use",
  );
  assert.equal(
    radioFor(after, "Pi Two")?.props.checked,
    true,
    "the picked row is checked, so Apply is enabled over a selection the reader can verify",
  );
  assert.deepEqual(
    checkedRadios(after),
    ["card-preset"],
    "and exactly ONE radio is checked — marking Custom checked too put two checked radios in one group, a second control offering the same choice",
  );
  assert.equal(
    /picker/.test(afterText),
    false,
    "with no editable picker over the choice: Custom's picker holds the board default, so touching it would replace the model Apply sends",
  );
}

console.log("preset assign order test ok: presets lead, providers appear under Custom");
