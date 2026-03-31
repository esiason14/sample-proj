import type { SortDirection, SortField } from "../../types";
import type { ReactNode } from "react";

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export interface SortSelectProps {
  field: SortField;
  direction: SortDirection;
  onSort: (field: SortField, direction: SortDirection) => void;
}

export interface EmptyStateProps {
  hasFilters: boolean;
  search: string;
  activeFilterLabels: string[];
  onClear: () => void;
}

export interface ErrorMessageProps {
  message: string;
  onRetry: () => void;
}

export type Theme = "light" | "dark" | "system";

export interface ThemeToggleProps {
  theme: Theme;
  onSetTheme: (theme: Theme) => void;
}

export interface ThemeOption {
  value: Theme;
  label: string;
  icon: ReactNode;
}
