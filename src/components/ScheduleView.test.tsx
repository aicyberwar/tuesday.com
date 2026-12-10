import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createDemoData } from "../data/demo";
import type { TaskActions, TaskGroup } from "../types";
import { buildScheduleBuckets, ScheduleView } from "./ScheduleView";

const RAW_GROUPS = createDemoData().groups;
const TODAY = "2026-06-15";

function group(id: string, name: string, tasks: TaskGroup["tasks"]): TaskGroup {
  return { id, name, color: "#579bfc", collapsed: false, tasks };
}

function task(id: string, title: string, dueDate: string | null) {
  return {
    id,
    title,
    status: "scheduled" as const,
    priority: "medium" as const,
    owner: "You",
    dueDate,
  };
}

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

function bucketFor(date: string): HTMLElement {
  const bucket = screen
    .queryAllByTestId("schedule-bucket")
    .find((node) => node.getAttribute("data-date") === date);
  if (!bucket) throw new Error(`No bucket for ${date}`);
  return bucket;
}

describe("buildScheduleBuckets", () => {
  it("sorts ISO dates ascending and appends the No date bucket last", () => {
    const groups = [
      group("g1", "Later", [task("t3", "Third", "2026-07-02"), task("t0", "Undated", null)]),
      group("g2", "Sooner", [task("t2", "Second", "2026-06-20"), task("t1", "First", "2026-06-16")]),
    ];

    const buckets = buildScheduleBuckets(groups, TODAY);

    expect(buckets.map((bucket) => bucket.date)).toEqual([
      "2026-06-16",
      "2026-06-20",
      "2026-07-02",
      null,
    ]);
    expect(buckets[3].entries.map((entry) => entry.task.id)).toEqual(["t0"]);
  });

  it("flags only dates strictly before today as overdue", () => {
    const groups = [
      group("g1", "Mixed", [
        task("past", "Past", "2026-06-14"),
        task("today", "Today", TODAY),
        task("future", "Future", "2026-06-16"),
      ]),
    ];

    const buckets = buildScheduleBuckets(groups, TODAY);

    expect(buckets.map((bucket) => [bucket.date, bucket.overdue])).toEqual([
      ["2026-06-14", true],
      [TODAY, false],
      ["2026-06-16", false],
    ]);
  });

  it("keeps every task, with its group identity attached", () => {
    const buckets = buildScheduleBuckets(RAW_GROUPS, TODAY);
    const entries = buckets.flatMap((bucket) => bucket.entries);

    expect(entries).toHaveLength(11);
    expect(entries.every((entry) => entry.groupName.length > 0)).toBe(true);
  });

  it("omits the No date bucket when every task is scheduled", () => {
    const groups = [group("g1", "Dated", [task("t1", "Only", "2026-06-16")])];

    expect(buildScheduleBuckets(groups, TODAY).map((bucket) => bucket.date)).toEqual([
      "2026-06-16",
    ]);
  });

  it("returns nothing for an empty board", () => {
    expect(buildScheduleBuckets([], TODAY)).toEqual([]);
  });
});

describe("ScheduleView", () => {
  it("renders a bucket per due date with a date pill on every row", () => {
    render(
      <ScheduleView groups={RAW_GROUPS} celebratingTaskId={null} actions={mockActions()} />
    );

    expect(screen.getAllByTestId("schedule-bucket")).toHaveLength(9);
    expect(screen.getAllByTestId("schedule-item")).toHaveLength(11);

    const item = screen.getAllByTestId("schedule-item")[0];
    expect(item.querySelector(".schedule-date-pill")).not.toBeNull();
  });

  it("keeps the shared interactive atoms on every row", () => {
    render(
      <ScheduleView groups={RAW_GROUPS} celebratingTaskId={null} actions={mockActions()} />
    );

    const item = screen
      .getAllByTestId("schedule-item")
      .find((node) => node.getAttribute("data-task-id") === "t-launch-brief");
    if (!item) throw new Error("schedule item missing");
    const scope = within(item);

    expect(scope.getByTestId("status-pill")).toHaveAttribute("data-status", "working");
    expect(scope.getByTestId("priority-pill")).toHaveAttribute("data-priority", "high");
    expect(scope.getByTestId("owner-badge")).toHaveAttribute("data-owner", "You");
    expect(scope.getByTestId("date-input")).toBeInTheDocument();
  });

  it("marks overdue buckets and leaves upcoming ones plain", () => {
    const groups = [
      group("g1", "Mixed", [
        task("past", "Past work", "2020-01-02"),
        task("future", "Future work", "2099-01-02"),
      ]),
    ];

    render(<ScheduleView groups={groups} celebratingTaskId={null} actions={mockActions()} />);

    const overdue = bucketFor("2020-01-02");
    expect(within(overdue).getByTestId("overdue-badge")).toHaveTextContent("Overdue");
    expect(overdue.querySelector(".schedule-item--overdue")).not.toBeNull();

    const upcoming = bucketFor("2099-01-02");
    expect(within(upcoming).queryByTestId("overdue-badge")).not.toBeInTheDocument();
    expect(upcoming.querySelector(".schedule-item--overdue")).toBeNull();
  });

  it("labels the trailing bucket No date", () => {
    render(
      <ScheduleView groups={RAW_GROUPS} celebratingTaskId={null} actions={mockActions()} />
    );

    const undated = bucketFor("none");
    expect(within(undated).getByRole("heading", { level: 2 })).toHaveTextContent("No date");
    expect(within(undated).getAllByTestId("schedule-item")).toHaveLength(3);
  });

  it("tags each cell so the mobile reflow can place it", () => {
    render(<ScheduleView groups={RAW_GROUPS} celebratingTaskId={null} actions={mockActions()} />);

    const item = screen.getAllByTestId("schedule-item")[0];
    for (const area of ["date", "title", "status", "priority", "owner", "due", "actions"]) {
      expect(item.querySelector(`.schedule-cell--${area}`)).not.toBeNull();
    }
  });

  it("forwards row interactions with the task id", () => {
    const actions = mockActions();
    render(<ScheduleView groups={RAW_GROUPS} celebratingTaskId={null} actions={actions} />);

    const item = screen
      .getAllByTestId("schedule-item")
      .find((node) => node.getAttribute("data-task-id") === "t-launch-brief");
    if (!item) throw new Error("schedule item missing");
    const scope = within(item);

    fireEvent.click(scope.getByTestId("status-pill"));
    expect(actions.onCycleStatus).toHaveBeenCalledWith("t-launch-brief");

    fireEvent.change(scope.getByTestId("date-input"), { target: { value: "" } });
    expect(actions.onSetDueDate).toHaveBeenCalledWith("t-launch-brief", null);
  });

  it("keeps the timeline inside a horizontal scroll container", () => {
    render(
      <ScheduleView groups={RAW_GROUPS} celebratingTaskId={null} actions={mockActions()} />
    );

    const view = screen.getByTestId("schedule-view");
    expect(view.className).toContain("scroll-x");
    expect(view.querySelector(".schedule-track")).not.toBeNull();
  });

  it("renders nothing but the header row for an empty board", () => {
    render(<ScheduleView groups={[]} celebratingTaskId={null} actions={mockActions()} />);

    expect(screen.queryAllByTestId("schedule-bucket")).toHaveLength(0);
    expect(screen.queryAllByTestId("schedule-item")).toHaveLength(0);
  });
});
