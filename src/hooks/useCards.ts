import { useCallback, useEffect, useRef, useState } from "react";
import { fetchCards } from "../api";
import type { Card } from "../types";

const TIMEOUT_MS = 30_000;

interface UseCardsResult {
  cards: Card[];
  isLoading: boolean;
  error: string | null;
  retry: () => void;
}

export function useCards(): UseCardsResult {
  const [cards, setCards] = useState<Card[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const timedOutRef = useRef(false);

  const startFetch = useCallback(() => {
    abortRef.current?.abort();
    timedOutRef.current = false;

    const controller = new AbortController();
    abortRef.current = controller;

    const timeoutId = setTimeout(() => {
      timedOutRef.current = true;
      controller.abort();
    }, TIMEOUT_MS);

    fetchCards(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setCards(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (controller.signal.aborted && timedOutRef.current) {
          setError("Request timed out. Please check your connection and try again.");
        } else if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "An unexpected error occurred");
        }
      })
      .finally(() => {
        clearTimeout(timeoutId);
        if (!controller.signal.aborted || timedOutRef.current) {
          setIsLoading(false);
        }
      });
  }, []);

  // Initial fetch — isLoading/error already initialized via useState defaults
  useEffect(() => {
    startFetch();
    return () => abortRef.current?.abort();
  }, [startFetch]);

  // Retry resets state eagerly before fetching (called from user action, not effect)
  const retry = useCallback(() => {
    setIsLoading(true);
    setError(null);
    startFetch();
  }, [startFetch]);

  return { cards, isLoading, error, retry };
}
