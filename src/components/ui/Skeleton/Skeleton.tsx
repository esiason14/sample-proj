import "./Skeleton.css";

export function SkeletonCard() {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <div className="skeleton-card__image skeleton-pulse" />
      <div className="skeleton-card__body">
        <div className="skeleton-pulse skeleton-text skeleton-text--title" />
        <div className="skeleton-pulse skeleton-text skeleton-text--badge" />
        <div className="skeleton-pulse skeleton-text skeleton-text--line" />
        <div className="skeleton-pulse skeleton-text skeleton-text--line skeleton-text--short" />
      </div>
    </div>
  );
}

export function SkeletonGrid() {
  return (
    <div className="skeleton-grid" role="status" aria-label="Loading cards">
      {Array.from({ length: 6 }, (_, i) => (
        <SkeletonCard key={i} />
      ))}
      <span className="sr-only">Loading cards...</span>
    </div>
  );
}
