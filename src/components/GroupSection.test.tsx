import { act, fireEvent, render, screen } from "@testing-library/react";
import { useReducer, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDemoData, createTask } from "../data/demo";
import { applyFilters, groupProgress } from "../lib/filters";
import { boardReducer } from "../state/boardReducer";
import type { TaskActions } from "../types";
import { GroupSection } from "./GroupSection";

const THIS_WEEK = 0;

interface HarnessProps {
  /** Search term applied through the shared filter helper before rendering. */
  search?: string;
  statusFilter?: "all" | "done";
}

function Harness({ search = "", statusFilter = "all" }: HarnessProps) {
  const [board, dispatch] = useReducer(boardReducer, undefined, createDemoData);
  const [removingTaskIds] = useState<string[]>([]);

  const rawGroup = board.groups[THIS_WEEK];
  const filteredGroup =
    applyFilters([rawGroup], { search, statusFilter, groupFilter: "all" })[0] ?? rawGroup;

  const actions: TaskActions = {
    onCycleStatus: (taskId) => dispatch({ type: "cycle-status", taskId }),
    onCyclePriority: (taskId) => dispatch({ type: "cycle-priority", taskId }),
    onCycleOwner: (taskId) => dispatch({ type: "cycle-owner", taskId }),
    onSetDueDate: (taskId, dueDate) => dispatch({ type: "set-due-date", taskId, dueDate }),
    onUpdateTitle: (taskId, title) => dispatch({ type: "update-task", taskId, patch: { title } }),
    onDeleteTask: (taskId) => dispatch({ type: "delete-task", taskId }),
  };

  return (
    <GroupSection
      group={filteredGroup}
      progress={groupProgress(rawGroup)}
      removingTaskIds={removingTaskIds}
      celebratingTaskId={null}
      actions={actions}
      onToggleGroup={(groupId) => dispatch({ type: "toggle-group", groupId })}
      onRenameGroup={(groupId, name) => dispatch({ type: "rename-group", groupId, name })}
      onAddTask={(groupId, title) =>
        dispatch({ type: "add-task", groupId, task: createTask({ title }) })
      }
    />
  );
}

describe("GroupSection", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders a colour-coded, collapsible header with the visible task count", () => {
    render(<Harness />);

    expect(screen.getByTestId("group-section")).toHaveAttribute("data-group-id", "g-this-week");
    expect(screen.getAllByRole("heading", { level: 2 })[0]).toHaveTextContent("This Week");
    expect(screen.getByTestId("group-count")).toHaveTextContent("4 tasks");
    expect(screen.getByTestId("group-toggle")).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByTestId("task-row")).toHaveLength(4);
  });

  it("collapses and expands the task list", () => {
    render(<Harness />);

    fireEvent.click(screen.getByTestId("group-toggle"));

    expect(screen.getByTestId("group-toggle")).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByTestId("task-row")).not.toBeInTheDocument();
    expect(screen.queryByTestId("group-body")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("group-toggle"));

    expect(screen.getByTestId("group-toggle")).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByTestId("task-row")).toHaveLength(4);
  });

  describe("inline rename", () => {
    it("saves a new name on Enter", () => {
      render(<Harness />);

      fireEvent.click(screen.getByTestId("group-name"));
      const input = screen.getByTestId("group-name-input");
      expect(input).toHaveValue("This Week");

      fireEvent.change(input, { target: { value: "This Fortnight" } });
      fireEvent.keyDown(input, { key: "Enter" });

      expect(screen.queryByTestId("group-name-input")).not.toBeInTheDocument();
      expect(screen.getByTestId("group-name")).toHaveTextContent("This Fortnight");
    });

    it("submits the form path too", () => {
      render(<Harness />);

      fireEvent.click(screen.getByTestId("group-name"));
      const input = screen.getByTestId("group-name-input");
      fireEvent.change(input, { target: { value: "Sprint Zero" } });
      fireEvent.submit(input.closest("form") as HTMLFormElement);

      expect(screen.getByTestId("group-name")).toHaveTextContent("Sprint Zero");
    });

    it("discards the draft on Escape", () => {
      render(<Harness />);

      fireEvent.click(screen.getByTestId("group-name"));
      const input = screen.getByTestId("group-name-input");
      fireEvent.change(input, { target: { value: "Nope" } });
      fireEvent.keyDown(input, { key: "Escape" });

      expect(screen.getByTestId("group-name")).toHaveTextContent("This Week");
    });
  });

  describe("inline add task", () => {
    it("creates a task from Enter and keeps the field open, cleared and focused", () => {
      render(<Harness />);

      fireEvent.click(screen.getByTestId("add-task-button"));
      const input = screen.getByTestId("add-task-input");

      fireEvent.change(input, { target: { value: "Ship the launch checklist" } });
      fireEvent.keyDown(input, { key: "Enter" });

      const titles = screen.getAllByTestId("task-title").map((node) => node.textContent);
      expect(titles).toContain("Ship the launch checklist");
      expect(screen.getAllByTestId("task-row")).toHaveLength(5);

      const field = screen.getByTestId("add-task-input");
      expect(field).toHaveValue("");
      expect(field).toHaveFocus();
    });

    it("creates a task with the documented defaults", () => {
      render(<Harness />);

      fireEvent.click(screen.getByTestId("add-task-button"));
      const input = screen.getByTestId("add-task-input");
      fireEvent.change(input, { target: { value: "Fresh work" } });
      fireEvent.submit(input.closest("form") as HTMLFormElement);

      const rows = screen.getAllByTestId("task-row");
      const created = rows[rows.length - 1];
      expect(created.querySelector('[data-testid="status-pill"]')).toHaveAttribute(
        "data-status",
        "working"
      );
      expect(created.querySelector('[data-testid="priority-pill"]')).toHaveAttribute(
        "data-priority",
        "medium"
      );
      expect(created.querySelector('[data-testid="owner-badge"]')).toHaveAttribute(
        "data-owner",
        "You"
      );
      expect(created.querySelector('[data-testid="date-empty"]')).not.toBeNull();
    });

    it("creates nothing on Escape", () => {
      render(<Harness />);

      fireEvent.click(screen.getByTestId("add-task-button"));
      const input = screen.getByTestId("add-task-input");
      fireEvent.change(input, { target: { value: "Abandoned idea" } });
      fireEvent.keyDown(input, { key: "Escape" });

      expect(screen.getAllByTestId("task-row")).toHaveLength(4);
      expect(screen.queryByTestId("add-task-input")).not.toBeInTheDocument();
      expect(screen.getByTestId("add-task-button")).toBeInTheDocument();
    });

    it("ignores a blank submission", () => {
      render(<Harness />);

      fireEvent.click(screen.getByTestId("add-task-button"));
      const input = screen.getByTestId("add-task-input");
      fireEvent.change(input, { target: { value: "   " } });
      fireEvent.keyDown(input, { key: "Enter" });

      expect(screen.getAllByTestId("task-row")).toHaveLength(4);
      expect(screen.getByTestId("add-task-input")).toBeInTheDocument();
    });
  });

  describe("progress bar", () => {
    it("reports done over total and the percentage as a progressbar", () => {
      render(<Harness />);

      const progress = screen.getByTestId("group-progress");
      expect(progress).toHaveAttribute("role", "progressbar");
      expect(progress).toHaveAttribute("aria-valuemin", "0");
      expect(progress).toHaveAttribute("aria-valuemax", "100");
      expect(progress).toHaveAttribute("aria-valuenow", "25");
      expect(progress).toHaveAccessibleName("This Week progress");
      expect(screen.getByText("1/4 · 25%")).toBeInTheDocument();
    });

    it("still reports every task while filters hide some rows", () => {
      render(<Harness search="launch" />);

      expect(screen.getAllByTestId("task-row")).toHaveLength(1);
      expect(screen.getByTestId("group-progress")).toHaveAttribute("aria-valuenow", "25");
      expect(screen.getByTestId("group-count")).toHaveTextContent("1 of 4 tasks");
      expect(screen.getByText("1/4 · 25%")).toBeInTheDocument();
    });

    it("renders an empty-state message when nothing matches", () => {
      render(<Harness search="nothing-matches-this" />);

      expect(screen.queryAllByTestId("task-row")).toHaveLength(0);
      expect(screen.getByTestId("group-empty")).toHaveTextContent("No tasks here yet");
    });

    it("updates when a task is marked Done", () => {
      render(<Harness />);

      fireEvent.click(screen.getAllByTestId("status-pill")[0]); // working -> done
      act(() => {
        vi.advanceTimersByTime(0);
      });

      expect(screen.getByTestId("group-progress")).toHaveAttribute("aria-valuenow", "50");
      expect(screen.getByText("2/4 · 50%")).toBeInTheDocument();
    });
  });
});
