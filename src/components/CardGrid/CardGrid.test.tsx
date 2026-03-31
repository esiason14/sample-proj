import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { CardGrid } from "./CardGrid";
import { MemoryRouter } from "react-router-dom";

const mockCards = [
  {
    id: "poverty",
    label: "Poverty Statistics for Jacksonville Urban Area",
    queryType: "sample",
    imageUrl: "https://cdn.urbansdk.com/exampledata/poverty.png",
    description: "Total population for whom poverty status is determined.",
    subLabel: "US Census 2019",
    visible: true,
    dataUrl: "https://cdn.urbansdk.com/exampledata/poverty-jacksonville.json",
    configUrl: "https://cdn.urbansdk.com/exampledata/config.json",
  },
  {
    id: "traffic-count",
    label: "Traffic Counts (AADT) for Jacksonville Urban Area",
    queryType: "sample",
    imageUrl: "https://cdn.urbansdk.com/exampledata/education-attainment.png",
    description: "Annual average daily traffic counts from 2019.",
    subLabel: "FDOT 2019",
    visible: true,
    dataUrl: "https://cdn.urbansdk.com/exampledata/traffic-counts.json",
    configUrl: "https://cdn.urbansdk.com/exampledata/config.json",
  },
  {
    id: "schools",
    label: "School Locations for Jacksonville Urban Area",
    queryType: "sample",
    imageUrl: "https://cdn.urbansdk.com/exampledata/schools.png",
    description: "School locations across Jacksonville.",
    subLabel: "National Center for Education Statistics",
    visible: true,
    dataUrl: "https://cdn.urbansdk.com/exampledata/schools.json",
    configUrl: "https://cdn.urbansdk.com/exampledata/config.json",
  },
];

function renderGrid(props: Partial<React.ComponentProps<typeof CardGrid>> = {}) {
  return render(
    <MemoryRouter>
      <CardGrid cards={mockCards} totalCount={mockCards.length} search="" {...props} />
    </MemoryRouter>,
  );
}

describe("CardGrid", () => {
  it("renders all cards", () => {
    renderGrid();
    expect(screen.getByText("Poverty Statistics for Jacksonville Urban Area")).toBeInTheDocument();
    expect(screen.getByText("Traffic Counts (AADT) for Jacksonville Urban Area")).toBeInTheDocument();
    expect(screen.getByText("School Locations for Jacksonville Urban Area")).toBeInTheDocument();
    expect(screen.getByText("Showing 3 of 3 datasets")).toBeInTheDocument();
  });

  it("shows correct count when totalCount differs from cards length", () => {
    renderGrid({ cards: [mockCards[0]], totalCount: 10 });
    expect(screen.getByText("Showing 1 of 10 datasets")).toBeInTheDocument();
  });

  it("returns null when cards array is empty", () => {
    const { container } = renderGrid({ cards: [], totalCount: 3 });
    expect(container.querySelector(".card-grid")).not.toBeInTheDocument();
  });

  it("opens detail modal when clicking a card", async () => {
    const user = userEvent.setup();
    renderGrid();
    const card = screen
      .getByText("Poverty Statistics for Jacksonville Urban Area")
      .closest("button")!;
    await user.click(card);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Dataset ID")).toBeInTheDocument();
  });

  it("closes detail modal with close button", async () => {
    const user = userEvent.setup();
    renderGrid();
    const card = screen
      .getByText("Poverty Statistics for Jacksonville Urban Area")
      .closest("button")!;
    await user.click(card);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    const closeBtn = screen.getByLabelText("Close detail view");
    await user.click(closeBtn);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
