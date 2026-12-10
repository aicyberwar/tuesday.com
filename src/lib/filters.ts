import type { GroupProgress, StatusFilter, TaskGroup, TaskItem } from "../types";

/** Pass-through sentinel shared by the status and group filters. */
export const ALL_FILTER = "all";

export interface FilterState {
  search: string;
  statusFilter: StatusFilter;
  /** Group id, or `ALL_FILTER`. */
  groupFilter: string;
}

export const DEFAULT_FILTERS: FilterState = {
  search: "",
  statusFilter: ALL_FILTER,
  groupFilter: ALL_FILTER,
};

export function matchesSearch(task: TaskItem, needle: string): boolean {
  if (!needle) return true;
  return (
    task.title.toLowerCase().includes(needle) || task.owner.toLowerCase().includes(needle)
  );
}

/**
 * Applies the search + status + group filters.
 *
 * Groups that survive the group filter are always returned — even when every
 * task is filtered out — so the board keeps its structure and each group can
 * render its own "nothing here" state.
 */
export function applyFilters(groups: readonly TaskGroup[], filters: FilterState): TaskGroup[] {
  const needle = filters.search.trim().toLowerCase();

  return groups
    .filter((group) => filters.groupFilter === ALL_FILTER || group.id === filters.groupFilter)
    .map((group) => ({
      ...group,
      tasks: group.tasks.filter((task) => {
        if (filters.statusFilter !== ALL_FILTER && task.status !== filters.statusFilter) {
          return false;
        }
        return matchesSearch(task, needle);
      }),
    }));
}

/** Done-over-total across **all** of a group's tasks, ignoring active filters. */
export function groupProgress(group: TaskGroup): GroupProgress {
  const total = group.tasks.length;
  const done = group.tasks.filter((task) => task.status === "done").length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  return { done, total, percent };
}

/** Number of tasks currently visible across the filtered groups. */
export function countVisibleTasks(groups: readonly TaskGroup[]): number {
  return groups.reduce((sum, group) => sum + group.tasks.length, 0);
}

/** Unfiltered total, used for the header summary line. */
export function countAllTasks(groups: readonly TaskGroup[]): number {
  return groups.reduce((sum, group) => sum + group.tasks.length, 0);
}
