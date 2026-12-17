/**
 * The decision API and the adapters that reach it.
 *
 * Vetting an auto-continue, suggesting research strategies, and bumping inbox
 * severity all route through one decision client. The adapters exist so a
 * consumer depends on a named verb instead of the whole client, and so the
 * client is constructed in dependency order rather than through forward
 * references from the surfaces that need it first.
 */
import { createDecisionApi } from "../decision-api.js";

export type DecisionSurfaceDeps = Parameters<typeof createDecisionApi>[0];

export function createDecisionSurface(deps: DecisionSurfaceDeps) {
  const api = createDecisionApi(deps);
  return {
    handlers: api.handlers,
    /** Whether a silent stop is worth resuming the worker for. */
    vetAutoContinue: (stateText: string | null) =>
      api.vetAutoContinue(stateText),
    /** Which research playbooks fit a request — one call, rules fallback. */
    suggestStrategies: (promptText: string) => api.suggestStrategies(promptText),
    maybeBumpSeverity: () => api.maybeBumpSeverity(),
    reviewPolicy: () => api.reviewPolicy(),
    routeConfig: (
      point: Parameters<typeof api.routeConfig>[0],
      config: Parameters<typeof api.routeConfig>[1],
    ) => api.routeConfig(point, config),
  };
}
