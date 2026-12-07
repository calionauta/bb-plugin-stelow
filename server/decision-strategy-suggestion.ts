/**
 * "Let Stelow choose": the one seam that asks the Decision API which research
 * playbooks fit the request a user is about to start.
 *
 * Total by contract: rules mode, a disabled host, an unusable route, a
 * labels-only provider, a failed call, and low confidence all resolve to the
 * keyword shortlist with `source: "rules"` and a reason — after at most one
 * sqlite read and at most one API call. It never writes: the caller hands the
 * picks to the dialog, which puts them in the same editable selection the
 * person could have clicked.
 */
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import {
  DECISION_POINT_STRATEGY_SUGGESTION,
  normalizePointMode,
  strategySuggestionQuestions,
} from "../lib/decision-points.mjs";
import { isDecisionApiDisabled } from "../lib/decision-api.mjs";
import {
  RESEARCH_STRATEGIES,
  researchStrategyById,
} from "../lib/research-strategies.mjs";
import {
  SUGGEST_MIN_SHORTLIST,
  resolveSuggestion,
  shortlistStrategies,
} from "../lib/research-suggest.mjs";
import { RESEARCH_PLAN_CAP } from "../lib/research-plan.mjs";
import type { DecisionRoute } from "./decision-route.js";
import type { PointRow } from "./decision-store.js";

export interface StrategySuggestionDeps {
  bb: Pick<BbPluginApi, "log">;
  route: DecisionRoute;
  pointRow: (point: string) => PointRow | undefined;
  parsedThresholds: (
    row: PointRow | undefined,
    point: string,
  ) => { routeAt: number };
  evaluateCall: typeof import("../lib/decision-api.mjs").evaluateDecisionCall;
}

export type StrategySuggestion = {
  picks: string[];
  source: "api" | "rules";
  reason: string;
  shortlist: string[];
};

/** The fallback every failure lands on, with the path that answered named. */
function rulesAnswer(shortlist: string[], reason: string): StrategySuggestion {
  return {
    picks: shortlist.slice(0, RESEARCH_PLAN_CAP),
    source: "rules",
    reason,
    shortlist,
  };
}

async function suggestStrategies(
  ctx: StrategySuggestionDeps,
  prompt: string,
  strategies = RESEARCH_STRATEGIES,
): Promise<StrategySuggestion> {
  const shortlist = shortlistStrategies(prompt, strategies);
  if (shortlist.length < SUGGEST_MIN_SHORTLIST) {
    return rulesAnswer(shortlist, "the request did not name enough of the catalog to shortlist");
  }
  try {
    const point = ctx.pointRow(DECISION_POINT_STRATEGY_SUGGESTION);
    const mode = normalizePointMode(point?.mode, "api");
    if (mode !== "api" || isDecisionApiDisabled(process.env)) {
      return rulesAnswer(shortlist, "the decision route is set to built-in rules — used the keyword shortlist");
    }
    const call = ctx.route.callRoute(point);
    if (!call.usable) {
      return rulesAnswer(shortlist, "no decision route is configured — used the keyword shortlist");
    }
    const questions = strategySuggestionQuestions(shortlist, strategies);
    if (Object.keys(questions).length === 0) return rulesAnswer(shortlist, "the shortlist was empty");
    const result = await ctx.evaluateCall({
      provider: call.provider,
      endpoint: call.endpoint,
      apiKey: call.apiKey,
      model: call.model,
      state: prompt,
      questions,
    });
    if (!result.ok || !result.answers) {
      return rulesAnswer(shortlist, "the decision route did not answer — used the keyword shortlist");
    }
    const resolved = resolveSuggestion({
      answers: result.answers,
      shortlist,
      routeAt: ctx.parsedThresholds(point, DECISION_POINT_STRATEGY_SUGGESTION).routeAt,
      cap: RESEARCH_PLAN_CAP,
    });
    const picks = resolved.picks.filter((id) => researchStrategyById(id));
    if (picks.length === 0) return rulesAnswer(shortlist, "no candidate cleared the threshold — used the keyword shortlist");
    ctx.bb.log.info(
      `strategy-suggestion: ${picks.join(", ")} (${resolved.source}) — ${resolved.reason}`,
    );
    return { picks, source: resolved.source, reason: resolved.reason, shortlist };
  } catch {
    return rulesAnswer(shortlist, "the suggestion call failed — used the keyword shortlist");
  }
}

export function createStrategySuggestion(ctx: StrategySuggestionDeps) {
  return {
    suggestStrategies: (prompt: string, strategies?: typeof RESEARCH_STRATEGIES) =>
      suggestStrategies(ctx, prompt, strategies),
  };
}
