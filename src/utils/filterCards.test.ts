import { describe, expect, it } from "vitest";
import { computeFacetCounts, filterAndSortCards } from "./filterCards";
import type { Card } from "../types";

const cards: Card[] = [
  {
    id: "poverty",
    label: "Poverty Statistics for Jacksonville Urban Area",
    queryType: "sample",
    imageUrl: "",
    description: "Total population for whom poverty status is determined.",
    subLabel: "US Census 2019",
    visible: true,
    dataUrl: "https://cdn.urbansdk.com/exampledata/poverty-jacksonville.json",
    configUrl: "",
  },
  {
    id: "traffic-count",
    label: "Traffic Counts (AADT) for Jacksonville Urban Area",
    queryType: "sample",
    imageUrl: "",
    description: "Annual average daily traffic counts from 2019.",
    subLabel: "FDOT 2019",
    visible: true,
    dataUrl: "https://cdn.urbansdk.com/exampledata/traffic-counts.json",
    configUrl: "",
  },
  {
    id: "bus-stops",
    label: "Bus Stops for Jacksonville Urban Area",
    queryType: "sample",
    imageUrl: "",
    description: "Bus stop locations across Jacksonville.",
    subLabel: "JTA 2021",
    visible: true,
    dataUrl: "https://cdn.urbansdk.com/exampledata/bus-stops.json",
    configUrl: "",
  },
];

describe("filterAndSortCards", () => {
  it("returns all cards when no filters are applied", () => {
    const result = filterAndSortCards(cards, "", {}, "label", "asc");
    expect(result).toHaveLength(3);
  });

  it("filters by single dimension (source)", () => {
    const result = filterAndSortCards(cards, "", { source: ["FDOT 2019"] }, "label", "asc");
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("traffic-count");
  });

  it("filters by single dimension (category)", () => {
    const result = filterAndSortCards(cards, "", { category: ["Transit"] }, "label", "asc");
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("bus-stops");
  });

  it("supports multi-select within a dimension (OR)", () => {
    const result = filterAndSortCards(
      cards,
      "",
      { source: ["FDOT 2019", "JTA 2021"] },
      "label",
      "asc",
    );
    expect(result).toHaveLength(2);
  });

  it("ANDs across dimensions", () => {
    const result = filterAndSortCards(
      cards,
      "",
      { source: ["US Census 2019"], category: ["Demographics"] },
      "label",
      "asc",
    );
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("poverty");
  });

  it("ANDs across dimensions — no overlap yields empty", () => {
    const result = filterAndSortCards(
      cards,
      "",
      { source: ["FDOT 2019"], category: ["Demographics"] },
      "label",
      "asc",
    );
    expect(result).toHaveLength(0);
  });

  it("filters by search query across label", () => {
    const result = filterAndSortCards(cards, "poverty", {}, "label", "asc");
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("poverty");
  });

  it("combines search and multi-dimension filters", () => {
    const result = filterAndSortCards(
      cards,
      "bus",
      { category: ["Transit"] },
      "label",
      "asc",
    );
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("bus-stops");
  });

  it("search is case-insensitive", () => {
    const result = filterAndSortCards(cards, "POVERTY", {}, "label", "asc");
    expect(result).toHaveLength(1);
  });

  it("sorts by label descending", () => {
    const result = filterAndSortCards(cards, "", {}, "label", "desc");
    expect(result[0].id).toBe("traffic-count");
    expect(result[2].id).toBe("bus-stops");
  });

  it("sorts by subLabel ascending", () => {
    const result = filterAndSortCards(cards, "", {}, "subLabel", "asc");
    expect(result[0].subLabel).toBe("FDOT 2019");
    expect(result[2].subLabel).toBe("US Census 2019");
  });

  it("does not mutate the original array", () => {
    const original = [...cards];
    filterAndSortCards(cards, "", {}, "label", "desc");
    expect(cards).toEqual(original);
  });
});

describe("computeFacetCounts", () => {
  it("counts all options for source dimension", () => {
    const counts = computeFacetCounts(cards, "", {}, "source");
    expect(counts.get("US Census 2019")).toBe(1);
    expect(counts.get("FDOT 2019")).toBe(1);
    expect(counts.get("JTA 2021")).toBe(1);
  });

  it("counts reflect cross-dimension filtering", () => {
    // When category=Infrastructure is active, only traffic-count matches,
    // so source facet should show FDOT 2019 = 1, others = 0
    const counts = computeFacetCounts(cards, "", { category: ["Infrastructure"] }, "source");
    expect(counts.get("FDOT 2019")).toBe(1);
    expect(counts.has("US Census 2019")).toBe(false);
    expect(counts.has("JTA 2021")).toBe(false);
  });

  it("counts reflect search filtering", () => {
    const counts = computeFacetCounts(cards, "bus", {}, "source");
    expect(counts.get("JTA 2021")).toBe(1);
    expect(counts.has("FDOT 2019")).toBe(false);
  });
});
