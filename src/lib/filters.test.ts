import { createDemoData } from "../data/demo";
import type { TaskGroup } from "../types";
import {
  ALL_FILTER,
  applyFilters,
  countAllTasks,
  countVisibleTasks,
  DEFAULT_FILTERS,
  groupProgress,
  matchesSearch,
} from "./filters";

const DEMO = createDemoData().groups;

function titles(groups: readonly TaskGroup[]): string[] {
  return groups.flatMap((group) => group.tasks.map((task) => task.title));
}

describe("applyFilters", () => {
  it("passes everything through by default", () => {
    const filtered = applyFilters(DEMO, DEFAULT_FILTERS);
    expect(filtered).toHaveLength(DEMO.length);
    expect(countVisibleTasks(filtered)).toBe(countAllTasks(DEMO));
  });

  it("matches the task title case-insensitively", () => {
    const filtered = applyFilters(DEMO, { ...DEFAULT_FILTERS, search: "LAUNCH BRIEF" });
    expect(titles(filtered)).toEqual(["Draft the launch brief"]);
  });

  it("matches the owner case-insensitively", () => {
    const filtered = applyFilters(DEMO, { ...DEFAULT_FILTERS, search: "grace" });
    expect(titles(filtered).length).toBeGreaterThan(1);
    expect(
      filtered.flatMap((group) => group.tasks).every((task) => task.owner === "Grace")
    ).toBe(true);
  });

  it("trims surrounding whitespace in the query", () => {
    expect(titles(applyFilters(DEMO, { ...DEFAULT_FILTERS, search: "  csv  " }))).toEqual([
      "Fix CSV export encoding bug",
    ]);
  });

  it("keeps group shells even when every task is filtered out", () => {
    const filtered = applyFilters(DEMO, { ...DEFAULT_FILTERS, search: "no-such-task-anywhere" });
    expect(filtered).toHaveLength(DEMO.length);
    expect(countVisibleTasks(filtered)).toBe(0);
  });

  it("filters by status across all groups", () => {
    const filtered = applyFilters(DEMO, { ...DEFAULT_FILTERS, statusFilter: "stuck" });
    const tasks = filtered.flatMap((group) => group.tasks);
    expect(tasks.length).toBeGreaterThan(0);
    expect(tasks.every((task) => task.status === "stuck")).toBe(true);
  });

  it("drops groups that the group filter excludes", () => {
    const filtered = applyFilters(DEMO, { ...DEFAULT_FILTERS, groupFilter: "g-backlog" });
    expect(filtered.map((group) => group.id)).toEqual(["g-backlog"]);
  });

  it("combines search, status, and group filters", () => {
    const filtered = applyFilters(DEMO, {
      search: "grace",
      statusFilter: "stuck",
      groupFilter: "g-backlog",
    });

    expect(filtered).toHaveLength(1);
    expect(titles(filtered)).toEqual(["Fix CSV export encoding bug"]);
  });

  it("returns the all-sentinel as a pass-through for both filters", () => {
    const filtered = applyFilters(DEMO, {
      search: "",
      statusFilter: ALL_FILTER,
      groupFilter: ALL_FILTER,
    });
    expect(filtered).toHaveLength(3);
  });
});

describe("matchesSearch", () => {
  it("treats an empty needle as a match", () => {
    expect(matchesSearch(DEMO[0].tasks[0], "")).toBe(true);
  });
});

describe("groupProgress", () => {
  it("computes done over total across all tasks", () => {
    const group = DEMO.find((candidate) => candidate.id === "g-this-week");
    if (!group) throw new Error("demo group missing");

    expect(groupProgress(group)).toEqual({ done: 1, total: 4, percent: 25 });
  });

  it("reports zero percent for an empty group instead of NaN", () => {
    expect(groupProgress({ ...DEMO[0], tasks: [] })).toEqual({ done: 0, total: 0, percent: 0 });
  });

  it("reports the raw group totals while a filter hides tasks", () => {
    const group = DEMO.find((candidate) => candidate.id === "g-this-week");
    if (!group) throw new Error("demo group missing");

    const [filtered] = applyFilters([group], { ...DEFAULT_FILTERS, search: "launch" });
    expect(filtered.tasks).toHaveLength(1);

    // The Table renders the *filtered* group but derives the progress bar from
    // the raw group, so the summary always reflects the whole group.
    expect(groupProgress(group)).toEqual({ done: 1, total: 4, percent: 25 });
    expect(groupProgress(filtered).total).toBe(1);
  });

  it("rounds the percentage", () => {
    const group: TaskGroup = {
      id: "g",
      name: "G",
      color: "#fff",
      collapsed: false,
      tasks: DEMO[0].tasks.slice(0, 3),
    };
    expect(groupProgress(group).percent).toBe(33);
  });
});

describe("countVisibleTasks / countAllTasks", () => {
  it("counts the filtered and unfiltered task sets", () => {
    const filtered = applyFilters(DEMO, { ...DEFAULT_FILTERS, statusFilter: "done" });
    expect(countVisibleTasks(filtered)).toBe(2);
    expect(countAllTasks(DEMO)).toBe(11);
  });
});
