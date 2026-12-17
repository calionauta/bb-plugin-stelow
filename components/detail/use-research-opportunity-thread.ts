import { useCallback } from "react";
import {
  experimental_useSidebarThreadActions,
  useBbNavigate,
  useComposer,
} from "@get-bb/plugin-sdk/app";
import { opportunityThreadProjectId, opportunityThreadPrompt } from "../../lib/research-opportunity-handoff.mjs";
import type { ResearchCard } from "./research-detail-types";

type Opportunity = { id: string; title: string; checked: boolean; group: string | null };

/**
 * Opening an opportunity seeds a new-thread draft; sending remains the human's
 * action, and nothing marks the research index until they do.
 */
export function useResearchOpportunityThread(card: ResearchCard) {
  const actions = experimental_useSidebarThreadActions();
  const composer = useComposer();
  const navigate = useBbNavigate();
  return useCallback((opportunity: Opportunity, indexPath: string | null) => {
    const prompt = opportunityThreadPrompt({ card, opportunity, indexPath });
    const projectId = opportunityThreadProjectId(card);
    if (composer?.scope.kind === "new-thread") {
      composer.setText(prompt);
      composer.focus();
      actions.openNewThread({ projectId, focusPrompt: true });
      return;
    }
    actions.openNewThread({ projectId, focusPrompt: true });
    navigate.toCompose({ initialPrompt: prompt, focusPrompt: true });
  }, [actions, card, composer, navigate]);
}
