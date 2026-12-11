const unsuccessful = (error, extra = {}) => ({ ok: false, error, ...extra });
const successful = (success, extra = {}) => ({ ok: true, success, ...extra });

function destructiveOutcome(action, result) {
  if (action === "archive") return result.archived
    ? successful("Card archived.", { close: true })
    : unsuccessful("Archive did not take — the card is gone.");
  if (action === "delete") return result.deleted
    ? successful("Card deleted.", { close: true })
    : unsuccessful(result.error ?? "Delete failed.");
  return result.ok
    ? successful(result.summary ?? "Card work discarded.", { close: true })
    : unsuccessful(result.error ?? "Discard failed.");
}

function workerOutcome(action, result) {
  if (action === "retry") return result.ok
    ? successful("Worker retried.", { refresh: true })
    : unsuccessful(result.error ?? "Retry failed.", { refresh: true });
  if (action === "restart") return result.ok
    ? successful("Worker restarted.", { refresh: true })
    : unsuccessful(result.error ?? "Restart failed.", { refresh: true });
  if (action === "start") return result.ok
    ? successful("Worker started — the card moved out of Bucket.", { refresh: true })
    : unsuccessful(result.error ?? "Start failed.", { refresh: true });
  return result.ok
    ? successful("Card restored.", { refresh: true })
    : unsuccessful(result.error ?? "Restore failed.", { refresh: true });
}

const OUTCOME_BUILDERS = {
  archive: destructiveOutcome,
  delete: destructiveOutcome,
  discard: destructiveOutcome,
  retry: workerOutcome,
  restart: workerOutcome,
  start: workerOutcome,
  restore: workerOutcome,
};

export function cardLifecycleOutcome(action, result) {
  const build = OUTCOME_BUILDERS[action];
  if (!build) throw new Error(`Unknown card lifecycle action: ${action}`);
  return build(action, result);
}

export function cardDiscardConfirmation(preview) {
  if (!preview.eligible) return { eligible: false, error: preview.reason ?? "Nothing safe to discard." };
  return {
    eligible: true,
    confirmation: {
      title: preview.confirmTitle ?? "Discard this card’s work?",
      body: preview.confirmBody ?? "",
    },
  };
}
