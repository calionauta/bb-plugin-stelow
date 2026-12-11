/** The lifecycle actions every card shares, now that the Build track is gone. */
export type CardLifecycleAction =
  | "archive"
  | "delete"
  | "discard"
  | "retry"
  | "restart"
  | "start"
  | "restore";

export type CardLifecycleOutcome = {
  ok: boolean;
  success?: string;
  error?: string;
  close?: boolean;
  refresh?: boolean;
};

export function cardLifecycleOutcome(
  action: CardLifecycleAction,
  result: Record<string, unknown>,
): CardLifecycleOutcome;

export function cardDiscardConfirmation(preview: {
  eligible: boolean;
  reason?: string | null;
  confirmTitle?: string | null;
  confirmBody?: string | null;
}):
  | { eligible: false; error: string }
  | { eligible: true; confirmation: { title: string; body: string } };
