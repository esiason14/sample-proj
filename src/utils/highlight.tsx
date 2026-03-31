import type { ReactNode } from "react";

/**
 * Wraps matching substrings in <mark> tags for search highlighting.
 * Returns the original string if query is empty or no match found.
 */
export function highlightMatch(text: string, query: string): ReactNode {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return text;

  const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const splitRegex = new RegExp(`(${escaped})`, "gi");
  const parts = text.split(splitRegex);

  if (parts.length === 1) return text;

  return parts.map((part, i) =>
    part.toLowerCase() === normalized
      ? <mark key={i} className="highlight">{part}</mark>
      : part,
  );
}
