/**
 * Shared data contract for the Tuesday.com board.
 *
 * The whole app is driven by `BoardData`: a flat list of colour-coded groups,
 * each holding an ordered list of tasks. Every view (Table / Kanban / Schedule)
 * renders this same shape, so the schema is deliberately small and serialisable
 * so it can be round-tripped through `localStorage` without adapters.
 */

/** The four Monday-style statuses. Cycle order lives in `src/lib/status.ts`. */
export type StatusKey = "working" | "done" | "stuck" | "scheduled";

/** The three priority levels. Cycle order lives in `src/lib/priority.ts`. */
export type PriorityKey = "low" | "medium" | "high";

/** Which of the three synchronized views is on screen. */
export type ViewMode = "table" | "kanban" | "schedule";

/** Status filter value: one of the four statuses, or the pass-through sentinel. */
export type StatusFilter = StatusKey | "all";

export interface TaskItem {
  id: string;
  title: string;
  status: StatusKey;
  priority: PriorityKey;
  owner: string;
  /** ISO calendar date (`YYYY-MM-DD`) or `null` when the task is unscheduled. */
  dueDate: string | null;
}

export interface TaskGroup {
  id: string;
  name: string;
  /** Accent colour for the group header bar. */
  color: string;
  collapsed: boolean;
  tasks: TaskItem[];
}

export interface BoardData {
  /** Storage schema version. Bumped only when the shape changes. */
  version: 1;
  groups: TaskGroup[];
}

export interface GroupProgress {
  done: number;
  total: number;
  percent: number;
}

/** Handlers shared by every surface that renders an interactive task row/card. */
export interface TaskActions {
  onCycleStatus: (taskId: string) => void;
  onCyclePriority: (taskId: string) => void;
  onCycleOwner: (taskId: string) => void;
  onSetDueDate: (taskId: string, dueDate: string | null) => void;
  onUpdateTitle: (taskId: string, title: string) => void;
  onDeleteTask: (taskId: string) => void;
}

/** A task paired with the group it came from, for the cross-group views. */
export interface ScheduleEntry {
  task: TaskItem;
  groupId: string;
  groupName: string;
}

/** Tasks sharing one due date (`date === null` is the trailing "No date" bucket). */
export interface ScheduleBucket {
  date: string | null;
  entries: ScheduleEntry[];
  overdue: boolean;
}
