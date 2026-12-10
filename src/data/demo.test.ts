import { PRIORITY_ORDER } from "../lib/priority";
import { STATUS_ORDER } from "../lib/status";
import {
  createDemoData,
  createGroup,
  createId,
  createTask,
  DEFAULT_OWNER,
  DEMO_OWNERS,
  formatDateLabel,
  GROUP_COLORS,
  groupColorForIndex,
  isoOffset,
  todayIso,
} from "./demo";

const FIXED_NOW = new Date(2026, 5, 15, 9, 30, 0);

describe("createDemoData", () => {
  it("is deterministic for a fixed clock", () => {
    expect(createDemoData(FIXED_NOW)).toEqual(createDemoData(FIXED_NOW));
  });

  it("seeds the three documented groups in order", () => {
    const board = createDemoData(FIXED_NOW);
    expect(board.version).toBe(1);
    expect(board.groups.map((group) => group.id)).toEqual([
      "g-this-week",
      "g-next-sprint",
      "g-backlog",
    ]);
    expect(board.groups.map((group) => group.name)).toEqual([
      "This Week",
      "Next Sprint",
      "Backlog",
    ]);
  });

  it("gives every group a distinct colour and an expanded state", () => {
    const board = createDemoData(FIXED_NOW);
    const colors = board.groups.map((group) => group.color);
    expect(new Set(colors).size).toBe(colors.length);
    expect(board.groups.every((group) => group.collapsed === false)).toBe(true);
  });

  it("spans all four statuses and all three priorities", () => {
    const tasks = createDemoData(FIXED_NOW).groups.flatMap((group) => group.tasks);
    const statuses = new Set(tasks.map((task) => task.status));
    const priorities = new Set(tasks.map((task) => task.priority));

    for (const status of STATUS_ORDER) expect(statuses.has(status)).toBe(true);
    for (const priority of PRIORITY_ORDER) expect(priorities.has(priority)).toBe(true);
  });

  it("casts several owners from the demo roster", () => {
    const tasks = createDemoData(FIXED_NOW).groups.flatMap((group) => group.tasks);
    const owners = new Set(tasks.map((task) => task.owner));
    expect(owners.size).toBeGreaterThanOrEqual(3);
    for (const owner of owners) expect(DEMO_OWNERS).toContain(owner);
  });

  it("contains at least one undated, one overdue, and one future task", () => {
    const tasks = createDemoData(FIXED_NOW).groups.flatMap((group) => group.tasks);
    const today = todayIso(FIXED_NOW);

    expect(tasks.some((task) => task.dueDate === null)).toBe(true);
    expect(tasks.some((task) => task.dueDate !== null && task.dueDate < today)).toBe(true);
    expect(tasks.some((task) => task.dueDate !== null && task.dueDate > today)).toBe(true);
  });

  it("keeps every task id unique and every due date ISO or null", () => {
    const tasks = createDemoData(FIXED_NOW).groups.flatMap((group) => group.tasks);
    const ids = tasks.map((task) => task.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const task of tasks) {
      if (task.dueDate !== null) expect(task.dueDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

describe("date helpers", () => {
  it("formats an offset relative to the supplied clock", () => {
    expect(isoOffset(0, FIXED_NOW)).toBe("2026-06-15");
    expect(isoOffset(-2, FIXED_NOW)).toBe("2026-06-13");
    expect(isoOffset(21, FIXED_NOW)).toBe("2026-07-06");
  });

  it("crosses month and year boundaries", () => {
    expect(isoOffset(31, new Date(2026, 11, 20))).toBe("2027-01-20");
  });

  it("labels ISO dates without timezone drift", () => {
    expect(formatDateLabel("2026-06-15")).toBe("Mon, Jun 15");
    expect(formatDateLabel("2030-06-15")).toBe("Sat, Jun 15");
  });

  it("falls back to the raw value when the date is malformed", () => {
    expect(formatDateLabel("nope")).toBe("nope");
  });
});

describe("createTask", () => {
  it("applies the documented defaults for inline-created tasks", () => {
    const task = createTask({ title: "Ship the launch checklist" });
    expect(task.status).toBe("working");
    expect(task.priority).toBe("medium");
    expect(task.owner).toBe(DEFAULT_OWNER);
    expect(task.dueDate).toBeNull();
    expect(task.id).toMatch(/^task-/);
  });

  it("honours explicit overrides", () => {
    const task = createTask({
      id: "t-fixed",
      title: "Fixed",
      status: "stuck",
      priority: "high",
      owner: "Grace",
      dueDate: "2030-06-15",
    });
    expect(task).toMatchObject({
      id: "t-fixed",
      status: "stuck",
      priority: "high",
      owner: "Grace",
      dueDate: "2030-06-15",
    });
  });
});

describe("createGroup / createId / groupColorForIndex", () => {
  it("creates an expanded group with a generated id", () => {
    const group = createGroup("Ideas", "#579bfc");
    expect(group.collapsed).toBe(false);
    expect(group.tasks).toEqual([]);
    expect(group.id).toMatch(/^group-/);
  });

  it("generates unique ids", () => {
    const ids = new Set([createId("x"), createId("x"), createId("x")]);
    expect(ids.size).toBe(3);
  });

  it("cycles group colours for the add-group affordance", () => {
    expect(groupColorForIndex(0)).toBe(GROUP_COLORS[0]);
    expect(groupColorForIndex(GROUP_COLORS.length)).toBe(GROUP_COLORS[0]);
    expect(groupColorForIndex(GROUP_COLORS.length + 1)).toBe(GROUP_COLORS[1]);
    expect(groupColorForIndex(-1)).toBe(GROUP_COLORS[1]);
  });
});
