import { memo } from "react";
import type { FilterChipsProps } from "./Filters.types";

export const FilterChips = memo(function FilterChips({
  label,
  options,
  active,
  counts,
  onToggle,
}: FilterChipsProps) {
  return (
    <fieldset className="filter-group">
      <legend className="filter-group__label">{label}</legend>
      <div className="filter-chips" role="group" aria-label={`Filter by ${label}`}>
        {options.map((option) => {
          const isActive = active.includes(option);
          const count = counts?.get(option) ?? 0;
          return (
            <button
              key={option}
              className={`filter-chip ${isActive ? "filter-chip--active" : ""}`}
              onClick={() => onToggle(option)}
              aria-pressed={isActive}
              type="button"
            >
              <span className="filter-chip__label">{option}</span>
              <span className="filter-chip__count">{count}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
});
