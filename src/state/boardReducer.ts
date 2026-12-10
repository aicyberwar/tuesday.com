import { createDemoData, DEMO_OWNERS } from "../data/demo";
import { nextPriority } from "../lib/priority";
import { nextStatus } from "../lib/status";
import type { BoardData, TaskGroup, TaskItem } from "../types";

export type BoardAction =
  | { type: "add-task"; groupId: string; task: TaskItem }
  | { type: "update-task"; taskId: string; patch: Partial<Omit<TaskItem, "id">> }
  | { type: "delete-task"; taskId: string }
  | { type: "cycle-status"; taskId: string }
  | { type: "cycle-priority"; taskId: string }
  | { type: "cycle-owner"; taskId: string }
  | { type: "set-due-date"; taskId: string; dueDate: string | null }
  | { type: "add-group"; group: TaskGroup }
  | { type: "rename-group"; groupId: string; name: string }
  | { type: "set-group-color"; groupId: string; color: string }
  | { type: "toggle-group"; groupId: string }
  | { type: "reset-demo" };

export function createInitialBoard(): BoardData {
  return createDemoData();
}

export function findTask(board: BoardData, taskId: string): TaskItem | undefined {
  for (const group of board.groups) {
    const task = group.tasks.find((candidate) => candidate.id === taskId);
    if (task) return task;
  }
  return undefined;
}

export function findTaskGroup(board: BoardData, taskId: string): TaskGroup | undefined {
  return board.groups.find((group) => group.tasks.some((task) => task.id === taskId));
}

function mapGroup(
  board: BoardData,
  groupId: string,
  transform: (group: TaskGroup) => TaskGroup
): BoardData {
  let changed = false;
  const groups = board.groups.map((group) => {
    if (group.id !== groupId) return group;
    changed = true;
    return transform(group);
  });

  return changed ? { ...board, groups } : board;
}

function mapTask(
  board: BoardData,
  taskId: string,
  transform: (task: TaskItem) => TaskItem
): BoardData {
  let changed = false;
  const groups = board.groups.map((group) => {
    if (!group.tasks.some((task) => task.id === taskId)) return group;
    changed = true;
    return { ...group, tasks: group.tasks.map((task) => (task.id === taskId ? transform(task) : task)) };
  });

  return changed ? { ...board, groups } : board;
}

function cycleOwner(current: string): string {
  const index = DEMO_OWNERS.indexOf(current);
  return DEMO_OWNERS[(index + 1) % DEMO_OWNERS.length];
}

/** Pure, immutable board reducer — every action returns a fresh object graph. */
export function boardReducer(board: BoardData, action: BoardAction): BoardData {
  switch (action.type) {
    case "add-task":
      return mapGroup(board, action.groupId, (group) => ({
        ...group,
        tasks: [...group.tasks, action.task],
      }));

    case "update-task":
      return mapTask(board, action.taskId, (task) => ({ ...task, ...action.patch }));

    case "delete-task":
      return {
        ...board,
        groups: board.groups.map((group) =>
          group.tasks.some((task) => task.id === action.taskId)
            ? { ...group, tasks: group.tasks.filter((task) => task.id !== action.taskId) }
            : group
        ),
      };

    case "cycle-status":
      return mapTask(board, action.taskId, (task) => ({
        ...task,
        status: nextStatus(task.status),
      }));

    case "cycle-priority":
      return mapTask(board, action.taskId, (task) => ({
        ...task,
        priority: nextPriority(task.priority),
      }));

    case "cycle-owner":
      return mapTask(board, action.taskId, (task) => ({
        ...task,
        owner: cycleOwner(task.owner),
      }));

    case "set-due-date":
      return mapTask(board, action.taskId, (task) => ({ ...task, dueDate: action.dueDate }));

    case "add-group":
      return { ...board, groups: [...board.groups, action.group] };

    case "rename-group":
      return mapGroup(board, action.groupId, (group) => ({ ...group, name: action.name }));

    case "set-group-color":
      return mapGroup(board, action.groupId, (group) => ({ ...group, color: action.color }));

    case "toggle-group":
      return mapGroup(board, action.groupId, (group) => ({
        ...group,
        collapsed: !group.collapsed,
      }));

    case "reset-demo":
      return createDemoData();

    default:
      return board;
  }
}
