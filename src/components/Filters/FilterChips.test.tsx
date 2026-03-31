import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FilterChips } from "./FilterChips";

const options = ["US Census 2019", "FDOT 2019", "JTA 2021"];

describe("FilterChips", () => {
  it("renders all filter options with label", () => {
    render(
      <FilterChips label="Data Source" options={options} active={[]} onToggle={vi.fn()} />,
    );
    expect(screen.getByText("Data Source")).toBeInTheDocument();
    options.forEach((option) => {
      expect(screen.getByText(option)).toBeInTheDocument();
    });
  });

  it("marks active filters with aria-pressed", () => {
    render(
      <FilterChips
        label="Source"
        options={options}
        active={["FDOT 2019"]}
        onToggle={vi.fn()}
      />,
    );
    expect(screen.getByText("FDOT 2019").closest("button")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText("US Census 2019").closest("button")).toHaveAttribute("aria-pressed", "false");
  });

  it("calls onToggle when a chip is clicked", async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    render(
      <FilterChips label="Source" options={options} active={[]} onToggle={onToggle} />,
    );
    await user.click(screen.getByText("US Census 2019"));
    expect(onToggle).toHaveBeenCalledWith("US Census 2019");
  });

  it("supports multi-select (multiple active filters)", () => {
    render(
      <FilterChips
        label="Source"
        options={options}
        active={["US Census 2019", "FDOT 2019"]}
        onToggle={vi.fn()}
      />,
    );
    const buttons = screen.getAllByRole("button");
    const pressed = buttons.filter((b) => b.getAttribute("aria-pressed") === "true");
    expect(pressed).toHaveLength(2);
  });

  it("displays faceted counts when provided", () => {
    const counts = new Map([
      ["US Census 2019", 8],
      ["FDOT 2019", 2],
      ["JTA 2021", 3],
    ]);
    render(
      <FilterChips
        label="Source"
        options={options}
        active={[]}
        counts={counts}
        onToggle={vi.fn()}
      />,
    );
    expect(screen.getByText("8")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });
});
