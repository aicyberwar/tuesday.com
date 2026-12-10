import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createDemoData } from "../data/demo";
import { applyFilters } from "../lib/filters";
import type { TaskActions } from "../types";
import { BoardTableView } from "./BoardTableView";

const RAW_GROUPS = createDemoData().groups;

function mockActions(): TaskActions {
  return {
    onCycleStatus: vi.fn(),
    onCyclePriority: vi.fn(),
    onCycleOwner: vi.fn(),
    onSetDueDate: vi.fn(),
    onUpdateTitle: vi.fn(),
    onDeleteTask: vi.fn(),
  };
}

function renderTable(overrides: Partial<Parameters<typeof BoardTableView>[0]> = {}) {
  const handlers = {
    onToggleGroup: vi.fn(),
    onRenameGroup: vi.fn(),
    onAddTask: vi.fn(),
    onAddGroup: vi.fn(),
  };

  render(
    <BoardTableView
      groups={RAW_GROUPS}
      rawGroups={RAW_GROUPS}
      removingTaskIds={[]}
      celebratingTaskId={null}
      actions={mockActions()}
      {...handlers}
      {...overrides}
    />
  );

  return handlers;
}

describe("BoardTableView", () => {
  it("renders one group section per group and a table-style header row", () => {
    renderTable();

    expect(screen.getAllByTestId("group-section")).toHaveLength(3);
    expect(screen.getByTestId("board-table")).toBeInTheDocument();
    expect(screen.getByText("Due date")).toBeInTheDocument();
    expect(screen.getAllByTestId("task-row")).toHaveLength(11);
  });

  it("wraps the wide body in a horizontal scroll container", () => {
    renderTable();

    const shell = screen.getByTestId("board-table").querySelector(".scroll-x");
    expect(shell).not.toBeNull();
    expect(shell?.querySelector(".table-shell")).not.toBeNull();
  });

  it("keeps a filtered group's shell and derives progress from the raw group", () => {
    const filtered = applyFilters(RAW_GROUPS, {
      search: "launch",
      statusFilter: "all",
      groupFilter: "all",
    });

    renderTable({ groups: filtered });

    expect(screen.getAllByTestId("group-section")).toHaveLength(3);
    expect(screen.getAllByTestId("task-row")).toHaveLength(1);

    const first = screen.getAllByTestId("group-section")[0];
    expect(within(first).getByTestId("group-count")).toHaveTextContent("1 of 4 tasks");
    expect(within(first).getByTestId("group-progress")).toHaveAttribute("aria-valuenow", "25");
  });

  it("shows an empty state for a group with no visible tasks", () => {
    const filtered = applyFilters(RAW_GROUPS, {
      search: "nothing-matches-this",
      statusFilter: "all",
      groupFilter: "all",
    });

    renderTable({ groups: filtered });

    expect(screen.getAllByTestId("group-empty")).toHaveLength(3);
    expect(screen.queryAllByTestId("task-row")).toHaveLength(0);
  });

  it("creates a group from the inline naming control", () => {
    const { onAddGroup } = renderTable();

    fireEvent.click(screen.getByTestId("add-group"));
    const input = screen.getByTestId("add-group-input");
    expect(input).toHaveAccessibleName("New group name");

    fireEvent.change(input, { target: { value: "Ideas" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(onAddGroup).toHaveBeenCalledWith("Ideas");
    expect(screen.queryByTestId("add-group-input")).not.toBeInTheDocument();
  });

  it("cancels group creation on Escape and ignores blanks", () => {
    const { onAddGroup } = renderTable();

    fireEvent.click(screen.getByTestId("add-group"));
    let input = screen.getByTestId("add-group-input");
    fireEvent.change(input, { target: { value: "   " } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onAddGroup).not.toHaveBeenCalled();

    input = screen.getByTestId("add-group-input");
    fireEvent.change(input, { target: { value: "Nope" } });
    fireEvent.keyDown(input, { key: "Escape" });

    expect(onAddGroup).not.toHaveBeenCalled();
    expect(screen.getByTestId("add-group")).toBeInTheDocument();
  });

  it("forwards group toggles, renames, and row actions", () => {
    const onToggleGroup = vi.fn();
    const onAddTask = vi.fn();
    const actions = mockActions();

    render(
      <BoardTableView
        groups={RAW_GROUPS}
        rawGroups={RAW_GROUPS}
        removingTaskIds={[]}
        celebratingTaskId={null}
        actions={actions}
        onToggleGroup={onToggleGroup}
        onRenameGroup={vi.fn()}
        onAddTask={onAddTask}
        onAddGroup={vi.fn()}
      />
    );

    const first = screen.getAllByTestId("group-section")[0];
    fireEvent.click(within(first).getByTestId("group-toggle"));
    expect(onToggleGroup).toHaveBeenCalledWith("g-this-week");

    fireEvent.click(within(first).getAllByTestId("status-pill")[0]);
    expect(actions.onCycleStatus).toHaveBeenCalledWith("t-launch-brief");

    fireEvent.click(within(first).getAllByTestId("delete-task")[0]);
    expect(actions.onDeleteTask).toHaveBeenCalledWith("t-launch-brief");

    fireEvent.click(within(first).getByTestId("add-task-button"));
    const input = within(first).getByTestId("add-task-input");
    fireEvent.change(input, { target: { value: "New work" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onAddTask).toHaveBeenCalledWith("g-this-week", "New work");
  });

  it("marks rows for removal while the exit animation plays", () => {
    renderTable({ removingTaskIds: ["t-launch-brief"] });

    const first = screen.getAllByTestId("group-section")[0];
    expect(within(first).getAllByTestId("task-row")[0]).toHaveAttribute("data-removing", "true");
  });
});
