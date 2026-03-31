import {
  FILTER_DIMENSIONS,
  type Card,
  type FilterDimensionKey,
  type SortDirection,
  type SortField,
} from "../types";
import type { ActiveFilters } from "../hooks";

function matchesSearch(card: Card, search: string): boolean {
  const q = search.trim().toLowerCase();
  if (!q) return true;
  return (
    card.label.toLowerCase().includes(q) ||
    card.description.toLowerCase().includes(q) ||
    card.subLabel.toLowerCase().includes(q)
  );
}

function applyDimensionFilters(
  cards: Card[],
  filters: ActiveFilters,
  excludeKey?: string,
): Card[] {
  let result = cards;
  for (const dim of FILTER_DIMENSIONS) {
    if (dim.key === excludeKey) continue;
    const selected = filters[dim.key];
    if (selected && selected.length > 0) {
      result = result.filter((c) => selected.includes(dim.accessor(c)));
    }
  }
  return result;
}

export function filterAndSortCards(
  cards: Card[],
  search: string,
  filters: ActiveFilters,
  sortField: SortField,
  sortDirection: SortDirection,
): Card[] {
  let result = applyDimensionFilters(cards, filters);

  if (search.trim()) {
    result = result.filter((c) => matchesSearch(c, search));
  }

  return [...result].sort((a, b) => {
    const aVal = a[sortField].toLowerCase();
    const bVal = b[sortField].toLowerCase();
    const cmp = aVal.localeCompare(bVal);
    return sortDirection === "asc" ? cmp : -cmp;
  });
}

/**
 * Compute faceted counts for a filter dimension.
 * Counts reflect the OTHER active dimensions so users can see
 * how many results for each option.
 */
export function computeFacetCounts(
  cards: Card[],
  search: string,
  allFilters: ActiveFilters,
  dimensionKey: FilterDimensionKey,
): Map<string, number> {
  const dim = FILTER_DIMENSIONS.find((d) => d.key === dimensionKey);
  if (!dim) return new Map();

  let base = applyDimensionFilters(cards, allFilters, dimensionKey);

  if (search.trim()) {
    base = base.filter((c) => matchesSearch(c, search));
  }

  const counts = new Map<string, number>();
  for (const card of base) {
    const val = dim.accessor(card);
    counts.set(val, (counts.get(val) ?? 0) + 1);
  }
  return counts;
}
