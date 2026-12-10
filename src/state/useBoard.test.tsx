import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDemoData } from "../data/demo";
import { STORAGE_KEY } from "../lib/storage";
import { findTask } from "./boardReducer";
import { CELEBRATION_MS, DELETE_EXIT_MS, useBoard } from "./useBoard";

function taskTitles(hook: { current: ReturnType<typeof useBoard> }): string[] {
  return hook.current.groups.flatMap((group) => group.tasks.map((task) => task.title));
}

describe("useBoard", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("boots from the persisted board and exposes the demo groups", () => {
    const { result } = renderHook(() => useBoard());

    expect(result.current.groups.map((group) => group.name)).toEqual([
      "This Week",
      "Next Sprint",
      "Backlog",
    ]);
    expect(result.current.totalTaskCount).toBe(11);
    expect(result.current.visibleTaskCount).toBe(11);
    expect(result.current.viewMode).toBe("table");
  });

  it("loads a previously persisted board instead of the demo seed", () => {
    const stored = createDemoData();
    stored.groups = [stored.groups[2]];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));

    const { result } = renderHook(() => useBoard());
    expect(result.current.groups.map((group) => group.id)).toEqual(["g-backlog"]);
  });

  it("persists after every mutation", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const { result } = renderHook(() => useBoard());

    act(() => {
      result.current.addTask("g-backlog", "Ship the launch checklist");
    });

    const lastCall = setItem.mock.calls.at(-1);
    expect(lastCall?.[0]).toBe(STORAGE_KEY);

    const persisted = JSON.parse(String(lastCall?.[1])) as ReturnType<typeof createDemoData>;
    expect(persisted.groups[2].tasks.at(-1)?.title).toBe("Ship the launch checklist");
  });

  it("applies search, status, and group filters through the shared helper", () => {
    const { result } = renderHook(() => useBoard());

    act(() => {
      result.current.setSearch("grace");
    });
    act(() => {
      result.current.setStatusFilter("stuck");
    });
    act(() => {
      result.current.setGroupFilter("g-backlog");
    });

    expect(taskTitles(result)).toEqual(["Fix CSV export encoding bug"]);

    act(() => {
      result.current.resetFilters();
    });
    expect(result.current.visibleTaskCount).toBe(11);
  });

  it("keeps every group shell visible while filtering", () => {
    const { result } = renderHook(() => useBoard());

    act(() => {
      result.current.setSearch("no-such-task-anywhere");
    });

    expect(result.current.groups).toHaveLength(3);
    expect(result.current.visibleTaskCount).toBe(0);
    expect(result.current.totalTaskCount).toBe(11);
  });

  it("switches view mode", () => {
    const { result } = renderHook(() => useBoard());

    act(() => {
      result.current.setViewMode("kanban");
    });
    expect(result.current.viewMode).toBe("kanban");
  });

  describe("task mutations", () => {
    it("adds tasks with the documented defaults", () => {
      const { result } = renderHook(() => useBoard());

      act(() => {
        result.current.addTask("g-backlog", "  Ship the launch checklist  ");
      });

      const created = result.current.groups[2].tasks.at(-1);
      expect(created).toMatchObject({
        title: "Ship the launch checklist",
        status: "working",
        priority: "medium",
        owner: "You",
        dueDate: null,
      });
    });

    it("ignores blank titles", () => {
      const { result } = renderHook(() => useBoard());

      act(() => {
        result.current.addTask("g-backlog", "   ");
      });
      expect(result.current.totalTaskCount).toBe(11);
    });

    it("updates, cycles, and reschedules a task", () => {
      const { result } = renderHook(() => useBoard());
      const id = "t-launch-brief";

      act(() => {
        result.current.updateTaskTitle(id, "Draft the launch brief v2");
      });
      expect(findTask(result.current.board, id)?.title).toBe("Draft the launch brief v2");

      act(() => {
        result.current.cyclePriority(id);
      });
      expect(findTask(result.current.board, id)?.priority).toBe("low");

      act(() => {
        result.current.cycleOwner(id);
      });
      expect(findTask(result.current.board, id)?.owner).toBe("Ada");

      act(() => {
        result.current.setDueDate(id, "2030-06-15");
      });
      expect(findTask(result.current.board, id)?.dueDate).toBe("2030-06-15");

      act(() => {
        result.current.setDueDate(id, null);
      });
      expect(findTask(result.current.board, id)?.dueDate).toBeNull();
    });

    it("toggles and renames groups and resets to the demo board", () => {
      const { result } = renderHook(() => useBoard());

      act(() => {
        result.current.toggleGroup("g-this-week");
      });
      expect(result.current.board.groups[0].collapsed).toBe(true);

      act(() => {
        result.current.renameGroup("g-this-week", "This Fortnight");
      });
      expect(result.current.board.groups[0].name).toBe("This Fortnight");

      act(() => {
        result.current.setGroupColor("g-this-week", "#00a9b5");
      });
      expect(result.current.board.groups[0].color).toBe("#00a9b5");

      act(() => {
        result.current.resetDemo();
      });
      expect(result.current.board).toEqual(createDemoData());
    });

    it("adds a colour-cycled group at the next palette slot", () => {
      const { result } = renderHook(() => useBoard());

      act(() => {
        result.current.addGroup("Ideas");
      });

      const created = result.current.board.groups.at(-1);
      expect(created?.name).toBe("Ideas");
      expect(created?.color).toBe("#fdab3d");
      expect(created?.tasks).toEqual([]);
    });
  });

  describe("animation timers", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    it("celebrates only when a task lands on Done, clearing after 600ms", () => {
      const { result } = renderHook(() => useBoard());

      act(() => {
        result.current.cycleStatus("t-launch-brief"); // working -> done
      });
      expect(result.current.celebratingTaskId).toBe("t-launch-brief");
      expect(findTask(result.current.board, "t-launch-brief")?.status).toBe("done");

      act(() => {
        vi.advanceTimersByTime(CELEBRATION_MS - 1);
      });
      expect(result.current.celebratingTaskId).toBe("t-launch-brief");

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(result.current.celebratingTaskId).toBeNull();
    });

    it("does not celebrate a non-Done transition", () => {
      const { result } = renderHook(() => useBoard());

      act(() => {
        result.current.cycleStatus("t-brand-mockups"); // done -> stuck
      });

      expect(findTask(result.current.board, "t-brand-mockups")?.status).toBe("stuck");
      expect(result.current.celebratingTaskId).toBeNull();
    });

    it("keeps a task mounted through the 200ms exit window, then removes it", () => {
      const { result } = renderHook(() => useBoard());

      act(() => {
        result.current.deleteTask("t-csv-export");
      });

      expect(result.current.removingTaskIds).toEqual(["t-csv-export"]);
      expect(findTask(result.current.board, "t-csv-export")).toBeDefined();

      act(() => {
        vi.advanceTimersByTime(DELETE_EXIT_MS - 1);
      });
      expect(findTask(result.current.board, "t-csv-export")).toBeDefined();

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(findTask(result.current.board, "t-csv-export")).toBeUndefined();
      expect(result.current.removingTaskIds).toEqual([]);
    });

    it("does not double-register a task already exiting", () => {
      const { result } = renderHook(() => useBoard());

      act(() => {
        result.current.deleteTask("t-csv-export");
      });
      act(() => {
        result.current.deleteTask("t-csv-export");
      });

      expect(result.current.removingTaskIds).toEqual(["t-csv-export"]);
    });

    it("clears pending animation state on reset", () => {
      const { result } = renderHook(() => useBoard());

      act(() => {
        result.current.cycleStatus("t-launch-brief");
        result.current.deleteTask("t-csv-export");
      });
      expect(result.current.celebratingTaskId).toBe("t-launch-brief");

      act(() => {
        result.current.resetDemo();
      });

      expect(result.current.celebratingTaskId).toBeNull();
      expect(result.current.removingTaskIds).toEqual([]);
      expect(result.current.totalTaskCount).toBe(11);
    });

    it("does not let a pending delete exit strip a task from the restored demo board", () => {
      const { result } = renderHook(() => useBoard());

      act(() => {
        result.current.deleteTask("t-csv-export");
        result.current.resetDemo();
      });

      act(() => {
        vi.advanceTimersByTime(DELETE_EXIT_MS + 50);
      });

      expect(result.current.totalTaskCount).toBe(11);
      expect(findTask(result.current.board, "t-csv-export")).toBeDefined();
    });
  });
});
