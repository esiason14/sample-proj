import { useCallback, useMemo } from "react";
import { CardGrid } from "./components/CardGrid";
import { FilterSidebar, MobileFilterTrigger } from "./components/Filters";
import {
  EmptyState,
  ErrorBoundary,
  ErrorMessage,
  SearchInput,
  SkeletonGrid,
  SortSelect,
  ThemeToggle,
} from "./components/ui";
import { useCards, useFilterParams, useTheme } from "./hooks";
import { FILTER_DIMENSIONS, type FilterDimensionKey } from "./types";
import { computeFacetCounts, filterAndSortCards } from "./utils";

export default function App() {
  const { theme, setTheme } = useTheme();
  const { cards, isLoading, error, retry } = useCards();
  const {
    search,
    setSearch,
    activeFilters,
    hasActiveFilters,
    toggleFilter,
    clearFilters,
    sortField,
    sortDirection,
    setSort,
  } = useFilterParams();

  const dimensionOptions = useMemo(
    () =>
      Object.fromEntries(
        FILTER_DIMENSIONS.map((dim) => [
          dim.key,
          [...new Set(cards.map(dim.accessor))].sort((a, b) => a.localeCompare(b)),
        ]),
      ),
    [cards],
  );

  const facetCounts = useMemo(
    () =>
      Object.fromEntries(
        FILTER_DIMENSIONS.map((dim) => [
          dim.key,
          computeFacetCounts(cards, search, activeFilters, dim.key),
        ]),
      ),
    [cards, search, activeFilters],
  );

  const filtered = useMemo(
    () => filterAndSortCards(cards, search, activeFilters, sortField, sortDirection),
    [cards, search, activeFilters, sortField, sortDirection],
  );

  const handleToggle = useCallback(
    (dimKey: FilterDimensionKey) => (value: string) => toggleFilter(dimKey, value),
    [toggleFilter],
  );

  const filterProps = {
    cards,
    activeFilters,
    hasActiveFilters,
    facetCounts,
    dimensionOptions,
    onToggle: handleToggle,
    onClear: clearFilters,
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header__inner">
          <div className="app-header__top">
            <h1 className="app-header__title">Jacksonville Data Explorer</h1>
            <ThemeToggle theme={theme} onSetTheme={setTheme} />
          </div>
        </div>
      </header>

      <div className="app-layout">
        {!isLoading && !error && <FilterSidebar {...filterProps} />}

        <main className="app-main">
          {error ? (
            <ErrorMessage message={error} onRetry={retry} />
          ) : isLoading ? (
            <SkeletonGrid />
          ) : (
            <>
              <MobileFilterTrigger {...filterProps} />
              <div className="toolbar">
                <div className="toolbar__search">
                  <SearchInput value={search} onChange={setSearch} />
                </div>
                <SortSelect field={sortField} direction={sortDirection} onSort={setSort} />
              </div>

              <ErrorBoundary>
                {filtered.length === 0 ? (
                  <EmptyState
                    hasFilters={hasActiveFilters}
                    search={search}
                    activeFilterLabels={Object.values(activeFilters).flat()}
                    onClear={clearFilters}
                  />
                ) : (
                  <CardGrid cards={filtered} totalCount={cards.length} search={search} />
                )}
              </ErrorBoundary>
            </>
          )}
        </main>
      </div>

      <footer className="app-footer">
        <p>UrbanSDK Homework</p>
      </footer>
    </div>
  );
}
