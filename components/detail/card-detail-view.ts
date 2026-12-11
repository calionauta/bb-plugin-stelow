import type { RefObject } from "react";
import type { useRpc } from "@get-bb/plugin-sdk/app";
import type { rpcContract } from "../../server";
import type { InboxEventItem } from "./inbox-event-banner";
import type { ExploreCard, ExploreDetail } from "./explore-detail-types";
import type { ResearchCard, ResearchDetail } from "./research-detail-types";

type Rpc = ReturnType<typeof useRpc<typeof rpcContract>>;
type RpcResult = Awaited<ReturnType<Rpc["call"]>>;

/**
 * The card row and the card-detail record, read off the RPC contract.
 *
 * `cardDetail` is one call that answers for every track, so the row is the
 * contract's own card type. Research and Explore bodies narrow to the shape
 * their content component reads (see research-detail-types / explore-detail-types).
 */
export type DetailCard = Extract<RpcResult, { cards: unknown }>["cards"][number];
export type DetailRecord = Extract<
  RpcResult,
  { card: unknown; comments: unknown; pendingQuestions: unknown }
>;

/** The card the shell dispatches on: only `kind` is read here. */
export type KindCard = { kind: "research" | "explore" };

export type CardDetailBodyProps = {
  cardId: string;
  inboxEventId: string | null;
  executionRunId: string | null;
  onClose: () => void;
  onBack?: () => void;
  intentLabels: Record<string, string>;
};

type DetailDataState = {
  card: DetailCard | null;
  detail: DetailRecord | null;
  error: string | null;
  inboxEvent: InboxEventItem | null;
  inboxEventRef: RefObject<HTMLElement | null>;
  load: () => Promise<void>;
};

export type CardDetailView = DetailDataState;

/** Narrowing helpers so a body receives the track-specific row it reads. */
export type ResearchCardRow = ResearchCard;
export type ExploreCardRow = ExploreCard;
export type ResearchDetailRecord = ResearchDetail;
export type ExploreDetailRecord = ExploreDetail;
