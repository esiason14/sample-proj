import type { Card } from "../../types";

export interface CardGridProps {
  cards: Card[];
  totalCount: number;
  search: string;
}

export interface CardItemProps {
  card: Card;
  index: number;
  search: string;
  onSelect: (card: Card) => void;
}

export interface CardDetailProps {
  card: Card;
  onClose: () => void;
}

export interface CardImageProps {
  src: string;
  alt: string;
  className?: string;
  wrapperClassName?: string;
}
