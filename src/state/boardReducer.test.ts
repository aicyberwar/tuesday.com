import { createDemoData, createGroup, createTask } from "../data/demo";
import type { BoardData } from "../types";
import { boardReducer, createInitialBoard, findTask, findTaskGroup } from "./boardReducer";

function fresh(): BoardData {
  return createDemoData();
}

describe("boardReducer — tasks", () => {
  it("adds a task to the target group only", () => {
    const board = fresh();
    const task = createTask({ id: "t-new", title: "Ship the launch checklist" });
    const next = boardReducer(board, { type: "add-task", groupId: "g-backlog", task });

    expect(findTask(next, "t-new")).toBeDefined();
    expect(findTaskGroup(next, "t-new")?.id).toBe("g-backlog");
    expect(findTask(board, "t-new")).toBeUndefined();
  });

  it("ignores an add for an unknown group", () => {
    const board = fresh();
    const next = boardReducer(board, {
      type: "add-task",
      groupId: "g-missing",
      task: createTask({ id: "t-new", title: "Nope" }),
    });
    expect(next).toBe(board);
  });

  it("patches a task in place", () => {
    const next = boardReducer(fresh(), {
      type: "update-task",
      taskId: "t-launch-brief",
      patch: { title: "Draft the launch brief v2" },
    });

    expect(findTask(next, "t-launch-brief")?.title).toBe("Draft the launch brief v2");
  });

  it("deletes a task and leaves the group behind", () => {
    const next = boardReducer(fresh(), { type: "delete-task", taskId: "t-csv-export" });

    expect(findTask(next, "t-csv-export")).toBeUndefined();
    expect(next.groups.some((group) => group.id === "g-backlog")).toBe(true);
  });

  it("is a no-op for an unknown task id", () => {
    const board = fresh();
    expect(boardReducer(board, { type: "cycle-status", taskId: "t-nope" })).toBe(board);
  });
});

describe("boardReducer — cycles", () => {
  it("wraps the status cycle back to the start after four clicks", () => {
    let board = fresh();
    const seen = [findTask(board, "t-launch-brief")?.status];

    for (let click = 0; click < 4; click += 1) {
      board = boardReducer(board, { type: "cycle-status", taskId: "t-launch-brief" });
      seen.push(findTask(board, "t-launch-brief")?.status);
    }

    expect(seen).toEqual(["working", "done", "stuck", "scheduled", "working"]);
  });

  it("wraps the priority cycle", () => {
    let board = fresh();
    const seen: Array<string | undefined> = [];

    for (let click = 0; click < 3; click += 1) {
      board = boardReducer(board, { type: "cycle-priority", taskId: "t-brand-mockups" });
      seen.push(findTask(board, "t-brand-mockups")?.priority);
    }

    expect(seen).toEqual(["high", "low", "medium"]);
  });

  it("cycles the owner through the demo roster", () => {
    const next = boardReducer(fresh(), { type: "cycle-owner", taskId: "t-standup-notes" });
    expect(findTask(next, "t-standup-notes")?.owner).toBe("You");
  });

  it("wraps the owner cycle for an unknown owner", () => {
    const board = fresh();
    const withStranger = boardReducer(board, {
      type: "update-task",
      taskId: "t-launch-brief",
      patch: { owner: "Mystery Guest" },
    });
    const next = boardReducer(withStranger, { type: "cycle-owner", taskId: "t-launch-brief" });

    expect(findTask(next, "t-launch-brief")?.owner).toBe("You");
  });
});

describe("boardReducer — due dates", () => {
  it("sets an ISO due date", () => {
    const next = boardReducer(fresh(), {
      type: "set-due-date",
      taskId: "t-mobile-nav",
      dueDate: "2030-06-15",
    });
    expect(findTask(next, "t-mobile-nav")?.dueDate).toBe("2030-06-15");
  });

  it("clears a due date back to null", () => {
    const next = boardReducer(fresh(), {
      type: "set-due-date",
      taskId: "t-launch-brief",
      dueDate: null,
    });
    expect(findTask(next, "t-launch-brief")?.dueDate).toBeNull();
  });
});

describe("boardReducer — groups", () => {
  it("appends a new group", () => {
    const next = boardReducer(fresh(), {
      type: "add-group",
      group: createGroup("Ideas", "#00a9b5", "g-ideas"),
    });

    expect(next.groups.map((group) => group.id).at(-1)).toBe("g-ideas");
  });

  it("renames a group", () => {
    const next = boardReducer(fresh(), {
      type: "rename-group",
      groupId: "g-this-week",
      name: "This Fortnight",
    });
    expect(next.groups[0].name).toBe("This Fortnight");
  });

  it("recolours a group", () => {
    const next = boardReducer(fresh(), {
      type: "set-group-color",
      groupId: "g-backlog",
      color: "#e2445c",
    });
    expect(next.groups[2].color).toBe("#e2445c");
  });

  it("toggles collapse in both directions", () => {
    const collapsed = boardReducer(fresh(), { type: "toggle-group", groupId: "g-this-week" });
    expect(collapsed.groups[0].collapsed).toBe(true);

    const expanded = boardReducer(collapsed, { type: "toggle-group", groupId: "g-this-week" });
    expect(expanded.groups[0].collapsed).toBe(false);
  });
});

describe("boardReducer — reset & immutability", () => {
  it("restores the pristine demo board", () => {
    const mutated = boardReducer(fresh(), { type: "delete-task", taskId: "t-csv-export" });
    const reset = boardReducer(mutated, { type: "reset-demo" });

    expect(findTask(reset, "t-csv-export")).toBeDefined();
    expect(reset).toEqual(createDemoData());
  });

  it("never mutates the previous state", () => {
    const board = fresh();
    const snapshot = JSON.parse(JSON.stringify(board)) as BoardData;

    boardReducer(board, {
      type: "update-task",
      taskId: "t-launch-brief",
      patch: { title: "Changed", status: "done" },
    });
    boardReducer(board, { type: "delete-task", taskId: "t-csv-export" });
    boardReducer(board, { type: "rename-group", groupId: "g-backlog", name: "Later" });

    expect(board).toEqual(snapshot);
  });

  it("createInitialBoard seeds the demo groups", () => {
    expect(createInitialBoard().groups.map((group) => group.id)).toEqual([
      "g-this-week",
      "g-next-sprint",
      "g-backlog",
    ]);
  });
});
