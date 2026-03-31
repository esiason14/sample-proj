import "./EmptyState.css";
import type { EmptyStateProps } from "../ui.types";

export function EmptyState({ hasFilters, search, activeFilterLabels, onClear }: EmptyStateProps) {
  const buildMessage = () => {
    const parts: string[] = [];
    if (search) parts.push(`"${search}"`);
    if (activeFilterLabels.length > 0) {
      parts.push(activeFilterLabels.join(", "));
    }
    if (parts.length > 0) {
      return `No results for ${parts.join(" in ")}. Try broadening your criteria.`;
    }
    return "Try adjusting your search or filter criteria.";
  };

  return (
    <div className="empty-state" role="status">
      <svg
        width="64"
        height="64"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
        <line x1="8" y1="11" x2="14" y2="11" />
      </svg>
      <h2 className="empty-state__title">
        {hasFilters ? "No matching results" : "No data available"}
      </h2>
      <p className="empty-state__text">
        {hasFilters ? buildMessage() : "There are no datasets to display at this time."}
      </p>
      {hasFilters && (
        <button className="empty-state__button" onClick={onClear} type="button">
          Clear all filters
        </button>
      )}
    </div>
  );
}
