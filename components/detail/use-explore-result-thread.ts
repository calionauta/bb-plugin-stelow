import { useCallback } from "react";
import {
  experimental_useSidebarThreadActions,
  useBbNavigate,
  useComposer,
} from "@get-bb/plugin-sdk/app";
import { exploreResultThreadPrompt, exploreThreadProjectId } from "../../lib/explore-handoff.mjs";
import type { ExploreCard } from "./explore-detail-types";

type ResultArtifact = {
  path: string;
  display?: string;
  absolutePath?: string;
};

/**
 * Opening the result seeds a new-thread draft; sending remains the human's
 * action, and nothing on the Explore card changes.
 */
export function useExploreResultThread(card: ExploreCard) {
  const actions = experimental_useSidebarThreadActions();
  const composer = useComposer();
  const navigate = useBbNavigate();
  return useCallback((artifact: ResultArtifact) => {
    const prompt = exploreResultThreadPrompt({ card, artifact });
    const projectId = exploreThreadProjectId(card);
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
