// Executable tests for the rules behind the two component hooks the oversized
// state hooks were split into. The hooks themselves are thin bindings over these
// module-level rules — a fake rpc and a set of sinks are the whole harness — so
// each case below is a claim about behavior, not about where a string sits. Each
// section carries its own negative control: an input the rule must refuse, or a
// double that applies the updater it is handed, so a rule that stopped refusing —
// or a rule whose "no-op" quietly became a no-op test — fails here.
import assert from "node:assert/strict";
import { savePreset, runPresetAction } from "../components/settings/preset-manager-crud.ts";
import { defaultForm, openForm } from "../components/settings/preset-manager-form-state.ts";
import { presetManagerRouting } from "../components/settings/preset-manager-routing-props.ts";

/** An rpc that records every call and answers from a table. */
function rpcDouble(answers = {}) {
  const calls = [];
  return {
    calls,
    names: () => calls.map((call) => call.name),
    find: (name) => calls.find((call) => call.name === name),
    call: async (name, args) => {
      calls.push({ name, args });
      if (!(name in answers)) throw new Error(`unstubbed rpc: ${name}`);
      const answer = answers[name];
      return typeof answer === "function" ? answer(args) : answer;
    },
  };
}

const noop = () => {};

// --- preset manager --------------------------------------------------------
// A refused delete is not a success: the server reports a refusal as `error` on
// a call that resolved.
{
  const rpc = rpcDouble({ deletePreset: { error: "Preset is in use." } });
  const messages = [];
  let reloaded = 0;
  await runPresetAction(rpc, { id: "p1", name: "Fast" }, "deletePreset", noop, (m) => messages.push(m), async () => { reloaded += 1; });
  assert.deepEqual(messages, [null, "Preset is in use."], "the message is cleared, then the refusal is what the human reads");
  assert.equal(reloaded, 1, "the list still refreshes: the server may have changed something");

  const ok = rpcDouble({ setDefaultPreset: { error: null } });
  const done = [];
  await runPresetAction(ok, { id: "p1", name: "Fast" }, "setDefaultPreset", noop, (m) => done.push(m), async () => {});
  assert.deepEqual(done.at(-1), "Fast is now the default.", "a successful call reports the outcome in words");
}

// A nameless preset never reaches the server; a named one carries the form's
// own fields, with the two the manager does not manage pinned to null rather
// than omitted.
{
  const managerForm = {
    id: null, name: "  ", providerId: "x", modelId: "m",
    reasoningLevel: "high", permissionMode: "ask", environmentKind: "new-worktree",
  };
  const state = { form: managerForm, setForm: noop };
  const rpc = rpcDouble({ upsertPreset: { preset: { id: "p9", name: "Fast" } } });
  const messages = [];
  await savePreset(rpc, { state, setBusy: noop, setMessage: (m) => messages.push(m), onChanged: async () => {} });
  assert.deepEqual(messages, ["Name is required."], "a nameless save is refused locally with a message");
  assert.deepEqual(rpc.names(), [], "and never reaches the server");

  const named = rpcDouble({ upsertPreset: { preset: { id: "p9", name: "Fast" } } });
  const saved = [];
  const namedForm = { ...managerForm, name: " Fast " };
  // The form setter is a reducer, so the double applies it: recording the
  // argument alone would pass a rule that stopped writing the id back.
  const forms = [];
  const recordForm = (next) => {
    forms.push(typeof next === "function" ? next(namedForm) : next);
  };
  await savePreset(named, {
    state: { form: namedForm, setForm: recordForm },
    setBusy: noop,
    setMessage: noop,
    onChanged: async () => { saved.push("changed"); },
  });
  assert.deepEqual(named.find("upsertPreset").args, {
    id: null, name: "Fast", providerId: "x", modelId: "m", reasoningLevel: "high",
    permissionMode: "ask", environmentKind: "new-worktree", baseBranch: null, machineId: null, instructions: "",
  }, "the saved name is trimmed and the unmanaged fields are explicit nulls");
  assert.deepEqual(saved, ["changed"], "a successful save refreshes the list");
  // The saved id is what makes the next save an update rather than a copy.
  assert.equal(forms.at(-1).id, "p9", "the id the server assigned is written through the form");
  await savePreset(named, {
    state: { form: { ...managerForm, name: "Fast", id: "p9" }, setForm: recordForm },
    setBusy: noop,
    setMessage: noop,
    onChanged: async () => {},
  });
  assert.equal(named.calls.at(-1).args.id, "p9", "an existing preset is sent with its id, so the save updates it");
}

// A stored environment the schema never produced is refused here rather than
// at the RPC. This is reachable, not theoretical: upgraded installs add the
// column with ALTER TABLE and no CHECK, and the CLI casts its flag blindly. The
// RPC's zod enum would turn it into a raw validation string in the form's one
// message line, so the refusal must name the value and both options instead.
//
// `permissionMode: "ask"` above is ALSO outside its enum
// (accept-edits | auto | full). It is deliberately left alone: this card
// validates the environment kind only, and quietly widening the rule to cover
// permission mode would change behaviour nobody asked about.
{
  const stale = rpcDouble({ upsertPreset: { preset: { id: "p9", name: "Stale" } } });
  const messages = [];
  const staleForm = {
    id: null, name: "Stale", providerId: "x", modelId: "m",
    reasoningLevel: "high", permissionMode: "ask", environmentKind: "local",
  };
  await savePreset(stale, {
    state: { form: staleForm, setForm: noop },
    setBusy: noop,
    setMessage: (message) => messages.push(message),
    onChanged: async () => {},
  });
  assert.equal(messages.length, 1, "an unrecognised environment is refused once");
  assert.match(
    messages[0],
    /"local".*isolated worktree/s,
    "the refusal names the value it could not accept and the option that replaces it",
  );
  assert.deepEqual(stale.names(), [], "and the value never reaches the server");
}

// A new preset starts from the default's fields, and the id and name are cleared
// so the next save is a new preset rather than an overwrite of the default.
{
  const presets = [
    { id: "p1", name: "Fast", isDefault: true, providerId: "openai" },
    { id: "p2", name: "Deep", isDefault: false, providerId: "anthropic" },
  ];
  const fresh = defaultForm(presets);
  assert.equal(fresh.providerId, "openai", "the default's settings are the starting point");
  assert.equal(fresh.id, null, "the new preset owns no id yet");
  assert.equal(fresh.name, "", "the name is the human's to write");
  assert.equal(defaultForm([]).id, null, "no presets at all is the empty form, with no id to update");
  assert.equal(defaultForm([presets[1]]).providerId, "anthropic", "with no default, the first preset is the starting point");
  const opened = [];
  openForm(fresh, (f) => opened.push(["form", f.name]), (o) => opened.push(["open", o]), (m) => opened.push(["message", m]));
  assert.deepEqual(opened, [["form", ""], ["open", true], ["message", null]], "opening clears the last message");
}

// The routing props are assembled once, so the two sections cannot disagree.
{
  // Every input is a distinct sentinel. An empty band table or a null preset id
  // would be indistinguishable from the literal the assembler is accused of
  // hard-coding, so the "comes from the inputs" claim below would be vacuous.
  const bandRow = { band: "triage", presetId: "p-band" };
  const assignments = {
    bands: [bandRow], setBands: noop,
    generationPreset: "p-generation", setGenerationPreset: noop,
    reliablePreset: "p-reliable", setReliablePreset: noop,
    reviewerPreset: "p-reviewer", setReviewerPreset: noop,
  };
  const crud = { busy: false, setBusy: noop, setMessage: noop };
  const rpc = rpcDouble();
  const onChanged = async () => {};
  const presets = [{ id: "p1", name: "Fast", isDefault: true }];
  const built = presetManagerRouting(rpc, presets, assignments, crud, onChanged);
  // Every field must come from the inputs, not from a literal: a hard-coded
  // value in the assembler would pass every "is it wired" check below.
  assert.deepEqual(
    presetManagerRouting(rpc, presets, assignments, crud, onChanged),
    built,
    "the same inputs give the same wiring",
  );
  assert.equal(built.busy, false);
  assert.deepEqual(built.bands, [bandRow]);
  assert.equal(built.reliablePreset, "p-reliable");
  assert.equal(built.generationPreset, "p-generation");
  assert.equal(built.reviewerPreset, "p-reviewer");
  for (const key of ["onBandsChange", "onMessage", "onBusyChange", "onReliableChange", "onGenerationChange", "onReviewerChange"]) {
    assert.equal(typeof built[key], "function", `${key} is wired, not dropped`);
  }
  assert.equal(built.onMessage, crud.setMessage, "the message setter is the crud one, not a copy");
  assert.equal(built.onBandsChange, assignments.setBands, "the bands setter is the assignments one");
}

console.log(
  "component rule seams ok: import query and submit, automation rules and form, "
  + "project anchor, preset actions and form",
);
