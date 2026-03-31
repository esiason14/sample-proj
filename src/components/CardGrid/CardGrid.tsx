import "./CardGrid.css";
import { useCallback, useMemo, useState } from "react";
import type { Card } from "../../types";
import { ErrorBoundary } from "../ui";
import { CardDetail } from "./CardDetail";
import { CardItem } from "./CardItem";
import type { CardGridProps } from "./CardGrid.types";

export function CardGrid({ cards, totalCount, search }: CardGridProps) {
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);

  // Derive: clear selection if the card is no longer in the filtered list
  const visibleSelectedCard = useMemo(() => {
    if (!selectedCard) return null;
    return cards.find((c) => c.id === selectedCard.id && c.dataUrl === selectedCard.dataUrl) ?? null;
  }, [cards, selectedCard]);

  const handleSelect = useCallback((card: Card) => setSelectedCard(card), []);
  const handleClose = useCallback(() => setSelectedCard(null), []);

  if (cards.length === 0) {
    return null;
  }

  return (
    <>
      <p className="results-count" role="status" aria-live="polite">
        Showing {cards.length} of {totalCount} datasets
      </p>
      <div className="card-grid">
        {cards.map((card, index) => (
          <CardItem key={`${card.id}-${card.dataUrl}`} card={card} index={index} search={search} onSelect={handleSelect} />
        ))}
      </div>
      {visibleSelectedCard && (
        <ErrorBoundary key={`${visibleSelectedCard.id}-${visibleSelectedCard.dataUrl}`}>
          <CardDetail
            card={visibleSelectedCard}
            onClose={handleClose}
          />
        </ErrorBoundary>
      )}
    </>
  );
}
