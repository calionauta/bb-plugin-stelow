import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadComponent, renderTree, walk } from "./helpers/render-component.mjs";
import { savePreset } from "../components/settings/preset-manager-crud.ts";
import {
  EMPTY_PRESET_FORM,
  formFromPreset,
} from "../components/settings/preset-manager-types.ts";

/**
 * card_vnpua298, the Manage agent presets editor. Four claims were made; three
 * reproduced against master and this file is what keeps them fixed:
 *
 * (a) an empty "New preset" form was on screen before anyone pressed New
 *     preset, with a Show toggle as if the reader had opened it;
 * (b) that is the SAME editor Edit reuses and retitles ("Edit Default"), which
 *     was reported as fine and stays;
 * (c) after "Save changes" the editor stayed open, replacing the receipt with
 *     a second copy of the form the reader had just finished;
 * (d) its Close button closed the whole Manage agent presets dialog rather than
 *     the editor — the wrong size of answer to "I am done with this form".
 *
 * (b) is the ONE claim that was not a defect, so it is pinned here too: a test
 * that only stated the three fixes would let a future refactor split the editor
 * in two and call it progress.
 *
 * (c) is asserted on the tree the reader sees rather than on the flag the save
 * happened to set. The first version of this file checked `formOpen === false`
 * against a no-op `setForm`, so it passed while the form view still rendered a
 * box headed "Edit Default" — the body gone, the frame claiming an edit in
 * progress standing exactly where the reported second copy had been.
 */

const PRESET = {
  id: "p-default",
  name: "Default",
  providerId: "pi",
  modelId: "pi/one",
  reasoningLevel: "medium",
  permissionMode: "full",
  environmentKind: "project-default",
  builtIn: true,
  isDefault: true,
  reasoningLevelSupported: true,
};

// The editor renders a Button with shadcn props; this keeps the tree small and
// lets the assertions name controls by their LABEL, which is what a reader does.
function button(label, props = {}) {
  return { type: "button", props, children: [label] };
}

function loadFormView() {
  return loadComponent("components/settings/preset-manager-form.tsx", "PresetManagerFormView", {
    "@/components/ui/button": { Button: ({ children, ...props }) => button(children, props) },
    "./preset-manager-form-body": {
      PresetManagerFormBody: () => ({ type: "form-body", props: {}, children: [] }),
      PresetManagerFormToggle: ({ open, onToggle }) => ({
        type: "button",
        props: { onToggle },
        children: [open ? "Hide" : "Show"],
      }),
    },
    "./preset-manager-types": {},
  });
}

const FormView = loadFormView();

function editorProps(overrides = {}) {
  return {
    form: EMPTY_PRESET_FORM,
    builtIn: false,
    formOpen: false,
    busy: false,
    message: null,
    formRef: { current: null },
    onToggle: () => {},
    onNew: () => {},
    onChange: () => {},
    onSave: () => {},
    onClose: () => {},
    ...overrides,
  };
}

/** Every label the rendered editor offers. */
function labels(tree) {
  const out = [];
  walk(renderTree(tree), (node) => {
    if (node.type !== "button") return;
    // JSX children arrive as arrays of arrays, so a label can sit one level in.
    out.push(...(node.children ?? []).flat().filter((child) => typeof child === "string"));
  });
  return out;
}

function hasFormBody(tree) {
  let found = false;
  walk(renderTree(tree), (node) => {
    if (node.type === "form-body") found = true;
  });
  return found;
}

// (a) Nothing pressed: no editor, no "New preset" heading, no Show toggle. The
// tree is literally null rather than an empty box, so the list is not pushed
// down by a form nobody opened.
{
  const tree = FormView(editorProps());
  assert.equal(tree, null, "an editor nobody opened is absent, not an empty box claiming to be New preset");
}

// (b) Opening a new preset shows the editor it always showed. This is the
// behaviour the report called correct, kept as the calibration for (a): the
// fix above must not have deleted the editor, only its unsolicited presence.
{
  const tree = FormView(editorProps({ formOpen: true }));
  assert.ok(hasFormBody(tree), "pressing New preset opens the form body");
  assert.deepEqual(labels(tree).includes("New preset"), false, "a blank editor is titled once, by its heading");
}

// Editing names the preset, offers New preset beside it, and reuses the same
// body — one editor, retitled.
{
  const tree = FormView(editorProps({ form: formFromPreset(PRESET), formOpen: true }));
  assert.ok(hasFormBody(tree), "Edit reuses the same editor body rather than growing a second one");
  assert.ok(labels(tree).includes("New preset"), "and offers the way to a new preset from inside an edit");
}

// (c) A successful save collapses the editor — asserted on what the reader
// SEES, not on the flag the function happened to set. The first version of this
// block checked `state.formOpen === false` against a no-op `setForm`, so it also
// passed while the tree still rendered a box headed "Edit Default": the body was
// gone, the frame claiming an edit was in progress was not. A state-backed
// holder plus the real form view is the only shape that can tell those apart.
function formState() {
  const state = {
    form: formFromPreset(PRESET),
    formOpen: true,
    get setForm() { return (next) => { state.form = typeof next === "function" ? next(state.form) : next; }; },
    get setFormOpen() { return (next) => { state.formOpen = typeof next === "function" ? next(state.formOpen) : next; }; },
  };
  return state;
}
function renderState(state) {
  return FormView(editorProps({
    form: state.form,
    formOpen: state.formOpen,
    builtIn: PRESET.builtIn,
    message: "Saved Default.",
  }));
}
{
  const state = formState();
  const messages = [];
  const rpc = { call: async () => ({ preset: { id: PRESET.id, name: PRESET.name } }) };
  const deps = {
    state,
    setBusy: () => {},
    setMessage: (value) => messages.push(value),
    onChanged: async () => {},
  };
  await savePreset(rpc, deps);
  assert.notEqual(renderState(state), null, "a save that is not asked to collapse leaves the editor where the reader left it");
  await savePreset(rpc, deps, { collapseOnSuccess: true });
  assert.equal(
    renderState(state),
    null,
    [
      "the manager's own save collapses the editor it just finished with.",
      "Clearing only `formOpen` left a box titled \"Edit Default\" with a New",
      "preset button standing where the receipt belongs, which is the residue",
      "of the reported second copy rather than its removal.",
    ].join(" "),
  );
  assert.ok(messages.at(-1)?.startsWith("Saved "), "and the receipt stays behind, because a bare collapse says nothing");
}

// A refused save keeps the form and its sentence on screen. Collapsing on
// failure would take the reason and the fields it is about away together.
{
  const state = formState();
  state.form = { ...state.form, name: "  " };
  const messages = [];
  await savePreset(
    { call: async () => { throw new Error("should not be called"); } },
    { state, setBusy: () => {}, setMessage: (value) => messages.push(value), onChanged: async () => {} },
    { collapseOnSuccess: true },
  );
  assert.ok(
    hasFormBody(renderState(state)),
    "a refused save leaves the form open, with the fields the refusal is about",
  );
  assert.equal(messages.at(-1), "Name is required.", "and says what to fix");
}

// (d) Close is the editor's, not the dialog's. The editor slot is what decides
// which callback reaches the button (it was extracted from the shell, which is
// why the pin moved with the wiring), and the dialog's own `onOpenChange` must
// not be what the form body's Close calls.
const root = fileURLToPath(new URL("..", import.meta.url));
const slotSource = readFileSync(
  join(root, "components", "settings", "preset-manager-editor-slot.tsx"),
  "utf8",
);
assert.match(
  slotSource,
  /onClose=\{closeEditor\}/,
  [
    "the form's Close collapses the editor. Wiring it to onOpenChange(false)",
    "closed the whole Manage agent presets dialog instead, taking the list and",
    "the reader's place in it with it",
  ].join(" "),
);
assert.doesNotMatch(
  slotSource,
  /onOpenChange\}|onOpenChange\b/,
  "and the editor slot never reaches the dialog's own open state, so no later edit can route Close back to it",
);
assert.match(
  slotSource,
  /saveAndCollapse/,
  "and Save goes through the collapsing save, so a finished edit does not leave a second copy of itself open",
);
const shellSource = readFileSync(join(root, "components", "settings", "preset-manager-shell.tsx"), "utf8");
assert.match(
  shellSource,
  /<PresetManagerEditorSlot /,
  "the shell renders that slot exactly where the editor used to be inline",
);

console.log("preset manager editor test ok: absent until opened, collapses on save, and Close closes only the editor");
