/**
 * Which providers can host a disposable burst, in one place.
 *
 * A card-title burst (and every other disposable spawn) runs through
 * `assertDisposableSpawn`, which refuses `permissionMode: "full"` — disposables
 * read, never write (`lib/delegation-map.mjs`). A provider that declares only
 * `full` therefore cannot spawn one: the host answers
 * `HTTP 400: Provider pi only supports full permission mode.` and the burst
 * never starts. `executionArgs` coerces `full → accept-edits` for the band
 * presets, which is why the same provider still runs a worker.
 *
 * So "can this provider host a disposable" is answerable from the host roster
 * alone, and it has to be answered at the write boundary: a generation preset
 * on such a provider is a setting that guarantees a dead burst.
 *
 * Sibling of `lib/preset-reasoning-level.mjs`, one capability over, and it
 * follows the same three rules: `null` means the host did not say (absent
 * provider, no capabilities, empty list) and is never collapsed into "cannot";
 * the roster arrives as plain data so `lib/` keeps no SDK dependency; and the
 * server and the UI ask the same question of the same shape.
 */

/** The modes `assertDisposableSpawn` accepts. `full` is never one of them. */
export const DISPOSABLE_PERMISSION_MODES = Object.freeze(["accept-edits", "auto"]);

/**
 * The permission modes one provider declares, from the roster's
 * `capabilities.permissionModes`. `null` when the host did not say — matching
 * `declaredProviderLevels`, which also collapses "declares nothing" to `null`.
 */
export function declaredPermissionModes(roster, providerId) {
  const provider = (roster ?? []).find((entry) => entry?.id === providerId);
  const declared = (provider?.capabilities?.permissionModes ?? [])
    .filter((mode) => typeof mode === "string");
  return declared.length > 0 ? declared : null;
}

/**
 * Whether the provider can host a disposable. `true`/`false` on a declared
 * list, `null` when the host did not say — the caller must treat `null` as
 * "unverified" and allow the write, never as support.
 */
export function canHostDisposable(roster, providerId) {
  const declared = declaredPermissionModes(roster, providerId);
  if (!declared) return null;
  return declared.some((mode) => DISPOSABLE_PERMISSION_MODES.includes(mode));
}

/**
 * The providers a refusal may recommend: available in the host (`available`
 * is a declared column, and recommending an uninstalled provider would replace
 * one dead end with another) and actually able to host a disposable.
 */
export function workingDisposableProviders(roster) {
  return (roster ?? [])
    .filter((provider) => provider?.available !== false)
    .filter((provider) => canHostDisposable(roster, provider.id) === true)
    .map((provider) => provider.id);
}

/**
 * The action that ends the refusal in the impossible case: no installed
 * provider can host a disposable at all, so this is a missing tool rather than
 * a misconfiguration and the copy says which.
 */
export function noWorkingProviderMessage() {
  return "No installed provider offers " + DISPOSABLE_PERMISSION_MODES.join(" or ")
    + ", so no card-title burst can start. Install or enable one in Settings → Providers.";
}

/**
 * The refusal for a generation preset on a provider that declares only modes a
 * disposable can never use. It names the provider, what it declared, and the
 * providers that would work — a refusal without an exit is a dead end with a
 * good error message.
 */
export function undesignatableMessage(roster, providerId) {
  const working = workingDisposableProviders(roster);
  if (working.length === 0) return noWorkingProviderMessage();
  const declared = declaredPermissionModes(roster, providerId) ?? [];
  return `Provider "${providerId}" declares only ${declared.map((mode) => `"${mode}"`).join(", ")}, `
    + "and a card-title burst is a disposable: it never spawns with full permission. "
    + `Choose a provider that offers ${DISPOSABLE_PERMISSION_MODES.join(" or ")}: ${working.join(", ")}.`;
}

/** The same action, for the socket path, where the preset runs because no designation exists. */
export function noDesignationClause() {
  return "No generation preset is designated, so the band preset ran — designate one in Settings → Presets whose provider offers "
    + DISPOSABLE_PERMISSION_MODES.join(" or ") + ".";
}

/** The same action, for when the designated preset itself could not spawn. */
export function designatedPresetClause() {
  return "Designate a different generation preset in Settings → Presets — its provider must offer "
    + DISPOSABLE_PERMISSION_MODES.join(" or ") + ".";
}
