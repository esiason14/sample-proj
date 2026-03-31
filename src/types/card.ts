export interface Card {
  id: string;
  label: string;
  queryType: string;
  imageUrl: string;
  description: string;
  subLabel: string;
  visible: boolean;
  dataUrl: string;
  configUrl: string;
}

export type SortField = "label" | "subLabel";
export type SortDirection = "asc" | "desc";

export interface SortOption {
  field: SortField;
  direction: SortDirection;
  label: string;
}

export const SORT_OPTIONS: SortOption[] = [
  { field: "label", direction: "asc", label: "Name (A-Z)" },
  { field: "label", direction: "desc", label: "Name (Z-A)" },
  { field: "subLabel", direction: "asc", label: "Source (A-Z)" },
  { field: "subLabel", direction: "desc", label: "Source (Z-A)" },
];

// --- Scalable filter config ---
// To add a new filter dimension:
//   1. Add an entry to FILTER_DIMENSIONS
//   2. That's it — URL params, chips, and filtering all adapt automatically

export interface FilterDimension {
  /** URL param key */
  key: string;
  /** Human-readable label shown above filter chips */
  label: string;
  /** Function to extract the filterable value from a card */
  accessor: (card: Card) => string;
}

const CATEGORY_MAP: Record<string, string> = {
  poverty: "Demographics",
  education: "Demographics",
  race: "Demographics",
  income: "Demographics",
  "employment-type": "Economics",
  "employment-status": "Economics",
  "age-sex": "Demographics",
  disability: "Demographics",
  "health-insurance": "Demographics",
  "food-stamps": "Social Services",
  "traffic-count": "Infrastructure",
  "school-locations": "Community",
  "affordable-housing": "Community",
  supermarkets: "Community",
  "bus-stops": "Transit",
  "bus-routes": "Transit",
  "shelter-assistance": "Social Services",
};

export function getCardCategory(card: Card): string {
  return CATEGORY_MAP[card.id] ?? "Other";
}

export const CATEGORY_COLORS: Record<string, string> = {
  Demographics: "#6366f1",
  Economics: "#f59e0b",
  Infrastructure: "#ef4444",
  Transit: "#22c55e",
  Community: "#3b82f6",
  "Social Services": "#a855f7",
  Other: "#6b7280",
};

export const FILTER_DIMENSIONS = [
  {
    key: "source",
    label: "Data Source",
    accessor: (card: Card) => card.subLabel,
  },
  {
    key: "category",
    label: "Category",
    accessor: getCardCategory,
  },
] as const satisfies readonly FilterDimension[];

export type FilterDimensionKey = (typeof FILTER_DIMENSIONS)[number]["key"];
