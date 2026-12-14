/**
 * Which host holds an exploratory card's workspace.
 *
 * That workspace is a directory this plugin creates and a project source it
 * registers, and both happen on the machine running the plugin: the `mkdir` is
 * a local syscall and `$HOME` is this process's. An enrolled laptop is a
 * perfectly good thread host and the wrong machine for that folder — so the
 * host comes from the composer's environment row (BB requires a `hostId` on
 * every host environment) and is checked, never guessed.
 *
 * Replaced rule: "exactly one enrolled host, else refuse". On an install with a
 * second machine enrolled it refused every exploratory card, both boards, with
 * a message no choice could satisfy — a guard with no door.
 *
 * Pure: the caller passes the enrolled hosts, what the composer asked for, and
 * this machine's own host id (`$BB_DATA_DIR/host-id`).
 */

function refuse(message) {
  throw new Error(message);
}

/**
 * The machine a requested environment names without asking BB, or null.
 *
 * The composer's union carries a host four ways and only two of them are
 * readable from the request alone: `host` (its own `hostId`) and `provider`
 * (the machine it was pinned to — `{type:"new"}` is provisioned later and
 * names nothing). `reuse` needs a lookup and `project-default` names none, so
 * both fall to the caller's default. Reading only `host` silently answered
 * "BB's machine" to a request that had pointed at another one.
 */
export function requestedEnvironmentHostId(environment) {
  if (!environment || typeof environment !== "object") return null;
  if (environment.type === "host") return typeof environment.hostId === "string" ? environment.hostId : null;
  if (environment.type !== "provider") return null;
  const machine = environment.machine;
  if (!machine || typeof machine !== "object" || machine.type !== "existing") return null;
  return typeof machine.hostId === "string" ? machine.hostId : null;
}

export function resolveExploratoryHost({ hosts, requestedHostId, localHostId }) {
  const enrolled = (Array.isArray(hosts) ? hosts : []).filter((host) => typeof host?.id === "string");
  const requested = requestedHostId ? enrolled.find((host) => host.id === requestedHostId) ?? null : null;
  const local = localHostId ? enrolled.find((host) => host.id === localHostId) ?? null : null;
  if (requestedHostId && !requested) {
    refuse("This card asked for a machine BB no longer lists. Pick one in the environment row and submit again.");
  }
  if (requested && local && requested.id !== local.id) {
    refuse(`Exploratory work runs where BB runs — ${local.name}, not ${requested.name}. Pick ${local.name} in the environment row and submit again.`);
  }
  if (local) return local;
  if (enrolled.length === 1) return enrolled[0];
  refuse("Exploratory work could not tell which machine runs BB. Pick one in the environment row and submit again.");
}
