import { useCallback, useRef, useState, type FormEvent } from "react";
import { useRpc } from "@get-bb/plugin-sdk/app";
import type { rpcContract } from "../../server";
import { RESEARCH_PLAN_CAP } from "../../lib/research-plan.mjs";

/**
 * The ordered picks of the research creation dialog: add, remove, and the cap.
 * One array is the truth; the plan strip and the picker rows are renderings of
 * it, so they cannot disagree about what will run.
 */
export function useOrderedPicks() {
  const [picks, setPicks] = useState<string[]>([]);
  function toggle(id: string) {
    setPicks((current) => {
      if (current.includes(id)) return current.filter((entry) => entry !== id);
      if (current.length >= RESEARCH_PLAN_CAP) return current;
      return [...current, id];
    });
  }
  function replace(ids: string[]) {
    setPicks(ids.slice(0, RESEARCH_PLAN_CAP));
  }
  function reset() {
    setPicks([]);
  }
  return { picks, toggle, replace, reset };
}

export type StrategySuggestion = ReturnType<typeof useStrategySuggestion>;

function draftOf(node: HTMLElement): string {
  // Wider than `[contenteditable="true"]`: the host may render
  // "plaintext-only", and a selector that misses it is a dead button again.
  // shortcut: the first editable inside the composer is the draft; a composer
  // that renders more than one (a toolbar editor) needs a scope, not this.
  const editor = node.querySelector<HTMLElement>('[contenteditable]:not([contenteditable="false"])');
  if (editor) return (editor.textContent ?? "").trim();
  const area = node.querySelector<HTMLTextAreaElement>("textarea, input[type=text]");
  return (area?.value ?? "").trim();
}

/**
 * The draft of the dialog's own composer.
 *
 * The host mounts `experimental_NewThreadComposer` with no plugin
 * composer-host binding (documented on that component), so `useComposerView()`
 * resolves the surface's root draft — empty forever here, which is how "Let
 * Stelow choose" ended up a dead button. The rendered editor inside the dialog
 * is the one source that answers what the person is typing.
 *
 * The text lives in a ref and only its emptiness in state: every keystroke
 * would otherwise re-render the fourteen-row picker beside it.
 */
export function useComposerDraftText() {
  const draftRef = useRef("");
  const [draftReady, setDraftReady] = useState(false);
  const read = useCallback((node: HTMLElement | null) => {
    draftRef.current = node ? draftOf(node) : "";
    setDraftReady(draftRef.current.length > 0);
  }, []);
  // A stable callback ref: it reads the first paint (a restored draft), and a
  // re-mount after the dialog closes re-reads. An inline ref would detach and
  // attach on every render.
  const containerRef = useCallback((node: HTMLDivElement | null) => read(node), [read]);
  function onInput(event: FormEvent<HTMLDivElement>) {
    read(event.currentTarget);
  }
  // A draft the host restores after the ref fired is caught when the editor
  // takes focus, so the button is not dead for a reason nobody can see.
  function onFocus(event: FormEvent<HTMLDivElement>) {
    read(event.currentTarget);
  }
  return { containerRef, onInput, onFocus, draftReady, getDraft: () => draftRef.current };
}

/**
 * "Let Stelow choose", as a feature of the dialog rather than of the server:
 * it reads the draft the user is actually typing, asks once, and states which
 * path answered. A failure is a sentence, not an exception, and the picks stay
 * editable either way.
 */
export function useStrategySuggestion(
  onPicks: (ids: string[]) => void,
  getDraft: () => string,
) {
  const rpc = useRpc<typeof rpcContract>();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  async function suggest() {
    const draftText = getDraft().trim();
    if (busy) return;
    if (!draftText) {
      setNote("Write what you want to research first — Stelow reads your request.");
      return;
    }
    setBusy(true);
    setNote(null);
    try {
      const result = await rpc.call("suggestResearchStrategies", { prompt: draftText });
      const ids = result.picks.map((entry) => entry.id);
      onPicks(ids);
      setNote(
        result.source === "api"
          ? `Stelow picked ${ids.length} — edit any of them.`
          : `Stelow used its built-in rules: ${result.reason}.`,
      );
    } catch {
      setNote("The suggestion failed — pick the strategies yourself.");
    } finally {
      setBusy(false);
    }
  }
  function reset() {
    setNote(null);
  }
  return { busy, note, suggest, reset };
}
