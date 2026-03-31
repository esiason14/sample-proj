import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { FILTER_DIMENSIONS, type FilterDimensionKey, type SortDirection, type SortField } from "../types";

const SEARCH_KEY = "q";
const SORT_FIELD_KEY = "sortBy";
const SORT_DIR_KEY = "sortDir";
const VALID_SORT_FIELDS: SortField[] = ["label", "subLabel"];
const VALID_SORT_DIRS: SortDirection[] = ["asc", "desc"];

/** Active filter values keyed by dimension key, e.g. { source: ["FDOT 2019"], category: ["Transit"] } */
export type ActiveFilters = Record<string, string[]>;

export function useFilterParams() {
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get(SEARCH_KEY) ?? "";

  const activeFilters: ActiveFilters = useMemo(
    () =>
      Object.fromEntries(
        FILTER_DIMENSIONS
          .map((dim) => [dim.key, searchParams.getAll(dim.key)] as const)
          .filter(([, values]) => values.length > 0),
      ),
    [searchParams],
  );

  const rawField = searchParams.get(SORT_FIELD_KEY);
  const rawDir = searchParams.get(SORT_DIR_KEY);
  const sortField: SortField = VALID_SORT_FIELDS.includes(rawField as SortField)
    ? (rawField as SortField)
    : "label";
  const sortDirection: SortDirection = VALID_SORT_DIRS.includes(rawDir as SortDirection)
    ? (rawDir as SortDirection)
    : "asc";

  const hasActiveFilters = useMemo(
    () => search.length > 0 || Object.values(activeFilters).some((v) => v.length > 0),
    [search, activeFilters],
  );

  const setSearch = useCallback(
    (value: string) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (value) {
          next.set(SEARCH_KEY, value);
        } else {
          next.delete(SEARCH_KEY);
        }
        return next;
      });
    },
    [setSearchParams],
  );

  const toggleFilter = useCallback(
    (dimensionKey: FilterDimensionKey, value: string) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        const current = next.getAll(dimensionKey);
        next.delete(dimensionKey);

        if (current.includes(value)) {
          current.filter((v) => v !== value).forEach((v) => next.append(dimensionKey, v));
        } else {
          [...current, value].forEach((v) => next.append(dimensionKey, v));
        }
        return next;
      });
    },
    [setSearchParams],
  );

  const clearFilters = useCallback(() => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete(SEARCH_KEY);
      for (const dim of FILTER_DIMENSIONS) {
        next.delete(dim.key);
      }
      return next;
    });
  }, [setSearchParams]);

  const setSort = useCallback(
    (field: SortField, direction: SortDirection) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set(SORT_FIELD_KEY, field);
        next.set(SORT_DIR_KEY, direction);
        return next;
      });
    },
    [setSearchParams],
  );

  return {
    search,
    setSearch,
    activeFilters,
    hasActiveFilters,
    toggleFilter,
    clearFilters,
    sortField,
    sortDirection,
    setSort,
  };
}
