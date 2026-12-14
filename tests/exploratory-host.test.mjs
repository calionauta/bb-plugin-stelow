import assert from "node:assert/strict";
import { requestedEnvironmentHostId, resolveExploratoryHost } from "../lib/exploratory-host.mjs";

/**
 * Both exploratory boards (Research and Explore) create their workspace on the
 * machine that runs BB, because the plugin creates the folder and registers the
 * source there. The rule used to be "exactly one enrolled host, else refuse" —
 * on an install with a laptop enrolled that refused every card with a message
 * that named no reachable choice, and the composer's environment row could not
 * satisfy it.
 *
 * The door: the host picked in the composer is honoured, BB's own machine is
 * the default, and a different machine is refused by name.
 */

const SERVER = { id: "host_server", name: "server" };
const LAPTOP = { id: "host_laptop", name: "laptop" };
const BOTH = [SERVER, LAPTOP];

// Nothing picked: BB's own machine, not the first row in the list by accident.
assert.equal(resolveExploratoryHost({ hosts: BOTH, requestedHostId: null, localHostId: SERVER.id }).id, SERVER.id);
assert.equal(resolveExploratoryHost({ hosts: [LAPTOP, SERVER], requestedHostId: null, localHostId: SERVER.id }).id, SERVER.id);

// The pick that used to be impossible: an explicit host is accepted when it is
// this machine, and a card started on the local host is not refused because a
// laptop is also enrolled.
assert.equal(resolveExploratoryHost({ hosts: BOTH, requestedHostId: SERVER.id, localHostId: SERVER.id }).id, SERVER.id);

// A different machine is refused, and the refusal names the machine to pick.
assert.throws(
  () => resolveExploratoryHost({ hosts: BOTH, requestedHostId: LAPTOP.id, localHostId: SERVER.id }),
  /server, not laptop[\s\S]*Pick server/,
);

// A host BB no longer lists cannot become a workspace.
assert.throws(
  () => resolveExploratoryHost({ hosts: BOTH, requestedHostId: "host_gone", localHostId: SERVER.id }),
  /no longer lists/,
);

// Without a self id there is nothing to compare: one host is unambiguous, and
// two are refused rather than half-guessed.
assert.equal(resolveExploratoryHost({ hosts: [LAPTOP], requestedHostId: null, localHostId: null }).id, LAPTOP.id);
assert.throws(() => resolveExploratoryHost({ hosts: BOTH, requestedHostId: null, localHostId: null }), /could not tell/);

// A self id BB does not list (renamed, re-enrolled) behaves the same way.
assert.equal(resolveExploratoryHost({ hosts: [LAPTOP], requestedHostId: null, localHostId: "host_gone" }).id, LAPTOP.id);

// No hosts at all keeps the caller's existing "workspace unavailable" path.
assert.throws(() => resolveExploratoryHost({ hosts: [], requestedHostId: null, localHostId: null }), /could not tell/);

/**
 * BB's environment union names a machine four ways; reading only `host` meant a
 * request that pointed at another machine was answered with BB's own and the
 * worker landed somewhere the workspace was not. These are the two variants a
 * request can answer without asking BB.
 */
assert.equal(requestedEnvironmentHostId({ type: "host", hostId: LAPTOP.id, workspace: { type: "personal" } }), LAPTOP.id);
assert.equal(
  requestedEnvironmentHostId({ type: "provider", environmentProviderId: "modal", machine: { type: "existing", hostId: LAPTOP.id } }),
  LAPTOP.id,
);

// Variants that name no machine stay null: the caller then defaults to BB's own.
assert.equal(requestedEnvironmentHostId({ type: "provider", environmentProviderId: "modal", machine: { type: "new" } }), null);
assert.equal(requestedEnvironmentHostId({ type: "reuse", environmentId: "env_1" }), null);
assert.equal(requestedEnvironmentHostId({ type: "project-default" }), null);
assert.equal(requestedEnvironmentHostId({ type: "host", workspace: { type: "personal" } }), null);
assert.equal(requestedEnvironmentHostId(undefined), null);

// A provider pinned to another machine is refused exactly like a host pick.
assert.throws(
  () => resolveExploratoryHost({
    hosts: BOTH,
    requestedHostId: requestedEnvironmentHostId({ type: "provider", environmentProviderId: "modal", machine: { type: "existing", hostId: LAPTOP.id } }),
    localHostId: SERVER.id,
  }),
  /not laptop/,
);
