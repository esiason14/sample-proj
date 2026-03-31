import { vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import * as api from "../api";
import { useCards } from "./useCards";

const mockCards = [
  {
    id: "poverty",
    label: "Poverty Statistics",
    subLabel: "US Census 2019",
    queryType: "sample",
    imageUrl: "",
    description: "Poverty data.",
    visible: true,
    dataUrl: "https://example.com/poverty.json",
    configUrl: "",
  },
  {
    id: "traffic-count",
    label: "Traffic Counts",
    subLabel: "FDOT 2019",
    queryType: "sample",
    imageUrl: "",
    description: "Traffic data.",
    visible: true,
    dataUrl: "https://example.com/traffic.json",
    configUrl: "",
  },
];

describe("useCards", () => {
  beforeEach(() => {
    vi.spyOn(api, "fetchCards");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("starts in loading state with empty cards", () => {
    vi.mocked(api.fetchCards).mockReturnValue(new Promise(() => {})); // never resolves
    const { result } = renderHook(() => useCards());
    expect(result.current.isLoading).toBe(true);
    expect(result.current.cards).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it("populates cards and clears loading on success", async () => {
    vi.mocked(api.fetchCards).mockResolvedValue(mockCards);
    const { result } = renderHook(() => useCards());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.cards).toEqual(mockCards);
    expect(result.current.error).toBeNull();
  });

  it("sets error and clears loading on fetch failure", async () => {
    vi.mocked(api.fetchCards).mockRejectedValue(new Error("Network error"));
    const { result } = renderHook(() => useCards());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.error).toBe("Network error");
    expect(result.current.cards).toEqual([]);
  });

  it("sets generic error message for non-Error rejections", async () => {
    vi.mocked(api.fetchCards).mockRejectedValue("something weird");
    const { result } = renderHook(() => useCards());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.error).toBe("An unexpected error occurred");
  });

  it("retry re-fetches and resolves with fresh data after a prior failure", async () => {
    vi.mocked(api.fetchCards)
      .mockRejectedValueOnce(new Error("First failure"))
      .mockResolvedValueOnce(mockCards);

    const { result } = renderHook(() => useCards());

    // Wait for the initial error state
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBe("First failure");
    expect(result.current.cards).toEqual([]);

    // Retry — state resets eagerly, then resolves; async act drains the microtask queue
    await act(async () => { result.current.retry(); });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(result.current.cards).toEqual(mockCards);
  });

  it("retry clears previous error before re-fetching", async () => {
    vi.mocked(api.fetchCards)
      .mockRejectedValueOnce(new Error("Oops"))
      .mockReturnValueOnce(new Promise(() => {})); // hangs on retry

    const { result } = renderHook(() => useCards());

    await waitFor(() => expect(result.current.error).toBe("Oops"));

    await act(() => { result.current.retry(); });

    await waitFor(() => expect(result.current.error).toBeNull());
    expect(result.current.isLoading).toBe(true);
  });

  it("aborts the in-flight request on unmount", async () => {
    let capturedSignal: AbortSignal | undefined;
    vi.mocked(api.fetchCards).mockImplementation((signal) => {
      capturedSignal = signal;
      return new Promise(() => {});
    });

    const { unmount } = renderHook(() => useCards());

    expect(capturedSignal?.aborted).toBe(false);
    unmount();
    expect(capturedSignal?.aborted).toBe(true);
  });

  it("does not update state after unmount", async () => {
    // Resolve after a tick so we can unmount first
    let resolve!: (cards: typeof mockCards) => void;
    vi.mocked(api.fetchCards).mockReturnValue(
      new Promise((res) => { resolve = res; }),
    );

    const { result, unmount } = renderHook(() => useCards());
    unmount();
    resolve(mockCards);

    // Give any errant setState a chance to fire
    await new Promise((r) => setTimeout(r, 50));

    // State should remain at initial values — no update after unmount
    expect(result.current.cards).toEqual([]);
    expect(result.current.isLoading).toBe(true);
  });
});