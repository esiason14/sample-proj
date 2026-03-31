import type { Card } from "../types";

const API_URL = "https://cdn.urbansdk.com/exampledata/samples.json";

function isValidCard(item: unknown): item is Card {
  if (!item || typeof item !== "object") return false;
  const obj = item as Record<string, unknown>;
  return (
    typeof obj.id === "string" &&
    typeof obj.label === "string" &&
    typeof obj.subLabel === "string"
  );
}

export async function fetchCards(signal?: AbortSignal): Promise<Card[]> {
  try {
    const response = await fetch(API_URL, { signal });

    if (!response.ok) {
      throw new Error(`Failed to fetch cards: ${response.status} ${response.statusText}`);
    }

    const raw: unknown = await response.json();

    if (!Array.isArray(raw)) {
      throw new Error("Invalid response: expected an array of cards.");
    }

    // Validate, filter visible, and dedupe
    const seen = new Set<string>();
    return raw.filter((item): item is Card => {
      if (!isValidCard(item)) return false;
      if (!item.visible) return false;
      const key = `${item.id}-${item.dataUrl}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
    if (err instanceof TypeError && !navigator.onLine) {
      throw new Error("You appear to be offline. Please check your connection and try again.");
    }
    throw err;
  }
}
