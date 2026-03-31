import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { fetchCards } from "./cards";

describe("fetchCards", () => {
  const mockData = [
    { id: "1", label: "Card 1", visible: true, subLabel: "Source A" },
    { id: "2", label: "Card 2", visible: false, subLabel: "Source B" },
    { id: "3", label: "Card 3", visible: true, subLabel: "Source A" },
  ];

  beforeEach(() => {
    vi.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("fetches and returns only visible cards", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => mockData,
    } as Response);

    const result = await fetchCards();
    expect(result).toHaveLength(2);
    expect(result.every((c) => c.visible)).toBe(true);
  });

  it("throws on non OK response", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: false,
      status: 500,
      statusText: "Internal Server Error",
    } as Response);

    await expect(fetchCards()).rejects.toThrow("Failed to fetch cards: 500 Internal Server Error");
  });

  it("passes abort signal to fetch", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => [],
    } as Response);

    const controller = new AbortController();
    await fetchCards(controller.signal);
    expect(fetch).toHaveBeenCalledWith(expect.any(String), { signal: controller.signal });
  });
});
