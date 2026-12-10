import { fireEvent, render, screen, within } from "@testing-library/react";
import { useReducer } from "react";
import { describe, expect, it, vi } from "vitest";
import { createDemoData } from "../data/demo";
import { applyFilters } from "../lib/filters";
import { boardReducer } from "../state/boardReducer";
import type { TaskActions, TaskGroup } from "../types";
import { KanbanView } from "./KanbanView";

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

function columnFor(status: string): HTMLElement {
  const column = screen
    .queryAllByTestId("kanban-column")
    .find((node) => node.getAttribute("data-status") === status);
  if (!column) throw new Error(`No kanban column for ${status}`);
  return column;
}

/** Real reducer-backed board so status cycling actually moves cards. */
function LiveKanban({ groups }: { groups: readonly TaskGroup[] }) {
  const [board, dispatch] = useReducer(boardReducer, undefined, createDemoData);
  const actions: TaskActions = {
    onCycleStatus: (taskId) => dispatch({ type: "cycle-status", taskId }),
    onCyclePriority: (taskId) => dispatch({ type: "cycle-priority", taskId }),
    onCycleOwner: (taskId) => dispatch({ type: "cycle-owner", taskId }),
    onSetDueDate: (taskId, dueDate) => dispatch({ type: "set-due-date", taskId, dueDate }),
    onUpdateTitle: (taskId, title) => dispatch({ type: "update-task", taskId, patch: { title } }),
    onDeleteTask: (taskId) => dispatch({ type: "delete-task", taskId }),
  };

  const visible = groups === RAW_GROUPS ? board.groups : groups;

  return <KanbanView groups={visible} celebratingTaskId={null} actions={actions} />;
}

describe("KanbanView", () => {
  it("renders one column per status in cycle order", () => {
    render(<KanbanView groups={RAW_GROUPS} celebratingTaskId={null} actions={mockActions()} />);

    expect(screen.getAllByTestId("kanban-column").map((node) => node.getAttribute("data-status"))).toEqual(
      ["working", "done", "stuck", "scheduled"]
    );
  });

  it("pools cards across groups and labels them with their group", () => {
    render(<KanbanView groups={RAW_GROUPS} celebratingTaskId={null} actions={mockActions()} />);

    expect(screen.getAllByTestId("kanban-card")).toHaveLength(11);

    const doneColumn = columnFor("done");
    const cards = within(doneColumn).getAllByTestId("kanban-card");
    expect(cards).toHaveLength(2);
    expect(cards[0]).toHaveTextContent("Review brand refresh mockups");
    expect(cards[0]).toHaveTextContent("This Week");
  });

  it("gives every card the shared interactive atoms", () => {
    render(<KanbanView groups={RAW_GROUPS} celebratingTaskId={null} actions={mockActions()} />);

    const card = screen
      .getAllByTestId("kanban-card")
      .find((node) => node.getAttribute("data-task-id") === "t-mobile-nav");
    if (!card) throw new Error("card missing");
    const scope = within(card);

    expect(scope.getByTestId("status-pill")).toHaveAttribute("data-status", "working");
    expect(scope.getByTestId("priority-pill")).toHaveAttribute("data-priority", "medium");
    expect(scope.getByTestId("owner-badge")).toHaveAttribute("data-owner", "You");
    expect(scope.getByTestId("date-input")).toBeInTheDocument();
  });

  it("shows a per-column empty state", () => {
    const onlyWorking = applyFilters(RAW_GROUPS, {
      search: "",
      statusFilter: "all",
      groupFilter: "g-backlog",
    });
    render(<KanbanView groups={onlyWorking} celebratingTaskId={null} actions={mockActions()} />);

    expect(within(columnFor("done")).getByTestId("kanban-column-empty")).toBeInTheDocument();
    expect(within(columnFor("done")).queryAllByTestId("kanban-card")).toHaveLength(0);
  });

  it("reports the card count per column", () => {
    render(<KanbanView groups={RAW_GROUPS} celebratingTaskId={null} actions={mockActions()} />);

    const counts = screen
      .getAllByTestId("kanban-column")
      .map((column) => within(column).getByTestId("kanban-column-count").textContent);

    expect(counts).toEqual(["3", "2", "3", "3"]);
  });

  it("forwards atom clicks with the card's task id", () => {
    const actions = mockActions();
    render(<KanbanView groups={RAW_GROUPS} celebratingTaskId={null} actions={actions} />);

    const card = screen
      .getAllByTestId("kanban-card")
      .find((node) => node.getAttribute("data-task-id") === "t-launch-brief");
    if (!card) throw new Error("card missing");
    const scope = within(card);

    fireEvent.click(scope.getByTestId("status-pill"));
    expect(actions.onCycleStatus).toHaveBeenCalledWith("t-launch-brief");

    fireEvent.click(scope.getByTestId("priority-pill"));
    expect(actions.onCyclePriority).toHaveBeenCalledWith("t-launch-brief");

    fireEvent.click(scope.getByTestId("owner-badge"));
    expect(actions.onCycleOwner).toHaveBeenCalledWith("t-launch-brief");

    fireEvent.change(scope.getByTestId("date-input"), { target: { value: "2030-06-15" } });
    expect(actions.onSetDueDate).toHaveBeenCalledWith("t-launch-brief", "2030-06-15");
  });

  it("moves a card to the next column when its status pill is clicked", () => {
    render(<LiveKanban groups={RAW_GROUPS} />);

    const card = screen
      .getAllByTestId("kanban-card")
      .find((node) => node.getAttribute("data-task-id") === "t-launch-brief");
    if (!card) throw new Error("card missing");

    expect(columnFor("working").querySelector('[data-task-id="t-launch-brief"]')).not.toBeNull();

    fireEvent.click(within(card).getByTestId("status-pill"));

    expect(columnFor("done").querySelector('[data-task-id="t-launch-brief"]')).not.toBeNull();
    expect(columnFor("working").querySelector('[data-task-id="t-launch-brief"]')).toBeNull();
  });

  it("puts the columns row inside a horizontal scroll container", () => {
    render(<KanbanView groups={RAW_GROUPS} celebratingTaskId={null} actions={mockActions()} />);

    const view = screen.getByTestId("kanban-view");
    expect(view.className).toContain("scroll-x");
    expect(view.querySelector(".kanban-track")).not.toBeNull();
  });
});
