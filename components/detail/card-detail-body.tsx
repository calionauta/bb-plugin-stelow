import { useCallback, useEffect, useRef, useState } from "react";
import { useRpc } from "@get-bb/plugin-sdk/app";
import type { rpcContract } from "../../server";
import { statusTone } from "../../lib/detail-presentation.mjs";
import { CardDetailHeader } from "../manage/card-detail-header";
import { CardLifecycleDialogs } from "./card-lifecycle-dialogs";
import { useCardDetailLifecycle } from "./use-card-lifecycle";
import { useDebouncedRealtime } from "../use-debounced-realtime";
import { useInboxEventFocus, type InboxEventItem } from "./inbox-event-banner";
import { ExploreDetailBody } from "./explore-detail-body";
import { ResearchDetailBody } from "./research-detail-body";
import type {
  CardDetailBodyProps,
  CardDetailView,
  DetailCard,
  DetailRecord,
} from "./card-detail-view";

/**
 * The card detail shell, shared by every track.
 *
 * Research and Explore each own their body; this file owns what they have in
 * common — the data read, the header, and the kind dispatch. It used to carry a
 * second, much heavier body for the Build track (lifecycle dialogs, execution
 * runs, publications, scopes, GitHub completion); that track is gone, and with
 * it the presentation state and interactions this shell used to thread through.
 */
function useCardDetailData(cardId: string, inboxEventId: string | null) {
  const rpc = useRpc<typeof rpcContract>();
  const [card, setCard] = useState<DetailCard | null>(null);
  const [detail, setDetail] = useState<DetailRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [inboxEvent, setInboxEvent] = useState<InboxEventItem | null>(null);
  const inboxEventRef = useRef<HTMLElement | null>(null);

  const load = useCallback(async () => {
    try {
      const result = await rpc.call("cardDetail", { cardId });
      const event = inboxEventId
        ? await rpc.call("getNotification", { notificationId: inboxEventId, cardId })
        : null;
      setDetail(result);
      setCard(result.card);
      setInboxEvent(event?.notification ?? null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load card.");
    }
  }, [cardId, inboxEventId, rpc]);

  useEffect(() => { void load(); }, [load]);
  useDebouncedRealtime(["card-state", "inbox-changed"], () => void load());
  useEffect(() => {
    if (card?.status !== "completed") return;
    void rpc.call("markCardNotificationsRead", { cardId, kind: "completed" }).catch(() => {});
  }, [cardId, card?.status, rpc]);

  return { card, detail, error, inboxEvent, inboxEventRef, load };
}

export function CardDetailBody(props: CardDetailBodyProps) {
  const { cardId, inboxEventId, onBack, onClose } = props;
  const data = useCardDetailData(cardId, inboxEventId);
  const view: CardDetailView = { ...data, card: data.card as CardDetailView["card"] };
  useInboxEventFocus(inboxEventId, data.inboxEvent, data.inboxEventRef);
  const lifecycle = useCardDetailLifecycle({
    cardId,
    card: data.card,
    onChanged: data.load,
    onClose,
  });
  const handlers = {
    onRestartFresh: () => { void lifecycle.doRetry(); },
    onArchive: () => lifecycle.setArchiveOpen(true),
    onDiscard: () => { void lifecycle.openDiscard(); },
    onDelete: () => lifecycle.setDeleteOpen(true),
    onRestore: () => lifecycle.setRestoreOpen(true),
  };

  return (
    <div className="flex h-full flex-col">
      <CardDetailHeader
        card={data.card}
        onBack={onBack}
        statusTone={statusTone}
        {...handlers}
      />
      <CardKindBody cardId={cardId} inboxEventId={inboxEventId} view={view} />
      <CardLifecycleDialogs state={lifecycle} cardStage={data.card?.stage ?? null} />
    </div>
  );
}

function CardKindBody({
  cardId,
  inboxEventId,
  view,
}: {
  cardId: string;
  inboxEventId: string | null;
  view: CardDetailView;
}) {
  const { card, detail, load, error } = view;
  if (!card) {
    return error
      ? <p className="flex-1 overflow-auto p-4 text-sm text-destructive">{error}</p>
      : null;
  }
  if (card.kind === "explore") {
    return (
      <ExploreDetailBody
        cardId={cardId}
        inboxEventId={inboxEventId}
        inboxEvent={view.inboxEvent}
        card={card}
        detail={detail}
        onChanged={() => void load()}
      />
    );
  }
  return (
    <ResearchDetailBody
      cardId={cardId}
      inboxEventId={inboxEventId}
      inboxEvent={view.inboxEvent}
      card={card}
      detail={detail}
      onChanged={() => void load()}
    />
  );
}
