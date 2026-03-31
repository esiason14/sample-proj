import "./Filters.css";
import { memo, useCallback, useState } from "react";
import { FILTER_DIMENSIONS } from "../../types";
import { Drawer } from "../ui";
import { FilterChips } from "./FilterChips";
import type { FilterContentProps, FilterSidebarProps } from "./Filters.types";

const DRAWER_ID = "filter-drawer";

function FilterContent({
  activeFilters,
  hasActiveFilters,
  facetCounts,
  dimensionOptions,
  onToggle,
  onClear,
  onCloseDrawer,
}: FilterContentProps) {
  return (
    <div className="filter-sidebar__content">
      <div className="filter-sidebar__header">
        <h2 className="filter-sidebar__title">Filters</h2>
        {hasActiveFilters && (
          <button className="filter-sidebar__clear" onClick={onClear} type="button">
            Clear all
          </button>
        )}
        {onCloseDrawer && (
          <button
            className="filter-sidebar__close-btn"
            onClick={onCloseDrawer}
            aria-label="Close filters"
            type="button"
          >
            &times;
          </button>
        )}
      </div>

      {FILTER_DIMENSIONS.map((dim) => {
        const options = dimensionOptions[dim.key];
        if (!options || options.length === 0) return null;
        return (
          <FilterChips
            key={dim.key}
            label={dim.label}
            options={options}
            active={activeFilters[dim.key] ?? []}
            counts={facetCounts[dim.key]}
            onToggle={onToggle(dim.key)}
          />
        );
      })}
    </div>
  );
}

export const FilterSidebar = memo(function FilterSidebar(props: FilterSidebarProps) {
  return (
    <aside className="filter-sidebar filter-sidebar--desktop" aria-label="Filters">
      <FilterContent {...props} />
    </aside>
  );
});

/** Mobile filter trigger + drawer...render inside <main> */
export const MobileFilterTrigger = memo(function MobileFilterTrigger(props: FilterSidebarProps) {
  const { activeFilters } = props;
  const [isOpen, setIsOpen] = useState(false);
  const activeCount = Object.values(activeFilters).flat().length;

  const handleToggle = useCallback(() => setIsOpen((prev) => !prev), []);
  const handleClose = useCallback(() => setIsOpen(false), []);

  return (
    <>
      <button
        className="filter-sidebar__trigger"
        onClick={handleToggle}
        type="button"
        aria-expanded={isOpen}
        aria-controls={DRAWER_ID}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <line x1="4" y1="6" x2="20" y2="6" />
          <line x1="4" y1="12" x2="16" y2="12" />
          <line x1="4" y1="18" x2="12" y2="18" />
        </svg>
        Filters
        {activeCount > 0 && <span className="filter-sidebar__badge">{activeCount}</span>}
      </button>

      <Drawer open={isOpen} onClose={handleClose} ariaLabel="Filters" id={DRAWER_ID}>
        <FilterContent {...props} onCloseDrawer={handleClose} />
      </Drawer>
    </>
  );
});
