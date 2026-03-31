import "./SortSelect.css";
import { memo } from "react";
import { SORT_OPTIONS } from "../../../types";
import type { SortSelectProps } from "../ui.types";

export const SortSelect = memo(function SortSelect({ field, direction, onSort }: SortSelectProps) {
  const currentIndex = SORT_OPTIONS.findIndex(
    (opt) => opt.field === field && opt.direction === direction,
  );
  const selectedIndex = currentIndex === -1 ? 0 : currentIndex;

  return (
    <div className="sort-select">
      <label htmlFor="sort-select" className="sort-select__label">
        Sort by
      </label>
      <select
        id="sort-select"
        className="sort-select__field"
        value={selectedIndex}
        onChange={(e) => {
          const opt = SORT_OPTIONS[Number(e.target.value)];
          if (opt) onSort(opt.field, opt.direction);
        }}
      >
        {SORT_OPTIONS.map((opt, i) => (
          <option key={i} value={i}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
});
