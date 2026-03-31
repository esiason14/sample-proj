import "./CardGrid.css";
import { memo, useCallback, useEffect, useRef } from "react";
import { highlightMatch } from "../../utils";
import { CardImage } from "./CardImage/CardImage";
import type { CardItemProps } from "./CardGrid.types";

const PREFETCH_DELAY_MS = 200;
const STAGGER_STEP_MS = 50;
const STAGGER_MAX_MS = 400;

let prefetched = false;
function prefetchMapChunk() {
  if (prefetched) return;
  prefetched = true;
  import("../Map/DataMap").catch(() => {});
}

export const CardItem = memo(function CardItem({ card, index, search, onSelect }: CardItemProps) {
  const prefetchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (prefetchTimerRef.current) clearTimeout(prefetchTimerRef.current);
    };
  }, []);

  const handleMouseEnter = useCallback(() => {
    if (prefetchTimerRef.current) return;
    prefetchTimerRef.current = setTimeout(() => {
      prefetchMapChunk();
      prefetchTimerRef.current = null;
    }, PREFETCH_DELAY_MS);
  }, []);

  const handleMouseLeave = useCallback(() => {
    if (prefetchTimerRef.current) {
      clearTimeout(prefetchTimerRef.current);
      prefetchTimerRef.current = null;
    }
  }, []);

  return (
    <article
      className="card"
      style={{ animationDelay: `${Math.min(index * STAGGER_STEP_MS, STAGGER_MAX_MS)}ms` }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        className="card__button"
        onClick={() => onSelect(card)}
        aria-label={`View details for ${card.label}`}
        type="button"
      >
        <CardImage src={card.imageUrl} alt={`Map visualization of ${card.label}`} />
        <div className="card__body">
          <h3 className="card__title">{highlightMatch(card.label, search)}</h3>
          <span className="card__badge">{card.subLabel}</span>
          <p className="card__description">{highlightMatch(card.description, search)}</p>
        </div>
      </button>
    </article>
  );
});
