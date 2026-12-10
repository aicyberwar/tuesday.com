import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CELEBRATION_MS, useBoard } from "../state/useBoard";
import type { TaskActions } from "../types";
import { ROW_ANIMATION_MS, TaskRow } from "./TaskRow";

/** Renders one real store-backed row so interactions mutate actual board state. */
function TaskRowHarness({ taskId }: { taskId: string }) {
  const board = useBoard();
  const task = board.board.groups.flatMap((group) => group.tasks).find((it) => it.id === taskId);

  if (!task) return <span data-testid="task-missing" />;

  const actions: TaskActions = {
    onCycleStatus: board.cycleStatus,
    onCyclePriority: board.cyclePriority,
    onCycleOwner: board.cycleOwner,
    onSetDueDate: board.setDueDate,
    onUpdateTitle: board.updateTaskTitle,
    onDeleteTask: board.deleteTask,
  };

  return (
    <TaskRow
      task={task}
      removing={board.removingTaskIds.includes(task.id)}
      celebrating={board.celebratingTaskId === task.id}
      actions={actions}
    />
  );
}

function statusPill(): HTMLElement {
  return screen.getByTestId("status-pill");
}

describe("TaskRow", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it("renders the title and every shared interactive atom", () => {
    render(<TaskRowHarness taskId="t-launch-brief" />);

    expect(screen.getByTestId("task-row")).toHaveAttribute("data-task-id", "t-launch-brief");
    expect(screen.getByTestId("task-title")).toHaveTextContent("Draft the launch brief");
    expect(statusPill()).toHaveAttribute("data-status", "working");
    expect(screen.getByTestId("priority-pill")).toHaveAttribute("data-priority", "high");
    expect(screen.getByTestId("owner-badge")).toHaveAttribute("data-owner", "You");
    expect(screen.getByTestId("date-input")).toBeInTheDocument();
  });

  it("tags each cell so the mobile reflow can place it", () => {
    render(<TaskRowHarness taskId="t-launch-brief" />);

    const row = screen.getByTestId("task-row");
    for (const area of ["title", "status", "priority", "owner", "date", "actions"]) {
      expect(row.querySelector(`.task-cell--${area}`)).not.toBeNull();
    }
  });

  it("shows the No date affordance for an unscheduled task", () => {
    render(<TaskRowHarness taskId="t-mobile-nav" />);

    expect(screen.getByTestId("date-empty")).toHaveTextContent("No date");
    expect(screen.getByTestId("date-input")).toHaveValue("");
  });

  it("names the delete control after the task it removes", () => {
    render(<TaskRowHarness taskId="t-csv-export" />);

    expect(
      screen.getByRole("button", { name: "Delete task Fix CSV export encoding bug" })
    ).toBe(screen.getByTestId("delete-task"));
  });

  describe("entrance animation", () => {
    it("applies the row-enter class on mount and clears it after 200ms", () => {
      render(<TaskRowHarness taskId="t-launch-brief" />);

      expect(screen.getByTestId("task-row").className).toContain("task-row--entering");

      act(() => {
        vi.advanceTimersByTime(ROW_ANIMATION_MS);
      });

      expect(screen.getByTestId("task-row").className).not.toContain("task-row--entering");
    });

    it("keeps the entrance inside the 150-250ms motion band", () => {
      expect(ROW_ANIMATION_MS).toBeGreaterThanOrEqual(150);
      expect(ROW_ANIMATION_MS).toBeLessThanOrEqual(250);
    });
  });

  describe("status", () => {
    it("cycles working -> done and celebrates for 600ms", () => {
      render(<TaskRowHarness taskId="t-launch-brief" />);

      fireEvent.click(statusPill());

      expect(statusPill()).toHaveAttribute("data-status", "done");
      expect(statusPill()).toHaveAttribute("data-celebrating", "true");
      expect(screen.getByRole("button", { name: "Status: Done. Activate to change." })).toBe(
        statusPill()
      );

      act(() => {
        vi.advanceTimersByTime(CELEBRATION_MS);
      });

      expect(screen.getByTestId("status-pill")).not.toHaveAttribute("data-celebrating");
      expect(screen.getByTestId("status-pill")).toHaveAttribute("data-status", "done");
    });

    it("keeps cycling beyond Done without celebrating", () => {
      render(<TaskRowHarness taskId="t-brand-mockups" />);
      expect(statusPill()).toHaveAttribute("data-status", "done");

      fireEvent.click(statusPill());

      expect(statusPill()).toHaveAttribute("data-status", "stuck");
      expect(statusPill()).not.toHaveAttribute("data-celebrating");
    });
  });

  it("cycles priority and owner on click", () => {
    render(<TaskRowHarness taskId="t-launch-brief" />);

    fireEvent.click(screen.getByTestId("priority-pill"));
    expect(screen.getByTestId("priority-pill")).toHaveAttribute("data-priority", "low");

    fireEvent.click(screen.getByTestId("owner-badge"));
    expect(screen.getByTestId("owner-badge")).toHaveAttribute("data-owner", "Ada");
  });

  it("sets and clears the due date", () => {
    render(<TaskRowHarness taskId="t-mobile-nav" />);

    fireEvent.change(screen.getByTestId("date-input"), { target: { value: "2030-06-15" } });
    expect(screen.getByTestId("date-input")).toHaveValue("2030-06-15");
    expect(screen.queryByTestId("date-empty")).not.toBeInTheDocument();

    fireEvent.change(screen.getByTestId("date-input"), { target: { value: "" } });
    expect(screen.getByTestId("date-input")).toHaveValue("");
    expect(screen.getByTestId("date-empty")).toHaveTextContent("No date");
  });

  describe("inline title editing", () => {
    it("opens the editor, saves on Enter, and closes", () => {
      render(<TaskRowHarness taskId="t-launch-brief" />);

      fireEvent.click(screen.getByTestId("task-title"));
      const input = screen.getByTestId("task-title-input");
      expect(input).toHaveValue("Draft the launch brief");

      fireEvent.change(input, { target: { value: "Draft the launch brief v2" } });
      fireEvent.keyDown(input, { key: "Enter" });

      expect(screen.queryByTestId("task-title-input")).not.toBeInTheDocument();
      expect(screen.getByTestId("task-title")).toHaveTextContent("Draft the launch brief v2");
    });

    it("discards the draft on Escape", () => {
      render(<TaskRowHarness taskId="t-launch-brief" />);

      fireEvent.click(screen.getByTestId("task-title"));
      const input = screen.getByTestId("task-title-input");
      fireEvent.change(input, { target: { value: "Throw this away" } });
      fireEvent.keyDown(input, { key: "Escape" });

      expect(screen.queryByTestId("task-title-input")).not.toBeInTheDocument();
      expect(screen.getByTestId("task-title")).toHaveTextContent("Draft the launch brief");
    });
  });

  describe("deletion", () => {
    it("plays the exit animation before the row leaves the DOM", () => {
      render(<TaskRowHarness taskId="t-csv-export" />);

      fireEvent.click(screen.getByTestId("delete-task"));

      expect(screen.getByTestId("task-row")).toHaveAttribute("data-removing", "true");
      expect(screen.getByTestId("task-row").className).toContain("task-row--removing");

      act(() => {
        vi.advanceTimersByTime(ROW_ANIMATION_MS);
      });

      expect(screen.getByTestId("task-missing")).toBeInTheDocument();
      expect(screen.queryByTestId("task-row")).not.toBeInTheDocument();
    });
  });
});
