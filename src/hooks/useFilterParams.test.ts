import { createElement, type ReactNode } from "react";
import { renderHook, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { useFilterParams } from "./useFilterParams";

let _initialUrl = "/";

type WProps = { children?: ReactNode }
function Wrapper(props: WProps) {
  return createElement(MemoryRouter, { initialEntries: [_initialUrl] }, props.children);
}

function wrapper(initialUrl = "/") {
  _initialUrl = initialUrl;
  return Wrapper;
}

describe("useFilterParams — initial state", () => {
  it("returns empty search, no active filters, and default sort", () => {
    const { result } = renderHook(() => useFilterParams(), { wrapper: wrapper() });
    expect(result.current.search).toBe("");
    expect(result.current.activeFilters).toEqual({});
    expect(result.current.hasActiveFilters).toBe(false);
    expect(result.current.sortField).toBe("label");
    expect(result.current.sortDirection).toBe("asc");
  });

  it("reads pre-seeded search from URL", () => {
    const { result } = renderHook(() => useFilterParams(), { wrapper: wrapper("/?q=bus") });
    expect(result.current.search).toBe("bus");
    expect(result.current.hasActiveFilters).toBe(true);
  });

  it("reads pre-seeded filter dimensions from URL", () => {
    const { result } = renderHook(() => useFilterParams(), {
      wrapper: wrapper("/?source=FDOT+2019&category=Transit"),
    });
    expect(result.current.activeFilters).toEqual({ source: ["FDOT 2019"], category: ["Transit"] });
    expect(result.current.hasActiveFilters).toBe(true);
  });

  it("reads pre-seeded sort from URL", () => {
    const { result } = renderHook(() => useFilterParams(), {
      wrapper: wrapper("/?sortBy=subLabel&sortDir=desc"),
    });
    expect(result.current.sortField).toBe("subLabel");
    expect(result.current.sortDirection).toBe("desc");
  });

  it("falls back to default sort for invalid URL values", () => {
    const { result } = renderHook(() => useFilterParams(), {
      wrapper: wrapper("/?sortBy=bogus&sortDir=sideways"),
    });
    expect(result.current.sortField).toBe("label");
    expect(result.current.sortDirection).toBe("asc");
  });
});

describe("useFilterParams — setSearch", () => {
  it("sets search value in URL", () => {
    const { result } = renderHook(() => useFilterParams(), { wrapper: wrapper() });
    act(() => result.current.setSearch("poverty"));
    expect(result.current.search).toBe("poverty");
    expect(result.current.hasActiveFilters).toBe(true);
  });

  it("removes search param when value is empty string", () => {
    const { result } = renderHook(() => useFilterParams(), { wrapper: wrapper("/?q=poverty") });
    act(() => result.current.setSearch(""));
    expect(result.current.search).toBe("");
    expect(result.current.hasActiveFilters).toBe(false);
  });
});

describe("useFilterParams — toggleFilter", () => {
  it("adds a filter value when it is not currently active", () => {
    const { result } = renderHook(() => useFilterParams(), { wrapper: wrapper() });
    act(() => result.current.toggleFilter("source", "FDOT 2019"));
    expect(result.current.activeFilters.source).toEqual(["FDOT 2019"]);
    expect(result.current.hasActiveFilters).toBe(true);
  });

  it("removes a filter value when it is already active (toggle off)", () => {
    const { result } = renderHook(() => useFilterParams(), { wrapper: wrapper("/?source=FDOT+2019") });
    act(() => result.current.toggleFilter("source", "FDOT 2019"));
    expect(result.current.activeFilters.source).toBeUndefined();
    expect(result.current.hasActiveFilters).toBe(false);
  });

  it("supports multi-select within a dimension", () => {
    const { result } = renderHook(() => useFilterParams(), { wrapper: wrapper("/?source=FDOT+2019") });
    act(() => result.current.toggleFilter("source", "JTA 2021"));
    expect(result.current.activeFilters.source).toEqual(["FDOT 2019", "JTA 2021"]);
  });

  it("removing one value preserves other selected values in the dimension", () => {
    const { result } = renderHook(() => useFilterParams(), {
      wrapper: wrapper("/?source=FDOT+2019&source=JTA+2021"),
    });
    act(() => result.current.toggleFilter("source", "FDOT 2019"));
    expect(result.current.activeFilters.source).toEqual(["JTA 2021"]);
  });

  it("supports filters across multiple dimensions simultaneously", () => {
    const { result } = renderHook(() => useFilterParams(), { wrapper: wrapper() });
    act(() => result.current.toggleFilter("source", "FDOT 2019"));
    act(() => result.current.toggleFilter("category", "Transit"));
    expect(result.current.activeFilters.source).toEqual(["FDOT 2019"]);
    expect(result.current.activeFilters.category).toEqual(["Transit"]);
  });
});

describe("useFilterParams — clearFilters", () => {
  it("removes all filter dimensions and search from the URL", () => {
    const { result } = renderHook(() => useFilterParams(), {
      wrapper: wrapper("/?q=bus&source=FDOT+2019&category=Transit"),
    });
    act(() => result.current.clearFilters());
    expect(result.current.search).toBe("");
    expect(result.current.activeFilters).toEqual({});
    expect(result.current.hasActiveFilters).toBe(false);
  });

  it("preserves sort params when clearing filters", () => {
    const { result } = renderHook(() => useFilterParams(), {
      wrapper: wrapper("/?q=bus&source=FDOT+2019&sortBy=subLabel&sortDir=desc"),
    });
    act(() => result.current.clearFilters());
    expect(result.current.search).toBe("");
    expect(result.current.activeFilters).toEqual({});
    expect(result.current.sortField).toBe("subLabel");
    expect(result.current.sortDirection).toBe("desc");
  });
});

describe("useFilterParams — setSort", () => {
  it("sets sort field and direction in URL", () => {
    const { result } = renderHook(() => useFilterParams(), { wrapper: wrapper() });
    act(() => result.current.setSort("subLabel", "desc"));
    expect(result.current.sortField).toBe("subLabel");
    expect(result.current.sortDirection).toBe("desc");
  });

  it("updating sort preserves existing filter and search params", () => {
    const { result } = renderHook(() => useFilterParams(), {
      wrapper: wrapper("/?q=bus&source=FDOT+2019"),
    });
    act(() => result.current.setSort("subLabel", "asc"));
    expect(result.current.search).toBe("bus");
    expect(result.current.activeFilters.source).toEqual(["FDOT 2019"]);
    expect(result.current.sortField).toBe("subLabel");
  });
});