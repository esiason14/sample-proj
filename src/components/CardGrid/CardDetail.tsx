import "./CardDetail.css";
import { lazy, Suspense, useState } from "react";
import { CATEGORY_COLORS, getCardCategory } from "../../types";
import { SlidePanel } from "../ui";
import { CardImage } from "./CardImage/CardImage";
import type { CardDetailProps } from "./CardGrid.types";

const DataMap = lazy(() => import("../Map/DataMap"));

export function CardDetail({ card, onClose }: CardDetailProps) {
  const [showMap, setShowMap] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const category = getCardCategory(card);
  const categoryColor = CATEGORY_COLORS[category] ?? CATEGORY_COLORS.Other;

  return (
    <SlidePanel
      open
      onClose={onClose}
      ariaLabel={card.label}
      className={expanded ? "card-detail--expanded" : ""}
    >
      <div className="card-detail__top-bar">
        <div className="card-detail__top-actions">
          <button
            className="card-detail__expand-btn"
            onClick={() => setExpanded((prev) => !prev)}
            aria-label={expanded ? "Collapse panel" : "Expand panel"}
            title={expanded ? "Collapse" : "Expand"}
            type="button"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {expanded ? (
                <>
                  <polyline points="4,14 10,14 10,20" />
                  <polyline points="20,10 14,10 14,4" />
                  <line x1="14" y1="10" x2="21" y2="3" />
                  <line x1="3" y1="21" x2="10" y2="14" />
                </>
              ) : (
                <>
                  <polyline points="15,3 21,3 21,9" />
                  <polyline points="9,21 3,21 3,15" />
                  <line x1="21" y1="3" x2="14" y2="10" />
                  <line x1="3" y1="21" x2="10" y2="14" />
                </>
              )}
            </svg>
          </button>
          <kbd className="card-detail__esc-hint">ESC</kbd>
          <button
            className="card-detail__close"
            onClick={onClose}
            aria-label="Close detail view"
            type="button"
          >
            &times;
          </button>
        </div>
      </div>

      <div className="card-detail__visual">
        {showMap ? (
          <Suspense
            fallback={
              <div className="data-map__wrapper">
                <div className="data-map__status">Loading map...</div>
              </div>
            }
          >
            <DataMap dataUrl={card.dataUrl} />
          </Suspense>
        ) : (
          <CardImage
            src={card.imageUrl}
            alt={`Map visualization of ${card.label}`}
            className="card-detail__image"
            wrapperClassName="card-detail__image-wrapper"
          />
        )}
        {card.dataUrl && (
          <button
            className="card-detail__map-btn"
            onClick={() => {
              const next = !showMap;
              setShowMap(next);
              setExpanded(next);
            }}
            type="button"
          >
            {showMap ? (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <polyline points="21,15 16,10 5,21" />
                </svg>
                View Image
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polygon points="1,6 1,22 8,18 16,22 23,18 23,2 16,6 8,2" />
                  <line x1="8" y1="2" x2="8" y2="18" />
                  <line x1="16" y1="6" x2="16" y2="22" />
                </svg>
                Explore on Map
              </>
            )}
          </button>
        )}
      </div>

      <div className="card-detail__body">
        <div className="card-detail__category-bar" style={{ backgroundColor: categoryColor }}>
          {category}
        </div>
        <h2 className="card-detail__title">{card.label}</h2>
        <span className="card-detail__badge">{card.subLabel}</span>
        <p className="card-detail__description">{card.description}</p>

        <dl className="card-detail__meta">
          <dt>Dataset ID</dt>
          <dd><code>{card.id}</code></dd>
          {card.dataUrl && (
            <>
              <dt>Data Source</dt>
              <dd>
                <a href={card.dataUrl} target="_blank" rel="noopener noreferrer">
                  View raw data
                </a>
              </dd>
            </>
          )}
        </dl>
      </div>
    </SlidePanel>
  );
}
