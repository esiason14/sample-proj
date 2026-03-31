import type { ActiveFilters } from "../../hooks";
import type { FilterDimensionKey } from "../../types";

export interface FilterChipsProps {
  label: string;
  options: string[];
  active: string[];
  counts?: Map<string, number>;
  onToggle: (value: string) => void;
}

export interface FilterContentProps {
  activeFilters: ActiveFilters;
  hasActiveFilters: boolean;
  facetCounts: Record<string, Map<string, number>>;
  dimensionOptions: Record<string, string[]>;
  onToggle: (dimKey: FilterDimensionKey) => (value: string) => void;
  onClear: () => void;
  onCloseDrawer?: () => void;
}

export type FilterSidebarProps = Omit<FilterContentProps, "onCloseDrawer">;
