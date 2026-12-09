/**
 * Type declarations for lib/preset-provider-modes.mjs.
 *
 * Required because tsconfig.json sets no `allowJs` — every lib module imported
 * from TypeScript ships a hand-written sibling declaration.
 */

/** The modes a disposable spawn may use. `full` is never one of them. */
export declare const DISPOSABLE_PERMISSION_MODES: readonly string[];

/** The subset of a host provider roster this module reads. */
export type ProviderRosterEntry = {
  id: string;
  available?: boolean;
  capabilities?: { permissionModes?: readonly string[] } | null;
} | null;

export type ProviderRoster = readonly ProviderRosterEntry[] | null;

export declare function declaredPermissionModes(
  roster: ProviderRoster,
  providerId: string,
): string[] | null;

export declare function canHostDisposable(
  roster: ProviderRoster,
  providerId: string,
): boolean | null;

export declare function workingDisposableProviders(roster: ProviderRoster): string[];

export declare function noWorkingProviderMessage(): string;

export declare function undesignatableMessage(roster: ProviderRoster, providerId: string): string;

export declare function noDesignationClause(): string;

export declare function designatedPresetClause(): string;
