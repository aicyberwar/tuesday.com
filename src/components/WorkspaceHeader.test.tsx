import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createDemoData } from "../data/demo";
import { WorkspaceHeader } from "./WorkspaceHeader";

const GROUPS = createDemoData().groups;

function renderHeader(overrides: Partial<Parameters<typeof WorkspaceHeader>[0]> = {}) {
  const handlers = {
    onSearchChange: vi.fn(),
    onStatusFilterChange: vi.fn(),
    onGroupFilterChange: vi.fn(),
    onViewModeChange: vi.fn(),
    onResetDemo: vi.fn(),
  };

  render(
    <WorkspaceHeader
      groups={GROUPS}
      search=""
      statusFilter="all"
      groupFilter="all"
      viewMode="table"
      totalTaskCount={11}
      visibleTaskCount={11}
      {...handlers}
      {...overrides}
    />
  );

  return handlers;
}

describe("WorkspaceHeader", () => {
  it("renders the product title and the visible/total summary", () => {
    renderHeader({ visibleTaskCount: 4 });

    expect(screen.getByTestId("workspace-header")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Tuesday.com");
    expect(screen.getByText("4 of 11 tasks visible")).toBeInTheDocument();
  });

  it("labels and reports the search field", () => {
    const { onSearchChange } = renderHeader();

    const input = screen.getByTestId("search-input");
    expect(input).toHaveAccessibleName("Search");

    fireEvent.change(input, { target: { value: "launch" } });
    expect(onSearchChange).toHaveBeenCalledWith("launch");
  });

  it("offers All plus the four statuses", () => {
    const { onStatusFilterChange } = renderHeader();

    const options = within(screen.getByTestId("status-filter"))
      .getAllByRole("option")
      .map((option) => option.textContent);
    expect(options).toEqual(["All statuses", "Working on it", "Done", "Stuck", "Scheduled"]);

    fireEvent.change(screen.getByTestId("status-filter"), { target: { value: "stuck" } });
    expect(onStatusFilterChange).toHaveBeenCalledWith("stuck");
  });

  it("offers All plus every group name", () => {
    const { onGroupFilterChange } = renderHeader();

    const options = within(screen.getByTestId("group-filter"))
      .getAllByRole("option")
      .map((option) => option.textContent);
    expect(options).toEqual(["All groups", "This Week", "Next Sprint", "Backlog"]);

    fireEvent.change(screen.getByTestId("group-filter"), { target: { value: "g-backlog" } });
    expect(onGroupFilterChange).toHaveBeenCalledWith("g-backlog");
  });

  it("marks the active view with aria-pressed and switches on click", () => {
    const { onViewModeChange } = renderHeader({ viewMode: "kanban" });

    const toolbar = screen.getByRole("toolbar", { name: "Board view" });
    expect(toolbar).toBeInTheDocument();

    expect(screen.getByTestId("view-table")).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByTestId("view-kanban")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("view-schedule")).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(screen.getByTestId("view-schedule"));
    expect(onViewModeChange).toHaveBeenCalledWith("schedule");
  });

  it("resets the demo data on demand", () => {
    const { onResetDemo } = renderHeader();

    fireEvent.click(screen.getByTestId("reset-demo"));

    expect(onResetDemo).toHaveBeenCalledTimes(1);
  });
});
