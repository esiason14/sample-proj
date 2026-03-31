import "./SearchInput.css";
import { useEffect, useRef, useState } from "react";
import type { SearchInputProps } from "../ui.types";

const DEBOUNCE_MS = 250;

export function SearchInput({ value, onChange, placeholder = "Search cards..." }: SearchInputProps) {
  const [local, setLocal] = useState(value);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setLocal(value);
  }, [value]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setLocal(next);

    if (timerRef.current) clearTimeout(timerRef.current);

    timerRef.current = setTimeout(() => {
      onChange(next);
      timerRef.current = null;
    }, DEBOUNCE_MS);
  };

  const handleClear = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setLocal("");
    onChange("");
  };

  return (
    <div className="search-input">
      <svg
        className="search-input__icon"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
      <input
        type="search"
        className="search-input__field"
        value={local}
        onChange={handleChange}
        placeholder={placeholder}
        aria-label="Search cards"
      />
      {local && (
        <button
          className="search-input__clear"
          onClick={handleClear}
          aria-label="Clear search"
          type="button"
        >
          &times;
        </button>
      )}
    </div>
  );
}
