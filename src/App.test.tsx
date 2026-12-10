import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { isoOffset, todayIso } from "./data/demo";
import { ALL_FILTER } from "./lib/filters";
import { STORAGE_KEY } from "./lib/storage";
import { DELETE_EXIT_MS } from "./state/useBoard";

function setSearch(value: string) {
  fireEvent.change(screen.getByTestId("search-input"), { target: { value } });
}

function setStatusFilter(value: string) {
  fireEvent.change(screen.getByTestId("status-filter"), { target: { value } });
}

function setGroupFilter(value: string) {
  fireEvent.change(screen.getByTestId("group-filter"), { target: { value } });
}

function showView(mode: "table" | "kanban" | "schedule") {
  fireEvent.click(screen.getByTestId(`view-${mode}`));
}

function tableRows(): HTMLElement[] {
  return screen.queryAllByTestId("task-row");
}

function kanbanCards(): HTMLElement[] {
  return screen.queryAllByTestId("kanban-card");
}

function scheduleItems(): HTMLElement[] {
  return screen.queryAllByTestId("schedule-item");
}

function rowTitled(title: string): HTMLElement {
  const row = tableRows().find((node) => node.textContent?.includes(title));
  if (!row) throw new Error(`No row titled ${title}`);
  return row;
}

function scheduleItemFor(taskId: string): HTMLElement {
  const item = scheduleItems().find((node) => node.getAttribute("data-task-id") === taskId);
  if (!item) throw new Error(`No schedule item for ${taskId}`);
  return item;
}

function bucketFor(date: string): HTMLElement {
  const bucket = screen
    .getAllByTestId("schedule-bucket")
    .find((node) => node.getAttribute("data-date") === date);
  if (!bucket) throw new Error(`No schedule bucket for ${date}`);
  return bucket;
}

describe("App", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  describe("shell", () => {
    it("renders the Tuesday.com workspace with the demo board", () => {
      render(<App />);

      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Tuesday.com");
      expect(screen.getByTestId("workspace-header")).toBeInTheDocument();
      expect(screen.getAllByTestId("group-section")).toHaveLength(3);
      expect(tableRows()).toHaveLength(11);
    });

    it("renders the three demo groups with their seeded colours", () => {
      render(<App />);

      expect(screen.getAllByTestId("group-name").map((node) => node.textContent)).toEqual([
        "This Week",
        "Next Sprint",
        "Backlog",
      ]);

      const bars = document.querySelectorAll<HTMLElement>(".group-color-bar");
      expect([...bars].map((bar) => bar.style.backgroundColor)).toEqual([
        "rgb(87, 155, 252)",
        "rgb(162, 93, 220)",
        "rgb(0, 200, 117)",
      ]);
    });

    it("boots the demo board when the stored payload is corrupt", () => {
      window.localStorage.setItem(STORAGE_KEY, "{ this is not a board");
      render(<App />);

      expect(screen.getAllByTestId("group-section")).toHaveLength(3);
      expect(tableRows()).toHaveLength(11);
    });

    it("exposes search, filters, view switcher, and reset controls", () => {
      render(<App />);

      expect(screen.getByTestId("search-input")).toHaveValue("");
      expect(screen.getByTestId("status-filter")).toHaveValue(ALL_FILTER);
      expect(screen.getByTestId("group-filter")).toHaveValue(ALL_FILTER);
      expect(screen.getByTestId("reset-demo")).toBeInTheDocument();
      expect(screen.getByTestId("view-table")).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByTestId("view-kanban")).toHaveAttribute("aria-pressed", "false");
    });

    it("lists all four statuses plus All in the status filter", () => {
      render(<App />);

      const options = within(screen.getByTestId("status-filter"))
        .getAllByRole("option")
        .map((option) => option.textContent);
      expect(options).toEqual(["All statuses", "Working on it", "Done", "Stuck", "Scheduled"]);
    });

    it("lists every group in the group filter", () => {
      render(<App />);

      const options = within(screen.getByTestId("group-filter"))
        .getAllByRole("option")
        .map((option) => option.textContent);
      expect(options).toEqual(["All groups", "This Week", "Next Sprint", "Backlog"]);
    });
  });

  describe("board table flows", () => {
    it("creates a task inline with the documented defaults", () => {
      render(<App />);

      const firstGroup = screen.getAllByTestId("group-section")[0];
      fireEvent.click(within(firstGroup).getByTestId("add-task-button"));

      const input = within(firstGroup).getByTestId("add-task-input");
      fireEvent.change(input, { target: { value: "Ship the launch checklist" } });
      fireEvent.keyDown(input, { key: "Enter" });

      expect(tableRows()).toHaveLength(12);

      const created = rowTitled("Ship the launch checklist");
      expect(created.getAttribute("data-task-id")).toMatch(/^task-/);
      expect(within(created).getByTestId("task-title")).toHaveTextContent(
        "Ship the launch checklist"
      );
      expect(within(created).getByTestId("status-pill")).toHaveAttribute("data-status", "working");
      expect(within(created).getByTestId("date-empty")).toHaveTextContent("No date");
    });

    it("renames and collapses a group", () => {
      render(<App />);

      const firstGroup = screen.getAllByTestId("group-section")[0];
      fireEvent.click(within(firstGroup).getByTestId("group-name"));
      const nameInput = within(firstGroup).getByTestId("group-name-input");
      fireEvent.change(nameInput, { target: { value: "This Fortnight" } });
      fireEvent.keyDown(nameInput, { key: "Enter" });

      expect(within(firstGroup).getByTestId("group-name")).toHaveTextContent("This Fortnight");

      fireEvent.click(within(firstGroup).getByTestId("group-toggle"));
      expect(within(firstGroup).getByTestId("group-toggle")).toHaveAttribute(
        "aria-expanded",
        "false"
      );
      expect(within(firstGroup).queryAllByTestId("task-row")).toHaveLength(0);
    });

    it("creates a new empty colour-cycled group with the inline naming control", () => {
      render(<App />);

      fireEvent.click(screen.getByTestId("add-group"));
      const input = screen.getByTestId("add-group-input");
      fireEvent.change(input, { target: { value: "Ideas" } });
      fireEvent.keyDown(input, { key: "Enter" });

      expect(screen.getAllByTestId("group-section")).toHaveLength(4);

      const created = screen.getAllByTestId("group-section")[3];
      expect(within(created).getByTestId("group-name")).toHaveTextContent("Ideas");
      expect(within(created).getByTestId("group-empty")).toHaveTextContent("No tasks here yet");
      expect(within(created).getByTestId("group-progress")).toHaveAttribute("aria-valuenow", "0");
    });

    it("deletes a task after the exit animation window", () => {
      render(<App />);

      const firstGroup = screen.getAllByTestId("group-section")[0];
      fireEvent.click(within(firstGroup).getAllByTestId("delete-task")[0]);

      expect(within(firstGroup).getAllByTestId("task-row")[0]).toHaveAttribute(
        "data-removing",
        "true"
      );

      act(() => {
        vi.advanceTimersByTime(DELETE_EXIT_MS);
      });

      expect(tableRows()).toHaveLength(10);
    });

    it("edits a task title through the row", () => {
      render(<App />);

      const row = tableRows()[0];
      fireEvent.click(within(row).getByTestId("task-title"));
      const input = within(row).getByTestId("task-title-input");
      fireEvent.change(input, { target: { value: "Draft the launch brief v2" } });
      fireEvent.keyDown(input, { key: "Enter" });

      expect(within(tableRows()[0]).getByTestId("task-title")).toHaveTextContent(
        "Draft the launch brief v2"
      );
    });
  });

  describe("filters across all three views", () => {
    // "You" owns three tasks across two groups: one working and one scheduled in
    // This Week/Next Sprint, plus one working in Backlog — i.e. a set that every
    // filter narrows further.
    it("applies search, status, and group filters in the table view", () => {
      render(<App />);

      setSearch("you");
      expect(tableRows()).toHaveLength(3);

      setStatusFilter("working");
      expect(tableRows()).toHaveLength(2);

      setGroupFilter("g-backlog");
      expect(tableRows()).toHaveLength(1);
      expect(tableRows()[0]).toHaveTextContent("Polish mobile navigation");
    });

    it("applies the same filters in the kanban view", () => {
      render(<App />);
      showView("kanban");

      setSearch("you");
      expect(kanbanCards()).toHaveLength(3);

      setStatusFilter("working");
      expect(kanbanCards()).toHaveLength(2);

      setGroupFilter("g-backlog");
      expect(kanbanCards()).toHaveLength(1);
      expect(kanbanCards()[0]).toHaveTextContent("Polish mobile navigation");
    });

    it("applies the same filters in the schedule view", () => {
      render(<App />);
      showView("schedule");

      setSearch("you");
      expect(scheduleItems()).toHaveLength(3);

      setStatusFilter("working");
      expect(scheduleItems()).toHaveLength(2);

      setGroupFilter("g-backlog");
      expect(scheduleItems()).toHaveLength(1);
      expect(scheduleItems()[0]).toHaveTextContent("Polish mobile navigation");
    });

    it("shows a zero-match empty state in the table view while keeping group shells", () => {
      render(<App />);

      setSearch("nothing-matches-this-query");

      expect(screen.getByTestId("empty-state")).toBeInTheDocument();
      expect(tableRows()).toHaveLength(0);
      expect(screen.getAllByTestId("group-section")).toHaveLength(3);
      expect(screen.getAllByTestId("group-empty")).toHaveLength(3);
    });

    it("shows the zero-match empty state in the kanban and schedule views too", () => {
      render(<App />);

      setSearch("nothing-matches-this-query");
      showView("kanban");
      expect(screen.getByTestId("empty-state")).toBeInTheDocument();
      expect(kanbanCards()).toHaveLength(0);

      showView("schedule");
      expect(screen.getByTestId("empty-state")).toBeInTheDocument();
      expect(scheduleItems()).toHaveLength(0);
    });
  });

  describe("view switcher", () => {
    it("preserves board data while switching between views", () => {
      render(<App />);

      showView("kanban");
      expect(screen.getByTestId("kanban-view")).toBeInTheDocument();
      expect(screen.queryByTestId("board-table")).not.toBeInTheDocument();
      expect(kanbanCards()).toHaveLength(11);

      showView("schedule");
      expect(screen.getByTestId("schedule-view")).toBeInTheDocument();
      expect(scheduleItems()).toHaveLength(11);

      showView("table");
      expect(screen.getByTestId("board-table")).toBeInTheDocument();
      expect(tableRows()).toHaveLength(11);

      showView("kanban");
      expect(kanbanCards()).toHaveLength(11);
    });

    it("keeps the switcher state in sync", () => {
      render(<App />);

      showView("schedule");
      expect(screen.getByTestId("view-schedule")).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByTestId("view-table")).toHaveAttribute("aria-pressed", "false");
    });

    it("wraps every wide view in a horizontal scroll container", () => {
      render(<App />);
      expect(screen.getByTestId("board-table").querySelector(".scroll-x")).not.toBeNull();

      showView("kanban");
      expect(screen.getByTestId("kanban-view").className).toContain("scroll-x");

      showView("schedule");
      expect(screen.getByTestId("schedule-view").className).toContain("scroll-x");
    });
  });

  describe("kanban", () => {
    it("shows one column per status with pooled cards", () => {
      render(<App />);
      showView("kanban");

      const columns = screen.getAllByTestId("kanban-column");
      expect(columns.map((column) => column.getAttribute("data-status"))).toEqual([
        "working",
        "done",
        "stuck",
        "scheduled",
      ]);
      expect(within(columns[1]).getAllByTestId("kanban-card")).toHaveLength(2);
    });

    it("moves a card to the Done column when its status pill is cycled", () => {
      render(<App />);
      showView("kanban");

      const workingColumn = screen
        .getAllByTestId("kanban-column")
        .find((column) => column.getAttribute("data-status") === "working");
      if (!workingColumn) throw new Error("working column missing");

      expect(workingColumn.querySelector('[data-task-id="t-launch-brief"]')).not.toBeNull();

      const card = workingColumn.querySelector<HTMLElement>('[data-task-id="t-launch-brief"]');
      if (!card) throw new Error("card missing");
      fireEvent.click(within(card).getByTestId("status-pill"));

      const doneColumn = screen
        .getAllByTestId("kanban-column")
        .find((column) => column.getAttribute("data-status") === "done");
      if (!doneColumn) throw new Error("done column missing");

      expect(doneColumn.querySelector('[data-task-id="t-launch-brief"]')).not.toBeNull();
      expect(
        within(doneColumn.querySelector<HTMLElement>('[data-task-id="t-launch-brief"]') as HTMLElement)
          .getByTestId("status-pill")
      ).toHaveAttribute("data-status", "done");
    });

    it("lets every shared atom work on a kanban card", () => {
      render(<App />);
      showView("kanban");

      const card = kanbanCards().find((node) => node.getAttribute("data-task-id") === "t-mobile-nav");
      if (!card) throw new Error("card missing");
      const scope = within(card);

      fireEvent.click(scope.getByTestId("priority-pill"));
      expect(scope.getByTestId("priority-pill")).toHaveAttribute("data-priority", "high");

      fireEvent.click(scope.getByTestId("owner-badge"));
      expect(scope.getByTestId("owner-badge")).toHaveAttribute("data-owner", "Ada");

      fireEvent.change(scope.getByTestId("date-input"), { target: { value: "2030-06-15" } });
      expect(scope.getByTestId("date-input")).toHaveValue("2030-06-15");
    });
  });

  describe("schedule", () => {
    it("buckets by due date ascending with the No date bucket last", () => {
      render(<App />);
      showView("schedule");

      const dates = screen
        .getAllByTestId("schedule-bucket")
        .map((bucket) => bucket.getAttribute("data-date") ?? "");

      expect(dates[dates.length - 1]).toBe("none");
      const dated = dates.slice(0, -1);
      expect(dated).toEqual([...dated].sort());
      expect(dated).toContain(isoOffset(-2));
      expect(dated).toContain(isoOffset(21));
      expect(dated).toHaveLength(8);
    });

    it("flags overdue buckets and leaves upcoming ones alone", () => {
      render(<App />);
      showView("schedule");

      const overdue = bucketFor(isoOffset(-2));
      expect(within(overdue).getByTestId("overdue-badge")).toHaveTextContent("Overdue");
      expect(overdue.querySelector(".schedule-item--overdue")).not.toBeNull();

      const upcoming = bucketFor(isoOffset(1));
      expect(within(upcoming).queryByTestId("overdue-badge")).not.toBeInTheDocument();
      expect(upcoming.querySelector(".schedule-item--overdue")).toBeNull();
    });

    it("never flags today as overdue", () => {
      render(<App />);
      showView("schedule");

      fireEvent.change(within(scheduleItemFor("t-mobile-nav")).getByTestId("date-input"), {
        target: { value: todayIso() },
      });

      const bucket = bucketFor(todayIso());
      expect(within(bucket).queryByTestId("overdue-badge")).not.toBeInTheDocument();
    });

    it("shows the No date bucket for undated tasks", () => {
      render(<App />);
      showView("schedule");

      const undated = bucketFor("none");
      expect(within(undated).getByRole("heading", { level: 2 })).toHaveTextContent("No date");
      expect(within(undated).getAllByTestId("schedule-item")).toHaveLength(3);
    });

    it("re-buckets a row when its date changes", () => {
      render(<App />);
      showView("schedule");

      const undated = bucketFor("none");
      fireEvent.change(within(undated).getAllByTestId("date-input")[0], {
        target: { value: "2030-06-15" },
      });

      expect(bucketFor("2030-06-15")).toBeInTheDocument();
      expect(within(bucketFor("none")).getAllByTestId("schedule-item")).toHaveLength(2);
    });
  });

  describe("Reset Demo Data", () => {
    it("restores the demo board after user modifications", () => {
      render(<App />);

      const firstGroup = screen.getAllByTestId("group-section")[0];

      // delete a task
      fireEvent.click(within(firstGroup).getAllByTestId("delete-task")[0]);
      act(() => {
        vi.advanceTimersByTime(DELETE_EXIT_MS);
      });
      expect(screen.queryByText("Draft the launch brief")).not.toBeInTheDocument();

      // rename the group
      fireEvent.click(within(firstGroup).getByTestId("group-name"));
      const nameInput = within(firstGroup).getByTestId("group-name-input");
      fireEvent.change(nameInput, { target: { value: "Scratch Pad" } });
      fireEvent.keyDown(nameInput, { key: "Enter" });
      expect(within(firstGroup).getByTestId("group-name")).toHaveTextContent("Scratch Pad");

      // collapse the group
      fireEvent.click(within(firstGroup).getByTestId("group-toggle"));
      expect(within(firstGroup).getByTestId("group-toggle")).toHaveAttribute(
        "aria-expanded",
        "false"
      );

      fireEvent.click(screen.getByTestId("reset-demo"));

      const restored = screen.getAllByTestId("group-section")[0];
      expect(screen.getAllByTestId("group-section")).toHaveLength(3);
      expect(within(restored).getByTestId("group-name")).toHaveTextContent("This Week");
      expect(within(restored).getByTestId("group-toggle")).toHaveAttribute(
        "aria-expanded",
        "true"
      );
      expect(tableRows()).toHaveLength(11);
    });

    it("recovers after localStorage is corrupted", () => {
      render(<App />);

      fireEvent.click(screen.getAllByTestId("delete-task")[0]);
      act(() => {
        vi.advanceTimersByTime(DELETE_EXIT_MS);
      });
      window.localStorage.setItem(STORAGE_KEY, "{ broken");

      fireEvent.click(screen.getByTestId("reset-demo"));

      expect(tableRows()).toHaveLength(11);
      expect(JSON.parse(String(window.localStorage.getItem(STORAGE_KEY)))).toMatchObject({
        version: 1,
      });
    });

    it("keeps the active view and search while restoring the data", () => {
      render(<App />);

      showView("kanban");
      setSearch("you");
      setGroupFilter("g-backlog");
      expect(kanbanCards()).toHaveLength(1);

      fireEvent.click(screen.getByTestId("reset-demo"));

      expect(screen.getByTestId("view-kanban")).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByTestId("search-input")).toHaveValue("you");
      expect(screen.getByTestId("group-filter")).toHaveValue("g-backlog");
      expect(kanbanCards()).toHaveLength(1);

      setGroupFilter("all");
      expect(kanbanCards()).toHaveLength(3);

      setSearch("");
      expect(kanbanCards()).toHaveLength(11);
    });
  });
});
