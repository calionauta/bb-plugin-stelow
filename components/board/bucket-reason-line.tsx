import { TEXT_META } from "../../lib/design-tokens";
import { Icon } from "@/components/ui/icon";

/**
 * Why a tile sits where it does, marked as a verdict about the position.
 *
 * The tile already shows the card's own facts — its intent as a chip among them
 * — so the icon and the title are what say this line is the order's explanation
 * and not more metadata. It wraps instead of truncating: a touch reader has no
 * hover to reveal a clipped reason.
 *
 * It lives beside `bucket-triage-flags.tsx` for the same reason that one does:
 * the gallery owns the order, and the line that explains it is a small surface
 * of its own rather than a fourth block inside the tile map.
 */
export function ReasonLine({ reason }: { reason: string }) {
  return (
    <p
      className={`mt-1 flex items-start gap-1 ${TEXT_META}`}
      title={`Why this card sits here: ${reason}`}
    >
      <Icon name="ArrowUpDown" className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
      <span className="min-w-0">{reason}</span>
    </p>
  );
}
