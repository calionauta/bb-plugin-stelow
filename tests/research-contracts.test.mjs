import assert from "node:assert/strict";
import {
  app,
  assignDialog,
  researchDetail,
  researchContent,
  researchState,
  exploreDetail,
  cardDetailBody,
  panelRoute,
  detailQuestions,
  manageRecovery,
  researchDialogs,
  researchOpportunityThread,
} from "./card-lifecycle-contract.fixtures.mjs";

// Research follow-up dialogs own their RPC and transient state as one slice.
// Strategy rounds own the remaining dialog; the panel must not accumulate a
// second implementation of it.
assert.match(
  researchDetail,
  /import \{ StrategyRunDialog \} from "\.\/research-detail-dialogs"/,
  "research details read the extracted strategy dialog slice",
);
assert.match(
  researchDialogs,
  /export type ResearchIndexState =/,
  "the research index shape belongs to the dialog slice",
);
assert.doesNotMatch(
  researchDialogs,
  /export function FanOutDialog|fanOutResearch|Select To Build/,
  "the old fan-out dialog is gone",
);
assert.match(
  researchDialogs,
  /export function StrategyRunDialog\(props: StrategyRunDialogProps\)/,
  "strategy rounds own their component boundary",
);
assert.doesNotMatch(
  app,
  /^type ResearchIndexState =|^function (?:FanOutDialog|StrategyRunDialog)\(/m,
  "no local research dialog or index-state copy remains in the panel",
);
assert.match(
  researchOpportunityThread,
  /composer\.setText\(prompt\)/,
  "new-thread drafts are seeded through the composer",
);
assert.match(
  researchOpportunityThread,
  /actions\.openNewThread\(\{ projectId, focusPrompt: true \}\)/,
  "opening a thread selects the card's project and focuses the composer",
);
assert.match(
  researchOpportunityThread,
  /navigate\.toCompose\(\{ initialPrompt: prompt, focusPrompt: true \}\)/,
  "other scopes open the composer with the opportunity prompt",
);
assert.match(
  cardDetailBody,
  /import \{ ResearchDetailBody \} from "\.\/research-detail-body"/,
  "the shared detail shell mounts the extracted research body",
);
assert.match(
  researchDetail,
  /export function ResearchDetailBody\(/,
  "the research detail body owns its route-facing boundary",
);
assert.doesNotMatch(
  app,
  /function ResearchDetailBody\(/,
  "the research detail body has no local app copy",
);
assert.equal(
  (researchState.match(/rpc\.call\("researchIndex"/g) ?? []).length,
  1,
  "the research body has one index read seam",
);
assert.equal(
  (researchState.match(/rpc\.call\("researchStrategies"/g) ?? []).length,
  1,
  "the research body has one strategy catalog read seam",
);
assert.match(
  researchState,
  /if \(cardStatus === "completed"\) void rpc\.call\("markCardNotificationsRead", \{ cardId, kind: "completed" \}\)/,
  "viewing completed research marks completion read without resolving it",
);
assert.match(
  researchContent,
  /<DetailQuestionSections[\s\S]*onAnswered=\{onQuestionsChanged\}/,
  "research questions share the index refresh callback",
);
assert.match(
  detailQuestions,
  /<QuestionBatch[\s\S]*onAnswered=\{onAnswered\}/,
  "pending questions refresh the index after an answer",
);
assert.match(
  detailQuestions,
  /<ExpiredQuestionsSection[\s\S]*onAnswered=\{onAnswered\}/,
  "expired questions refresh the index after an answer",
);
assert.match(
  researchContent,
  new RegExp(
    "<InboxEventBanner[\\s\\S]*<ResearchStatus[\\s\\S]*<InputFiles[\\s\\S]*"
      + "<ResearchSummary[\\s\\S]*<PreviewSection[\\s\\S]*"
      + "<ResearchQualitySection[\\s\\S]*<ResearchArtifacts[\\s\\S]*"
      + "<CardConversation",
  ),
  "research detail keeps its original shared-leaf composition order",
);
assert.match(
  researchDetail,
  /<ConfirmActionDialog[\s\S]*<PresetAssignDialog[\s\S]*<ArtifactViewerDialog[\s\S]*<StrategyRunDialog/,
  "research composes its confirm, preset, viewer, and strategy leaves in order",
);
assert.match(
  researchDetail,
  /<PresetAssignDialog[\s\S]*cardId=\{cardId\}[\s\S]*onChanged=\{state\.onQuestionsChanged\}/,
  "research preset changes refresh the index-backed question state",
);
assert.doesNotMatch(
  researchDetail,
  /renderPresetDialog/,
  "research no longer receives a preset renderer from the Build shell",
);
assert.match(
  exploreDetail,
  /<PresetAssignDialog[\s\S]*cardId=\{cardId\}[\s\S]*onChanged=\{onChanged\}/,
  "explore preset changes refresh its detail state",
);
assert.doesNotMatch(
  exploreDetail,
  /renderPresetDialog/,
  "explore no longer receives a preset renderer from the Build shell",
);
assert.doesNotMatch(
  cardDetailBody,
  /renderPresetDialog/,
  "the shared detail shell never forwards preset rendering into lightweight cards",
);
assert.equal(
  (researchDetail.match(/<PresetAssignDialog/g) ?? []).length,
  1,
  "research mounts exactly one assign dialog",
);
assert.equal(
  (exploreDetail.match(/<PresetAssignDialog/g) ?? []).length,
  1,
  "explore mounts exactly one assign dialog",
);
// Preset assignment is no longer injected into the card detail at all: the
// panel route renders the one assign dialog itself, so there is no per-card
// renderer to bind.
assert.match(
  panelRoute,
  /<PresetAssignDialog open=\{open\} onOpenChange=\{onOpenChange\} cardId=\{cardId\} onChanged=\{onChanged\} \/>/,
  "the panel route renders the one preset assign dialog",
);
assert.equal(
  (assignDialog.match(/export function PresetAssignDialog/g) ?? []).length,
  1,
  "the assign dialog has one focused implementation",
);
assert.doesNotMatch(
  app,
  /function PresetAssignDialog/,
  "the app shell no longer owns assign dialog behavior",
);
assert.match(
  researchDetail,
  /onStarted=\{\(\) => \{ onChanged\(\); state\.refreshIndex\(\); \}\}/,
  "a strategy round refreshes card detail and the research index",
);
assert.match(
  researchDialogs,
  /rpc\.call\("runResearchStrategy", \{ cardId: props\.cardId, strategy: active\.id \}\)/,
  "strategy rounds reach the host through their single owned RPC seam",
);
assert.match(
  researchDialogs,
  new RegExp(
    "if \\(!props\\.open\\) return;\\s*setBusy\\(false\\);\\s*"
      + "setPicked\\(\\(current\\) => openedStrategy\\(current, "
      + "props\\.strategies, props\\.runIds\\)\\);"
      + "[\\s\\S]*?\\}, \\[props\\.open\\]\\);",
  ),
  "opening a strategy round resets busy state and defaults the pick once per open",
);
assert.doesNotMatch(
  researchDialogs,
  /\[(?:open|props\.open), (?:opportunities|props\.opportunities|strategies|props\.strategies)\]/,
  "realtime data changes never become dialog reset dependencies",
);
assert.match(
  researchDialogs,
  /<StrategyPicker strategies=\{props\.strategies\} value=\{picked\}[\s\S]*runIds=\{props\.runIds\}/,
  "strategy rounds reuse the established picker",
);
assert.match(
  manageRecovery,
  /Worker retried — continuing the \$\{trackNoun\}\./,
  "the retry toast names its track",
);
assert.match(
  manageRecovery,
  /const retried = await rpc\.call\("retryWorker", \{ cardId \}\)/,
  "repair resumes through the retry rail, never a second path",
);

assert.doesNotMatch(
  app + researchDetail + researchContent + researchDialogs,
  /Select To Build|FanOutDialog|onOpenFanOut|fanOutOpen/,
  "the Build-era selection and fan-out handoff is gone from the panel",
);
